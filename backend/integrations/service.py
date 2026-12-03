import json
import time
import uuid
from typing import Any, Dict
import httpx
from backend.database import get_conn, get_default_model_config
from backend.integrations.crypto import decrypt_secret
from backend.model_providers.client import generate_completion

WRITE_ACTIONS = {"send_email", "create_event", "post_message", "trigger_webhook"}


def _log_event(connection_id: str, action_name: str, status: str, details: Dict[str, Any]) -> None:
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO integration_events (id, connection_id, action_name, status, details, created_at) VALUES (?, ?, ?, ?, ?, ?)",
            (str(uuid.uuid4()), connection_id, action_name, status, json.dumps(details), int(time.time() * 1000)),
        )


async def execute_integration_action(
    connection_id: str,
    action_name: str,
    params: Dict[str, Any],
    approved: bool = False,
) -> Dict[str, Any]:
    with get_conn() as conn:
        conn_row = conn.execute(
            "SELECT * FROM integration_connections WHERE id = ?",
            (connection_id,),
        ).fetchone()
        if not conn_row:
            raise ValueError("Integration connection not found.")
        perm_row = conn.execute(
            "SELECT * FROM integration_permissions WHERE connection_id = ?",
            (connection_id,),
        ).fetchone()

    c = dict(conn_row)
    perms = dict(perm_row) if perm_row else {"allow_read": 1, "allow_draft": 1, "require_approval_for_write": 1}

    # Permission enforcement
    if action_name in WRITE_ACTIONS and perms.get("require_approval_for_write", 1) and not approved:
        _log_event(connection_id, action_name, "awaiting_approval", {"params": params})
        return {
            "status": "awaiting_approval",
            "requires_approval": True,
            "action_name": action_name,
            "message": f"Explicit user authorization is required before running '{action_name}'.",
        }

    secret = decrypt_secret(c["encrypted_secret"])
    integration_id = c["integration_id"]
    endpoint_url = (c.get("endpoint_url") or "").strip()

    try:
        result = await _dispatch_action(integration_id, action_name, secret, endpoint_url, params)
        _log_event(connection_id, action_name, "succeeded", {"summary": str(result.get("summary", ""))[:200]})
        return {"status": "succeeded", "requires_approval": False, "result": result}
    except Exception as exc:
        _log_event(connection_id, action_name, "failed", {"error": str(exc)})
        raise


async def _dispatch_action(
    integration_id: str,
    action_name: str,
    secret: str,
    endpoint_url: str,
    params: Dict[str, Any],
) -> Dict[str, Any]:
    headers = {"Authorization": f"Bearer {secret}"} if secret else {}

    async with httpx.AsyncClient(timeout=20.0) as client:
        if integration_id == "gmail":
            if action_name == "list_emails":
                q = params.get("query", "")
                resp = await client.get(
                    "https://gmail.googleapis.com/gmail/v1/users/me/messages",
                    headers=headers,
                    params={"maxResults": 10, "q": q},
                )
                if resp.status_code >= 400:
                    raise RuntimeError(f"Gmail API {resp.status_code}: {resp.text[:200]}")
                return resp.json()
            if action_name == "draft_reply":
                cfg = get_default_model_config()
                if not cfg:
                    raise RuntimeError("No default AI model configured to draft reply.")
                draft = await generate_completion(
                    cfg,
                    [{"role": "user", "content": f"Draft a concise, professional email reply:\n{params.get('context', '')}"}],
                )
                return {"draft": draft}
            if action_name == "send_email":
                raw_msg = params.get("raw_base64", "")
                resp = await client.post(
                    "https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
                    headers=headers,
                    json={"raw": raw_msg},
                )
                if resp.status_code >= 400:
                    raise RuntimeError(f"Gmail Send {resp.status_code}: {resp.text[:200]}")
                return resp.json()

        if integration_id == "google_calendar":
            if action_name == "list_events":
                resp = await client.get(
                    "https://www.googleapis.com/calendar/v3/calendars/primary/events",
                    headers=headers,
                    params={"maxResults": 10, "singleEvents": "true", "orderBy": "startTime"},
                )
                if resp.status_code >= 400:
                    raise RuntimeError(f"Calendar API {resp.status_code}: {resp.text[:200]}")
                return resp.json()
            if action_name == "suggest_times":
                cfg = get_default_model_config()
                if not cfg:
                    raise RuntimeError("No default AI model configured.")
                suggestion = await generate_completion(
                    cfg,
                    [{"role": "user", "content": f"Suggest 3 meeting slots based on:\n{params.get('availability_notes', '')}"}],
                )
                return {"suggestions": suggestion}
            if action_name == "create_event":
                resp = await client.post(
                    "https://www.googleapis.com/calendar/v3/calendars/primary/events",
                    headers=headers,
                    json=params.get("event", {}),
                )
                if resp.status_code >= 400:
                    raise RuntimeError(f"Calendar Create {resp.status_code}: {resp.text[:200]}")
                return resp.json()

        if integration_id == "google_drive" and action_name == "list_files":
            resp = await client.get(
                "https://www.googleapis.com/drive/v3/files",
                headers=headers,
                params={"pageSize": 10, "fields": "files(id,name,mimeType)"},
            )
            if resp.status_code >= 400:
                raise RuntimeError(f"Drive API {resp.status_code}: {resp.text[:200]}")
            return resp.json()

        if integration_id == "google_sheets" and action_name == "read_sheet":
            sheet_id = params.get("spreadsheet_id", "")
            range_str = params.get("range", "Sheet1!A1:Z20")
            resp = await client.get(
                f"https://sheets.googleapis.com/v4/spreadsheets/{sheet_id}/values/{range_str}",
                headers=headers,
            )
            if resp.status_code >= 400:
                raise RuntimeError(f"Sheets API {resp.status_code}: {resp.text[:200]}")
            return resp.json()

        if integration_id == "slack":
            if action_name == "list_channels":
                resp = await client.get(
                    "https://slack.com/api/conversations.list",
                    headers=headers,
                    params={"limit": 20},
                )
                return resp.json()
            if action_name == "post_message":
                resp = await client.post(
                    "https://slack.com/api/chat.postMessage",
                    headers=headers,
                    json={"channel": params.get("channel", ""), "text": params.get("text", "")},
                )
                return resp.json()

        if integration_id == "n8n" and action_name == "trigger_webhook":
            target = endpoint_url or params.get("webhook_url", "")
            if not target:
                raise RuntimeError("n8n webhook URL is not configured.")
            resp = await client.post(target, json=params.get("payload", {}))
            if resp.status_code >= 400:
                raise RuntimeError(f"n8n Webhook {resp.status_code}: {resp.text[:200]}")
            return {"status_code": resp.status_code, "body": resp.text[:1000]}

    raise RuntimeError(f"Unsupported action '{action_name}' for '{integration_id}'.")
