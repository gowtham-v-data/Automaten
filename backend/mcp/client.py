import asyncio
import json
import os
import shutil
import subprocess
import time
import uuid
from typing import Any, Dict, List, Optional
import httpx
from backend.database import get_conn


def _parse_rpc_body(text: str, content_type: str) -> Dict[str, Any]:
    """Parse either standard application/json or SSE (text/event-stream) JSON-RPC payloads."""
    stripped = text.strip()
    if "text/event-stream" in content_type.lower() or stripped.startswith("data:") or stripped.startswith("event:"):
        last_obj: Dict[str, Any] = {}
        for line in stripped.splitlines():
            line = line.strip()
            if line.startswith("data:"):
                payload = line[5:].strip()
                if not payload or payload == "[DONE]":
                    continue
                try:
                    last_obj = json.loads(payload)
                except json.JSONDecodeError:
                    continue
        if last_obj:
            return last_obj
    return json.loads(stripped)


async def _rpc_http(
    endpoint: str,
    method: str,
    params: Dict[str, Any],
    headers: Optional[Dict[str, str]] = None,
) -> Dict[str, Any]:
    req_headers = {
        "Content-Type": "application/json",
        "Accept": "application/json, text/event-stream",
        **(headers or {}),
    }

    async with httpx.AsyncClient(timeout=25.0) as client:
        # Send initialize handshake first for Streamable HTTP MCP servers that require a session
        if method != "initialize":
            try:
                init_resp = await client.post(
                    endpoint,
                    headers=req_headers,
                    json={
                        "jsonrpc": "2.0",
                        "id": "init-1",
                        "method": "initialize",
                        "params": {
                            "protocolVersion": "2024-11-05",
                            "capabilities": {},
                            "clientInfo": {"name": "project-orbit", "version": "1.0.0"},
                        },
                    },
                )
                session_id = init_resp.headers.get("mcp-session-id") or init_resp.headers.get("Mcp-Session-Id")
                if session_id:
                    req_headers["Mcp-Session-Id"] = session_id
            except Exception:
                pass

        resp = await client.post(
            endpoint,
            headers=req_headers,
            json={
                "jsonrpc": "2.0",
                "id": str(uuid.uuid4()),
                "method": method,
                "params": params,
            },
        )
        if resp.status_code >= 400:
            raise RuntimeError(f"MCP HTTP {resp.status_code}: {resp.text[:300]}")
        data = _parse_rpc_body(resp.text, resp.headers.get("content-type", ""))
        if "error" in data and data["error"]:
            raise RuntimeError(f"MCP RPC error: {data['error']}")
        return data.get("result", data)


async def _rpc_stdio(
    command: str,
    args: List[str],
    method: str,
    params: Dict[str, Any],
    env_vars: Optional[Dict[str, str]] = None,
) -> Dict[str, Any]:
    """Send initialize + initialized notification + JSON-RPC request over stdio to an MCP server."""
    resolved_cmd = shutil.which(command) or command
    init_msg = json.dumps(
        {
            "jsonrpc": "2.0",
            "id": 1,
            "method": "initialize",
            "params": {
                "protocolVersion": "2024-11-05",
                "capabilities": {},
                "clientInfo": {"name": "project-orbit", "version": "1.0.0"},
            },
        }
    )
    notify_msg = json.dumps({"jsonrpc": "2.0", "method": "notifications/initialized", "params": {}})
    req_msg = json.dumps({"jsonrpc": "2.0", "id": 2, "method": method, "params": params})

    merged_env = {**os.environ, **{str(k): str(v) for k, v in (env_vars or {}).items()}}

    def _run() -> Dict[str, Any]:
        proc = subprocess.Popen(
            [resolved_cmd, *args],
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            encoding="utf-8",
            errors="replace",
            shell=False,
            env=merged_env,
        )
        try:
            assert proc.stdin is not None and proc.stdout is not None
            proc.stdin.write(f"{init_msg}\n{notify_msg}\n{req_msg}\n")
            proc.stdin.flush()

            deadline = time.time() + 18.0
            last_result: Dict[str, Any] = {}
            while time.time() < deadline:
                line = proc.stdout.readline()
                if not line:
                    if proc.poll() is not None:
                        break
                    continue
                line = line.strip()
                if not line:
                    continue
                try:
                    obj = json.loads(line)
                except json.JSONDecodeError:
                    continue
                if obj.get("id") == 2:
                    if obj.get("error"):
                        raise RuntimeError(f"MCP RPC error: {obj['error']}")
                    return obj.get("result", {})
                if "result" in obj:
                    last_result = obj["result"]

            if last_result:
                return last_result
            stderr_out = proc.stderr.read()[:400] if proc.stderr else ""
            raise RuntimeError(stderr_out or "MCP stdio server did not respond within timeout.")
        finally:
            try:
                proc.terminate()
                proc.wait(timeout=2)
            except Exception:
                try:
                    proc.kill()
                except Exception:
                    pass

    return await asyncio.to_thread(_run)


async def call_mcp_rpc(
    transport: str,
    endpoint_or_cmd: str,
    args: List[str],
    method: str,
    params: Dict[str, Any],
    headers: Optional[Dict[str, str]] = None,
    env_vars: Optional[Dict[str, str]] = None,
) -> Dict[str, Any]:
    t = transport.lower()
    if t in ("http", "sse"):
        return await _rpc_http(endpoint_or_cmd, method, params, headers=headers)
    if t == "stdio":
        return await _rpc_stdio(endpoint_or_cmd, args, method, params, env_vars=env_vars)
    raise ValueError(f"Unsupported MCP transport: {transport}")


def log_mcp_tool_call(
    server_id: str,
    tool_name: str,
    arguments: Dict[str, Any],
    status: str,
    result_preview: str,
) -> None:
    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO mcp_tool_logs (
                id, server_id, tool_name, arguments_json, status, result_preview, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (
                str(uuid.uuid4()),
                server_id,
                tool_name,
                json.dumps(arguments),
                status,
                result_preview[:1000],
                int(time.time() * 1000),
            ),
        )
