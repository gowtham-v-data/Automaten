import json
import time
import uuid
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from backend.database import get_conn

router = APIRouter(prefix="/library", tags=["library"])


class LibraryFileCreate(BaseModel):
    name: str
    folder: str = "General"
    mime_type: str = "text/plain"
    content_text: str


class ProjectCreate(BaseModel):
    name: str
    description: str = ""
    color: str = "#6366f1"


class ProjectTaskCreate(BaseModel):
    title: str
    status: str = "todo"
    assignee_agent_id: Optional[str] = None


class ProjectTaskUpdate(BaseModel):
    status: str


class SkillCreate(BaseModel):
    name: str
    description: str = ""
    category: str = "general"
    instructions: str
    tools: List[str] = []


class MeetingCreate(BaseModel):
    title: str
    meeting_date: str = ""
    attendees: List[str] = []
    notes: str = ""
    transcript: str = ""
    action_items: List[str] = []


class UseCaseCreate(BaseModel):
    title: str
    category: str = "productivity"
    description: str = ""
    icon: str = "✨"
    prompt_template: str
    recommended_role: str = "Assistant"
    recommended_schedule: str = "daily"


# === File Storage ===
@router.get("/files")
async def list_library_files():
    with get_conn() as conn:
        rows = conn.execute("SELECT * FROM library_files ORDER BY created_at DESC").fetchall()
    return {"files": [dict(r) for r in rows]}


@router.post("/files")
async def create_library_file(req: LibraryFileCreate):
    fid = str(uuid.uuid4())
    now = int(time.time() * 1000)
    size_bytes = len(req.content_text.encode("utf-8"))
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO library_files (id, name, folder, mime_type, size_bytes, content_text, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
            (fid, req.name.strip(), req.folder.strip() or "General", req.mime_type, size_bytes, req.content_text, now),
        )
        row = conn.execute("SELECT * FROM library_files WHERE id = ?", (fid,)).fetchone()
    return dict(row)


@router.delete("/files/{file_id}")
async def delete_library_file(file_id: str):
    with get_conn() as conn:
        conn.execute("DELETE FROM library_files WHERE id = ?", (file_id,))
    return {"ok": True}


# === Companion Files (aggregated view for Library) ===
@router.get("/companion-files")
async def list_all_companion_files():
    with get_conn() as conn:
        rows = conn.execute(
            """
            SELECT cf.*, a.name AS agent_name, a.avatar AS agent_avatar
            FROM companion_files cf
            JOIN agents a ON a.id = cf.agent_id
            ORDER BY cf.created_at DESC
            """
        ).fetchall()
    return {"files": [dict(r) for r in rows]}


# === Project Management ===
@router.get("/projects")
async def list_projects():
    with get_conn() as conn:
        projects = [dict(r) for r in conn.execute("SELECT * FROM projects ORDER BY updated_at DESC").fetchall()]
        for p in projects:
            tasks = conn.execute(
                "SELECT * FROM project_tasks WHERE project_id = ? ORDER BY created_at ASC",
                (p["id"],),
            ).fetchall()
            p["tasks"] = [dict(t) for t in tasks]
    return {"projects": projects}


@router.post("/projects")
async def create_project(req: ProjectCreate):
    if not req.name.strip():
        raise HTTPException(status_code=400, detail="Project name is required.")
    pid = str(uuid.uuid4())
    now = int(time.time() * 1000)
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO projects (id, name, description, status, color, created_at, updated_at) VALUES (?, ?, ?, 'active', ?, ?, ?)",
            (pid, req.name.strip(), req.description.strip(), req.color, now, now),
        )
        row = conn.execute("SELECT * FROM projects WHERE id = ?", (pid,)).fetchone()
    d = dict(row)
    d["tasks"] = []
    return d


@router.delete("/projects/{project_id}")
async def delete_project(project_id: str):
    with get_conn() as conn:
        conn.execute("DELETE FROM projects WHERE id = ?", (project_id,))
    return {"ok": True}


@router.post("/projects/{project_id}/tasks")
async def add_project_task(project_id: str, req: ProjectTaskCreate):
    tid = str(uuid.uuid4())
    now = int(time.time() * 1000)
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO project_tasks (id, project_id, title, status, assignee_agent_id, created_at) VALUES (?, ?, ?, ?, ?, ?)",
            (tid, project_id, req.title.strip(), req.status, req.assignee_agent_id, now),
        )
        conn.execute("UPDATE projects SET updated_at = ? WHERE id = ?", (now, project_id))
        row = conn.execute("SELECT * FROM project_tasks WHERE id = ?", (tid,)).fetchone()
    return dict(row)


@router.patch("/projects/{project_id}/tasks/{task_id}")
async def update_project_task(project_id: str, task_id: str, req: ProjectTaskUpdate):
    with get_conn() as conn:
        conn.execute(
            "UPDATE project_tasks SET status = ? WHERE id = ? AND project_id = ?",
            (req.status, task_id, project_id),
        )
    return {"ok": True}


# === Skills Library ===
@router.get("/skills")
async def list_skills():
    with get_conn() as conn:
        rows = conn.execute("SELECT * FROM skills ORDER BY is_builtin DESC, created_at DESC").fetchall()
    skills = []
    for r in rows:
        d = dict(r)
        d["tools"] = json.loads(d.pop("tools_json", "[]") or "[]")
        d["is_builtin"] = bool(d["is_builtin"])
        skills.append(d)
    return {"skills": skills}


@router.post("/skills")
async def create_skill(req: SkillCreate):
    sid = str(uuid.uuid4())
    now = int(time.time() * 1000)
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO skills (id, name, description, category, instructions, tools_json, is_builtin, created_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?)",
            (sid, req.name.strip(), req.description.strip(), req.category, req.instructions, json.dumps(req.tools), now),
        )
        row = conn.execute("SELECT * FROM skills WHERE id = ?", (sid,)).fetchone()
    d = dict(row)
    d["tools"] = json.loads(d.pop("tools_json", "[]") or "[]")
    d["is_builtin"] = bool(d["is_builtin"])
    return d


@router.delete("/skills/{skill_id}")
async def delete_skill(skill_id: str):
    with get_conn() as conn:
        conn.execute("DELETE FROM skills WHERE id = ? AND is_builtin = 0", (skill_id,))
    return {"ok": True}


# === Meeting Resources ===
@router.get("/meetings")
async def list_meetings():
    with get_conn() as conn:
        rows = conn.execute("SELECT * FROM meeting_resources ORDER BY created_at DESC").fetchall()
    items = []
    for r in rows:
        d = dict(r)
        d["attendees"] = json.loads(d.pop("attendees_json", "[]") or "[]")
        d["action_items"] = json.loads(d.pop("action_items_json", "[]") or "[]")
        items.append(d)
    return {"meetings": items}


@router.post("/meetings")
async def create_meeting(req: MeetingCreate):
    mid = str(uuid.uuid4())
    now = int(time.time() * 1000)
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO meeting_resources (id, title, meeting_date, attendees_json, notes, transcript, action_items_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            (mid, req.title.strip(), req.meeting_date, json.dumps(req.attendees), req.notes, req.transcript, json.dumps(req.action_items), now),
        )
        row = conn.execute("SELECT * FROM meeting_resources WHERE id = ?", (mid,)).fetchone()
    d = dict(row)
    d["attendees"] = json.loads(d.pop("attendees_json", "[]") or "[]")
    d["action_items"] = json.loads(d.pop("action_items_json", "[]") or "[]")
    return d


@router.delete("/meetings/{meeting_id}")
async def delete_meeting(meeting_id: str):
    with get_conn() as conn:
        conn.execute("DELETE FROM meeting_resources WHERE id = ?", (meeting_id,))
    return {"ok": True}


# === Use Cases ===
@router.get("/use-cases")
async def list_use_cases():
    with get_conn() as conn:
        rows = conn.execute("SELECT * FROM use_cases ORDER BY created_at ASC").fetchall()
    return {"use_cases": [dict(r) for r in rows]}


@router.post("/use-cases")
async def create_use_case(req: UseCaseCreate):
    uid = str(uuid.uuid4())
    now = int(time.time() * 1000)
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO use_cases (id, title, category, description, icon, prompt_template, recommended_role, recommended_schedule, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
            (uid, req.title.strip(), req.category, req.description, req.icon, req.prompt_template, req.recommended_role, req.recommended_schedule, now),
        )
        row = conn.execute("SELECT * FROM use_cases WHERE id = ?", (uid,)).fetchone()
    return dict(row)
