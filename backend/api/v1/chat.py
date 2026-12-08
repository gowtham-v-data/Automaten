import time
import uuid
from typing import Any, Dict, Optional
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from backend.agents.assistant import run_chat, summarize_page
from backend.database import clear_chat_messages, list_chat_messages, save_chat_message
from backend.model_providers.client import ModelProviderError

router = APIRouter(prefix="/chat", tags=["chat"])


class ChatRequest(BaseModel):
    message: str
    page_context: Optional[Dict[str, Any]] = None


class SummarizeRequest(BaseModel):
    page_context: Dict[str, Any]


class ImprovePromptRequest(BaseModel):
    prompt: str
    framework: str = "browser_task"  # browser_task | costar | risen | research


FRAMEWORK_INSTRUCTIONS = {
    "browser_task": (
        "Rewrite the user's rough instruction into an unambiguous, step-by-step browser automation prompt "
        "(1. Target URL / entry point, 2. Exact UI or keyboard actions, 3. Exact data/values to enter, "
        "4. Verification & expected final output)."
    ),
    "costar": (
        "Rewrite the prompt using the CO-STAR framework:\n"
        "- Context\n- Objective\n- Style\n- Tone\n- Audience\n- Response Format"
    ),
    "risen": (
        "Rewrite the prompt using the RISEN framework:\n"
        "- Role\n- Instructions\n- Steps\n- End Goal\n- Narrowing / Constraints"
    ),
    "research": (
        "Rewrite the prompt into a structured research & verification brief specifying: "
        "scope, comparison criteria, accuracy/verification requirements, and required References section."
    ),
}


@router.get("/history")
async def get_chat_history():
    return {"messages": list_chat_messages(50)}


@router.delete("/history")
async def delete_chat_history():
    clear_chat_messages()
    return {"ok": True}


@router.post("")
async def chat(req: ChatRequest):
    if not req.message.strip():
        raise HTTPException(status_code=400, detail="Message cannot be empty.")

    history_rows = list_chat_messages(10)
    history = [{"role": r["role"], "content": r["content"]} for r in history_rows]

    page_url = req.page_context.get("url") if req.page_context else None
    page_title = req.page_context.get("title") if req.page_context else None

    user_msg = save_chat_message(
        str(uuid.uuid4()), "user", req.message.strip(), page_url, page_title
    )

    try:
        reply = await run_chat(req.message.strip(), history, req.page_context)
    except ModelProviderError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc

    assistant_msg = save_chat_message(
        str(uuid.uuid4()), "assistant", reply, page_url, page_title
    )
    return {"user_message": user_msg, "assistant_message": assistant_msg}


@router.post("/summarize")
async def summarize(req: SummarizeRequest):
    page_url = req.page_context.get("url")
    page_title = req.page_context.get("title")

    if not page_url or page_url == "orbit://newtab":
        raise HTTPException(status_code=400, detail="Open a webpage first to summarize it.")

    save_chat_message(
        str(uuid.uuid4()),
        "user",
        f"Summarize this page: {page_title or page_url}",
        page_url,
        page_title,
    )

    try:
        summary = await summarize_page(req.page_context)
    except ModelProviderError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc

    assistant_msg = save_chat_message(
        str(uuid.uuid4()), "assistant", summary, page_url, page_title
    )

    # Auto-save summarized webpage into "Learning History" Knowledge Base
    saved_to_kb = False
    try:
        from backend.database import get_conn
        from backend.rag.pipeline import ingest_document
        kb_id = "learning-history-kb"
        now = int(time.time() * 1000)
        with get_conn() as conn:
            exists = conn.execute("SELECT id FROM knowledge_bases WHERE id = ?", (kb_id,)).fetchone()
            if not exists:
                conn.execute(
                    "INSERT INTO knowledge_bases (id, name, description, access_scope, created_at, updated_at) VALUES (?, ?, ?, 'private', ?, ?)",
                    (kb_id, "Learning History", "Automatically saved summaries of pages you studied.", now, now),
                )
        ingest_document(
            kb_id=kb_id,
            title=page_title or page_url or "Studied Webpage",
            source_type="learning",
            source_uri=page_url or "",
            raw_text=f"# {page_title or page_url}\nURL: {page_url}\n\n{summary}",
        )
        saved_to_kb = True
    except Exception:
        pass

    return {"summary": summary, "assistant_message": assistant_msg, "saved_to_kb": saved_to_kb}


@router.post("/improve-prompt")
async def improve_prompt(req: ImprovePromptRequest):
    raw_prompt = req.prompt.strip()
    if not raw_prompt:
        raise HTTPException(status_code=400, detail="Prompt cannot be empty.")

    from backend.database import get_default_model_config
    from backend.model_providers.client import generate_completion

    cfg = get_default_model_config()
    if not cfg:
        raise HTTPException(status_code=503, detail="No default model configuration found.")

    fw = req.framework.lower()
    guide = FRAMEWORK_INSTRUCTIONS.get(fw, FRAMEWORK_INSTRUCTIONS["browser_task"])

    try:
        improved = await generate_completion(
            cfg,
            [
                {
                    "role": "user",
                    "content": (
                        f"Framework instructions:\n{guide}\n\n"
                        f"Original user prompt:\n{raw_prompt}\n\n"
                        "Preserve ALL exact user-provided names, values, numbers, URLs, and ordering verbatim. "
                        "Return ONLY the improved prompt text, ready to execute."
                    ),
                }
            ],
            system_prompt="You are an expert Prompt Engineer. Output only the improved prompt with no preamble.",
        )
        return {"improved_prompt": improved.strip(), "framework": fw}
    except ModelProviderError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
