import json
from pathlib import Path
from typing import Any, Dict, Optional
import httpx
from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse

router = APIRouter(prefix="/download", tags=["download"])

GITHUB_RELEASES_LATEST = "https://api.github.com/repos/gowtham-v-data/Automaten/releases/latest"


def _get_app_version() -> str:
    try:
        pkg_path = Path(__file__).resolve().parents[3] / "package.json"
        if pkg_path.exists():
            data = json.loads(pkg_path.read_text(encoding="utf-8"))
            ver = str(data.get("version", "")).strip()
            if ver:
                return ver
    except Exception:
        pass
    return "0.1.29"


async def _resolve_windows_asset() -> Dict[str, Any]:
    ver = _get_app_version()
    filename = f"Automaten.Setup.{ver}.exe"
    direct_url = f"https://github.com/gowtham-v-data/Automaten/releases/download/v{ver}/{filename}"

    # 1. Try direct GitHub release asset URL first (no api.github.com rate limit)
    async with httpx.AsyncClient(timeout=15.0, follow_redirects=True) as client:
        try:
            head = await client.head(direct_url, headers={"User-Agent": "Automaten-Backend"})
            if head.status_code < 400:
                return {
                    "name": filename,
                    "url": direct_url,
                    "size": head.headers.get("Content-Length"),
                }
        except Exception:
            pass

        # 2. Fallback to GitHub Releases API only if versioned tag asset isn't ready yet
        resp = await client.get(
            GITHUB_RELEASES_LATEST,
            headers={"Accept": "application/vnd.github+json", "User-Agent": "Automaten-Backend"},
        )
        if resp.status_code >= 400:
            raise HTTPException(
                status_code=502,
                detail=f"Release asset not reachable yet (status {resp.status_code}). Please try All GitHub Releases.",
            )
        data = resp.json()
        assets = data.get("assets") or []
        exe_asset: Optional[Dict[str, Any]] = next(
            (a for a in assets if str(a.get("name", "")).lower().endswith(".exe")),
            None,
        )
        if not exe_asset or not exe_asset.get("browser_download_url"):
            raise HTTPException(status_code=404, detail="No Windows installer found in latest release.")
        return {
            "name": exe_asset["name"],
            "url": exe_asset["browser_download_url"],
            "size": exe_asset.get("size"),
        }


@router.get("/windows")
async def download_windows_installer():
    """Stream the latest Windows .exe installer via Render so ISP/CDN resets on GitHub are bypassed."""
    asset = await _resolve_windows_asset()
    filename = asset["name"]
    download_url = asset["url"]

    client = httpx.AsyncClient(timeout=httpx.Timeout(30.0, read=120.0), follow_redirects=True)
    req = client.build_request("GET", download_url, headers={"User-Agent": "Automaten-Backend"})
    upstream = await client.send(req, stream=True)

    if upstream.status_code >= 400:
        await upstream.aclose()
        await client.aclose()
        raise HTTPException(status_code=502, detail=f"Upstream release server returned {upstream.status_code}")

    async def stream_bytes():
        try:
            async for chunk in upstream.aiter_bytes(chunk_size=65536):
                yield chunk
        finally:
            await upstream.aclose()
            await client.aclose()

    headers = {
        "Content-Disposition": f'attachment; filename="{filename}"',
        "Cache-Control": "no-store",
    }
    content_len = upstream.headers.get("Content-Length") or (str(asset["size"]) if asset.get("size") else None)
    if content_len:
        headers["Content-Length"] = content_len

    return StreamingResponse(
        stream_bytes(),
        media_type="application/octet-stream",
        headers=headers,
    )
