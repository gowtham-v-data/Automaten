import asyncio
import json
import re
from typing import Any, Dict, List, Optional
import httpx


SUPPORTED_PROVIDERS = [
    {
        "id": "openai",
        "name": "OpenAI",
        "default_endpoint": "https://api.openai.com/v1",
        "default_model": "gpt-4o-mini",
        "requires_key": True,
    },
    {
        "id": "gemini",
        "name": "Google Gemini",
        "default_endpoint": "https://generativelanguage.googleapis.com/v1beta",
        "default_model": "gemini-2.5-flash",
        "requires_key": True,
    },
    {
        "id": "anthropic",
        "name": "Anthropic Claude",
        "default_endpoint": "https://api.anthropic.com/v1",
        "default_model": "claude-3-5-sonnet-latest",
        "requires_key": True,
    },
    {
        "id": "groq",
        "name": "Groq",
        "default_endpoint": "https://api.groq.com/openai/v1",
        "default_model": "llama-3.3-70b-versatile",
        "requires_key": True,
    },
    {
        "id": "ollama",
        "name": "Ollama (Local)",
        "default_endpoint": "http://127.0.0.1:11434",
        "default_model": "llama3.2",
        "requires_key": False,
    },
]


class ModelProviderError(Exception):
    pass


async def generate_completion(
    config: Dict[str, Any],
    messages: List[Dict[str, str]],
    system_prompt: Optional[str] = None,
    json_mode: bool = False,
) -> str:
    provider = (config.get("provider") or "ollama").lower()
    model = config.get("model") or "llama3.2"
    endpoint = (config.get("endpoint") or "").rstrip("/")
    api_key = config.get("api_key") or ""
    temperature = float(config.get("temperature", 0.3))

    if provider == "openai":
        return await _call_openai(
            endpoint or "https://api.openai.com/v1",
            api_key,
            model,
            messages,
            system_prompt,
            temperature,
            json_mode,
        )
    if provider == "gemini":
        return await _call_gemini(
            endpoint or "https://generativelanguage.googleapis.com/v1beta",
            api_key,
            model,
            messages,
            system_prompt,
            temperature,
            json_mode,
        )
    if provider == "anthropic":
        return await _call_anthropic(
            endpoint or "https://api.anthropic.com/v1",
            api_key,
            model,
            messages,
            system_prompt,
            temperature,
        )
    if provider == "groq":
        if not api_key:
            raise ModelProviderError("Groq API key is not configured.")
        return await _call_openai(
            endpoint or "https://api.groq.com/openai/v1",
            api_key,
            model,
            messages,
            system_prompt,
            temperature,
            json_mode,
            provider_label="Groq",
        )
    if provider == "ollama":
        return await _call_ollama(
            endpoint or "http://127.0.0.1:11434",
            model,
            messages,
            system_prompt,
            temperature,
            json_mode,
        )
    raise ModelProviderError(f"Unsupported provider: {provider}")


async def _call_openai(
    endpoint: str,
    api_key: str,
    model: str,
    messages: List[Dict[str, str]],
    system_prompt: Optional[str],
    temperature: float,
    json_mode: bool,
    provider_label: str = "OpenAI",
) -> str:
    if not api_key:
        raise ModelProviderError(f"{provider_label} API key is not configured.")

    payload_msgs = []
    if system_prompt:
        payload_msgs.append({"role": "system", "content": system_prompt})
    payload_msgs.extend(messages)

    body: Dict[str, Any] = {
        "model": model,
        "messages": payload_msgs,
        "temperature": temperature,
    }
    if json_mode:
        body["response_format"] = {"type": "json_object"}

    async with httpx.AsyncClient(timeout=60.0) as client:
        for attempt in range(3):
            resp = await client.post(
                f"{endpoint}/chat/completions",
                headers={
                    "Authorization": f"Bearer {api_key}",
                    "Content-Type": "application/json",
                },
                json=body,
            )
            if resp.status_code == 429 and attempt < 2:
                wait_match = re.search(r"try again in ([\d.]+)s", resp.text, re.IGNORECASE)
                wait_s = float(wait_match.group(1)) + 1.0 if wait_match else 15.0 * (attempt + 1)
                await asyncio.sleep(min(max(wait_s, 2.0), 45.0))
                continue
            if resp.status_code == 400 and "response_format" in body:
                body.pop("response_format", None)
                continue
            if resp.status_code == 400 and ("tool_use_failed" in resp.text or "Tool choice is none" in resp.text):
                if not any(m.get("content", "").startswith("[NO_TOOLS]") for m in body["messages"]):
                    body["messages"] = list(body["messages"]) + [
                        {
                            "role": "system",
                            "content": "[NO_TOOLS] Do not call any tools or functions. Answer directly in plain text/Markdown.",
                        }
                    ]
                    continue
            if resp.status_code >= 400:
                raise ModelProviderError(f"{provider_label} error {resp.status_code}: {resp.text[:300]}")
            data = resp.json()
            return data["choices"][0]["message"]["content"]
    raise ModelProviderError(f"{provider_label} rate limit exceeded after retries.")


async def _call_gemini(
    endpoint: str,
    api_key: str,
    model: str,
    messages: List[Dict[str, str]],
    system_prompt: Optional[str],
    temperature: float,
    json_mode: bool,
) -> str:
    if not api_key:
        raise ModelProviderError("Google Gemini API key is not configured.")

    contents = []
    for m in messages:
        role = "model" if m["role"] == "assistant" else "user"
        contents.append({"role": role, "parts": [{"text": m["content"]}]})

    body: Dict[str, Any] = {
        "contents": contents,
        "generationConfig": {"temperature": temperature},
    }
    if system_prompt:
        body["systemInstruction"] = {"parts": [{"text": system_prompt}]}
    if json_mode:
        body["generationConfig"]["responseMimeType"] = "application/json"

    url = f"{endpoint}/models/{model}:generateContent?key={api_key}"
    async with httpx.AsyncClient(timeout=60.0) as client:
        resp = await client.post(url, json=body)
        if resp.status_code >= 400:
            raise ModelProviderError(f"Gemini error {resp.status_code}: {resp.text[:300]}")
        data = resp.json()
        candidates = data.get("candidates") or []
        if not candidates:
            raise ModelProviderError("Gemini returned no candidates.")
        parts = candidates[0].get("content", {}).get("parts", [])
        return "".join(p.get("text", "") for p in parts)


async def _call_anthropic(
    endpoint: str,
    api_key: str,
    model: str,
    messages: List[Dict[str, str]],
    system_prompt: Optional[str],
    temperature: float,
) -> str:
    if not api_key:
        raise ModelProviderError("Anthropic API key is not configured.")

    body: Dict[str, Any] = {
        "model": model,
        "max_tokens": 2048,
        "temperature": temperature,
        "messages": [
            {"role": "assistant" if m["role"] == "assistant" else "user", "content": m["content"]}
            for m in messages
        ],
    }
    if system_prompt:
        body["system"] = system_prompt

    async with httpx.AsyncClient(timeout=60.0) as client:
        resp = await client.post(
            f"{endpoint}/messages",
            headers={
                "x-api-key": api_key,
                "anthropic-version": "2023-06-01",
                "Content-Type": "application/json",
            },
            json=body,
        )
        if resp.status_code >= 400:
            raise ModelProviderError(f"Anthropic error {resp.status_code}: {resp.text[:300]}")
        data = resp.json()
        return "".join(b.get("text", "") for b in data.get("content", []) if b.get("type") == "text")


async def _call_ollama(
    endpoint: str,
    model: str,
    messages: List[Dict[str, str]],
    system_prompt: Optional[str],
    temperature: float,
    json_mode: bool,
) -> str:
    payload_msgs = []
    if system_prompt:
        payload_msgs.append({"role": "system", "content": system_prompt})
    payload_msgs.extend(messages)

    body: Dict[str, Any] = {
        "model": model,
        "messages": payload_msgs,
        "stream": False,
        "options": {"temperature": temperature},
    }
    if json_mode:
        body["format"] = "json"

    try:
        async with httpx.AsyncClient(timeout=60.0) as client:
            resp = await client.post(f"{endpoint}/api/chat", json=body)
            if resp.status_code >= 400:
                raise ModelProviderError(f"Ollama error {resp.status_code}: {resp.text[:300]}")
            data = resp.json()
            return data.get("message", {}).get("content", "")
    except httpx.ConnectError as exc:
        raise ModelProviderError(
            f"Cannot connect to Ollama at {endpoint}. Start Ollama or configure OpenAI/Gemini/Claude in the Models tab."
        ) from exc
    except json.JSONDecodeError as exc:
        raise ModelProviderError("Invalid JSON response from Ollama.") from exc
