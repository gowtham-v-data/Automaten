from contextlib import asynccontextmanager
from fastapi import APIRouter, FastAPI, Response
from fastapi.middleware.cors import CORSMiddleware
from backend.database import init_db
from backend.api.v1.chat import router as chat_router
from backend.api.v1.tasks import router as tasks_router
from backend.api.v1.models import router as models_router
from backend.api.v1.agents import router as agents_router
from backend.api.v1.orchestration import router as orchestration_router
from backend.api.v1.rag import router as rag_router
from backend.api.v1.self_healing import router as self_healing_router
from backend.api.v1.voice import router as voice_router
from backend.api.v1.coding import router as coding_router
from backend.api.v1.integrations import router as integrations_router
from backend.api.v1.marketplace import router as marketplace_router
from backend.api.v1.collaboration import router as collaboration_router
from backend.api.v1.research import router as research_router
from backend.api.v1.system import router as system_router
from backend.api.v1.mcp import router as mcp_router
from backend.api.v1.routines import router as routines_router
from backend.api.v1.library import router as library_router
from backend.api.v1.browser_web import router as browser_web_router
from backend.api.v1.auth import router as auth_router
from backend.api.v1.download import router as download_router
from backend.routines.scheduler import scheduler


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    scheduler.start()
    try:
        yield
    finally:
        await scheduler.stop()


app = FastAPI(
    title="Clover AI Backend",
    version="0.2.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

v1_router = APIRouter(prefix="/api/v1")
v1_router.include_router(chat_router)
v1_router.include_router(tasks_router)
v1_router.include_router(models_router)
v1_router.include_router(agents_router)
v1_router.include_router(orchestration_router)
v1_router.include_router(rag_router)
v1_router.include_router(self_healing_router)
v1_router.include_router(voice_router)
v1_router.include_router(coding_router)
v1_router.include_router(integrations_router)
v1_router.include_router(marketplace_router)
v1_router.include_router(collaboration_router)
v1_router.include_router(research_router)
v1_router.include_router(system_router)
v1_router.include_router(download_router)
v1_router.include_router(mcp_router)
v1_router.include_router(routines_router)
v1_router.include_router(library_router)
v1_router.include_router(browser_web_router)
v1_router.include_router(auth_router)

app.include_router(v1_router)


@app.get("/")
async def root():
    return {"status": "ok", "service": "automaten-backend", "web_app": "https://automaten-browser.web.app"}


@app.get("/favicon.ico", include_in_schema=False)
async def favicon():
    return Response(status_code=204)


@app.get("/health")
async def health():
    return {"status": "ok", "service": "project-orbit-backend", "version": "0.2.0"}
