import json
from pathlib import Path
from unittest.mock import patch
from fastapi.testclient import TestClient
from backend.main import app


async def _mock_llm(config, messages, system_prompt=None, json_mode=False):
    if json_mode:
        return json.dumps({"questions": ["What are the key features?", "How does pricing compare?"]})
    return "## Executive Summary\nVerified research report.\n\n## References\n- https://example.com"


def test_health_and_models():
    with TestClient(app) as client:
        assert client.get("/health").status_code == 200
        providers = [p["id"] for p in client.get("/api/v1/models/providers").json()["providers"]]
        assert {"openai", "gemini", "anthropic", "groq", "ollama"} <= set(providers)


def test_companions_and_memory():
    with TestClient(app) as client:
        agents = client.get("/api/v1/agents").json()["agents"]
        assert len(agents) >= 4
        created = client.post("/api/v1/agents", json={"name": "Pytest Companion"}).json()
        aid = created["id"]
        mem = client.post(
            f"/api/v1/agents/{aid}/memory",
            json={"memory_key": "k", "memory_value": "v"},
        )
        assert mem.status_code == 200
        assert client.delete(f"/api/v1/agents/{aid}").status_code == 200


def test_rag_ingestion_query_and_abstention():
    with TestClient(app) as client:
        kb = client.post("/api/v1/knowledge-bases", json={"name": "Pytest KB"}).json()
        kb_id = kb["id"]
        client.post(
            f"/api/v1/knowledge-bases/{kb_id}/documents",
            json={
                "title": "Orbit Spec",
                "source_type": "note",
                "source_uri": "note://spec",
                "content": "Project Orbit uses Electron and FastAPI for autonomous browsing.",
            },
        )
        with patch("backend.rag.pipeline.generate_completion", side_effect=_mock_llm):
            res = client.post(
                f"/api/v1/knowledge-bases/{kb_id}/query",
                json={"query": "What does Project Orbit use for autonomous browsing?"},
            ).json()
            assert res["abstained"] is False
            assert len(res["citations"]) >= 1

            abstain = client.post(
                f"/api/v1/knowledge-bases/{kb_id}/query",
                json={"query": "Quantum entanglement photon polarization"},
            ).json()
            assert abstain["abstained"] is True
        client.delete(f"/api/v1/knowledge-bases/{kb_id}")


def test_research_export_metrics_and_backup():
    with TestClient(app) as client:
        with patch("backend.api.v1.research.generate_completion", side_effect=_mock_llm):
            rep = client.post(
                "/api/v1/research/runs",
                json={"topic": "Compare cloud platforms"},
            ).json()
            assert rep["status"] == "completed"
            rid = rep["id"]
            assert client.get(f"/api/v1/research/runs/{rid}/export?format=md").status_code == 200
            assert client.get(f"/api/v1/research/runs/{rid}/export?format=csv").status_code == 200

        metrics = client.get("/api/v1/system/metrics").json()
        assert "uptime_seconds" in metrics
        assert "quality" in metrics

        backup = client.post("/api/v1/system/backup").json()
        assert backup["ok"] is True
        assert Path(backup["backup_path"]).exists()


def test_mcp_server_register_discover_and_call():
    async def _mock_rpc(transport, endpoint_or_cmd, args, method, params, headers=None, env_vars=None):
        if method == "tools/list":
            return {"tools": [{"name": "read_note", "description": "Read a note"}]}
        if method == "resources/list":
            return {"resources": [{"uri": "file:///note.txt", "name": "note.txt"}]}
        if method == "tools/call":
            return {"content": [{"type": "text", "text": "Note content"}]}
        return {}

    with TestClient(app) as client:
        srv = client.post(
            "/api/v1/mcp/servers",
            json={"name": "Mock MCP", "transport": "http", "endpoint_or_cmd": "http://127.0.0.1:9999/mcp"},
        ).json()
        sid = srv["id"]

        with patch("backend.api.v1.mcp.call_mcp_rpc", side_effect=_mock_rpc):
            disc = client.post(f"/api/v1/mcp/servers/{sid}/discover").json()
            assert disc["status"] == "connected"
            assert disc["tools"][0]["name"] == "read_note"

            call_res = client.post(
                f"/api/v1/mcp/servers/{sid}/call",
                json={"tool_name": "read_note", "arguments": {}},
            ).json()
            assert call_res["ok"] is True

        logs = client.get("/api/v1/mcp/logs").json()["logs"]
        assert any(l["server_id"] == sid and l["status"] == "succeeded" for l in logs)
        assert client.delete(f"/api/v1/mcp/servers/{sid}").status_code == 200


def test_voice_go_to_the_youtube():
    with TestClient(app) as client:
        res = client.post(
            "/api/v1/voice/interpret",
            json={"transcript": "go to the youtube."},
        ).json()
        assert res["intent"] == "navigate"
        assert res["url"] == "https://www.youtube.com"


def test_routines_library_and_companion_files():
    with TestClient(app) as client:
        # 1. Routines CRUD (daily, cron, app_event, email_trigger)
        r = client.post(
            "/api/v1/routines",
            json={
                "name": "Cron Digest",
                "schedule_type": "cron",
                "schedule_expr": "*/15 * * * *",
                "action_prompt": "Summarize top updates",
            },
        )
        assert r.status_code == 200
        rid = r.json()["id"]
        assert r.json()["next_run_at"] is not None

        ev_r = client.post(
            "/api/v1/routines",
            json={
                "name": "Nav Watcher",
                "schedule_type": "app_event",
                "schedule_expr": "on_tab_navigate",
                "action_prompt": "Log nav",
            },
        ).json()
        trig = client.post(
            "/api/v1/routines/events",
            json={"event_name": "on_tab_navigate", "payload": {"url": "https://example.com"}},
        ).json()
        assert ev_r["id"] in trig["triggered_routines"]

        assert client.delete(f"/api/v1/routines/{rid}").status_code == 200
        assert client.delete(f"/api/v1/routines/{ev_r['id']}").status_code == 200

        # 2. Library: Files, Projects + Tasks, Skills, Meetings, Use Cases
        f = client.post("/api/v1/library/files", json={"name": "spec.md", "content_text": "hello"}).json()
        assert any(x["id"] == f["id"] for x in client.get("/api/v1/library/files").json()["files"])
        client.delete(f"/api/v1/library/files/{f['id']}")

        proj = client.post("/api/v1/library/projects", json={"name": "Launch"}).json()
        task = client.post(f"/api/v1/library/projects/{proj['id']}/tasks", json={"title": "Ship"}).json()
        assert task["title"] == "Ship"
        client.delete(f"/api/v1/library/projects/{proj['id']}")

        assert len(client.get("/api/v1/library/skills").json()["skills"]) >= 5
        assert len(client.get("/api/v1/library/use-cases").json()["use_cases"]) >= 4

        m = client.post("/api/v1/library/meetings", json={"title": "Standup", "notes": "All good"}).json()
        assert m["title"] == "Standup"
        client.delete(f"/api/v1/library/meetings/{m['id']}")

        # 3. Companion roles + files
        agents = client.get("/api/v1/agents").json()["agents"]
        assert any(a.get("role") == "Recruiter" for a in agents)
        aid = agents[0]["id"]
        cf = client.post(
            f"/api/v1/agents/{aid}/files",
            json={"filename": "notes.txt", "content_text": "context"},
        ).json()
        assert any(x["id"] == cf["id"] for x in client.get(f"/api/v1/agents/{aid}/files").json()["files"])
        client.delete(f"/api/v1/agents/{aid}/files/{cf['id']}")
