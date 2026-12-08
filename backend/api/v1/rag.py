import json
import time
import uuid
from typing import Optional
from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from pydantic import BaseModel
from backend.database import get_conn
from backend.model_providers.client import ModelProviderError
from backend.rag.extractor import extract_text_from_bytes
from backend.rag.pipeline import ingest_document, query_knowledge_base

router = APIRouter(prefix="/knowledge-bases", tags=["rag"])


class CreateKBRequest(BaseModel):
    name: str
    description: str = ""
    access_scope: str = "private"


class IngestTextRequest(BaseModel):
    title: str
    source_type: str = "webpage"
    source_uri: str
    content: str


class QueryKBRequest(BaseModel):
    query: str
    top_k: int = 5


@router.get("")
async def list_knowledge_bases():
    with get_conn() as conn:
        rows = conn.execute(
            """
            SELECT kb.*, COUNT(d.id) AS document_count
            FROM knowledge_bases kb
            LEFT JOIN documents d ON d.kb_id = kb.id
            GROUP BY kb.id
            ORDER BY kb.created_at ASC
            """
        ).fetchall()
        return {"knowledge_bases": [dict(r) for r in rows]}


@router.get("/learning-history")
async def get_learning_history():
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM documents WHERE kb_id = 'learning-history-kb' ORDER BY updated_at DESC"
        ).fetchall()
    return {"items": [dict(r) for r in rows]}


@router.post("")
async def create_knowledge_base(req: CreateKBRequest):
    if not req.name.strip():
        raise HTTPException(status_code=400, detail="Knowledge base name is required.")
    kb_id = str(uuid.uuid4())
    now = int(time.time() * 1000)
    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO knowledge_bases (id, name, description, access_scope, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (kb_id, req.name.strip(), req.description.strip(), req.access_scope, now, now),
        )
        row = conn.execute("SELECT * FROM knowledge_bases WHERE id = ?", (kb_id,)).fetchone()
        return {**dict(row), "document_count": 0}


@router.delete("/{kb_id}")
async def delete_knowledge_base(kb_id: str):
    if kb_id == "default-kb":
        raise HTTPException(status_code=400, detail="Cannot delete the default knowledge base.")
    with get_conn() as conn:
        conn.execute("DELETE FROM chunks_fts WHERE kb_id = ?", (kb_id,))
        conn.execute("DELETE FROM knowledge_bases WHERE id = ?", (kb_id,))
    return {"ok": True}


@router.get("/{kb_id}/documents")
async def list_documents(kb_id: str):
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM documents WHERE kb_id = ? ORDER BY updated_at DESC",
            (kb_id,),
        ).fetchall()
        return {"documents": [dict(r) for r in rows]}


@router.post("/{kb_id}/documents/upload")
async def upload_document(
    kb_id: str,
    file: UploadFile = File(...),
    title: Optional[str] = Form(None),
):
    data = await file.read()
    filename = file.filename or "document.txt"
    text = extract_text_from_bytes(filename, data)
    try:
        doc = await ingest_document(
            kb_id=kb_id,
            title=title or filename,
            source_type="file",
            source_uri=f"file://{filename}",
            raw_text=text,
        )
        return doc
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.post("/{kb_id}/documents")
async def ingest_text_or_webpage(kb_id: str, req: IngestTextRequest):
    try:
        doc = await ingest_document(
            kb_id=kb_id,
            title=req.title.strip() or req.source_uri,
            source_type=req.source_type,
            source_uri=req.source_uri.strip(),
            raw_text=req.content,
        )
        return doc
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.delete("/{kb_id}/documents/{document_id}")
async def delete_document(kb_id: str, document_id: str):
    with get_conn() as conn:
        conn.execute("DELETE FROM chunks_fts WHERE document_id = ?", (document_id,))
        conn.execute("DELETE FROM documents WHERE id = ? AND kb_id = ?", (document_id, kb_id))
    return {"ok": True}


@router.post("/{kb_id}/query")
async def query_kb(kb_id: str, req: QueryKBRequest):
    if not req.query.strip():
        raise HTTPException(status_code=400, detail="Query cannot be empty.")
    try:
        return await query_knowledge_base(kb_id, req.query.strip(), req.top_k)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except ModelProviderError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.get("/{kb_id}/retrieval-logs")
async def get_retrieval_logs(kb_id: str):
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM retrieval_logs WHERE kb_id = ? ORDER BY created_at DESC LIMIT 30",
            (kb_id,),
        ).fetchall()
        logs = []
        for r in rows:
            d = dict(r)
            d["abstained"] = bool(d["abstained"])
            d["citations"] = json.loads(d["citations_json"]) if d.get("citations_json") else []
            logs.append(d)
        return {"logs": logs}
