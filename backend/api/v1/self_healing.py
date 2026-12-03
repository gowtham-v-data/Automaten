import json
from typing import Any, Dict, Optional
from fastapi import APIRouter
from pydantic import BaseModel
from backend.database import get_conn
from backend.self_healing.engine import diagnose_and_plan_recovery, record_recovery_outcome

router = APIRouter(prefix="/self-healing", tags=["self-healing"])


class DiagnoseRequest(BaseModel):
    task_id: Optional[str] = None
    step_id: Optional[str] = None
    action: Dict[str, Any]
    error_message: str
    page_context: Optional[Dict[str, Any]] = None


class OutcomeRequest(BaseModel):
    attempt_id: str
    success: bool
    message: str


@router.post("/diagnose-and-recover")
async def diagnose_and_recover(req: DiagnoseRequest):
    return await diagnose_and_plan_recovery(
        task_id=req.task_id,
        step_id=req.step_id,
        action=req.action,
        error_message=req.error_message,
        page_context=req.page_context,
    )


@router.post("/record-outcome")
async def record_outcome(req: OutcomeRequest):
    record_recovery_outcome(req.attempt_id, req.success, req.message)
    return {"ok": True}


@router.get("/history")
async def get_healing_history():
    with get_conn() as conn:
        rows = conn.execute(
            """
            SELECT e.id AS error_id, e.task_id, e.failure_category, e.error_message, e.page_url, e.created_at,
                   d.root_cause, d.strategy, d.confidence,
                   r.id AS attempt_id, r.attempt_number, r.recovery_action, r.status AS recovery_status, r.outcome_message
            FROM workflow_errors e
            LEFT JOIN ai_diagnoses d ON d.error_id = e.id
            LEFT JOIN recovery_attempts r ON r.error_id = e.id
            ORDER BY e.created_at DESC
            LIMIT 40
            """
        ).fetchall()
        events = []
        for row in rows:
            item = dict(row)
            if item.get("recovery_action"):
                try:
                    item["recovery_action"] = json.loads(item["recovery_action"])
                except Exception:
                    pass
            events.append(item)
        return {"events": events}
