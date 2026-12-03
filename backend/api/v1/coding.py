from typing import Optional
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from backend.coding.sandbox import (
    delete_sandbox_file,
    list_sandbox_files,
    read_sandbox_file,
    run_in_sandbox,
    write_sandbox_file,
)
from backend.database import get_default_model_config
from backend.model_providers.client import ModelProviderError, generate_completion

router = APIRouter(prefix="/coding", tags=["coding"])


class WriteFileRequest(BaseModel):
    path: str
    content: str


class RunCodeRequest(BaseModel):
    mode: str = "python"
    entry_file: str = "main.py"


class CodingAssistRequest(BaseModel):
    task_type: str = "generate"  # generate | explain | debug | test_gen | docs
    prompt: str
    file_path: Optional[str] = None
    error_output: Optional[str] = None


@router.get("/files")
async def get_files():
    return {"files": list_sandbox_files()}


@router.get("/files/read")
async def read_file(path: str):
    try:
        return {"path": path, "content": read_sandbox_file(path)}
    except (ValueError, FileNotFoundError) as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.post("/files")
async def save_file(req: WriteFileRequest):
    try:
        return write_sandbox_file(req.path, req.content)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.delete("/files")
async def remove_file(path: str):
    try:
        delete_sandbox_file(path)
        return {"ok": True}
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.post("/run")
async def execute_code(req: RunCodeRequest):
    try:
        return run_in_sandbox(req.mode, req.entry_file)
    except (ValueError, FileNotFoundError) as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.post("/assist")
async def coding_assist(req: CodingAssistRequest):
    config = get_default_model_config()
    if not config:
        raise HTTPException(status_code=503, detail="No default model configuration found.")

    file_context = ""
    if req.file_path:
        try:
            content = read_sandbox_file(req.file_path)
            file_context = f"\nCurrent File ({req.file_path}):\n```\n{content[:6000]}\n```\n"
        except Exception:
            pass

    err_context = f"\nError / Test Output:\n```\n{req.error_output[:3000]}\n```\n" if req.error_output else ""

    system_prompt = (
        "You are Project Orbit's Sandboxed Coding Companion. "
        "Provide clean, secure, well-tested code and concise explanations. "
        "When generating code or tests, wrap the complete file code in a single ```python ... ``` block."
    )
    user_prompt = (
        f"Action: {req.task_type}\n"
        f"Instruction: {req.prompt}"
        f"{file_context}"
        f"{err_context}"
    )

    try:
        reply = await generate_completion(
            config,
            [{"role": "user", "content": user_prompt}],
            system_prompt=system_prompt,
        )
        return {"reply": reply}
    except ModelProviderError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
