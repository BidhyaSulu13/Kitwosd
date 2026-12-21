from __future__ import annotations

import asyncio
import json
import shutil
import uuid
from dataclasses import dataclass, field
from pathlib import Path
from typing import Optional
import cv2
import numpy as np

from .ai.interpreter import build_direct_video_evidence, run_full_interpretation
from .ai.math_solver import solve_math_independently
from .config import STORAGE_DIR
from .models import (
    BarrelCalibrationSettings,
    BarrelSettingsUpdateRequest,
    PaperCornersUpdateRequest,
    SessionResult,
    StrokesUpdateRequest,
    TextUpdateRequest,
    TrackingPointPatch,
)
from .pipeline.paper_calibration import (
    build_rectified_paper_and_ink_diff,
    detect_paper_and_calibrate,
)
from .pipeline.pen_tracker import track_pen
from .pipeline.stroke_reconstructor import (
    build_svg_path,
    reconstruct_strokes,
    render_handwriting_png,
)
from .pipeline.video_ingest import IngestedVideo, ingest_video


@dataclass
class SessionContext:
    session_id: str
    session_dir: Path
    video_path: Path
    result: SessionResult
    ingested: Optional[IngestedVideo] = None
    H_work: Optional[np.ndarray] = None
    bg_median: Optional[np.ndarray] = None
    manual_overrides: dict[int, dict] = field(default_factory=dict)


class SessionManager:
    """Manages active reconstruction sessions, in-memory frame caches, and disk persistence."""

    def __init__(self) -> None:
        self._sessions: dict[str, SessionContext] = {}

    def get(self, session_id: str) -> Optional[SessionContext]:
        ctx = self._sessions.get(session_id)
        if ctx is not None:
            return ctx
        # Try loading persisted session JSON from disk (survives backend restarts!)
        sdir = STORAGE_DIR / session_id
        json_path = sdir / "session.json"
        if json_path.exists():
            data = json.loads(json_path.read_text(encoding="utf-8"))
            result = SessionResult.model_validate(data)
            vids = list(sdir.glob("video.*"))
            vpath = vids[0] if vids else sdir / "video.mp4"
            ctx = SessionContext(
                session_id=session_id,
                session_dir=sdir,
                video_path=vpath,
                result=result,
            )
            self._sessions[session_id] = ctx
            return ctx
        return None

    def _save(self, ctx: SessionContext) -> None:
        (ctx.session_dir / "session.json").write_text(
            ctx.result.model_dump_json(indent=2), encoding="utf-8"
        )

    def create_session_from_file(self, src_path: Path, filename: str) -> SessionContext:
        session_id = uuid.uuid4().hex[:12]
        sdir = STORAGE_DIR / session_id
        sdir.mkdir(parents=True, exist_ok=True)
        ext = Path(filename).suffix.lower() or ".mp4"
        if ext not in {".mp4", ".mov", ".avi", ".webm", ".mkv", ".m4v"}:
            ext = ".mp4"
        video_path = sdir / f"video{ext}"
        shutil.copy2(src_path, video_path)

        result = SessionResult(
            session_id=session_id,
            status="processing",
            progress_stage="Queued for video ingestion",
            progress_pct=5,
            video_url=f"/storage/{session_id}/{video_path.name}",
        )
        ctx = SessionContext(
            session_id=session_id,
            session_dir=sdir,
            video_path=video_path,
            result=result,
        )
        self._sessions[session_id] = ctx
        self._save(ctx)
        return ctx

    def create_session_from_bytes(self, content: bytes, filename: str) -> SessionContext:
        session_id = uuid.uuid4().hex[:12]
        sdir = STORAGE_DIR / session_id
        sdir.mkdir(parents=True, exist_ok=True)
        ext = Path(filename).suffix.lower() or ".mp4"
        if ext not in {".mp4", ".mov", ".avi", ".webm", ".mkv", ".m4v"}:
            ext = ".mp4"
        video_path = sdir / f"video{ext}"
        video_path.write_bytes(content)

        result = SessionResult(
            session_id=session_id,
            status="processing",
            progress_stage="Video uploaded — extracting frames",
            progress_pct=8,
            video_url=f"/storage/{session_id}/{video_path.name}",
        )
        ctx = SessionContext(
            session_id=session_id,
            session_dir=sdir,
            video_path=video_path,
            result=result,
        )
        self._sessions[session_id] = ctx
        self._save(ctx)
        return ctx

    def _ensure_ingested(self, ctx: SessionContext) -> IngestedVideo:
        if ctx.ingested is None:
            fname = ctx.result.metadata.filename if ctx.result.metadata else ctx.video_path.name
            ctx.ingested = ingest_video(ctx.video_path, fname)
        return ctx.ingested

    async def process_session(self, session_id: str, original_filename: str) -> None:
        ctx = self.get(session_id)
        if ctx is None:
            return
        try:
            # Stage 1: Video ingestion, diagnostics, stabilization
            ctx.result.progress_stage = "Extracting frames, measuring blur/lighting, and stabilizing"
            ctx.result.progress_pct = 18
            ingested = await asyncio.to_thread(ingest_video, ctx.video_path, original_filename)
            ctx.ingested = ingested
            ctx.result.metadata = ingested.metadata
            ctx.result.diagnostics = ingested.diagnostics

            # Stage 2: Paper surface detection & perspective homography
            ctx.result.progress_stage = "Detecting paper boundaries and computing homography"
            ctx.result.progress_pct = 38
            cal, H_work, bg = await asyncio.to_thread(
                detect_paper_and_calibrate, ingested.frames, ingested.work_scale
            )
            ctx.H_work = H_work
            ctx.bg_median = bg
            ctx.result.calibration = cal

            rectified_path: Optional[Path] = None
            if cal.mode == "paper_visible" and H_work is not None:
                _, final_paper, ink_diff = await asyncio.to_thread(
                    build_rectified_paper_and_ink_diff,
                    ingested.frames,
                    H_work,
                    cal.canvas_width,
                    cal.canvas_height,
                )
                rectified_path = ctx.session_dir / "rectified_paper.jpg"
                cv2.imwrite(str(rectified_path), final_paper, [cv2.IMWRITE_JPEG_QUALITY, 92])
                ctx.result.rectified_paper_image_url = f"/storage/{session_id}/rectified_paper.jpg"

                ink_vis = (np.clip(ink_diff, 0.0, 1.0) * 255).astype(np.uint8)
                ink_path = ctx.session_dir / "ink_diff.png"
                cv2.imwrite(str(ink_path), ink_vis)
                ctx.result.ink_diff_image_url = f"/storage/{session_id}/ink_diff.png"

            # Stage 3: Pen-tip / pen-shaft tracking
            ctx.result.progress_stage = (
                "Tracking pen tip across frames with optical flow & ink verification"
                if cal.mode == "paper_visible"
                else "Tracking visible pen shaft/cap bi-directionally across frames"
            )
            ctx.result.progress_pct = 62
            tracking, _ = await asyncio.to_thread(
                track_pen,
                ingested.frames,
                ingested.frame_indices,
                ingested.timestamps_ms,
                cal,
                H_work,
                bg,
                ingested.work_scale,
                ctx.manual_overrides,
            )
            ctx.result.tracking = tracking

            # Stage 4: Corner-preserving stroke reconstruction & vector rendering
            ctx.result.progress_stage = "Reconstructing ordered vector strokes and flagging uncertain regions"
            ctx.result.progress_pct = 80
            strokes, uncertain = await asyncio.to_thread(reconstruct_strokes, tracking, cal)
            ctx.result.strokes = strokes
            ctx.result.uncertain_regions = uncertain

            recon_png = ctx.session_dir / "reconstructed.png"
            await asyncio.to_thread(render_handwriting_png, strokes, uncertain, cal, recon_png)
            ctx.result.reconstructed_png_url = f"/storage/{session_id}/reconstructed.png"

            # Stage 5: Multimodal AI interpretation & independent SymPy verification
            ctx.result.progress_stage = "Running multimodal interpretation & independent verification"
            ctx.result.progress_pct = 92
            interp = await run_full_interpretation(
                diagnostics=ingested.diagnostics,
                calibration=cal,
                tracking=tracking,
                strokes=strokes,
                uncertain_regions=uncertain,
                reconstructed_png_path=recon_png,
                rectified_paper_path=rectified_path,
            )
            ctx.result.interpretation = interp
            ctx.result.status = "ready"
            ctx.result.progress_stage = "Reconstruction complete"
            ctx.result.progress_pct = 100
            self._save(ctx)
        except Exception as exc:
            ctx.result.status = "error"
            ctx.result.error = str(exc)
            ctx.result.progress_stage = "Pipeline error"
            self._save(ctx)

    async def recalibrate_paper_corners(
        self, session_id: str, req: PaperCornersUpdateRequest
    ) -> SessionResult:
        ctx = self.get(session_id)
        if ctx is None:
            raise KeyError("Session not found")
        if len(req.corners) != 4:
            raise ValueError("Exactly 4 corners are required.")

        ingested = await asyncio.to_thread(self._ensure_ingested, ctx)
        cal, H_work, bg = await asyncio.to_thread(
            detect_paper_and_calibrate,
            ingested.frames,
            ingested.work_scale,
            req.corners,
            req.paper_aspect_ratio,
        )
        ctx.H_work = H_work
        ctx.bg_median = bg
        ctx.result.calibration = cal

        rectified_path = ctx.session_dir / "rectified_paper.jpg"
        if H_work is not None:
            _, final_paper, ink_diff = await asyncio.to_thread(
                build_rectified_paper_and_ink_diff,
                ingested.frames,
                H_work,
                cal.canvas_width,
                cal.canvas_height,
            )
            cv2.imwrite(str(rectified_path), final_paper, [cv2.IMWRITE_JPEG_QUALITY, 92])
            ctx.result.rectified_paper_image_url = f"/storage/{session_id}/rectified_paper.jpg?t={uuid.uuid4().hex[:6]}"
            ink_path = ctx.session_dir / "ink_diff.png"
            cv2.imwrite(str(ink_path), (np.clip(ink_diff, 0.0, 1.0) * 255).astype(np.uint8))
            ctx.result.ink_diff_image_url = f"/storage/{session_id}/ink_diff.png?t={uuid.uuid4().hex[:6]}"

        if req.retrack:
            tracking, _ = await asyncio.to_thread(
                track_pen,
                ingested.frames,
                ingested.frame_indices,
                ingested.timestamps_ms,
                cal,
                H_work,
                bg,
                ingested.work_scale,
                ctx.manual_overrides,
            )
            ctx.result.tracking = tracking
        else:
            # Re-project existing video_x/video_y through new homography
            if H_work is not None:
                for p in ctx.result.tracking:
                    if p.video_x is not None and p.video_y is not None:
                        pt = np.array([[[p.video_x * ingested.work_scale, p.video_y * ingested.work_scale]]], dtype=np.float64)
                        mapped = cv2.perspectiveTransform(pt, H_work)[0, 0]
                        p.paper_x = round(float(np.clip(mapped[0] / cal.canvas_width, 0.0, 1.0)), 5)
                        p.paper_y = round(float(np.clip(mapped[1] / cal.canvas_height, 0.0, 1.0)), 5)

        strokes, uncertain = await asyncio.to_thread(reconstruct_strokes, ctx.result.tracking, cal)
        ctx.result.strokes = strokes
        ctx.result.uncertain_regions = uncertain

        recon_png = ctx.session_dir / "reconstructed.png"
        await asyncio.to_thread(render_handwriting_png, strokes, uncertain, cal, recon_png)
        ctx.result.reconstructed_png_url = f"/storage/{session_id}/reconstructed.png?t={uuid.uuid4().hex[:6]}"

        ctx.result.interpretation = await run_full_interpretation(
            diagnostics=ingested.diagnostics,
            calibration=cal,
            tracking=ctx.result.tracking,
            strokes=strokes,
            uncertain_regions=uncertain,
            reconstructed_png_path=recon_png,
            rectified_paper_path=rectified_path if rectified_path.exists() else None,
            user_hint=ctx.result.interpretation.user_edited_text if ctx.result.interpretation else None,
        )
        self._save(ctx)
        return ctx.result

    async def recalibrate_barrel(
        self, session_id: str, req: BarrelSettingsUpdateRequest
    ) -> SessionResult:
        ctx = self.get(session_id)
        if ctx is None:
            raise KeyError("Session not found")

        ingested = await asyncio.to_thread(self._ensure_ingested, ctx)
        assert ctx.result.calibration is not None
        cal = ctx.result.calibration
        cal.mode = "pen_barrel_occluded"
        cal.paper_detected = False
        cal.barrel_settings = BarrelCalibrationSettings(
            mirror_x=req.mirror_x,
            flip_y=req.flip_y,
            y_stretch=float(np.clip(req.y_stretch, 0.5, 6.0)),
            lever_projection_px=float(np.clip(req.lever_projection_px, -60.0, 260.0)),
            seed_frame=req.seed_frame,
            seed_xy=req.seed_xy,
        )

        if ctx.bg_median is None:
            from .pipeline.paper_calibration import compute_temporal_median_bg
            ctx.bg_median = await asyncio.to_thread(compute_temporal_median_bg, ingested.frames)

        tracking, _ = await asyncio.to_thread(
            track_pen,
            ingested.frames,
            ingested.frame_indices,
            ingested.timestamps_ms,
            cal,
            None,
            ctx.bg_median,
            ingested.work_scale,
            ctx.manual_overrides,
        )
        ctx.result.tracking = tracking

        strokes, uncertain = await asyncio.to_thread(reconstruct_strokes, tracking, cal)
        ctx.result.strokes = strokes
        ctx.result.uncertain_regions = uncertain

        recon_png = ctx.session_dir / "reconstructed.png"
        await asyncio.to_thread(render_handwriting_png, strokes, uncertain, cal, recon_png)
        ctx.result.reconstructed_png_url = f"/storage/{session_id}/reconstructed.png?t={uuid.uuid4().hex[:6]}"

        if ctx.result.interpretation is not None:
            ctx.result.interpretation.direct_video_evidence = build_direct_video_evidence(
                ingested.diagnostics, cal, tracking, strokes, uncertain
            )
        self._save(ctx)
        return ctx.result

    async def patch_tracking_point(
        self, session_id: str, patch: TrackingPointPatch
    ) -> SessionResult:
        ctx = self.get(session_id)
        if ctx is None:
            raise KeyError("Session not found")
        cal = ctx.result.calibration
        assert cal is not None

        # Record manual override
        ctx.manual_overrides[patch.frame_index] = {
            "video_x": patch.video_x,
            "video_y": patch.video_y,
            "state": patch.state,
        }

        if patch.propagate_retrack:
            ingested = await asyncio.to_thread(self._ensure_ingested, ctx)
            if cal.mode == "pen_barrel_occluded" and patch.video_x is not None and patch.video_y is not None:
                cal.barrel_settings.seed_frame = patch.frame_index
                cal.barrel_settings.seed_xy = [patch.video_x, patch.video_y]
            if ctx.bg_median is None:
                from .pipeline.paper_calibration import compute_temporal_median_bg
                ctx.bg_median = await asyncio.to_thread(compute_temporal_median_bg, ingested.frames)
            tracking, _ = await asyncio.to_thread(
                track_pen,
                ingested.frames,
                ingested.frame_indices,
                ingested.timestamps_ms,
                cal,
                ctx.H_work,
                ctx.bg_median,
                ingested.work_scale,
                ctx.manual_overrides,
            )
            ctx.result.tracking = tracking
        else:
            # Fast single-frame correction in place
            target = next((p for p in ctx.result.tracking if p.frame_index == patch.frame_index), None)
            if target is None:
                raise ValueError(f"Frame {patch.frame_index} not found in analyzed tracking data.")
            if patch.video_x is not None and patch.video_y is not None:
                target.video_x = round(float(patch.video_x), 2)
                target.video_y = round(float(patch.video_y), 2)
                target.confidence = 1.0
                target.source = "manual_override"
                target.manual_override = True
                # Map to normalized paper coordinates
                if cal.mode == "paper_visible" and cal.homography_matrix is not None:
                    H = np.array(cal.homography_matrix, dtype=np.float64)
                    mapped = cv2.perspectiveTransform(
                        np.array([[[patch.video_x, patch.video_y]]], dtype=np.float64), H
                    )[0, 0]
                    target.paper_x = round(float(np.clip(mapped[0] / cal.canvas_width, 0.0, 1.0)), 5)
                    target.paper_y = round(float(np.clip(mapped[1] / cal.canvas_height, 0.0, 1.0)), 5)
                elif ctx.result.metadata:
                    nx = patch.video_x / float(ctx.result.metadata.width)
                    ny = patch.video_y / float(ctx.result.metadata.height)
                    if cal.barrel_settings.mirror_x:
                        nx = 1.0 - nx
                    if cal.barrel_settings.flip_y:
                        ny = 1.0 - ny
                    target.paper_x = round(float(np.clip(nx, 0.0, 1.0)), 5)
                    target.paper_y = round(float(np.clip(ny, 0.0, 1.0)), 5)
            if patch.state is not None:
                target.state = patch.state
                target.manual_override = True

        strokes, uncertain = await asyncio.to_thread(reconstruct_strokes, ctx.result.tracking, cal)
        ctx.result.strokes = strokes
        ctx.result.uncertain_regions = uncertain

        recon_png = ctx.session_dir / "reconstructed.png"
        await asyncio.to_thread(render_handwriting_png, strokes, uncertain, cal, recon_png)
        ctx.result.reconstructed_png_url = f"/storage/{session_id}/reconstructed.png?t={uuid.uuid4().hex[:6]}"

        if ctx.result.diagnostics and ctx.result.interpretation:
            ctx.result.interpretation.direct_video_evidence = build_direct_video_evidence(
                ctx.result.diagnostics, cal, ctx.result.tracking, strokes, uncertain
            )
        self._save(ctx)
        return ctx.result

    async def patch_strokes(
        self, session_id: str, req: StrokesUpdateRequest
    ) -> SessionResult:
        ctx = self.get(session_id)
        if ctx is None:
            raise KeyError("Session not found")
        cal = ctx.result.calibration
        assert cal is not None

        stroke_map = {s.id: s for s in ctx.result.strokes}
        for item in req.strokes:
            st = stroke_map.get(item.id)
            if st is None:
                continue
            if item.deleted is not None:
                st.deleted = item.deleted
            if item.state is not None:
                st.state = item.state
            if item.points is not None:
                st.points = item.points
                st.svg_path = build_svg_path(st.points, cal.canvas_width, cal.canvas_height)
                if st.points:
                    xs = [p.x for p in st.points]
                    ys = [p.y for p in st.points]
                    st.bbox = [round(min(xs), 4), round(min(ys), 4), round(max(xs), 4), round(max(ys), 4)]

        recon_png = ctx.session_dir / "reconstructed.png"
        await asyncio.to_thread(
            render_handwriting_png, ctx.result.strokes, ctx.result.uncertain_regions, cal, recon_png
        )
        ctx.result.reconstructed_png_url = f"/storage/{session_id}/reconstructed.png?t={uuid.uuid4().hex[:6]}"

        if ctx.result.diagnostics and ctx.result.interpretation:
            ctx.result.interpretation.direct_video_evidence = build_direct_video_evidence(
                ctx.result.diagnostics, cal, ctx.result.tracking, ctx.result.strokes, ctx.result.uncertain_regions
            )
        self._save(ctx)
        return ctx.result

    async def update_text(
        self, session_id: str, req: TextUpdateRequest
    ) -> SessionResult:
        ctx = self.get(session_id)
        if ctx is None:
            raise KeyError("Session not found")
        if ctx.result.interpretation is None:
            raise ValueError("Session interpretation not ready yet.")

        ctx.result.interpretation.user_edited_text = req.text
        if req.recompute_answer:
            ctx.result.interpretation.independent_answer = solve_math_independently(
                req.text,
                epistemic_source_note="Calculated & verified independently via SymPy from manually edited transcription.",
            )
        self._save(ctx)
        return ctx.result

    async def reinterpret(
        self, session_id: str, user_hint: Optional[str] = None
    ) -> SessionResult:
        ctx = self.get(session_id)
        if ctx is None:
            raise KeyError("Session not found")
        assert ctx.result.calibration is not None
        assert ctx.result.diagnostics is not None

        recon_png = ctx.session_dir / "reconstructed.png"
        if not recon_png.exists():
            await asyncio.to_thread(
                render_handwriting_png,
                ctx.result.strokes,
                ctx.result.uncertain_regions,
                ctx.result.calibration,
                recon_png,
            )
        rectified = ctx.session_dir / "rectified_paper.jpg"
        ctx.result.interpretation = await run_full_interpretation(
            diagnostics=ctx.result.diagnostics,
            calibration=ctx.result.calibration,
            tracking=ctx.result.tracking,
            strokes=ctx.result.strokes,
            uncertain_regions=ctx.result.uncertain_regions,
            reconstructed_png_path=recon_png,
            rectified_paper_path=rectified if rectified.exists() else None,
            user_hint=user_hint,
        )
        self._save(ctx)
        return ctx.result

    def get_frame_jpeg(self, session_id: str, frame_index: int) -> bytes:
        ctx = self.get(session_id)
        if ctx is None:
            raise KeyError("Session not found")
        # Fast path from in-memory ingested cache
        if ctx.ingested is not None:
            idxs = ctx.ingested.frame_indices
            pos = int(np.argmin([abs(fi - frame_index) for fi in idxs]))
            frame = ctx.ingested.raw_frames[pos]
            ok, buf = cv2.imencode(".jpg", frame, [cv2.IMWRITE_JPEG_QUALITY, 88])
            if ok:
                return buf.tobytes()
        # Disk VideoCapture fallback
        cap = cv2.VideoCapture(str(ctx.video_path))
        cap.set(cv2.CAP_PROP_POS_FRAMES, max(0, frame_index))
        ok, frame = cap.read()
        cap.release()
        if not ok:
            raise ValueError(f"Could not decode frame {frame_index}")
        ok, buf = cv2.imencode(".jpg", frame, [cv2.IMWRITE_JPEG_QUALITY, 88])
        if not ok:
            raise RuntimeError("JPEG encode failed")
        return buf.tobytes()


manager = SessionManager()
