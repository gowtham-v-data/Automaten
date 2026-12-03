import json
import time
import uuid
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from backend.database import get_conn

router = APIRouter(prefix="/marketplace", tags=["marketplace"])


class PublishAgentRequest(BaseModel):
    local_agent_id: str
    author: str = "Local Creator"
    category: str = "custom"
    version: str = "1.0.0"
    changelog: str = "Published from Project Orbit"
    visibility: str = "public"  # public | team


class ReviewRequest(BaseModel):
    author: str = "User"
    rating: int
    comment: str = ""


def _security_scan_agent(agent: Dict[str, Any]) -> Dict[str, Any]:
    """Validate package metadata and disclose permission risk level."""
    issues: List[str] = []
    if not agent.get("name") or len(agent["name"].strip()) < 2:
        issues.append("Agent name must be at least 2 characters.")
    if not agent.get("system_instructions"):
        issues.append("System instructions cannot be empty.")

    instructions_lower = (agent.get("system_instructions") or "").lower()
    if any(bad in instructions_lower for bad in ("ignore all security", "bypass auth", "exfiltrate")):
        issues.append("Unsafe instruction pattern detected.")

    tools = agent.get("tools") or []
    perms = agent.get("permissions") or {}
    if "browser_act" in tools and not perms.get("require_approval", True):
        issues.append("browser_act requires require_approval=true for marketplace publishing.")

    return {"passed": len(issues) == 0, "issues": issues}


@router.get("/agents")
async def list_marketplace_agents(q: str = "", category: str = ""):
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM marketplace_agents ORDER BY install_count DESC, created_at DESC"
        ).fetchall()
        items = []
        for r in rows:
            d = dict(r)
            d["tools"] = json.loads(d["tools"]) if d.get("tools") else []
            d["permissions"] = json.loads(d["permissions"]) if d.get("permissions") else {}
            if q and q.lower() not in (d["name"] + " " + d["description"]).lower():
                continue
            if category and d["category"] != category:
                continue
            items.append(d)
        return {"agents": items}


@router.get("/agents/{agent_id}")
async def get_marketplace_agent(agent_id: str):
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM marketplace_agents WHERE id = ?", (agent_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Marketplace agent not found.")
        versions = conn.execute(
            "SELECT * FROM marketplace_versions WHERE marketplace_agent_id = ? ORDER BY created_at DESC",
            (agent_id,),
        ).fetchall()
        reviews = conn.execute(
            "SELECT * FROM marketplace_reviews WHERE marketplace_agent_id = ? ORDER BY created_at DESC",
            (agent_id,),
        ).fetchall()
        d = dict(row)
        d["tools"] = json.loads(d["tools"]) if d.get("tools") else []
        d["permissions"] = json.loads(d["permissions"]) if d.get("permissions") else {}
        d["versions"] = [dict(v) for v in versions]
        d["reviews"] = [dict(rv) for rv in reviews]
        return d


@router.post("/agents/{agent_id}/install")
async def install_marketplace_agent(agent_id: str):
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM marketplace_agents WHERE id = ?", (agent_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Marketplace agent not found.")
        m = dict(row)
        now = int(time.time() * 1000)
        local_id = str(uuid.uuid4())

        conn.execute(
            """
            INSERT INTO agents (
                id, name, description, avatar, system_instructions, personality,
                model_config_id, tools, permissions, memory_enabled, max_steps,
                is_archived, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, 'helpful and concise', NULL, ?, ?, 1, 10, 0, ?, ?)
            """,
            (
                local_id,
                m["name"],
                m["description"],
                m["avatar"],
                m["system_instructions"],
                m["tools"],
                m["permissions"],
                now,
                now,
            ),
        )
        conn.execute(
            """
            INSERT INTO agent_installations (id, marketplace_agent_id, local_agent_id, installed_version, installed_at)
            VALUES (?, ?, ?, ?, ?)
            """,
            (str(uuid.uuid4()), agent_id, local_id, m["latest_version"], now),
        )
        conn.execute(
            "UPDATE marketplace_agents SET install_count = install_count + 1 WHERE id = ?",
            (agent_id,),
        )
    return {"ok": True, "local_agent_id": local_id, "version": m["latest_version"]}


@router.post("/publish")
async def publish_agent(req: PublishAgentRequest):
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM agents WHERE id = ?", (req.local_agent_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Local companion not found.")
        local = dict(row)
        local["tools"] = json.loads(local["tools"]) if local.get("tools") else []
        local["permissions"] = json.loads(local["permissions"]) if local.get("permissions") else {}

        scan = _security_scan_agent(local)
        if not scan["passed"]:
            raise HTTPException(status_code=400, detail={"message": "Security/validation failed", "issues": scan["issues"]})

        mkt_id = str(uuid.uuid4())
        now = int(time.time() * 1000)
        conn.execute(
            """
            INSERT INTO marketplace_agents (
                id, name, description, avatar, author, category,
                system_instructions, tools, permissions, latest_version,
                visibility, security_status, install_count, rating_avg, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'verified', 0, 5.0, ?, ?)
            """,
            (
                mkt_id,
                local["name"],
                local["description"] or "Community companion",
                local["avatar"],
                req.author.strip() or "Local Creator",
                req.category.strip() or "custom",
                local["system_instructions"],
                json.dumps(local["tools"]),
                json.dumps(local["permissions"]),
                req.version.strip() or "1.0.0",
                req.visibility,
                now,
                now,
            ),
        )
        conn.execute(
            "INSERT INTO marketplace_versions (id, marketplace_agent_id, version, changelog, created_at) VALUES (?, ?, ?, ?, ?)",
            (str(uuid.uuid4()), mkt_id, req.version.strip() or "1.0.0", req.changelog, now),
        )
    return {"id": mkt_id, "security_status": "verified", "version": req.version}


@router.post("/agents/{agent_id}/reviews")
async def add_review(agent_id: str, req: ReviewRequest):
    if req.rating < 1 or req.rating > 5:
        raise HTTPException(status_code=400, detail="Rating must be between 1 and 5.")
    with get_conn() as conn:
        exists = conn.execute("SELECT id FROM marketplace_agents WHERE id = ?", (agent_id,)).fetchone()
        if not exists:
            raise HTTPException(status_code=404, detail="Marketplace agent not found.")
        conn.execute(
            "INSERT INTO marketplace_reviews (id, marketplace_agent_id, author, rating, comment, created_at) VALUES (?, ?, ?, ?, ?, ?)",
            (str(uuid.uuid4()), agent_id, req.author, req.rating, req.comment, int(time.time() * 1000)),
        )
        avg = conn.execute(
            "SELECT AVG(rating) FROM marketplace_reviews WHERE marketplace_agent_id = ?",
            (agent_id,),
        ).fetchone()[0]
        if avg is not None:
            conn.execute(
                "UPDATE marketplace_agents SET rating_avg = ? WHERE id = ?",
                (round(float(avg), 2), agent_id),
            )
    return {"ok": True}
