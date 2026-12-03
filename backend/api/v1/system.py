import sqlite3
import time
from pathlib import Path
from fastapi import APIRouter
from backend.config import settings
from backend.database import get_conn

router = APIRouter(prefix="/system", tags=["system"])

_STARTED_AT = time.time()


@router.get("/metrics")
async def get_system_metrics():
    db_path = Path(settings.DB_PATH)
    db_size_bytes = db_path.stat().st_size if db_path.exists() else 0

    with get_conn() as conn:
        counts = {
            "agents": conn.execute("SELECT COUNT(*) FROM agents").fetchone()[0],
            "tasks": conn.execute("SELECT COUNT(*) FROM tasks").fetchone()[0],
            "orchestration_runs": conn.execute("SELECT COUNT(*) FROM orchestration_runs").fetchone()[0],
            "knowledge_bases": conn.execute("SELECT COUNT(*) FROM knowledge_bases").fetchone()[0],
            "documents": conn.execute("SELECT COUNT(*) FROM documents").fetchone()[0],
            "research_reports": conn.execute("SELECT COUNT(*) FROM research_reports").fetchone()[0],
            "integrations": conn.execute("SELECT COUNT(*) FROM integration_connections").fetchone()[0],
            "workspaces": conn.execute("SELECT COUNT(*) FROM workspaces").fetchone()[0],
        }

        total_recoveries = conn.execute("SELECT COUNT(*) FROM recovery_attempts").fetchone()[0]
        succeeded_recoveries = conn.execute(
            "SELECT COUNT(*) FROM recovery_attempts WHERE status = 'succeeded'"
        ).fetchone()[0]

        total_rag_queries = conn.execute("SELECT COUNT(*) FROM retrieval_logs").fetchone()[0]
        abstained_rag = conn.execute(
            "SELECT COUNT(*) FROM retrieval_logs WHERE abstained = 1"
        ).fetchone()[0]

    return {
        "uptime_seconds": round(time.time() - _STARTED_AT, 1),
        "db_size_bytes": db_size_bytes,
        "counts": counts,
        "quality": {
            "recovery_attempts": total_recoveries,
            "recovery_success_rate": round(succeeded_recoveries / total_recoveries, 2) if total_recoveries else 1.0,
            "rag_queries": total_rag_queries,
            "rag_abstention_rate": round(abstained_rag / total_rag_queries, 2) if total_rag_queries else 0.0,
        },
    }


@router.post("/backup")
async def create_database_backup():
    src_path = Path(settings.DB_PATH)
    backup_dir = src_path.parent / "backups"
    backup_dir.mkdir(parents=True, exist_ok=True)
    stamp = time.strftime("%Y%m%d-%H%M%S")
    dest_path = backup_dir / f"orbit_ai-{stamp}.db"

    src_conn = sqlite3.connect(str(src_path))
    dest_conn = sqlite3.connect(str(dest_path))
    try:
        src_conn.backup(dest_conn)
    finally:
        dest_conn.close()
        src_conn.close()

    return {
        "ok": True,
        "backup_path": str(dest_path),
        "size_bytes": dest_path.stat().st_size,
    }
