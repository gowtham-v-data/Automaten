import json
import time
import uuid
from typing import Any, Dict, Optional
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from backend.database import get_conn
from backend.integrations.crypto import encrypt_secret
from backend.integrations.service import execute_integration_action

router = APIRouter(prefix="/integrations", tags=["integrations"])


class ConnectRequest(BaseModel):
    integration_id: str
    account_label: str
    secret: str = ""
    endpoint_url: str = ""
    require_approval_for_write: bool = True


class ExecuteActionRequest(BaseModel):
    action_name: str
    params: Dict[str, Any] = {}
    approved: bool = False


@router.get("")
async def list_integrations():
    with get_conn() as conn:
        rows = conn.execute("SELECT * FROM integrations ORDER BY name ASC").fetchall()
        items = []
        for r in rows:
            d = dict(r)
            d["supported_actions"] = json.loads(d["supported_actions"])
            items.append(d)
        return {"integrations": items}


@router.get("/connections")
async def list_connections():
    with get_conn() as conn:
        rows = conn.execute(
            """
            SELECT c.id, c.integration_id, c.account_label, c.endpoint_url, c.status, c.created_at,
                   i.name AS integration_name, i.category, i.supported_actions,
                   p.allow_read, p.allow_draft, p.require_approval_for_write
            FROM integration_connections c
            JOIN integrations i ON i.id = c.integration_id
            LEFT JOIN integration_permissions p ON p.connection_id = c.id
            ORDER BY c.created_at DESC
            """
        ).fetchall()
        conns = []
        for r in rows:
            d = dict(r)
            d["supported_actions"] = json.loads(d["supported_actions"]) if d.get("supported_actions") else []
            d["allow_read"] = bool(d.get("allow_read", 1))
            d["allow_draft"] = bool(d.get("allow_draft", 1))
            d["require_approval_for_write"] = bool(d.get("require_approval_for_write", 1))
            conns.append(d)
        return {"connections": conns}


@router.post("/connect")
async def connect_integration(req: ConnectRequest):
    if not req.account_label.strip():
        raise HTTPException(status_code=400, detail="Account label is required.")

    with get_conn() as conn:
        exists = conn.execute("SELECT id FROM integrations WHERE id = ?", (req.integration_id,)).fetchone()
        if not exists:
            raise HTTPException(status_code=404, detail="Unknown integration.")

        conn_id = str(uuid.uuid4())
        now = int(time.time() * 1000)
        enc = encrypt_secret(req.secret.strip())
        conn.execute(
            """
            INSERT INTO integration_connections (
                id, integration_id, account_label, encrypted_secret, endpoint_url, status, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, 'connected', ?, ?)
            """,
            (conn_id, req.integration_id, req.account_label.strip(), enc, req.endpoint_url.strip(), now, now),
        )
        conn.execute(
            """
            INSERT INTO integration_permissions (
                id, connection_id, allow_read, allow_draft, require_approval_for_write
            ) VALUES (?, ?, 1, 1, ?)
            """,
            (str(uuid.uuid4()), conn_id, 1 if req.require_approval_for_write else 0),
        )
    return {"id": conn_id, "status": "connected"}


@router.delete("/connections/{connection_id}")
async def disconnect_integration(connection_id: str):
    with get_conn() as conn:
        conn.execute("DELETE FROM integration_connections WHERE id = ?", (connection_id,))
    return {"ok": True}


@router.post("/connections/{connection_id}/execute")
async def run_integration_action(connection_id: str, req: ExecuteActionRequest):
    try:
        return await execute_integration_action(
            connection_id=connection_id,
            action_name=req.action_name,
            params=req.params,
            approved=req.approved,
        )
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.get("/events")
async def list_integration_events():
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM integration_events ORDER BY created_at DESC LIMIT 30"
        ).fetchall()
        events = []
        for r in rows:
            d = dict(r)
            d["details"] = json.loads(d["details"]) if d.get("details") else {}
            events.append(d)
        return {"events": events}
