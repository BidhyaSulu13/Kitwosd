import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")

STORAGE_DIR = BASE_DIR / "storage"
STORAGE_DIR.mkdir(parents=True, exist_ok=True)

SAMPLES_DIR = BASE_DIR.parent / "samples"
SAMPLES_DIR.mkdir(parents=True, exist_ok=True)

GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "").strip()
GEMINI_MODEL: str = os.getenv("GEMINI_MODEL", "gemini-2.5-flash").strip() or "gemini-2.5-flash"
AI_PROVIDER: str = os.getenv("AI_PROVIDER", "gemini").strip().lower() or "gemini"

CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173,http://localhost:5174,http://127.0.0.1:5174",
    ).split(",")
    if origin.strip()
]

MAX_VIDEO_MB = int(os.getenv("MAX_VIDEO_MB", "250"))
MAX_ANALYSIS_FRAMES = int(os.getenv("MAX_ANALYSIS_FRAMES", "900"))
