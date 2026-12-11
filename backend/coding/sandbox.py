import os
import subprocess
import sys
from pathlib import Path
from typing import Any, Dict, List
from backend.config import settings

SANDBOX_ROOT = Path(
    os.getenv("ORBIT_CODING_SANDBOX", str(Path(settings.DB_PATH).resolve().parent / "coding_sandbox"))
).resolve()


def ensure_sandbox() -> Path:
    SANDBOX_ROOT.mkdir(parents=True, exist_ok=True)
    starter = SANDBOX_ROOT / "main.py"
    if not starter.exists() and not any(SANDBOX_ROOT.iterdir()):
        starter.write_text(
            'def greet(name: str) -> str:\n    return f"Hello, {name} from Orbit Sandbox!"\n\n\nif __name__ == "__main__":\n    print(greet("Project Orbit"))\n',
            encoding="utf-8",
        )
    return SANDBOX_ROOT


def resolve_sandbox_path(rel_path: str) -> Path:
    root = ensure_sandbox()
    clean_rel = (rel_path or "").strip().lstrip("/\\")
    if not clean_rel:
        raise ValueError("File path cannot be empty.")
    candidate = (root / clean_rel).resolve()
    try:
        candidate.relative_to(root)
    except ValueError as exc:
        raise ValueError("Access denied: path escapes coding sandbox.") from exc
    return candidate


def list_sandbox_files() -> List[Dict[str, Any]]:
    root = ensure_sandbox()
    files: List[Dict[str, Any]] = []
    for p in sorted(root.rglob("*")):
        if p.is_file() and "__pycache__" not in p.parts and ".pytest_cache" not in p.parts:
            rel = p.relative_to(root).as_posix()
            files.append({"path": rel, "size": p.stat().st_size})
    return files


def read_sandbox_file(rel_path: str) -> str:
    target = resolve_sandbox_path(rel_path)
    if not target.is_file():
        raise FileNotFoundError(f"File not found: {rel_path}")
    return target.read_text(encoding="utf-8", errors="replace")


def write_sandbox_file(rel_path: str, content: str) -> Dict[str, Any]:
    target = resolve_sandbox_path(rel_path)
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(content, encoding="utf-8")
    return {"path": target.relative_to(ensure_sandbox()).as_posix(), "size": target.stat().st_size}


def delete_sandbox_file(rel_path: str) -> None:
    target = resolve_sandbox_path(rel_path)
    if target.is_file():
        target.unlink()


def run_in_sandbox(mode: str, entry_file: str = "main.py") -> Dict[str, Any]:
    root = ensure_sandbox()
    if mode == "pytest":
        import importlib.util
        if importlib.util.find_spec("pytest") is not None:
            cmd = [sys.executable, "-m", "pytest", "-q"]
        else:
            cmd = [sys.executable, "-m", "unittest", "discover", "-s", ".", "-p", "test_*.py"]
    else:
        target = resolve_sandbox_path(entry_file)
        if not target.is_file():
            raise FileNotFoundError(f"Entry file not found: {entry_file}")
        # -I runs Python in isolated mode (ignores user site-packages & env vars)
        cmd = [sys.executable, "-I", str(target)]

    restricted_env = {
        "PATH": os.environ.get("PATH", ""),
        "SYSTEMROOT": os.environ.get("SYSTEMROOT", ""),
        "TEMP": str(root),
        "TMP": str(root),
        "PYTHONDONTWRITEBYTECODE": "1",
    }

    try:
        proc = subprocess.run(
            cmd,
            cwd=str(root),
            env=restricted_env,
            capture_output=True,
            text=True,
            timeout=10,
            shell=False,
        )
        return {
            "exit_code": proc.returncode,
            "stdout": proc.stdout[-6000:],
            "stderr": proc.stderr[-6000:],
            "timed_out": False,
        }
    except subprocess.TimeoutExpired as exc:
        return {
            "exit_code": -1,
            "stdout": (exc.stdout or "")[-3000:] if isinstance(exc.stdout, str) else "",
            "stderr": "Execution timed out after 10 seconds.",
            "timed_out": True,
        }
