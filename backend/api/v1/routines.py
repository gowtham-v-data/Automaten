import asyncio
import json
import time
import uuid
from typing import Any, Dict, Optional
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from backend.database import get_conn
from backend.routines.scheduler import compute_next_run_ms, execute_routine

router = APIRouter(prefix="/routines", tags=["routines"])


class RoutineCreateRequest(BaseModel):
    name: str
    description: str = ""
    agent_id: Optional[str] = None
    schedule_type: str = "daily"  # daily | hourly | interval | cron | app_event | email_trigger
    schedule_expr: str = "09:00"
    trigger_config: Dict[str, Any] = {}
    action_prompt: str
    enabled: bool = True


class RoutineUpdateRequest(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    agent_id: Optional[str] = None
    schedule_type: Optional[str] = None
    schedule_expr: Optional[str] = None
    trigger_config: Optional[Dict[str, Any]] = None
    action_prompt: Optional[str] = None
    enabled: Optional[bool] = None


class TriggerEventRequest(BaseModel):
    event_name: str
    payload: Dict[str, Any] = {}


class EmailTriggerRequest(BaseModel):
    sender: str = ""
    subject: str = ""
    body: str = ""


def _row_to_routine(row: Any) -> Dict[str, Any]:
    d = dict(row)
    d["trigger_config"] = json.loads(d.pop("trigger_config_json", "{}") or "{}")
    d["enabled"] = bool(d["enabled"])
    return d


@router.get("")
async def list_routines():
    with get_conn() as conn:
        rows = conn.execute("SELECT * FROM routines ORDER BY created_at DESC").fetchall()
    return {"routines": [_row_to_routine(r) for r in rows]}


@router.post("")
async def create_routine(req: RoutineCreateRequest):
    if not req.name.strip() or not req.action_prompt.strip():
        raise HTTPException(status_code=400, detail="Routine name and action prompt are required.")
    rid = str(uuid.uuid4())
    now = int(time.time() * 1000)
    next_run = compute_next_run_ms(req.schedule_type, req.schedule_expr, now) if req.enabled else None
    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO routines (
                id, name, description, agent_id, schedule_type, schedule_expr,
                trigger_config_json, action_prompt, enabled, next_run_at, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                rid,
                req.name.strip(),
                req.description.strip(),
                req.agent_id,
                req.schedule_type,
                req.schedule_expr,
                json.dumps(req.trigger_config),
                req.action_prompt.strip(),
                1 if req.enabled else 0,
                next_run,
                now,
                now,
            ),
        )
        row = conn.execute("SELECT * FROM routines WHERE id = ?", (rid,)).fetchone()
    return _row_to_routine(row)


@router.patch("/{routine_id}")
async def update_routine(routine_id: str, req: RoutineUpdateRequest):
    with get_conn() as conn:
        existing = conn.execute("SELECT * FROM routines WHERE id = ?", (routine_id,)).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="Routine not found.")
        cur = dict(existing)

    updates = req.model_dump(exclude_unset=True)
    fields = []
    values = []
    for k, v in updates.items():
        if k == "trigger_config":
            fields.append("trigger_config_json = ?")
            values.append(json.dumps(v))
        elif k == "enabled":
            fields.append("enabled = ?")
            values.append(1 if v else 0)
        else:
            fields.append(f"{k} = ?")
            values.append(v)

    stype = updates.get("schedule_type", cur["schedule_type"])
    sexpr = updates.get("schedule_expr", cur["schedule_expr"])
    senabled = updates.get("enabled", bool(cur["enabled"]))
    next_run = compute_next_run_ms(stype, sexpr) if senabled else None
    fields.append("next_run_at = ?")
    values.append(next_run)
    fields.append("updated_at = ?")
    values.append(int(time.time() * 1000))
    values.append(routine_id)

    with get_conn() as conn:
        conn.execute(f"UPDATE routines SET {', '.join(fields)} WHERE id = ?", values)
        row = conn.execute("SELECT * FROM routines WHERE id = ?", (routine_id,)).fetchone()
    return _row_to_routine(row)


@router.delete("/{routine_id}")
async def delete_routine(routine_id: str):
    with get_conn() as conn:
        conn.execute("DELETE FROM routines WHERE id = ?", (routine_id,))
    return {"ok": True}


@router.post("/{routine_id}/run")
async def run_routine_now(routine_id: str, background: bool = False):
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM routines WHERE id = ?", (routine_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Routine not found.")
    if background:
        asyncio.create_task(execute_routine(routine_id, trigger_source="background"))
        return {"ok": True, "queued": True, "routine_id": routine_id}
    res = await execute_routine(routine_id, trigger_source="manual")
    return res


@router.get("/{routine_id}/runs")
async def list_routine_runs(routine_id: str):
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM routine_runs WHERE routine_id = ? ORDER BY started_at DESC LIMIT 25",
            (routine_id,),
        ).fetchall()
    return {"runs": [dict(r) for r in rows]}


@router.post("/events")
async def emit_app_event(req: TriggerEventRequest):
    """Trigger any enabled app_event routines matching event_name."""
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM routines WHERE enabled = 1 AND schedule_type = 'app_event'"
        ).fetchall()
    triggered = []
    for r in rows:
        cfg = json.loads(r["trigger_config_json"] or "{}")
        target = cfg.get("event_name") or r["schedule_expr"]
        if target == req.event_name or target == "*":
            asyncio.create_task(execute_routine(r["id"], trigger_source=f"event:{req.event_name}", event_payload=req.payload))
            triggered.append(r["id"])
    return {"ok": True, "triggered_routines": triggered}


@router.post("/email-trigger")
async def emit_email_trigger(req: EmailTriggerRequest):
    """Trigger any enabled email_trigger routines matching sender/subject filter."""
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM routines WHERE enabled = 1 AND schedule_type = 'email_trigger'"
        ).fetchall()
    triggered = []
    for r in rows:
        cfg = json.loads(r["trigger_config_json"] or "{}")
        needle = (cfg.get("filter") or r["schedule_expr"] or "").lower().strip()
        haystack = f"{req.sender} {req.subject} {req.body}".lower()
        if not needle or needle in haystack:
            asyncio.create_task(
                execute_routine(
                    r["id"],
                    trigger_source="email_trigger",
                    event_payload={"sender": req.sender, "subject": req.subject, "body": req.body},
                )
            )
            triggered.append(r["id"])
    return {"ok": True, "triggered_routines": triggered}
