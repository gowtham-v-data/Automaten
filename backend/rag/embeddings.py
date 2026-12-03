import hashlib
import math
import re
from typing import Any, Dict, List, Optional
import httpx
import numpy as np

LOCAL_DIM = 384


def _local_hash_embedding(text: str, dim: int = LOCAL_DIM) -> List[float]:
    """
    Deterministic, zero-dependency dense embedding using hashed word + character-trigram
    features with L2 normalization. Works offline and with any chat provider (e.g., Groq).
    """
    vec = np.zeros(dim, dtype=np.float32)
    tokens = re.findall(r"[a-z0-9_]+", text.lower())
    if not tokens:
        return vec.tolist()

    for tok in tokens:
        h = int(hashlib.md5(tok.encode("utf-8")).hexdigest(), 16)
        idx = h % dim
        sign = 1.0 if ((h >> 8) & 1) == 0 else -1.0
        vec[idx] += sign

        if len(tok) >= 4:
            for i in range(len(tok) - 2):
                tri = tok[i : i + 3]
                th = int(hashlib.md5(tri.encode("utf-8")).hexdigest(), 16)
                vec[th % dim] += 0.35 * (1.0 if ((th >> 8) & 1) == 0 else -1.0)

    norm = float(np.linalg.norm(vec))
    if norm > 0:
        vec /= norm
    return vec.tolist()


async def generate_embedding(text: str, model_config: Optional[Dict[str, Any]] = None) -> List[float]:
    if not text.strip():
        return [0.0] * LOCAL_DIM

    if model_config:
        provider = (model_config.get("provider") or "").lower()
        api_key = (model_config.get("api_key") or "").strip()
        endpoint = (model_config.get("endpoint") or "").rstrip("/")

        if provider == "openai" and api_key:
            try:
                async with httpx.AsyncClient(timeout=20.0) as client:
                    resp = await client.post(
                        f"{endpoint or 'https://api.openai.com/v1'}/embeddings",
                        headers={"Authorization": f"Bearer {api_key}"},
                        json={"model": "text-embedding-3-small", "input": text[:8000]},
                    )
                    if resp.status_code == 200:
                        return resp.json()["data"][0]["embedding"]
            except Exception:
                pass

        if provider == "ollama":
            try:
                async with httpx.AsyncClient(timeout=15.0) as client:
                    resp = await client.post(
                        f"{endpoint or 'http://127.0.0.1:11434'}/api/embeddings",
                        json={"model": model_config.get("model") or "nomic-embed-text", "prompt": text[:8000]},
                    )
                    if resp.status_code == 200 and resp.json().get("embedding"):
                        return resp.json()["embedding"]
            except Exception:
                pass

    return _local_hash_embedding(text)


def cosine_similarity(a: List[float], b: List[float]) -> float:
    if not a or not b or len(a) != len(b):
        return 0.0
    va = np.asarray(a, dtype=np.float32)
    vb = np.asarray(b, dtype=np.float32)
    denom = float(np.linalg.norm(va) * np.linalg.norm(vb))
    if denom == 0.0 or math.isnan(denom):
        return 0.0
    return float(np.dot(va, vb) / denom)
