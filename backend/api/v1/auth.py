import hashlib
import hmac
import secrets
import time
import uuid
from typing import Any, Dict, Optional
import httpx
from fastapi import APIRouter, Header, HTTPException
from pydantic import BaseModel
from backend.database import get_conn

router = APIRouter(prefix="/auth", tags=["auth"])


class SignupRequest(BaseModel):
    name: str
    email: str
    password: str


class LoginRequest(BaseModel):
    email: str
    password: str


class GoogleAuthRequest(BaseModel):
    credential: Optional[str] = None
    access_token: Optional[str] = None


def _hash_password(password: str, salt: Optional[str] = None) -> str:
    salt = salt or secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 120_000)
    return f"{salt}${dk.hex()}"


def _verify_password(password: str, stored_hash: str) -> bool:
    if "$" not in stored_hash:
        return False
    salt, expected = stored_hash.split("$", 1)
    candidate = _hash_password(password, salt).split("$", 1)[1]
    return hmac.compare_digest(candidate, expected)


def _create_session(user_id: str) -> str:
    token = secrets.token_urlsafe(32)
    now = int(time.time() * 1000)
    expires = now + 30 * 24 * 3600 * 1000  # 30 days
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO user_sessions (token, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)",
            (token, user_id, expires, now),
        )
    return token


def _public_user(row: Any) -> Dict[str, Any]:
    d = dict(row)
    d.pop("password_hash", None)
    return d


@router.post("/signup")
async def signup(req: SignupRequest):
    email = req.email.strip().lower()
    name = req.name.strip()
    if not email or "@" not in email:
        raise HTTPException(status_code=400, detail="Valid email is required.")
    if len(req.password) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters.")
    if not name:
        name = email.split("@")[0]

    with get_conn() as conn:
        existing = conn.execute("SELECT id FROM users WHERE email = ?", (email,)).fetchone()
        if existing:
            raise HTTPException(status_code=409, detail="An account with this email already exists.")
        uid = str(uuid.uuid4())
        now = int(time.time() * 1000)
        conn.execute(
            "INSERT INTO users (id, email, name, password_hash, provider, avatar_url, created_at) VALUES (?, ?, ?, ?, 'local', '', ?)",
            (uid, email, name, _hash_password(req.password), now),
        )
        user_row = conn.execute("SELECT * FROM users WHERE id = ?", (uid,)).fetchone()

    token = _create_session(uid)
    return {"token": token, "user": _public_user(user_row)}


@router.post("/login")
async def login(req: LoginRequest):
    email = req.email.strip().lower()
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()
    if not row or not _verify_password(req.password, row["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password.")
    token = _create_session(row["id"])
    return {"token": token, "user": _public_user(row)}


@router.post("/google")
async def google_auth(req: GoogleAuthRequest):
    info: Dict[str, Any] = {}
    async with httpx.AsyncClient(timeout=10.0) as client:
        if req.credential:
            resp = await client.get(
                "https://oauth2.googleapis.com/tokeninfo",
                params={"id_token": req.credential},
            )
            if resp.status_code != 200:
                raise HTTPException(status_code=401, detail="Invalid Google ID token.")
            info = resp.json()
        elif req.access_token:
            resp = await client.get(
                "https://www.googleapis.com/oauth2/v3/userinfo",
                headers={"Authorization": f"Bearer {req.access_token}"},
            )
            if resp.status_code != 200:
                raise HTTPException(status_code=401, detail="Invalid Google access token.")
            info = resp.json()
        else:
            raise HTTPException(status_code=400, detail="Google credential or access_token is required.")

    email = str(info.get("email") or "").strip().lower()
    if not email:
        raise HTTPException(status_code=400, detail="Google account did not return an email.")
    name = str(info.get("name") or email.split("@")[0])
    avatar = str(info.get("picture") or "")

    with get_conn() as conn:
        row = conn.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()
        if row:
            conn.execute(
                "UPDATE users SET name = ?, avatar_url = ? WHERE id = ?",
                (name, avatar or row["avatar_url"], row["id"]),
            )
            uid = row["id"]
        else:
            uid = str(uuid.uuid4())
            now = int(time.time() * 1000)
            conn.execute(
                "INSERT INTO users (id, email, name, password_hash, provider, avatar_url, created_at) VALUES (?, ?, ?, '', 'google', ?, ?)",
                (uid, email, name, avatar, now),
            )
        user_row = conn.execute("SELECT * FROM users WHERE id = ?", (uid,)).fetchone()

    token = _create_session(uid)
    return {"token": token, "user": _public_user(user_row)}


@router.get("/me")
async def get_me(authorization: Optional[str] = Header(default=None)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing bearer token.")
    token = authorization.split(" ", 1)[1].strip()
    now = int(time.time() * 1000)
    with get_conn() as conn:
        row = conn.execute(
            """
            SELECT u.* FROM user_sessions s
            JOIN users u ON u.id = s.user_id
            WHERE s.token = ? AND s.expires_at > ?
            """,
            (token, now),
        ).fetchone()
    if not row:
        raise HTTPException(status_code=401, detail="Session expired or invalid.")
    return {"user": _public_user(row)}


@router.post("/logout")
async def logout(authorization: Optional[str] = Header(default=None)):
    if authorization and authorization.startswith("Bearer "):
        token = authorization.split(" ", 1)[1].strip()
        with get_conn() as conn:
            conn.execute("DELETE FROM user_sessions WHERE token = ?", (token,))
    return {"ok": True}
