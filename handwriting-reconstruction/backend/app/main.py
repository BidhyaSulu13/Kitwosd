from __future__ import annotations

import asyncio
from pathlib import Path
import cv2
from fastapi import BackgroundTasks, FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, PlainTextResponse, Response
from fastapi.staticfiles import StaticFiles

from .ai.interpreter import get_interpreter
from .config import CORS_ORIGINS, MAX_VIDEO_MB, SAMPLES_DIR, STORAGE_DIR
from .export.exporters import (
    generate_editable_svg,
    generate_pdf_report,
    generate_png_export,
    generate_txt_export,
)
from .models import (
    BarrelSettingsUpdateRequest,
    PaperCornersUpdateRequest,
    ReinterpretRequest,
    SessionResult,
    StrokesUpdateRequest,
    TextUpdateRequest,
    TrackingPointPatch,
)
from .session_manager import manager

app = FastAPI(
    title="ScriptTrace — AI Handwriting Reconstruction API",
    version="1.0.0",
    description="Computer-vision pen-tip tracking, perspective homography, vector handwriting reconstruction, and modular Gemini + SymPy reasoning.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/storage", StaticFiles(directory=str(STORAGE_DIR)), name="storage")


@app.get("/api/health")
def health() -> dict:
    interp = get_interpreter()
    return {
        "status": "ok",
        "opencv_version": cv2.__version__,
        "ai_provider": interp.provider_name,
        "ai_configured": interp.is_configured(),
    }


@app.get("/api/samples")
def list_samples() -> dict:
    samples = []
    if SAMPLES_DIR.exists():
        for p in sorted(SAMPLES_DIR.iterdir()):
            if p.suffix.lower() in {".mp4", ".mov", ".avi", ".webm"} and p.is_file():
                samples.append({
                    "name": p.name,
                    "size_bytes": p.stat().st_size,
                    "label": p.stem.replace("_", " ").title(),
                })
    return {"samples": samples}


@app.post("/api/sessions/upload")
async def upload_video(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
) -> dict:
    filename = file.filename or "recording.mp4"
    ext = Path(filename).suffix.lower()
    if ext not in {".mp4", ".mov", ".avi", ".webm", ".mkv", ".m4v"}:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported video format '{ext}'. Please upload MP4, MOV, AVI, WEBM, or MKV.",
        )

    content = await file.read()
    max_bytes = MAX_VIDEO_MB * 1024 * 1024
    if len(content) == 0:
        raise HTTPException(status_code=400, detail="Uploaded video file is empty.")
    if len(content) > max_bytes:
        raise HTTPException(
            status_code=413,
            detail=f"Video exceeds the {MAX_VIDEO_MB} MB limit.",
        )

    ctx = manager.create_session_from_bytes(content, filename)
    background_tasks.add_task(manager.process_session, ctx.session_id, filename)
    return {"session_id": ctx.session_id, "status": ctx.result.status}


@app.post("/api/sessions/from-sample/{sample_name}")
async def start_from_sample(
    sample_name: str,
    background_tasks: BackgroundTasks,
) -> dict:
    # Prevent path traversal
    safe_name = Path(sample_name).name
    sample_path = SAMPLES_DIR / safe_name
    if not sample_path.exists() or not sample_path.is_file():
        raise HTTPException(status_code=404, detail="Sample video not found.")
    ctx = manager.create_session_from_file(sample_path, safe_name)
    background_tasks.add_task(manager.process_session, ctx.session_id, safe_name)
    return {"session_id": ctx.session_id, "status": ctx.result.status}


@app.get("/api/sessions/{session_id}", response_model=SessionResult)
def get_session(session_id: str) -> SessionResult:
    ctx = manager.get(session_id)
    if ctx is None:
        raise HTTPException(status_code=404, detail="Session not found.")
    return ctx.result


@app.get("/api/sessions/{session_id}/frame/{frame_index}")
async def get_frame(session_id: str, frame_index: int) -> Response:
    try:
        jpg = await asyncio.to_thread(manager.get_frame_jpeg, session_id, frame_index)
    except KeyError:
        raise HTTPException(status_code=404, detail="Session not found.")
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    return Response(content=jpg, media_type="image/jpeg")


@app.post("/api/sessions/{session_id}/calibrate/corners", response_model=SessionResult)
async def calibrate_corners(session_id: str, req: PaperCornersUpdateRequest) -> SessionResult:
    try:
        return await manager.recalibrate_paper_corners(session_id, req)
    except KeyError:
        raise HTTPException(status_code=404, detail="Session not found.")
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@app.post("/api/sessions/{session_id}/calibrate/barrel", response_model=SessionResult)
async def calibrate_barrel(session_id: str, req: BarrelSettingsUpdateRequest) -> SessionResult:
    try:
        return await manager.recalibrate_barrel(session_id, req)
    except KeyError:
        raise HTTPException(status_code=404, detail="Session not found.")


@app.patch("/api/sessions/{session_id}/tracking", response_model=SessionResult)
async def patch_tracking(session_id: str, patch: TrackingPointPatch) -> SessionResult:
    try:
        return await manager.patch_tracking_point(session_id, patch)
    except KeyError:
        raise HTTPException(status_code=404, detail="Session not found.")
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@app.patch("/api/sessions/{session_id}/strokes", response_model=SessionResult)
async def patch_strokes(session_id: str, req: StrokesUpdateRequest) -> SessionResult:
    try:
        return await manager.patch_strokes(session_id, req)
    except KeyError:
        raise HTTPException(status_code=404, detail="Session not found.")


@app.patch("/api/sessions/{session_id}/text", response_model=SessionResult)
async def patch_text(session_id: str, req: TextUpdateRequest) -> SessionResult:
    try:
        return await manager.update_text(session_id, req)
    except KeyError:
        raise HTTPException(status_code=404, detail="Session not found.")
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@app.post("/api/sessions/{session_id}/reinterpret", response_model=SessionResult)
async def reinterpret_session(session_id: str, req: ReinterpretRequest) -> SessionResult:
    try:
        return await manager.reinterpret(session_id, user_hint=req.user_hint)
    except KeyError:
        raise HTTPException(status_code=404, detail="Session not found.")


@app.get("/api/sessions/{session_id}/export/{fmt}")
async def export_session(session_id: str, fmt: str) -> Response:
    ctx = manager.get(session_id)
    if ctx is None:
        raise HTTPException(status_code=404, detail="Session not found.")
    if ctx.result.status != "ready":
        raise HTTPException(status_code=409, detail="Session is still processing.")

    fmt = fmt.lower()
    if fmt == "svg":
        svg_str = generate_editable_svg(ctx.result)
        return Response(
            content=svg_str,
            media_type="image/svg+xml",
            headers={"Content-Disposition": f'attachment; filename="handwriting_{session_id}.svg"'},
        )
    if fmt == "txt":
        txt_str = generate_txt_export(ctx.result)
        return PlainTextResponse(
            content=txt_str,
            headers={"Content-Disposition": f'attachment; filename="handwriting_{session_id}.txt"'},
        )
    if fmt == "png":
        out_png = ctx.session_dir / "export_handwriting.png"
        await asyncio.to_thread(generate_png_export, ctx.result, out_png)
        return FileResponse(
            path=str(out_png),
            media_type="image/png",
            filename=f"handwriting_{session_id}.png",
        )
    if fmt == "pdf":
        recon_png = ctx.session_dir / "export_handwriting.png"
        await asyncio.to_thread(generate_png_export, ctx.result, recon_png)
        rect_path = ctx.session_dir / "rectified_paper.jpg"
        out_pdf = ctx.session_dir / "export_report.pdf"
        await asyncio.to_thread(
            generate_pdf_report,
            ctx.result,
            out_pdf,
            recon_png,
            rect_path if rect_path.exists() else None,
        )
        return FileResponse(
            path=str(out_pdf),
            media_type="application/pdf",
            filename=f"scripttrace_report_{session_id}.pdf",
        )
    raise HTTPException(status_code=400, detail="Unsupported export format. Use png, svg, txt, or pdf.")
