import asyncio
import json
import time
import uuid
from typing import Any, Dict, Optional
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from backend.database import get_conn
from backend.orchestration.graph import _record_a2a, execute_orchestration_run

router = APIRouter(prefix="/orchestration", tags=["orchestration"])


class CreateRunRequest(BaseModel):
    goal: str
    page_context: Optional[Dict[str, Any]] = None


class DelegateMessageRequest(BaseModel):
    run_id: str
    sender_agent: str
    receiver_agent: str
    message_type: str = "request"
    payload: Dict[str, Any] = {}
    priority: str = "normal"


def _get_run_detail(run_id: str) -> Dict[str, Any]:
    with get_conn() as conn:
        run_row = conn.execute("SELECT * FROM orchestration_runs WHERE id = ?", (run_id,)).fetchone()
        if not run_row:
            raise HTTPException(status_code=404, detail="Orchestration run not found.")

        step_rows = conn.execute(
            "SELECT * FROM orchestration_steps WHERE run_id = ? ORDER BY rowid ASC",
            (run_id,),
        ).fetchall()
        msg_rows = conn.execute(
            "SELECT * FROM a2a_messages WHERE run_id = ? ORDER BY created_at ASC",
            (run_id,),
        ).fetchall()

        run = dict(run_row)
        run["plan"] = json.loads(run["plan_json"]) if run.get("plan_json") else []
        run["steps"] = []
        for s_row in step_rows:
            s = dict(s_row)
            s["depends_on"] = json.loads(s["depends_on"]) if s.get("depends_on") else []
            run["steps"].append(s)
        run["messages"] = []
        for m_row in msg_rows:
            m = dict(m_row)
            m["payload"] = json.loads(m["payload"]) if m.get("payload") else {}
            run["messages"].append(m)
        return run


@router.post("/runs")
async def create_run(req: CreateRunRequest):
    if not req.goal.strip():
        raise HTTPException(status_code=400, detail="Goal cannot be empty.")

    run_id = str(uuid.uuid4())
    now = int(time.time() * 1000)
    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO orchestration_runs (id, goal, status, created_at, updated_at)
            VALUES (?, ?, 'running', ?, ?)
            """,
            (run_id, req.goal.strip(), now, now),
        )

    asyncio.create_task(execute_orchestration_run(run_id, req.goal.strip(), req.page_context))
    return _get_run_detail(run_id)


@router.get("/runs")
async def list_runs():
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT id, goal, status, error, created_at, updated_at FROM orchestration_runs ORDER BY created_at DESC LIMIT 20"
        ).fetchall()
        return {"runs": [dict(r) for r in rows]}


@router.get("/runs/{run_id}")
async def get_run(run_id: str):
    return _get_run_detail(run_id)


@router.post("/runs/{run_id}/cancel")
async def cancel_run(run_id: str):
    _get_run_detail(run_id)
    now = int(time.time() * 1000)
    with get_conn() as conn:
        conn.execute(
            "UPDATE orchestration_runs SET status = 'cancelled', updated_at = ? WHERE id = ?",
            (now, run_id),
        )
    return _get_run_detail(run_id)


@router.post("/delegate")
async def delegate_message(req: DelegateMessageRequest):
    _get_run_detail(req.run_id)
    _record_a2a(
        req.run_id,
        sender=req.sender_agent,
        receiver=req.receiver_agent,
        message_type=req.message_type,
        payload=req.payload,
        priority=req.priority,
    )

    # Spawn background sub-agent execution when delegating a task
    instruction = req.payload.get("task") or req.payload.get("instruction") or req.payload.get("message")
    if instruction:
        step_id = str(uuid.uuid4())
        now = int(time.time() * 1000)
        with get_conn() as conn:
            conn.execute(
                """
                INSERT INTO orchestration_steps (id, run_id, agent_role, instruction, status, started_at)
                VALUES (?, ?, ?, ?, 'running', ?)
                """,
                (step_id, req.run_id, req.receiver_agent, str(instruction), now),
            )

        async def _run_subagent():
            from backend.database import get_default_model_config
            from backend.model_providers.client import generate_completion
            cfg = get_default_model_config()
            status = "completed"
            output = ""
            try:
                if not cfg:
                    raise RuntimeError("No default AI model configured.")
                output = await generate_completion(
                    cfg,
                    [{"role": "user", "content": str(instruction)}],
                    system_prompt=f"You are spawned sub-agent `{req.receiver_agent}` executing a delegated subtask.",
                )
            except Exception as exc:
                status = "failed"
                output = str(exc)
            fin = int(time.time() * 1000)
            with get_conn() as conn:
                conn.execute(
                    "UPDATE orchestration_steps SET status = ?, output_text = ?, completed_at = ? WHERE id = ?",
                    (status, output, fin, step_id),
                )
            _record_a2a(
                req.run_id,
                sender=req.receiver_agent,
                receiver=req.sender_agent,
                message_type="result",
                payload={"step_id": step_id, "status": status, "output": output[:1500]},
                priority=req.priority,
            )

        asyncio.create_task(_run_subagent())
        return {"ok": True, "spawned_step_id": step_id}

    return {"ok": True}
