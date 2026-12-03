import json
import time
import uuid
from typing import Dict
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from backend.database import get_conn

router = APIRouter(prefix="/workspaces", tags=["collaboration"])

VALID_ROLES = {"Owner", "Administrator", "Member", "Viewer"}


class CreateWorkspaceRequest(BaseModel):
    name: str
    description: str = ""
    owner_name: str = "Owner"


class InviteMemberRequest(BaseModel):
    member_email: str
    role: str = "Member"
    actor_role: str = "Owner"


class ShareResourceRequest(BaseModel):
    resource_type: str  # companion | knowledge_base
    resource_id: str
    resource_name: str
    shared_by: str = "Owner"
    actor_role: str = "Owner"


def _log_ws_activity(workspace_id: str, actor: str, action: str, details: Dict) -> None:
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO workspace_activity (id, workspace_id, actor, action, details, created_at) VALUES (?, ?, ?, ?, ?, ?)",
            (str(uuid.uuid4()), workspace_id, actor, action, json.dumps(details), int(time.time() * 1000)),
        )


@router.get("")
async def list_workspaces():
    with get_conn() as conn:
        rows = conn.execute("SELECT * FROM workspaces ORDER BY created_at ASC").fetchall()
        return {"workspaces": [dict(r) for r in rows]}


@router.post("")
async def create_workspace(req: CreateWorkspaceRequest):
    if not req.name.strip():
        raise HTTPException(status_code=400, detail="Workspace name is required.")
    ws_id = str(uuid.uuid4())
    now = int(time.time() * 1000)
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO workspaces (id, name, description, owner_name, created_at) VALUES (?, ?, ?, ?, ?)",
            (ws_id, req.name.strip(), req.description.strip(), req.owner_name.strip() or "Owner", now),
        )
        conn.execute(
            "INSERT INTO workspace_members (id, workspace_id, member_email, role, created_at) VALUES (?, ?, ?, 'Owner', ?)",
            (str(uuid.uuid4()), ws_id, "owner@orbit.local", now),
        )
    _log_ws_activity(ws_id, req.owner_name, "workspace_created", {"name": req.name.strip()})
    return {"id": ws_id, "name": req.name.strip()}


@router.get("/{workspace_id}")
async def get_workspace_detail(workspace_id: str):
    with get_conn() as conn:
        ws = conn.execute("SELECT * FROM workspaces WHERE id = ?", (workspace_id,)).fetchone()
        if not ws:
            raise HTTPException(status_code=404, detail="Workspace not found.")
        members = conn.execute(
            "SELECT * FROM workspace_members WHERE workspace_id = ? ORDER BY created_at ASC",
            (workspace_id,),
        ).fetchall()
        resources = conn.execute(
            "SELECT * FROM shared_resources WHERE workspace_id = ? ORDER BY created_at DESC",
            (workspace_id,),
        ).fetchall()
        activity = conn.execute(
            "SELECT * FROM workspace_activity WHERE workspace_id = ? ORDER BY created_at DESC LIMIT 25",
            (workspace_id,),
        ).fetchall()
        return {
            **dict(ws),
            "members": [dict(m) for m in members],
            "shared_resources": [dict(r) for r in resources],
            "activity": [{**dict(a), "details": json.loads(a["details"])} for a in activity],
        }


@router.post("/{workspace_id}/members")
async def invite_member(workspace_id: str, req: InviteMemberRequest):
    if req.actor_role not in ("Owner", "Administrator"):
        raise HTTPException(status_code=403, detail="Only Owner or Administrator can invite members.")
    if req.role not in VALID_ROLES:
        raise HTTPException(status_code=400, detail=f"Role must be one of: {', '.join(sorted(VALID_ROLES))}")
    if not req.member_email.strip():
        raise HTTPException(status_code=400, detail="Member email is required.")

    with get_conn() as conn:
        ws = conn.execute("SELECT id FROM workspaces WHERE id = ?", (workspace_id,)).fetchone()
        if not ws:
            raise HTTPException(status_code=404, detail="Workspace not found.")
        mem_id = str(uuid.uuid4())
        conn.execute(
            "INSERT INTO workspace_members (id, workspace_id, member_email, role, created_at) VALUES (?, ?, ?, ?, ?)",
            (mem_id, workspace_id, req.member_email.strip(), req.role, int(time.time() * 1000)),
        )
    _log_ws_activity(workspace_id, req.actor_role, "member_invited", {"email": req.member_email.strip(), "role": req.role})
    return {"id": mem_id, "ok": True}


@router.post("/{workspace_id}/share")
async def share_resource(workspace_id: str, req: ShareResourceRequest):
    if req.actor_role == "Viewer":
        raise HTTPException(status_code=403, detail="Viewers cannot share resources in a workspace.")
    with get_conn() as conn:
        ws = conn.execute("SELECT id FROM workspaces WHERE id = ?", (workspace_id,)).fetchone()
        if not ws:
            raise HTTPException(status_code=404, detail="Workspace not found.")
        res_id = str(uuid.uuid4())
        conn.execute(
            """
            INSERT INTO shared_resources (id, workspace_id, resource_type, resource_id, resource_name, shared_by, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (res_id, workspace_id, req.resource_type, req.resource_id, req.resource_name, req.shared_by, int(time.time() * 1000)),
        )
    _log_ws_activity(
        workspace_id,
        req.shared_by,
        "resource_shared",
        {"type": req.resource_type, "name": req.resource_name},
    )
    return {"id": res_id, "ok": True}


@router.get("/{workspace_id}/activity")
async def get_workspace_activity(workspace_id: str):
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM workspace_activity WHERE workspace_id = ? ORDER BY created_at DESC LIMIT 30",
            (workspace_id,),
        ).fetchall()
        return {"activity": [{**dict(a), "details": json.loads(a["details"])} for a in rows]}
