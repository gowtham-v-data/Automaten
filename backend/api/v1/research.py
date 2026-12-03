import csv
import io
import json
import re
import time
import uuid
from typing import Any, Dict, List, Optional
from urllib.parse import quote_plus
import httpx
from fastapi import APIRouter, HTTPException
from fastapi.responses import PlainTextResponse
from pydantic import BaseModel
from backend.agents.assistant import _extract_json_object, _format_page_context
from backend.database import get_conn, get_default_model_config
from backend.model_providers.client import ModelProviderError, generate_completion

router = APIRouter(prefix="/research", tags=["research"])


class ResearchRequest(BaseModel):
    topic: str
    page_context: Optional[Dict[str, Any]] = None


async def _fetch_web_snippets(query: str) -> tuple[str, List[str]]:
    """Fetch live web search snippets & URLs via DuckDuckGo HTML (best-effort, non-blocking fallback)."""
    snippets: List[str] = []
    urls: List[str] = []
    try:
        async with httpx.AsyncClient(timeout=8.0, follow_redirects=True) as client:
            resp = await client.get(
                f"https://html.duckduckgo.com/html/?q={quote_plus(query)}",
                headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) ProjectOrbit/0.2"},
            )
            if resp.status_code == 200:
                html = resp.text
                links = re.findall(r'class="result__a"[^>]*href="([^"]+)"[^>]*>(.*?)</a>', html, re.S)
                descs = re.findall(r'class="result__snippet"[^>]*>(.*?)</a>', html, re.S)
                for idx, (href, title_raw) in enumerate(links[:5]):
                    title = re.sub(r"<[^>]+>", "", title_raw).strip()
                    desc = re.sub(r"<[^>]+>", "", descs[idx]).strip() if idx < len(descs) else ""
                    if href.startswith("http"):
                        urls.append(href)
                        snippets.append(f"- **{title}** ({href}): {desc}")
    except Exception:
        pass
    return ("\n".join(snippets) if snippets else ""), urls


@router.post("/runs")
async def run_research(req: ResearchRequest):
    topic = req.topic.strip()
    if not topic:
        raise HTTPException(status_code=400, detail="Research topic is required.")

    config = get_default_model_config()
    if not config:
        raise ModelProviderError("No default model configuration found.")

    try:
        # 1. Generate sub-questions
        q_prompt = (
            f"Research Topic: {topic}\n"
            "Generate 3-5 focused research sub-questions to investigate this topic thoroughly.\n"
            'Return ONLY JSON: {"questions": ["...", "..."]}'
        )
        q_raw = await generate_completion(
            config,
            [{"role": "user", "content": q_prompt}],
            system_prompt="You are a Research Planner. Return only valid JSON.",
            json_mode=True,
        )
        questions: List[str] = _extract_json_object(q_raw).get("questions") or [topic]

        # 2. Fetch live web snippets + include active tab context
        web_block, web_urls = await _fetch_web_snippets(topic)
        page_block = ""
        if req.page_context and req.page_context.get("url") not in (None, "", "orbit://newtab"):
            page_block = f"\n{_format_page_context(req.page_context, max_chars=3000)}\n"
        if web_block:
            page_block += f"\nLive Web Search Results:\n{web_block}\n"

        report_prompt = (
            f"Topic: {topic}\n"
            f"Sub-questions:\n" + "\n".join(f"- {q}" for q in questions) + "\n"
            f"{page_block}\n"
            "Write a comprehensive, accurate Markdown research report with:\n"
            "## Executive Summary\n"
            "## Detailed Findings & Comparison (use ### subsections and '- **Key:** Value' bullets)\n"
            "## Verification & Limitations\n"
            "## References (bulletted list of official URLs/sources; mark any uncertain items as unverified)."
        )
        report_md = await generate_completion(
            config,
            [{"role": "user", "content": report_prompt}],
            system_prompt=(
                "You are Project Orbit's Autonomous Research Agent. "
                "Never fabricate statistics or URLs; clearly mark unverified claims."
            ),
        )
    except ModelProviderError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc

    citations: List[str] = list(web_urls)
    if req.page_context and req.page_context.get("url") not in (None, "", "orbit://newtab"):
        citations.append(req.page_context["url"])

    report_id = str(uuid.uuid4())
    now = int(time.time() * 1000)
    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO research_reports (id, topic, sub_questions, report_markdown, citations, status, created_at)
            VALUES (?, ?, ?, ?, ?, 'completed', ?)
            """,
            (report_id, topic, json.dumps(questions), report_md, json.dumps(citations), now),
        )

    return {
        "id": report_id,
        "topic": topic,
        "sub_questions": questions,
        "report_markdown": report_md,
        "citations": citations,
        "status": "completed",
        "created_at": now,
    }


@router.get("/runs")
async def list_research_runs():
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT id, topic, status, created_at FROM research_reports ORDER BY created_at DESC LIMIT 25"
        ).fetchall()
        return {"reports": [dict(r) for r in rows]}


@router.get("/runs/{report_id}")
async def get_research_run(report_id: str):
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM research_reports WHERE id = ?", (report_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Research report not found.")
        d = dict(row)
        d["sub_questions"] = json.loads(d["sub_questions"]) if d.get("sub_questions") else []
        d["citations"] = json.loads(d["citations"]) if d.get("citations") else []
        return d


@router.get("/runs/{report_id}/export")
async def export_research_run(report_id: str, format: str = "md"):
    report = await get_research_run(report_id)
    fmt = format.lower()

    if fmt == "md":
        return PlainTextResponse(
            report["report_markdown"],
            media_type="text/markdown",
            headers={"Content-Disposition": f'attachment; filename="orbit-report-{report_id[:8]}.md"'},
        )

    if fmt == "csv":
        buf = io.StringIO()
        writer = csv.writer(buf)
        writer.writerow(["topic", "sub_questions", "report_markdown", "citations"])
        writer.writerow(
            [
                report["topic"],
                " | ".join(report["sub_questions"]),
                report["report_markdown"],
                " | ".join(report["citations"]),
            ]
        )
        return PlainTextResponse(
            buf.getvalue(),
            media_type="text/csv",
            headers={"Content-Disposition": f'attachment; filename="orbit-report-{report_id[:8]}.csv"'},
        )

    return PlainTextResponse(
        f"TOPIC: {report['topic']}\n\n{report['report_markdown']}",
        media_type="text/plain",
        headers={"Content-Disposition": f'attachment; filename="orbit-report-{report_id[:8]}.txt"'},
    )
