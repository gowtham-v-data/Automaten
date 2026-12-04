import ipaddress
import re
from html import unescape
from typing import Any, Dict, List
from urllib.parse import parse_qs, quote_plus, urljoin, urlparse
import httpx
from fastapi import APIRouter, HTTPException, Query

router = APIRouter(prefix="/web", tags=["web"])


def _is_safe_public_url(url: str) -> bool:
    try:
        parsed = urlparse(url)
        if parsed.scheme not in ("http", "https") or not parsed.hostname:
            return False
        host = parsed.hostname.lower()
        if host in ("localhost", "127.0.0.1", "0.0.0.0", "::1"):
            return False
        try:
            ip = ipaddress.ip_address(host)
            if ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_reserved:
                return False
        except ValueError:
            pass
        return True
    except Exception:
        return False


def _strip_tags(html: str) -> str:
    cleaned = re.sub(r"<(script|style|noscript|svg)[^>]*>.*?</\1>", " ", html, flags=re.S | re.I)
    text = re.sub(r"<[^>]+>", " ", cleaned)
    text = unescape(re.sub(r"\s+", " ", text)).strip()
    return text


@router.get("/fetch")
async def fetch_web_page(url: str = Query(..., description="Public http/https URL to fetch")):
    target = url.strip()
    if not _is_safe_public_url(target):
        raise HTTPException(status_code=400, detail="Only public http/https URLs are allowed.")

    parsed = urlparse(target)
    # If Google Search URL, query DuckDuckGo HTML so real search results render cleanly without bot wall
    fetch_url = target
    if "google." in (parsed.hostname or "") and parsed.path == "/search":
        q = (parse_qs(parsed.query).get("q") or [""])[0]
        if q:
            fetch_url = f"https://html.duckduckgo.com/html/?q={quote_plus(q)}"

    try:
        async with httpx.AsyncClient(timeout=12.0, follow_redirects=True) as client:
            resp = await client.get(
                fetch_url,
                headers={
                    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0 Safari/537.36",
                    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
                },
            )
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Failed to fetch URL: {exc}") from exc

    html = resp.text or ""
    title_match = re.search(r"<title[^>]*>(.*?)</title>", html, re.S | re.I)
    title = unescape(re.sub(r"\s+", " ", title_match.group(1))).strip() if title_match else target

    meta_match = re.search(
        r'<meta[^>]+name=["\']description["\'][^>]+content=["\']([^"\']*)["\']',
        html,
        re.I,
    )
    meta_desc = unescape(meta_match.group(1)).strip() if meta_match else ""

    links: List[Dict[str, str]] = []
    seen = set()
    for href, label_raw in re.findall(r'<a[^>]+href=["\']([^"\']+)["\'][^>]*>(.*?)</a>', html, re.S | re.I):
        abs_url = urljoin(str(resp.url), href.strip())
        if not abs_url.startswith(("http://", "https://")) or abs_url in seen:
            continue
        label = unescape(re.sub(r"<[^>]+>", "", label_raw)).strip()
        if not label or len(label) < 2:
            continue
        seen.add(abs_url)
        links.append({"title": label[:120], "url": abs_url})
        if len(links) >= 40:
            break

    text_content = _strip_tags(html)[:12000]

    youtube_videos: List[Dict[str, str]] = []
    if "youtube.com" in (parsed.hostname or ""):
        seen_vids = set()
        for vid, vtitle in re.findall(
            r'"videoId"\s*:\s*"([a-zA-Z0-9_-]{11})".{0,400}?"title"\s*:\s*\{\s*"runs"\s*:\s*\[\s*\{\s*"text"\s*:\s*"([^"]+)"',
            html,
            re.S,
        ):
            if vid in seen_vids:
                continue
            seen_vids.add(vid)
            youtube_videos.append(
                {
                    "video_id": vid,
                    "title": unescape(vtitle),
                    "url": f"https://www.youtube.com/watch?v={vid}",
                    "thumbnail": f"https://i.ytimg.com/vi/{vid}/hqdefault.jpg",
                }
            )
            if len(youtube_videos) >= 18:
                break

    return {
        "ok": True,
        "url": target,
        "final_url": str(resp.url),
        "status_code": resp.status_code,
        "title": title,
        "meta_description": meta_desc,
        "text_content": text_content,
        "links": links,
        "youtube_videos": youtube_videos,
    }
