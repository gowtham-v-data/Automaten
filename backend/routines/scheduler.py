import asyncio
import datetime
import json
import time
import uuid
from typing import Any, Dict, Optional
from backend.agents.companion_runner import execute_companion_turn
from backend.database import get_conn, get_default_model_config
from backend.model_providers.client import generate_completion


def _match_cron_field(expr: str, value: int) -> bool:
    """Match a single 5-field cron component (*, */N, A, A-B, A,B)."""
    expr = expr.strip()
    if expr == "*":
        return True
    for part in expr.split(","):
        part = part.strip()
        if part.startswith("*/"):
            try:
                step = int(part[2:])
                if step > 0 and value % step == 0:
                    return True
            except ValueError:
                continue
        elif "-" in part:
            try:
                lo, hi = map(int, part.split("-", 1))
                if lo <= value <= hi:
                    return True
            except ValueError:
                continue
        else:
            try:
                if int(part) == value:
                    return True
            except ValueError:
                continue
    return False


def cron_matches_now(cron_expr: str, dt: datetime.datetime) -> bool:
    """Check if a 5-field cron expression (min hour dom mon dow) matches dt."""
    parts = cron_expr.strip().split()
    if len(parts) != 5:
        return False
    minute, hour, dom, mon, dow = parts
    # Python weekday(): Mon=0..Sun=6; cron: Sun=0 or 7, Mon=1..Sat=6
    cron_dow = (dt.weekday() + 1) % 7
    return (
        _match_cron_field(minute, dt.minute)
        and _match_cron_field(hour, dt.hour)
        and _match_cron_field(dom, dt.day)
        and _match_cron_field(mon, dt.month)
        and (_match_cron_field(dow, cron_dow) or (cron_dow == 0 and _match_cron_field(dow, 7)))
    )


def compute_next_run_ms(schedule_type: str, schedule_expr: str, from_ms: Optional[int] = None) -> Optional[int]:
    now_ms = from_ms or int(time.time() * 1000)
    dt = datetime.datetime.fromtimestamp(now_ms / 1000)

    if schedule_type == "hourly":
        nxt = (dt.replace(minute=0, second=0, microsecond=0) + datetime.timedelta(hours=1))
        return int(nxt.timestamp() * 1000)
    if schedule_type == "interval":
        try:
            mins = max(1, int(schedule_expr.strip() or "60"))
        except ValueError:
            mins = 60
        return now_ms + mins * 60 * 1000
    if schedule_type == "daily":
        try:
            hh, mm = map(int, (schedule_expr.strip() or "09:00").split(":", 1))
        except ValueError:
            hh, mm = 9, 0
        candidate = dt.replace(hour=hh, minute=mm, second=0, microsecond=0)
        if candidate <= dt:
            candidate += datetime.timedelta(days=1)
        return int(candidate.timestamp() * 1000)
    if schedule_type == "cron":
        probe = dt.replace(second=0, microsecond=0) + datetime.timedelta(minutes=1)
        for _ in range(1440):  # look ahead 24h
            if cron_matches_now(schedule_expr, probe):
                return int(probe.timestamp() * 1000)
            probe += datetime.timedelta(minutes=1)
        return now_ms + 3600 * 1000
    return None


async def execute_routine(routine_id: str, trigger_source: str = "manual", event_payload: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM routines WHERE id = ?", (routine_id,)).fetchone()
        if not row:
            return {"ok": False, "error": "Routine not found"}
        routine = dict(row)

    run_id = str(uuid.uuid4())
    started_at = int(time.time() * 1000)
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO routine_runs (id, routine_id, trigger_source, status, output_text, started_at) VALUES (?, ?, ?, 'running', '', ?)",
            (run_id, routine_id, trigger_source, started_at),
        )

    prompt = routine["action_prompt"]
    if event_payload:
        prompt = f"{prompt}\n\nTrigger Event Payload:\n{json.dumps(event_payload, indent=2)[:2000]}"

    status = "completed"
    output_text = ""
    try:
        agent_row = None
        if routine.get("agent_id"):
            with get_conn() as conn:
                agent_row = conn.execute("SELECT * FROM agents WHERE id = ?", (routine["agent_id"],)).fetchone()
        if agent_row:
            ag = dict(agent_row)
            ag["tools"] = json.loads(ag["tools"]) if ag.get("tools") else []
            ag["permissions"] = json.loads(ag["permissions"]) if ag.get("permissions") else {}
            ag["skills"] = json.loads(ag.get("skills_json") or "[]")
            ag["memory_enabled"] = bool(ag["memory_enabled"])
            output_text = await execute_companion_turn(ag, [], prompt)
        else:
            cfg = get_default_model_config()
            if not cfg:
                raise RuntimeError("No default AI model configured.")
            output_text = await generate_completion(
                cfg,
                [{"role": "user", "content": prompt}],
                system_prompt="You are Project Orbit's background Routine runner. Execute the routine clearly and concisely in Markdown.",
            )
    except Exception as exc:
        status = "failed"
        output_text = str(exc)

    finished_at = int(time.time() * 1000)
    next_run = compute_next_run_ms(routine["schedule_type"], routine["schedule_expr"], finished_at)
    with get_conn() as conn:
        conn.execute(
            "UPDATE routine_runs SET status = ?, output_text = ?, finished_at = ? WHERE id = ?",
            (status, output_text, finished_at, run_id),
        )
        conn.execute(
            "UPDATE routines SET last_run_at = ?, next_run_at = ?, last_status = ?, last_result = ?, updated_at = ? WHERE id = ?",
            (finished_at, next_run, status, output_text[:1000], finished_at, routine_id),
        )

    return {"id": run_id, "routine_id": routine_id, "status": status, "output_text": output_text}


class RoutineScheduler:
    def __init__(self) -> None:
        self._task: Optional[asyncio.Task] = None
        self._stop_event = asyncio.Event()

    def start(self) -> None:
        if self._task is None or self._task.done():
            self._stop_event.clear()
            self._task = asyncio.create_task(self._loop())

    async def stop(self) -> None:
        self._stop_event.set()
        if self._task and not self._task.done():
            self._task.cancel()
            try:
                await self._task
            except asyncio.CancelledError:
                pass

    async def _loop(self) -> None:
        while not self._stop_event.is_set():
            try:
                now_ms = int(time.time() * 1000)
                with get_conn() as conn:
                    due = conn.execute(
                        """
                        SELECT id FROM routines
                        WHERE enabled = 1
                          AND schedule_type IN ('daily', 'hourly', 'interval', 'cron')
                          AND next_run_at IS NOT NULL
                          AND next_run_at <= ?
                        """,
                        (now_ms,),
                    ).fetchall()
                for r in due:
                    asyncio.create_task(execute_routine(r["id"], trigger_source="schedule"))
            except Exception:
                pass
            try:
                await asyncio.wait_for(self._stop_event.wait(), timeout=20.0)
            except asyncio.TimeoutError:
                continue


scheduler = RoutineScheduler()
