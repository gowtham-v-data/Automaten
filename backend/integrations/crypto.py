import base64
import hashlib
import os
from pathlib import Path
from backend.config import settings

_KEY_FILE = Path(settings.DB_PATH).resolve().parent / ".orbit_secret.key"


def _get_master_key() -> bytes:
    env_key = os.getenv("ORBIT_SECRET_KEY")
    if env_key:
        return hashlib.sha256(env_key.encode("utf-8")).digest()
    if _KEY_FILE.exists():
        raw = _KEY_FILE.read_bytes()
        if len(raw) >= 32:
            return raw[:32]
    key = os.urandom(32)
    try:
        _KEY_FILE.write_bytes(key)
    except Exception:
        pass
    return key


def encrypt_secret(plaintext: str) -> str:
    if not plaintext:
        return ""
    key = _get_master_key()
    nonce = os.urandom(16)
    data = plaintext.encode("utf-8")
    stream = hashlib.sha256(key + nonce).digest()
    encrypted = bytearray()
    for i, b in enumerate(data):
        if i > 0 and i % 32 == 0:
            stream = hashlib.sha256(stream + nonce).digest()
        encrypted.append(b ^ stream[i % 32])
    payload = nonce + bytes(encrypted)
    return "enc:" + base64.urlsafe_b64encode(payload).decode("ascii")


def decrypt_secret(ciphertext: str) -> str:
    if not ciphertext:
        return ""
    if not ciphertext.startswith("enc:"):
        return ciphertext
    raw = base64.urlsafe_b64decode(ciphertext[4:].encode("ascii"))
    nonce, encrypted = raw[:16], raw[16:]
    key = _get_master_key()
    stream = hashlib.sha256(key + nonce).digest()
    out = bytearray()
    for i, b in enumerate(encrypted):
        if i > 0 and i % 32 == 0:
            stream = hashlib.sha256(stream + nonce).digest()
        out.append(b ^ stream[i % 32])
    return bytes(out).decode("utf-8", errors="replace")
