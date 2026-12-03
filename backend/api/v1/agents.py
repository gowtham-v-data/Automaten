import json
import time
import uuid
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from backend.agents.companion_runner import execute_companion_turn
from backend.database import get_conn
from backend.model_providers.client import ModelProviderError

router = APIRouter(prefix="/agents", tags=["agents"])


class AgentCreateRequest(BaseModel):
    name: str
    description: str = ""
    avatar: str = "🤖"
    system_instructions: str = ""
    personality: str = "helpful and concise"
    model_config_id: Optional[str] = None
    tools: List[str] = ["browser_read", "page_summarize", "memory_read", "memory_write"]
    permissions: Dict[str, Any] = {"can_navigate": False, "require_approval": True}
    memory_enabled: bool = True
    max_steps: int = 10
    role: str = "Assistant"
    theme_color: str = "#6366f1"
    skills: List[str] = []


class AgentUpdateRequest(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    avatar: Optional[str] = None
    system_instructions: Optional[str] = None
    personality: Optional[str] = None
    model_config_id: Optional[str] = None
    tools: Optional[List[str]] = None
    permissions: Optional[Dict[str, Any]] = None
    memory_enabled: Optional[bool] = None
    max_steps: Optional[int] = None
    is_archived: Optional[bool] = None
    role: Optional[str] = None
    theme_color: Optional[str] = None
    skills: Optional[List[str]] = None


class CompanionFileCreateRequest(BaseModel):
    filename: str
    content_text: str
    mime_type: str = "text/plain"


class ExecuteAgentRequest(BaseModel):
    message: str
    conversation_id: Optional[str] = None
    page_context: Optional[Dict[str, Any]] = None


class MemoryUpsertRequest(BaseModel):
    memory_key: str
    memory_value: str


def _row_to_agent(row: Any) -> Dict[str, Any]:
    d = dict(row)
    d["tools"] = json.loads(d["tools"]) if d.get("tools") else []
    d["permissions"] = json.loads(d["permissions"]) if d.get("permissions") else {}
    d["skills"] = json.loads(d.pop("skills_json", "[]") or "[]")
    d["role"] = d.get("role") or "Assistant"
    d["theme_color"] = d.get("theme_color") or "#6366f1"
    d["memory_enabled"] = bool(d["memory_enabled"])
    d["is_archived"] = bool(d["is_archived"])
    return d


def _get_agent_or_404(agent_id: str) -> Dict[str, Any]:
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM agents WHERE id = ?", (agent_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Companion not found.")
        return _row_to_agent(row)


@router.get("")
async def list_agents(include_archived: bool = False):
    with get_conn() as conn:
        if include_archived:
            rows = conn.execute("SELECT * FROM agents ORDER BY is_archived ASC, created_at ASC").fetchall()
        else:
            rows = conn.execute("SELECT * FROM agents WHERE is_archived = 0 ORDER BY created_at ASC").fetchall()
        return {"agents": [_row_to_agent(r) for r in rows]}


@router.post("")
async def create_agent(req: AgentCreateRequest):
    if not req.name.strip():
        raise HTTPException(status_code=400, detail="Companion name is required.")
    agent_id = str(uuid.uuid4())
    now = int(time.time() * 1000)
    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO agents (
                id, name, description, avatar, system_instructions, personality,
                model_config_id, tools, permissions, memory_enabled, max_steps,
                role, theme_color, skills_json,
                is_archived, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)
            """,
            (
                agent_id,
                req.name.strip(),
                req.description.strip(),
                req.avatar or "🤖",
                req.system_instructions,
                req.personality,
                req.model_config_id,
                json.dumps(req.tools),
                json.dumps(req.permissions),
                1 if req.memory_enabled else 0,
                req.max_steps,
                req.role or "Assistant",
                req.theme_color or "#6366f1",
                json.dumps(req.skills or []),
                now,
                now,
            ),
        )
    return _get_agent_or_404(agent_id)


@router.get("/{agent_id}")
async def get_agent(agent_id: str):
    return _get_agent_or_404(agent_id)


@router.patch("/{agent_id}")
async def update_agent(agent_id: str, req: AgentUpdateRequest):
    _get_agent_or_404(agent_id)
    updates = req.model_dump(exclude_unset=True)
    if not updates:
        return _get_agent_or_404(agent_id)

    fields = []
    values: List[Any] = []
    for k, v in updates.items():
        if k in ("tools", "permissions"):
            fields.append(f"{k} = ?")
            values.append(json.dumps(v))
        elif k == "skills":
            fields.append("skills_json = ?")
            values.append(json.dumps(v))
        elif k in ("memory_enabled", "is_archived"):
            fields.append(f"{k} = ?")
            values.append(1 if v else 0)
        else:
            fields.append(f"{k} = ?")
            values.append(v)

    fields.append("updated_at = ?")
    values.append(int(time.time() * 1000))
    values.append(agent_id)

    with get_conn() as conn:
        conn.execute(f"UPDATE agents SET {', '.join(fields)} WHERE id = ?", values)
    return _get_agent_or_404(agent_id)


@router.post("/{agent_id}/duplicate")
async def duplicate_agent(agent_id: str):
    orig = _get_agent_or_404(agent_id)
    new_id = str(uuid.uuid4())
    now = int(time.time() * 1000)
    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO agents (
                id, name, description, avatar, system_instructions, personality,
                model_config_id, tools, permissions, memory_enabled, max_steps,
                is_archived, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)
            """,
            (
                new_id,
                f"{orig['name']} (Copy)",
                orig["description"],
                orig["avatar"],
                orig["system_instructions"],
                orig["personality"],
                orig.get("model_config_id"),
                json.dumps(orig["tools"]),
                json.dumps(orig["permissions"]),
                1 if orig["memory_enabled"] else 0,
                orig["max_steps"],
                now,
                now,
            ),
        )
    return _get_agent_or_404(new_id)


@router.delete("/{agent_id}")
async def delete_agent(agent_id: str):
    _get_agent_or_404(agent_id)
    with get_conn() as conn:
        conn.execute("DELETE FROM agents WHERE id = ?", (agent_id,))
    return {"ok": True}


@router.get("/{agent_id}/files")
async def list_companion_files(agent_id: str):
    _get_agent_or_404(agent_id)
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM companion_files WHERE agent_id = ? ORDER BY created_at DESC",
            (agent_id,),
        ).fetchall()
    return {"files": [dict(r) for r in rows]}


@router.post("/{agent_id}/files")
async def add_companion_file(agent_id: str, req: CompanionFileCreateRequest):
    _get_agent_or_404(agent_id)
    if not req.filename.strip():
        raise HTTPException(status_code=400, detail="Filename is required.")
    file_id = str(uuid.uuid4())
    now = int(time.time() * 1000)
    size_bytes = len(req.content_text.encode("utf-8"))
    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO companion_files (id, agent_id, filename, mime_type, content_text, size_bytes, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (file_id, agent_id, req.filename.strip(), req.mime_type, req.content_text, size_bytes, now),
        )
        row = conn.execute("SELECT * FROM companion_files WHERE id = ?", (file_id,)).fetchone()
    return dict(row)


@router.delete("/{agent_id}/files/{file_id}")
async def delete_companion_file(agent_id: str, file_id: str):
    _get_agent_or_404(agent_id)
    with get_conn() as conn:
        conn.execute("DELETE FROM companion_files WHERE id = ? AND agent_id = ?", (file_id, agent_id))
    return {"ok": True}


@router.get("/{agent_id}/conversations")
async def list_conversations(agent_id: str):
    _get_agent_or_404(agent_id)
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM agent_conversations WHERE agent_id = ? ORDER BY updated_at DESC",
            (agent_id,),
        ).fetchall()
        return {"conversations": [dict(r) for r in rows]}


@router.get("/{agent_id}/conversations/{conversation_id}/messages")
async def get_conversation_messages(agent_id: str, conversation_id: str):
    _get_agent_or_404(agent_id)
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM agent_messages WHERE agent_id = ? AND conversation_id = ? ORDER BY created_at ASC",
            (agent_id, conversation_id),
        ).fetchall()
        return {"messages": [dict(r) for r in rows]}


@router.delete("/{agent_id}/conversations/{conversation_id}")
async def delete_conversation(agent_id: str, conversation_id: str):
    _get_agent_or_404(agent_id)
    with get_conn() as conn:
        conn.execute(
            "DELETE FROM agent_conversations WHERE id = ? AND agent_id = ?",
            (conversation_id, agent_id),
        )
    return {"ok": True}


@router.post("/{agent_id}/execute")
async def execute_agent(agent_id: str, req: ExecuteAgentRequest):
    agent = _get_agent_or_404(agent_id)
    if not req.message.strip():
        raise HTTPException(status_code=400, detail="Message cannot be empty.")

    now = int(time.time() * 1000)
    conv_id = req.conversation_id

    with get_conn() as conn:
        if not conv_id:
            conv_id = str(uuid.uuid4())
            title = req.message.strip()[:50]
            conn.execute(
                "INSERT INTO agent_conversations (id, agent_id, title, created_at, updated_at) VALUES (?, ?, ?, ?, ?)",
                (conv_id, agent_id, title, now, now),
            )
        else:
            conn.execute("UPDATE agent_conversations SET updated_at = ? WHERE id = ?", (now, conv_id))

        history_rows = conn.execute(
            "SELECT role, content FROM agent_messages WHERE conversation_id = ? ORDER BY created_at ASC",
            (conv_id,),
        ).fetchall()
        history = [{"role": r["role"], "content": r["content"]} for r in history_rows]

        user_msg_id = str(uuid.uuid4())
        page_url = req.page_context.get("url") if req.page_context else None
        conn.execute(
            "INSERT INTO agent_messages (id, conversation_id, agent_id, role, content, page_url, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
            (user_msg_id, conv_id, agent_id, "user", req.message.strip(), page_url, now),
        )

    try:
        reply = await execute_companion_turn(agent, history, req.message.strip(), req.page_context)
    except ModelProviderError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc

    reply_now = int(time.time() * 1000)
    assistant_msg_id = str(uuid.uuid4())
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO agent_messages (id, conversation_id, agent_id, role, content, page_url, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
            (assistant_msg_id, conv_id, agent_id, "assistant", reply, page_url, reply_now),
        )
        conn.execute("UPDATE agent_conversations SET updated_at = ? WHERE id = ?", (reply_now, conv_id))

    return {
        "conversation_id": conv_id,
        "user_message": {
            "id": user_msg_id,
            "conversation_id": conv_id,
            "agent_id": agent_id,
            "role": "user",
            "content": req.message.strip(),
            "created_at": now,
        },
        "assistant_message": {
            "id": assistant_msg_id,
            "conversation_id": conv_id,
            "agent_id": agent_id,
            "role": "assistant",
            "content": reply,
            "created_at": reply_now,
        },
    }


@router.get("/{agent_id}/memory")
async def list_agent_memory(agent_id: str):
    _get_agent_or_404(agent_id)
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM agent_memory WHERE agent_id = ? ORDER BY updated_at DESC",
            (agent_id,),
        ).fetchall()
        return {"memories": [dict(r) for r in rows]}


@router.post("/{agent_id}/memory")
async def upsert_agent_memory(agent_id: str, req: MemoryUpsertRequest):
    _get_agent_or_404(agent_id)
    if not req.memory_key.strip() or not req.memory_value.strip():
        raise HTTPException(status_code=400, detail="Memory key and value are required.")
    now = int(time.time() * 1000)
    mem_id = str(uuid.uuid4())
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO agent_memory (id, agent_id, memory_key, memory_value, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)",
            (mem_id, agent_id, req.memory_key.strip(), req.memory_value.strip(), now, now),
        )
    return {"id": mem_id, "ok": True}


@router.delete("/{agent_id}/memory/{memory_id}")
async def delete_agent_memory(agent_id: str, memory_id: str):
    _get_agent_or_404(agent_id)
    with get_conn() as conn:
        conn.execute("DELETE FROM agent_memory WHERE id = ? AND agent_id = ?", (memory_id, agent_id))
    return {"ok": True}
