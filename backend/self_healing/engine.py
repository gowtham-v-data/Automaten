import json
import re
import time
import uuid
from typing import Any, Dict, Optional
from backend.agents.assistant import _extract_json_object, _format_page_context
from backend.database import get_conn, get_default_model_config
from backend.model_providers.client import generate_completion

MAX_RECOVERIES_PER_TASK = 3

FAILURE_CATEGORIES = {
    "element_not_found",
    "navigation_timeout",
    "network_error",
    "authentication_failure",
    "api_failure",
    "invalid_data",
    "unexpected_page_layout",
    "model_provider_error",
}


def classify_failure(error_message: str, action: Dict[str, Any]) -> str:
    msg = (error_message or "").lower()
    if any(k in msg for k in ("element not found", "input not found", "no such element", "selector")):
        return "element_not_found"
    if any(k in msg for k in ("timeout", "timed out")):
        return "navigation_timeout"
    if any(k in msg for k in ("err_name_not_resolved", "err_connection", "network", "econnrefused")):
        return "network_error"
    if any(k in msg for k in ("401", "403", "unauthorized", "authentication", "login required", "captcha")):
        return "authentication_failure"
    if any(k in msg for k in ("429", "model", "provider", "rate limit")):
        return "model_provider_error"
    if any(k in msg for k in ("500", "502", "503", "api error")):
        return "api_failure"
    if any(k in msg for k in ("invalid", "missing url", "missing selector")):
        return "invalid_data"
    if action.get("type") in ("click", "type"):
        return "unexpected_page_layout"
    return "api_failure"


def _log_audit(event_type: str, actor: str, target_id: Optional[str], details: Dict[str, Any]) -> None:
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO audit_logs (id, event_type, actor, target_id, details, created_at) VALUES (?, ?, ?, ?, ?, ?)",
            (str(uuid.uuid4()), event_type, actor, target_id, json.dumps(details), int(time.time() * 1000)),
        )


async def diagnose_and_plan_recovery(
    task_id: Optional[str],
    step_id: Optional[str],
    action: Dict[str, Any],
    error_message: str,
    page_context: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    now = int(time.time() * 1000)
    category = classify_failure(error_message, action)
    error_id = str(uuid.uuid4())
    page_url = (page_context or {}).get("url")

    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO workflow_errors (
                id, task_id, step_id, failure_category, error_message, action_payload, page_url, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (error_id, task_id, step_id, category, error_message, json.dumps(action), page_url, now),
        )

        used_budget = 0
        if task_id:
            used_budget = conn.execute(
                "SELECT COUNT(*) FROM recovery_attempts WHERE task_id = ?",
                (task_id,),
            ).fetchone()[0]

    _log_audit("workflow_error_detected", "self_healing", error_id, {"category": category, "task_id": task_id})

    # Never bypass authentication / CAPTCHA / security controls
    if category == "authentication_failure":
        diagnosis_id = str(uuid.uuid4())
        root_cause = "Authentication or security gate detected; automatic bypass is prohibited."
        with get_conn() as conn:
            conn.execute(
                "INSERT INTO ai_diagnoses (id, error_id, root_cause, strategy, confidence, created_at) VALUES (?, ?, ?, ?, ?, ?)",
                (diagnosis_id, error_id, root_cause, "escalate_to_user", 1.0, now),
            )
        return {
            "error_id": error_id,
            "failure_category": category,
            "recoverable": False,
            "budget_exhausted": False,
            "root_cause": root_cause,
            "recovery_action": None,
        }

    # Enforce recovery budget
    if used_budget >= MAX_RECOVERIES_PER_TASK:
        diagnosis_id = str(uuid.uuid4())
        root_cause = f"Recovery budget exhausted ({used_budget}/{MAX_RECOVERIES_PER_TASK} attempts used)."
        with get_conn() as conn:
            conn.execute(
                "INSERT INTO ai_diagnoses (id, error_id, root_cause, strategy, confidence, created_at) VALUES (?, ?, ?, ?, ?, ?)",
                (diagnosis_id, error_id, root_cause, "abort_budget_exhausted", 1.0, now),
            )
        return {
            "error_id": error_id,
            "failure_category": category,
            "recoverable": False,
            "budget_exhausted": True,
            "root_cause": root_cause,
            "recovery_action": None,
        }

    # Ask LLM for diagnosis + safe alternative action (with deterministic fallback)
    config = get_default_model_config()
    root_cause = f"Action '{action.get('type')}' failed with {category}: {error_message}"
    strategy = "fallback_scroll_or_wait"
    confidence = 0.65
    recovery_action: Optional[Dict[str, Any]] = None

    if config:
        try:
            ctx_block = _format_page_context(page_context, max_chars=4500)
            prompt = (
                f"Failed Action: {json.dumps(action)}\n"
                f"Failure Category: {category}\n"
                f"Error Message: {error_message}\n\n"
                f"Current Browser State:\n{ctx_block}\n\n"
                "Diagnose the failure and propose ONE safe recovery browser action.\n"
                "Return ONLY JSON:\n"
                '{"root_cause": "...", "strategy": "...", "confidence": 0.85, "recoverable": true, '
                '"recovery_action": {"type": "click" | "type" | "scroll" | "wait" | "navigate", '
                '"elementIndex": 0, "selector": "...", "direction": "down", "ms": 1500, "reason": "..."}}'
            )
            raw = await generate_completion(
                config,
                [{"role": "user", "content": prompt}],
                system_prompt=(
                    "You are Project Orbit's Self-Healing Automation Engine. "
                    "Never bypass logins, CAPTCHAs, or permissions. Return only valid JSON."
                ),
                json_mode=True,
            )
            parsed = _extract_json_object(raw)
            if parsed.get("root_cause"):
                root_cause = str(parsed["root_cause"])
            if parsed.get("strategy"):
                strategy = str(parsed["strategy"])
            if isinstance(parsed.get("confidence"), (int, float)):
                confidence = float(parsed["confidence"])
            if parsed.get("recoverable", True) and isinstance(parsed.get("recovery_action"), dict):
                recovery_action = parsed["recovery_action"]
        except Exception:
            pass

    # Deterministic fallback if LLM didn't return a concrete action
    if not recovery_action:
        if category in ("element_not_found", "unexpected_page_layout"):
            recovery_action = {"type": "scroll", "direction": "down", "reason": "Scroll to reveal target element"}
        elif category in ("navigation_timeout", "network_error"):
            recovery_action = {"type": "wait", "ms": 2000, "reason": "Wait for page/network to settle"}
        else:
            recovery_action = {"type": "wait", "ms": 1200, "reason": "Brief pause before retry"}

    attempt_id = str(uuid.uuid4())
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO ai_diagnoses (id, error_id, root_cause, strategy, confidence, created_at) VALUES (?, ?, ?, ?, ?, ?)",
            (str(uuid.uuid4()), error_id, root_cause, strategy, confidence, now),
        )
        conn.execute(
            """
            INSERT INTO recovery_attempts (
                id, error_id, task_id, attempt_number, recovery_action, status, created_at
            ) VALUES (?, ?, ?, ?, ?, 'pending', ?)
            """,
            (attempt_id, error_id, task_id, used_budget + 1, json.dumps(recovery_action), now),
        )

    _log_audit(
        "recovery_planned",
        "self_healing",
        attempt_id,
        {"error_id": error_id, "category": category, "attempt_number": used_budget + 1},
    )

    return {
        "error_id": error_id,
        "attempt_id": attempt_id,
        "attempt_number": used_budget + 1,
        "max_budget": MAX_RECOVERIES_PER_TASK,
        "failure_category": category,
        "recoverable": True,
        "budget_exhausted": False,
        "root_cause": root_cause,
        "strategy": strategy,
        "recovery_action": recovery_action,
    }


def record_recovery_outcome(attempt_id: str, success: bool, message: str) -> None:
    status = "succeeded" if success else "failed"
    with get_conn() as conn:
        conn.execute(
            "UPDATE recovery_attempts SET status = ?, outcome_message = ? WHERE id = ?",
            (status, message, attempt_id),
        )
    _log_audit("recovery_outcome", "self_healing", attempt_id, {"status": status, "message": message})
