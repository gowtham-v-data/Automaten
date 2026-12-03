import re
from typing import Any, Dict, Optional
import httpx
from fastapi import APIRouter, File, HTTPException, UploadFile
from pydantic import BaseModel
from backend.agents.assistant import _extract_json_object
from backend.database import get_conn, get_default_model_config
from backend.model_providers.client import generate_completion

router = APIRouter(prefix="/voice", tags=["voice"])

SITE_SHORTCUTS = {
    "github": "https://github.com",
    "google": "https://www.google.com",
    "youtube": "https://www.youtube.com",
    "wikipedia": "https://www.wikipedia.org",
    "gmail": "https://mail.google.com",
    "reddit": "https://www.reddit.com",
    "linkedin": "https://www.linkedin.com",
    "twitter": "https://x.com",
    "x": "https://x.com",
    "chatgpt": "https://chatgpt.com",
    "amazon": "https://www.amazon.com",
    "netflix": "https://www.netflix.com",
    "spotify": "https://open.spotify.com",
}


class VoiceInterpretRequest(BaseModel):
    transcript: str
    page_context: Optional[Dict[str, Any]] = None


def _get_stt_config() -> Optional[Dict[str, Any]]:
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM model_configs ORDER BY is_default DESC, created_at DESC"
        ).fetchall()
        for r in rows:
            d = dict(r)
            if (d.get("provider") or "").lower() in ("groq", "openai") and d.get("api_key"):
                return d
    return None


@router.post("/transcribe")
async def transcribe_audio(file: UploadFile = File(...)):
    cfg = _get_stt_config()
    if not cfg:
        raise HTTPException(
            status_code=400,
            detail="Configure a Groq or OpenAI API key in AI -> Models to enable Whisper voice transcription.",
        )

    provider = (cfg.get("provider") or "").lower()
    api_key = cfg["api_key"]
    endpoint = (cfg.get("endpoint") or "").rstrip("/")
    if provider == "groq":
        url = f"{endpoint or 'https://api.groq.com/openai/v1'}/audio/transcriptions"
        stt_model = "whisper-large-v3-turbo"
    else:
        url = f"{endpoint or 'https://api.openai.com/v1'}/audio/transcriptions"
        stt_model = "whisper-1"

    audio_bytes = await file.read()
    if not audio_bytes:
        raise HTTPException(status_code=400, detail="Empty audio recording.")

    async with httpx.AsyncClient(timeout=30.0) as client:
        resp = await client.post(
            url,
            headers={"Authorization": f"Bearer {api_key}"},
            data={"model": stt_model, "language": "en"},
            files={"file": (file.filename or "voice.webm", audio_bytes, file.content_type or "audio/webm")},
        )
        if resp.status_code >= 400:
            raise HTTPException(status_code=502, detail=f"STT error {resp.status_code}: {resp.text[:250]}")
        data = resp.json()
        return {"transcript": (data.get("text") or "").strip()}


@router.post("/interpret")
async def interpret_voice_command(req: VoiceInterpretRequest):
    text = req.transcript.strip()
    if not text:
        raise HTTPException(status_code=400, detail="Transcript cannot be empty.")

    lower = text.lower()

    # Fast deterministic browser voice commands
    if lower in ("go back", "back", "previous page"):
        return {"intent": "back", "spoken_reply": "Going back."}
    if lower in ("go forward", "forward", "next page"):
        return {"intent": "forward", "spoken_reply": "Going forward."}
    if lower in ("reload", "refresh", "refresh page", "reload page"):
        return {"intent": "reload", "spoken_reply": "Reloading the page."}
    if lower in ("new tab", "open new tab"):
        return {"intent": "new_tab", "spoken_reply": "Opening a new tab."}
    if "summarize" in lower and ("page" in lower or "this" in lower or "site" in lower):
        return {"intent": "summarize", "spoken_reply": "Summarizing the current page."}

    open_match = re.match(r"^(?:open|go to|navigate to|visit|launch)\s+(.+)$", lower)
    if open_match:
        target = open_match.group(1).strip().rstrip(".!?")
        target = re.sub(r"^(?:the|a|an)\s+", "", target)
        target = re.sub(r"\s+(?:website|site|page|please)$", "", target).strip()
        url = SITE_SHORTCUTS.get(target, target)
        return {
            "intent": "navigate",
            "url": url,
            "spoken_reply": f"Opening {target}.",
        }

    search_match = re.match(r"^(?:search for|search|look up)\s+(.+)$", lower)
    if search_match:
        q = search_match.group(1).strip()
        return {
            "intent": "navigate",
            "url": q,
            "spoken_reply": f"Searching for {q}.",
        }

    # LLM fallback for natural-language voice instructions
    config = get_default_model_config()
    if config:
        try:
            prompt = (
                f"Voice transcript: {text}\n\n"
                "Classify this voice command into ONE JSON object:\n"
                '{"intent": "navigate" | "back" | "forward" | "reload" | "new_tab" | "summarize" | "chat", '
                '"url": "optional url or search query", "spoken_reply": "short confirmation"}'
            )
            raw = await generate_completion(
                config,
                [{"role": "user", "content": prompt}],
                system_prompt="You are a voice command router. Return only valid JSON.",
                json_mode=True,
            )
            parsed = _extract_json_object(raw)
            if parsed.get("intent"):
                return parsed
        except Exception:
            pass

    return {
        "intent": "chat",
        "message": text,
        "spoken_reply": "Sending your question to the AI assistant.",
    }
