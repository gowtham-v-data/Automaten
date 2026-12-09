import json
import re
import time
import uuid
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from backend.agents.assistant import _extract_json_object
from backend.database import get_conn, get_default_model_config
from backend.mcp.client import call_mcp_rpc, log_mcp_tool_call
from backend.model_providers.client import ModelProviderError, generate_completion

router = APIRouter(prefix="/mcp", tags=["mcp"])


class RegisterMCPServerRequest(BaseModel):
    name: str
    transport: str = "http"  # http | stdio
    endpoint_or_cmd: str
    args: List[str] = []
    headers: Dict[str, str] = {}
    env: Dict[str, str] = {}


class ImportMCPConfigRequest(BaseModel):
    config_json: str


class CallMCPToolRequest(BaseModel):
    tool_name: str
    arguments: Dict[str, Any] = {}


class ReadMCPResourceRequest(BaseModel):
    uri: str


class AskMCPRequest(BaseModel):
    instruction: str
    approved: bool = False
    planned_call: Optional[Dict[str, Any]] = None


def _row_to_server(row: Any) -> Dict[str, Any]:
    d = dict(row)
    d["args"] = json.loads(d.pop("args_json", "[]") or "[]")
    headers = json.loads(d.pop("headers_json", "{}") or "{}")
    env = json.loads(d.pop("env_json", "{}") or "{}")
    d["has_headers"] = bool(headers)
    d["has_env"] = bool(env)
    d["tools"] = json.loads(d.pop("tools_json", "[]") or "[]")
    d["resources"] = json.loads(d.pop("resources_json", "[]") or "[]")
    return d


def _get_server_with_secrets(server_id: str) -> Dict[str, Any]:
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM mcp_servers WHERE id = ?", (server_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="MCP server not found.")
        d = dict(row)
        d["args"] = json.loads(d.pop("args_json", "[]") or "[]")
        d["headers"] = json.loads(d.pop("headers_json", "{}") or "{}")
        d["env"] = json.loads(d.pop("env_json", "{}") or "{}")
        d["tools"] = json.loads(d.pop("tools_json", "[]") or "[]")
        d["resources"] = json.loads(d.pop("resources_json", "[]") or "[]")
        return d


@router.get("/servers")
async def list_servers():
    with get_conn() as conn:
        rows = conn.execute("SELECT * FROM mcp_servers ORDER BY created_at DESC").fetchall()
        return {"servers": [_row_to_server(r) for r in rows]}


@router.post("/servers")
async def register_server(req: RegisterMCPServerRequest):
    if not req.name.strip() or not req.endpoint_or_cmd.strip():
        raise HTTPException(status_code=400, detail="Server name and endpoint/command are required.")
    sid = str(uuid.uuid4())
    now = int(time.time() * 1000)
    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO mcp_servers (
                id, name, transport, endpoint_or_cmd, args_json, headers_json, env_json, status, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, 'configured', ?, ?)
            """,
            (
                sid,
                req.name.strip(),
                req.transport.lower(),
                req.endpoint_or_cmd.strip(),
                json.dumps(req.args),
                json.dumps(req.headers),
                json.dumps(req.env),
                now,
                now,
            ),
        )
        row = conn.execute("SELECT * FROM mcp_servers WHERE id = ?", (sid,)).fetchone()
        return _row_to_server(row)


@router.post("/import")
async def import_mcp_config(req: ImportMCPConfigRequest):
    """Import standard Claude Desktop / Cursor / ChatGPT `mcpServers` JSON config."""
    try:
        parsed = json.loads(req.config_json)
    except json.JSONDecodeError as exc:
        raise HTTPException(status_code=400, detail=f"Invalid JSON: {exc}") from exc

    servers_map = parsed.get("mcpServers") if isinstance(parsed, dict) else None
    if not isinstance(servers_map, dict) or not servers_map:
        raise HTTPException(status_code=400, detail='Expected JSON with a non-empty "mcpServers" object.')

    imported: List[Dict[str, Any]] = []
    now = int(time.time() * 1000)
    with get_conn() as conn:
        for name, cfg in servers_map.items():
            if not isinstance(cfg, dict):
                continue
            sid = str(uuid.uuid4())
            if cfg.get("url"):
                transport = "http"
                endpoint_or_cmd = str(cfg["url"])
                args: List[str] = []
                headers = cfg.get("headers") if isinstance(cfg.get("headers"), dict) else {}
                env: Dict[str, str] = {}
            elif cfg.get("command"):
                transport = "stdio"
                endpoint_or_cmd = str(cfg["command"])
                args = [str(a) for a in (cfg.get("args") or [])]
                headers = {}
                env = cfg.get("env") if isinstance(cfg.get("env"), dict) else {}
            else:
                continue

            conn.execute(
                """
                INSERT INTO mcp_servers (
                    id, name, transport, endpoint_or_cmd, args_json, headers_json, env_json, status, created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, 'configured', ?, ?)
                """,
                (sid, str(name), transport, endpoint_or_cmd, json.dumps(args), json.dumps(headers), json.dumps(env), now, now),
            )
            row = conn.execute("SELECT * FROM mcp_servers WHERE id = ?", (sid,)).fetchone()
            imported.append(_row_to_server(row))

    return {"imported": imported, "count": len(imported)}


@router.delete("/servers/{server_id}")
async def delete_server(server_id: str):
    with get_conn() as conn:
        conn.execute("DELETE FROM mcp_servers WHERE id = ?", (server_id,))
    return {"ok": True}


@router.post("/servers/{server_id}/discover")
async def discover_server(server_id: str):
    srv = _get_server_with_secrets(server_id)

    try:
        tools_res = await call_mcp_rpc(
            srv["transport"],
            srv["endpoint_or_cmd"],
            srv["args"],
            "tools/list",
            {},
            headers=srv["headers"],
            env_vars=srv["env"],
        )
        tools = tools_res.get("tools", [])
        resources: List[Dict[str, Any]] = []
        try:
            res_list = await call_mcp_rpc(
                srv["transport"],
                srv["endpoint_or_cmd"],
                srv["args"],
                "resources/list",
                {},
                headers=srv["headers"],
                env_vars=srv["env"],
            )
            resources = res_list.get("resources", [])
        except Exception:
            pass

        with get_conn() as conn:
            conn.execute(
                """
                UPDATE mcp_servers
                SET status = 'connected', tools_json = ?, resources_json = ?, updated_at = ?
                WHERE id = ?
                """,
                (json.dumps(tools), json.dumps(resources), int(time.time() * 1000), server_id),
            )
            updated = conn.execute("SELECT * FROM mcp_servers WHERE id = ?", (server_id,)).fetchone()
            return _row_to_server(updated)
    except Exception as exc:
        with get_conn() as conn:
            conn.execute(
                "UPDATE mcp_servers SET status = 'error', updated_at = ? WHERE id = ?",
                (int(time.time() * 1000), server_id),
            )
        raise HTTPException(status_code=502, detail=str(exc)) from exc


def _extract_login_from_mcp_result(me_res: Any) -> str | None:
    """Extract GitHub login/username from an MCP tools/call result (handling escaped JSON in content[].text)."""
    if isinstance(me_res, dict):
        if isinstance(me_res.get("login"), str) and me_res["login"]:
            return me_res["login"]
        sc = me_res.get("structuredContent")
        if isinstance(sc, dict) and isinstance(sc.get("login"), str) and sc["login"]:
            return sc["login"]
        for item in me_res.get("content") or []:
            if isinstance(item, dict) and isinstance(item.get("text"), str):
                txt = item["text"]
                try:
                    parsed = json.loads(txt)
                    if isinstance(parsed, dict) and isinstance(parsed.get("login"), str) and parsed["login"]:
                        return parsed["login"]
                except Exception:
                    pass
                m = re.search(r'"(?:login|username)"\s*:\s*"([^"]+)"', txt)
                if m:
                    return m.group(1)
    m = re.search(r'\\?"(?:login|username)\\?"\s*:\s*\\?"([^"\\]+)\\?"', json.dumps(me_res))
    return m.group(1) if m else None


async def _auto_fill_me_arguments(srv: dict[str, Any], tool_name: str, arguments: dict[str, Any]) -> dict[str, Any]:
    """Auto-resolve authenticated username via `get_me` when query/owner is missing or a placeholder."""
    tool_names = {t.get("name") for t in srv.get("tools", [])}
    if "get_me" not in tool_names or tool_name == "get_me":
        return arguments

    q_val = str(arguments.get("query") or "")
    owner_val = str(arguments.get("owner") or "")
    needs_me = (
        (q_val.strip() in ("user:", "user:@me", "user:<username>", "@me", "") and tool_name == "search_repositories")
        or ("user:" in q_val and q_val.rstrip().endswith("user:"))
        or owner_val in ("@me", "<owner>", "<username>")
    )
    if not needs_me:
        return arguments

    try:
        me_res = await call_mcp_rpc(
            srv["transport"],
            srv["endpoint_or_cmd"],
            srv["args"],
            "tools/call",
            {"name": "get_me", "arguments": {}},
            headers=srv["headers"],
            env_vars=srv["env"],
        )
        login = _extract_login_from_mcp_result(me_res)
        if login:
            if tool_name == "search_repositories":
                arguments["query"] = f"user:{login}"
            if owner_val in ("@me", "<owner>", "<username>"):
                arguments["owner"] = login
    except Exception:
        pass
    return arguments


@router.post("/servers/{server_id}/call")
async def call_server_tool(server_id: str, req: CallMCPToolRequest):
    srv = _get_server_with_secrets(server_id)
    arguments = await _auto_fill_me_arguments(srv, req.tool_name, dict(req.arguments or {}))

    try:
        result = await call_mcp_rpc(
            srv["transport"],
            srv["endpoint_or_cmd"],
            srv["args"],
            "tools/call",
            {"name": req.tool_name, "arguments": arguments},
            headers=srv["headers"],
            env_vars=srv["env"],
        )
        log_mcp_tool_call(server_id, req.tool_name, arguments, "succeeded", json.dumps(result))
        return {"ok": True, "result": result}
    except Exception as exc:
        log_mcp_tool_call(server_id, req.tool_name, arguments, "failed", str(exc))
        raise HTTPException(status_code=502, detail=str(exc)) from exc


@router.post("/servers/{server_id}/resources/read")
async def read_server_resource(server_id: str, req: ReadMCPResourceRequest):
    srv = _get_server_with_secrets(server_id)

    try:
        result = await call_mcp_rpc(
            srv["transport"],
            srv["endpoint_or_cmd"],
            srv["args"],
            "resources/read",
            {"uri": req.uri},
            headers=srv["headers"],
            env_vars=srv["env"],
        )
        return {"ok": True, "result": result}
    except Exception as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc


@router.get("/logs")
async def list_mcp_logs():
    with get_conn() as conn:
        rows = conn.execute("SELECT * FROM mcp_tool_logs ORDER BY created_at DESC LIMIT 30").fetchall()
        logs = []
        for r in rows:
            d = dict(r)
            d["arguments"] = json.loads(d.pop("arguments_json", "{}") or "{}")
            logs.append(d)
        return {"logs": logs}


@router.post("/ask")
async def ask_mcp_tools(req: AskMCPRequest):
    """Select and run a connected MCP tool from a natural-language instruction."""
    if not req.instruction.strip() and not req.planned_call:
        raise HTTPException(status_code=400, detail="Instruction cannot be empty.")

    cfg = get_default_model_config()
    if not cfg:
        raise HTTPException(status_code=503, detail="No default AI model configured.")

    # If executing an already-approved planned_call
    if req.approved and req.planned_call:
        plan = req.planned_call
    else:
        with get_conn() as conn:
            rows = conn.execute("SELECT * FROM mcp_servers WHERE status = 'connected'").fetchall()
        servers = [_row_to_server(r) for r in rows]
        import re
        query_words = set(re.findall(r"[a-z0-9_]{2,}", req.instruction.lower()))
        catalog = []
        for s in servers:
            for t in s["tools"]:
                tname = str(t.get("name") or "")
                tdesc = str(t.get("description") or "")
                schema = t.get("inputSchema") or {}
                props = list((schema.get("properties") or {}).keys())
                req_fields = list(schema.get("required") or [])
                haystack = f"{tname} {tdesc}".lower()
                score = sum(2 if w in tname.lower() else 1 for w in query_words if w in haystack)
                catalog.append(
                    (
                        score,
                        {
                            "server_id": s["id"],
                            "tool_name": tname,
                            "description": tdesc[:120],
                            "required": req_fields,
                            "params": props[:10],
                        },
                    )
                )
        if not catalog:
            raise HTTPException(
                status_code=400,
                detail="No connected MCP tools found. Connect and discover an MCP server first.",
            )

        catalog.sort(key=lambda x: x[0], reverse=True)
        top_tools = [item[1] for item in catalog[:18]]

        planner_prompt = (
            f"User Request: {req.instruction.strip()}\n\n"
            f"Top Matching MCP Tools:\n{json.dumps(top_tools, indent=2)}\n\n"
            "Select the single best MCP tool and construct its JSON arguments using `params` / `required`.\n"
            "Set requires_approval=true for ANY write/mutating action (create, update, delete, push, post, send).\n"
            "Return ONLY valid JSON:\n"
            '{"server_id": "...", "tool_name": "...", "arguments": {}, "requires_approval": false, "reason": "..."}'
        )
        try:
            raw = await generate_completion(
                cfg,
                [{"role": "user", "content": planner_prompt}],
                system_prompt="You are an MCP Tool Router. Return only valid JSON.",
                json_mode=True,
            )
            plan = _extract_json_object(raw)
        except ModelProviderError as exc:
            raise HTTPException(status_code=503, detail=str(exc)) from exc

        tool_lower = str(plan.get("tool_name", "")).lower()
        if any(k in tool_lower for k in ("create", "delete", "update", "push", "merge", "post", "send", "write")):
            plan["requires_approval"] = True

        if plan.get("requires_approval") and not req.approved:
            return {
                "requires_approval": True,
                "planned_call": plan,
                "message": f"Approval required to run `{plan.get('tool_name')}` ({plan.get('reason', '')}).",
            }

    server_id = plan.get("server_id")
    tool_name = plan.get("tool_name")
    arguments = plan.get("arguments") or {}
    if not server_id or not tool_name:
        raise HTTPException(status_code=400, detail="Could not match a connected MCP tool to your request.")

    srv = _get_server_with_secrets(server_id)
    arguments = await _auto_fill_me_arguments(srv, tool_name, dict(arguments or {}))

    try:
        result = await call_mcp_rpc(
            srv["transport"],
            srv["endpoint_or_cmd"],
            srv["args"],
            "tools/call",
            {"name": tool_name, "arguments": arguments},
            headers=srv["headers"],
            env_vars=srv["env"],
        )
        log_mcp_tool_call(server_id, tool_name, arguments, "succeeded", json.dumps(result))
    except Exception as exc:
        log_mcp_tool_call(server_id, tool_name, arguments, "failed", str(exc))
        raise HTTPException(status_code=502, detail=str(exc)) from exc

    # Summarize result cleanly in Markdown
    summary_prompt = (
        f"User Request: {req.instruction}\n"
        f"Executed MCP Tool: {tool_name}\n"
        f"Raw Tool Result:\n{json.dumps(result)[:4500]}\n\n"
        "Summarize the tool result cleanly using ### headings and bullet points (- **Key:** Value). "
        "Do NOT use Markdown pipe tables (|...|), because this renders in a narrow sidebar. "
        "Use compact [Name](url) links for URLs."
    )
    try:
        answer = await generate_completion(
            cfg,
            [{"role": "user", "content": summary_prompt}],
            system_prompt="Summarize the MCP tool output accurately without inventing fields.",
        )
    except Exception:
        answer = f"```json\n{json.dumps(result, indent=2)[:3000]}\n```"

    return {
        "requires_approval": False,
        "tool_name": tool_name,
        "arguments": arguments,
        "result": result,
        "answer": answer,
    }
