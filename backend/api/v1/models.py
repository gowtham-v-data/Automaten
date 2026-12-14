import time
import uuid
from typing import List, Optional
import httpx
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from backend.database import get_conn
from backend.model_providers.client import SUPPORTED_PROVIDERS, ModelProviderError, generate_completion

router = APIRouter(prefix="/models", tags=["models"])


class ModelConfigRequest(BaseModel):
    name: str
    provider: str
    model: str
    endpoint: Optional[str] = ""
    api_key: Optional[str] = ""
    temperature: float = 0.3
    is_default: bool = True


class TestModelRequest(BaseModel):
    provider: str
    model: str
    endpoint: Optional[str] = ""
    api_key: Optional[str] = ""


def _mask_key(key: Optional[str]) -> str:
    if not key:
        return ""
    if len(key) <= 8:
        return "****"
    return f"{key[:4]}...{key[-4:]}"


@router.get("/providers")
async def get_providers():
    return {"providers": SUPPORTED_PROVIDERS}


@router.get("/configurations")
async def list_configurations():
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM model_configs ORDER BY is_default DESC, created_at DESC"
        ).fetchall()
        items = []
        for r in rows:
            d = dict(r)
            d["has_api_key"] = bool(d.get("api_key"))
            d["api_key"] = _mask_key(d.get("api_key"))
            d["is_default"] = bool(d["is_default"])
            items.append(d)
        return {"configurations": items}


@router.post("/configurations")
async def save_configuration(req: ModelConfigRequest):
    config_id = str(uuid.uuid4())
    now = int(time.time() * 1000)
    with get_conn() as conn:
        if req.is_default:
            conn.execute("UPDATE model_configs SET is_default = 0")
        conn.execute(
            """
            INSERT INTO model_configs (id, name, provider, model, endpoint, api_key, temperature, is_default, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                config_id,
                req.name.strip() or f"{req.provider} ({req.model})",
                req.provider.lower(),
                req.model.strip(),
                (req.endpoint or "").strip(),
                (req.api_key or "").strip(),
                req.temperature,
                1 if req.is_default else 0,
                now,
            ),
        )
    return {"id": config_id, "ok": True}


@router.post("/test")
async def test_connection(req: TestModelRequest):
    try:
        reply = await generate_completion(
            {
                "provider": req.provider,
                "model": req.model,
                "endpoint": req.endpoint,
                "api_key": req.api_key,
                "temperature": 0.1,
            },
            [{"role": "user", "content": "Reply with only: OK"}],
        )
        return {"ok": True, "reply": reply.strip()[:100]}
    except ModelProviderError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.post("/available")
async def list_available_models(req: TestModelRequest):
    provider = req.provider.lower()
    endpoint = (req.endpoint or "").rstrip("/")
    api_key = (req.api_key or "").strip()

    if provider in ("openai", "groq"):
        base = endpoint or (
            "https://api.groq.com/openai/v1" if provider == "groq" else "https://api.openai.com/v1"
        )
        if not api_key:
            raise HTTPException(status_code=400, detail="API key is required to fetch models.")
        try:
            async with httpx.AsyncClient(timeout=20.0) as client:
                resp = await client.get(
                    f"{base}/models",
                    headers={"Authorization": f"Bearer {api_key}"},
                )
        except httpx.RequestError as exc:
            raise HTTPException(status_code=400, detail=f"Could not reach {provider} endpoint: {exc}") from exc
        if resp.status_code >= 400:
            raise HTTPException(status_code=400, detail=f"Error {resp.status_code}: {resp.text[:300]}")
        data = resp.json()
        ids: List[str] = sorted([m["id"] for m in data.get("data", []) if m.get("id")])
        return {"models": ids}

    if provider == "gemini":
        if not api_key:
            raise HTTPException(status_code=400, detail="API key is required to fetch Gemini models.")
        base = endpoint or "https://generativelanguage.googleapis.com/v1beta"
        try:
            async with httpx.AsyncClient(timeout=20.0) as client:
                resp = await client.get(f"{base}/models", params={"key": api_key})
        except httpx.RequestError as exc:
            raise HTTPException(status_code=400, detail=f"Could not reach Gemini endpoint: {exc}") from exc
        if resp.status_code >= 400:
            raise HTTPException(status_code=400, detail=f"Gemini error {resp.status_code}: {resp.text[:300]}")
        data = resp.json()
        ids = sorted(
            [
                str(m["name"]).replace("models/", "")
                for m in data.get("models", [])
                if m.get("name") and "generateContent" in (m.get("supportedGenerationMethods") or [])
            ]
        )
        return {"models": ids or ["gemini-2.5-flash", "gemini-2.5-pro", "gemini-2.0-flash"]}

    if provider == "anthropic":
        if not api_key:
            raise HTTPException(status_code=400, detail="API key is required to fetch Anthropic models.")
        base = endpoint or "https://api.anthropic.com/v1"
        try:
            async with httpx.AsyncClient(timeout=20.0) as client:
                resp = await client.get(
                    f"{base}/models",
                    headers={"x-api-key": api_key, "anthropic-version": "2023-06-01"},
                )
        except httpx.RequestError as exc:
            raise HTTPException(status_code=400, detail=f"Could not reach Anthropic endpoint: {exc}") from exc
        if resp.status_code == 404:
            return {"models": ["claude-3-5-sonnet-latest", "claude-3-5-haiku-latest", "claude-3-7-sonnet-latest"]}
        if resp.status_code >= 400:
            raise HTTPException(status_code=400, detail=f"Anthropic error {resp.status_code}: {resp.text[:300]}")
        data = resp.json()
        ids = sorted([m["id"] for m in data.get("data", []) if m.get("id")])
        return {"models": ids or ["claude-3-5-sonnet-latest", "claude-3-5-haiku-latest"]}

    if provider == "ollama":
        base = endpoint or "http://127.0.0.1:11434"
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                resp = await client.get(f"{base}/api/tags")
        except httpx.RequestError as exc:
            raise HTTPException(
                status_code=400,
                detail=f"Could not connect to Ollama at {base}. Make sure Ollama is running locally.",
            ) from exc
        if resp.status_code >= 400:
            raise HTTPException(status_code=400, detail=f"Ollama error {resp.status_code}")
        data = resp.json()
        ids = sorted([m["name"] for m in data.get("models", []) if m.get("name")])
        if not ids:
            raise HTTPException(status_code=400, detail="No Ollama models found. Run 'ollama pull llama3.2' first.")
        return {"models": ids}

    raise HTTPException(status_code=400, detail=f"Unsupported provider: {provider}")
