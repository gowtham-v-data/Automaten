import json
import time
import uuid
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from backend.agents.assistant import plan_next_action
from backend.database import get_conn
from backend.model_providers.client import ModelProviderError

router = APIRouter(prefix="/tasks", tags=["tasks"])


class CreateTaskRequest(BaseModel):
    instruction: str
    max_steps: int = 15


class StepRequest(BaseModel):
    page_context: Optional[Dict[str, Any]] = None


class ActionResultRequest(BaseModel):
    step_id: str
    success: bool
    message: str


def _get_task_with_steps(task_id: str) -> Dict[str, Any]:
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM tasks WHERE id = ?", (task_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Task not found.")
        steps = conn.execute(
            "SELECT * FROM task_steps WHERE task_id = ? ORDER BY step_number ASC",
            (task_id,),
        ).fetchall()
        task = dict(row)
        task["steps"] = [
            {
                **dict(s),
                "action_payload": json.loads(s["action_payload"]),
                "requires_approval": bool(s["requires_approval"]),
            }
            for s in steps
        ]
        return task


@router.post("")
async def create_task(req: CreateTaskRequest):
    if not req.instruction.strip():
        raise HTTPException(status_code=400, detail="Instruction cannot be empty.")

    task_id = str(uuid.uuid4())
    now = int(time.time() * 1000)
    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO tasks (id, instruction, status, max_steps, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (task_id, req.instruction.strip(), "running", req.max_steps, now, now),
        )
    return _get_task_with_steps(task_id)


@router.get("")
async def list_tasks():
    with get_conn() as conn:
        rows = conn.execute("SELECT * FROM tasks ORDER BY created_at DESC LIMIT 30").fetchall()
        return {"tasks": [dict(r) for r in rows]}


@router.get("/{task_id}")
async def get_task(task_id: str):
    return _get_task_with_steps(task_id)


@router.post("/{task_id}/step")
async def plan_step(task_id: str, req: StepRequest):
    task = _get_task_with_steps(task_id)
    if task["status"] in ("cancelled", "completed", "failed"):
        return {"task": task, "action": None}
    if task["status"] == "paused":
        return {"task": task, "action": None}

    steps: List[Dict[str, Any]] = task["steps"]
    if len(steps) >= task["max_steps"]:
        now = int(time.time() * 1000)
        with get_conn() as conn:
            conn.execute(
                "UPDATE tasks SET status = ?, summary = ?, updated_at = ? WHERE id = ?",
                ("completed", "Reached maximum step limit.", now, task_id),
            )
        return {"task": _get_task_with_steps(task_id), "action": None}

    try:
        action = await plan_next_action(task["instruction"], steps, req.page_context)
    except ModelProviderError as exc:
        now = int(time.time() * 1000)
        with get_conn() as conn:
            conn.execute(
                "UPDATE tasks SET status = ?, error = ?, updated_at = ? WHERE id = ?",
                ("failed", str(exc), now, task_id),
            )
        raise HTTPException(status_code=503, detail=str(exc)) from exc

    step_id = str(uuid.uuid4())
    step_num = len(steps) + 1
    now = int(time.time() * 1000)
    action_type = action.get("type", "done")
    requires_approval = bool(action.get("requiresApproval", False))

    step_status = "awaiting_approval" if requires_approval else ("completed" if action_type == "done" else "pending")

    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO task_steps (
                id, task_id, step_number, action_type, action_payload,
                reason, status, requires_approval, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                step_id,
                task_id,
                step_num,
                action_type,
                json.dumps(action),
                action.get("reason", ""),
                step_status,
                1 if requires_approval else 0,
                now,
            ),
        )
        if action_type == "done":
            conn.execute(
                "UPDATE tasks SET status = ?, summary = ?, updated_at = ? WHERE id = ?",
                ("completed", action.get("summary", "Task completed."), now, task_id),
            )
        elif requires_approval:
            conn.execute(
                "UPDATE tasks SET status = ?, updated_at = ? WHERE id = ?",
                ("awaiting_approval", now, task_id),
            )
        else:
            conn.execute(
                "UPDATE tasks SET updated_at = ? WHERE id = ?",
                (now, task_id),
            )

    return {
        "task": _get_task_with_steps(task_id),
        "step_id": step_id,
        "action": action,
    }


@router.post("/{task_id}/action-result")
async def record_action_result(task_id: str, req: ActionResultRequest):
    now = int(time.time() * 1000)
    status = "completed" if req.success else "failed"
    with get_conn() as conn:
        conn.execute(
            "UPDATE task_steps SET status = ?, result_message = ? WHERE id = ? AND task_id = ?",
            (status, req.message, req.step_id, task_id),
        )
        conn.execute("UPDATE tasks SET status = ?, updated_at = ? WHERE id = ?", ("running", now, task_id))
    return _get_task_with_steps(task_id)


@router.post("/{task_id}/pause")
async def pause_task(task_id: str):
    now = int(time.time() * 1000)
    with get_conn() as conn:
        conn.execute("UPDATE tasks SET status = ?, updated_at = ? WHERE id = ?", ("paused", now, task_id))
    return _get_task_with_steps(task_id)


@router.post("/{task_id}/resume")
async def resume_task(task_id: str):
    now = int(time.time() * 1000)
    with get_conn() as conn:
        conn.execute("UPDATE tasks SET status = ?, updated_at = ? WHERE id = ?", ("running", now, task_id))
    return _get_task_with_steps(task_id)


@router.post("/{task_id}/cancel")
async def cancel_task(task_id: str):
    now = int(time.time() * 1000)
    with get_conn() as conn:
        conn.execute("UPDATE tasks SET status = ?, updated_at = ? WHERE id = ?", ("cancelled", now, task_id))
    return _get_task_with_steps(task_id)
