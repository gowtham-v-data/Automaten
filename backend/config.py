import os
from pathlib import Path


class Settings:
    HOST: str = os.getenv("ORBIT_BACKEND_HOST", "127.0.0.1")
    PORT: int = int(os.getenv("ORBIT_BACKEND_PORT", "8000"))
    DB_PATH: str = os.getenv(
        "ORBIT_DB_PATH",
        str(Path(__file__).resolve().parent.parent / "orbit_ai.db"),
    )


settings = Settings()
