from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Optional
import cv2
import numpy as np
from scipy.ndimage import gaussian_filter1d

from ..config import MAX_ANALYSIS_FRAMES
from ..models import VideoDiagnostics, VideoMetadata


@dataclass
class IngestedVideo:
    metadata: VideoMetadata
    diagnostics: VideoDiagnostics
    frames: list[np.ndarray]  # BGR working frames (possibly stabilized)
    raw_frames: list[np.ndarray]  # Original-resolution or scaled unstabilized frames
    frame_indices: list[int]
    timestamps_ms: list[float]
    work_scale: float  # work_px / orig_px
    stab_transforms: list[np.ndarray]  # 2x3 affine matrix mapping orig -> stab in work_px


def _decode_fourcc(fourcc_int: int) -> str:
    chars = [chr((fourcc_int >> (8 * i)) & 0xFF) for i in range(4)]
    cleaned = "".join(c if 32 <= ord(c) <= 126 else "" for c in chars).strip()
    return cleaned or "unknown"


def ingest_video(
    video_path: Path,
    original_filename: str,
    max_frames: int = MAX_ANALYSIS_FRAMES,
    max_work_width: int = 1024,
) -> IngestedVideo:
    """
    Decode uploaded video preserving frame sequence and exact timestamps,
    compute quality diagnostics (blur, lighting, camera motion), and
    stabilize when significant camera shake is present.
    """
    cap = cv2.VideoCapture(str(video_path))
    if not cap.isOpened():
        raise ValueError(f"Could not open video file: {original_filename}")

    orig_w = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    orig_h = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    fps = float(cap.get(cv2.CAP_PROP_FPS))
    if not np.isfinite(fps) or fps <= 0.1 or fps > 240.0:
        fps = 30.0
    reported_count = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    codec = _decode_fourcc(int(cap.get(cv2.CAP_PROP_FOURCC)))
    file_size = video_path.stat().st_size

    stride = 1
    if reported_count > max_frames and reported_count > 0:
        stride = max(1, int(np.ceil(reported_count / max_frames)))

    work_scale = 1.0
    if orig_w > max_work_width and orig_w > 0:
        work_scale = max_work_width / float(orig_w)

    raw_frames: list[np.ndarray] = []
    frame_indices: list[int] = []
    timestamps_ms: list[float] = []

    raw_idx = 0
    while True:
        ok, frame = cap.read()
        if not ok:
            break
        if raw_idx % stride == 0:
            ts_ms = float(cap.get(cv2.CAP_PROP_POS_MSEC))
            if not np.isfinite(ts_ms) or (raw_idx > 0 and ts_ms <= 0):
                ts_ms = (raw_idx / fps) * 1000.0
            if work_scale < 0.999:
                new_w = int(round(frame.shape[1] * work_scale))
                new_h = int(round(frame.shape[0] * work_scale))
                frame = cv2.resize(frame, (new_w, new_h), interpolation=cv2.INTER_AREA)
            raw_frames.append(frame)
            frame_indices.append(raw_idx)
            timestamps_ms.append(round(ts_ms, 2))
            if len(raw_frames) >= max_frames:
                break
        raw_idx += 1

    cap.release()

    if len(raw_frames) < 2:
        raise ValueError("Video contains fewer than 2 readable frames.")

    total_frames = max(reported_count, raw_idx)
    if orig_w <= 0 or orig_h <= 0:
        orig_h, orig_w = raw_frames[0].shape[:2]
    duration_sec = round(total_frames / fps, 3)

    metadata = VideoMetadata(
        filename=original_filename,
        file_size_bytes=file_size,
        width=orig_w,
        height=orig_h,
        fps=round(fps, 3),
        frame_count=total_frames,
        analyzed_frame_count=len(raw_frames),
        frame_stride=stride,
        duration_sec=duration_sec,
        codec=codec,
    )

    diagnostics, stab_frames, stab_transforms = _analyze_and_stabilize(raw_frames, fps)

    return IngestedVideo(
        metadata=metadata,
        diagnostics=diagnostics,
        frames=stab_frames,
        raw_frames=raw_frames,
        frame_indices=frame_indices,
        timestamps_ms=timestamps_ms,
        work_scale=work_scale,
        stab_transforms=stab_transforms,
    )


def _analyze_and_stabilize(
    frames: list[np.ndarray],
    fps: float,
) -> tuple[VideoDiagnostics, list[np.ndarray], list[np.ndarray]]:
    n = len(frames)
    h, w = frames[0].shape[:2]
    sample_idxs = np.linspace(0, n - 1, min(32, n), dtype=int)

    blur_scores: list[float] = []
    brightness_vals: list[float] = []
    contrast_vals: list[float] = []
    glare_ratios: list[float] = []

    for idx in sample_idxs:
        gray = cv2.cvtColor(frames[idx], cv2.COLOR_BGR2GRAY)
        # Scale Laplacian variance mildly so 720p and 1080p stay comparable
        scale_norm = (640.0 * 360.0) / max(float(w * h), 1.0)
        lap_var = float(cv2.Laplacian(gray, cv2.CV_64F).var()) * max(0.5, min(1.5, scale_norm))
        blur_scores.append(lap_var)
        brightness_vals.append(float(gray.mean()))
        contrast_vals.append(float(gray.std()))
        glare_ratios.append(float((gray > 248).mean()))

    blur_score = float(np.median(blur_scores))
    brightness_mean = float(np.median(brightness_vals))
    contrast_std = float(np.median(contrast_vals))
    glare_ratio = float(np.median(glare_ratios))

    if blur_score >= 95.0:
        blur_label = "sharp"
    elif blur_score >= 38.0:
        blur_label = "moderate"
    else:
        blur_label = "blurry"

    if brightness_mean < 62.0:
        lighting_label = "dim"
    elif brightness_mean > 215.0:
        lighting_label = "overexposed"
    elif glare_ratio > 0.14:
        lighting_label = "high_glare"
    else:
        lighting_label = "good"

    # Estimate frame-to-frame global camera motion via sparse feature matching / phase correlation
    step_transforms = np.zeros((n - 1, 3), dtype=np.float64)  # dx, dy, da (radians)
    prev_gray = cv2.cvtColor(frames[0], cv2.COLOR_BGR2GRAY)
    orb = cv2.ORB_create(nfeatures=450)
    bf = cv2.BFMatcher(cv2.NORM_HAMMING, crossCheck=True)
    prev_kp, prev_des = orb.detectAndCompute(prev_gray, None)

    step_magnitudes: list[float] = []

    for i in range(1, n):
        curr_gray = cv2.cvtColor(frames[i], cv2.COLOR_BGR2GRAY)
        # Exclude rapidly changing foreground pixels from motion estimation
        diff_mask = (cv2.absdiff(curr_gray, prev_gray) < 22).astype(np.uint8) * 255
        curr_kp, curr_des = orb.detectAndCompute(curr_gray, diff_mask)

        dx, dy, da = 0.0, 0.0, 0.0
        estimated = False
        if prev_des is not None and curr_des is not None and len(prev_kp) >= 12 and len(curr_kp) >= 12:
            matches = bf.match(prev_des, curr_des)
            matches = sorted(matches, key=lambda m: m.distance)[:120]
            if len(matches) >= 10:
                src_pts = np.float32([prev_kp[m.queryIdx].pt for m in matches]).reshape(-1, 1, 2)
                dst_pts = np.float32([curr_kp[m.trainIdx].pt for m in matches]).reshape(-1, 1, 2)
                M, inliers = cv2.estimateAffinePartial2D(
                    src_pts, dst_pts, method=cv2.RANSAC, ransacReprojThreshold=3.0
                )
                if M is not None and inliers is not None and int(inliers.sum()) >= 8:
                    dx = float(M[0, 2])
                    dy = float(M[1, 2])
                    da = float(np.arctan2(M[1, 0], M[0, 0]))
                    estimated = True

        if not estimated:
            (pdx, pdy), resp = cv2.phaseCorrelate(np.float32(prev_gray), np.float32(curr_gray))
            if resp > 0.15 and np.hypot(pdx, pdy) < 40.0:
                dx, dy = float(pdx), float(pdy)

        # Reject wild single-frame outliers
        mag = float(np.hypot(dx, dy))
        if mag > 45.0:
            dx, dy, da = 0.0, 0.0, 0.0
            mag = 0.0

        step_transforms[i - 1] = [dx, dy, da]
        step_magnitudes.append(mag)
        prev_gray = curr_gray
        prev_kp, prev_des = curr_kp, curr_des

    med_motion = float(np.median(step_magnitudes)) if step_magnitudes else 0.0
    max_motion = float(np.percentile(step_magnitudes, 98)) if step_magnitudes else 0.0

    if med_motion < 1.3 and max_motion < 5.0:
        motion_label = "steady"
    elif med_motion < 3.8 and max_motion < 14.0:
        motion_label = "slight_shake"
    else:
        motion_label = "shaky"

    warnings: list[str] = []
    if blur_label == "blurry":
        warnings.append("Video shows noticeable motion blur or defocus; rapid pen turns may lose fine detail.")
    if lighting_label == "dim":
        warnings.append("Low lighting detected; pen contrast and paper boundary confidence may be reduced.")
    elif lighting_label == "overexposed":
        warnings.append("Bright exposure detected; faint ink strokes on paper may wash out.")
    elif lighting_label == "high_glare":
        warnings.append("Specular highlights/glare detected; watch for brief tracking reflections.")
    if fps < 20.0:
        warnings.append(f"Low frame rate ({fps:.1f} fps); fast loops or dots may be undersampled.")

    identity = np.array([[1.0, 0.0, 0.0], [0.0, 1.0, 0.0]], dtype=np.float64)
    stab_transforms: list[np.ndarray] = [identity.copy() for _ in range(n)]

    stabilization_applied = False
    stabilization_note = (
        f"Camera is steady (median shift {med_motion:.2f}px, p98 {max_motion:.2f}px); "
        "stabilization skipped to preserve native pixel sharpness."
    )

    if med_motion >= 1.3 or max_motion >= 5.5:
        stabilization_applied = True
        traj = np.vstack([np.zeros((1, 3)), np.cumsum(step_transforms, axis=0)])
        sigma = max(4.0, min(18.0, fps * 0.45))
        smooth_traj = np.column_stack([
            gaussian_filter1d(traj[:, 0], sigma=sigma, mode="nearest"),
            gaussian_filter1d(traj[:, 1], sigma=sigma, mode="nearest"),
            gaussian_filter1d(traj[:, 2], sigma=sigma, mode="nearest"),
        ])
        # Anchor to frame 0 reference so paper coordinate frame does not drift
        diff = smooth_traj - traj
        stab_frames: list[np.ndarray] = []
        cx, cy = w * 0.5, h * 0.5
        for i in range(n):
            dx, dy, da = diff[i]
            cos_a, sin_a = np.cos(da), np.sin(da)
            # Rotate around image center + translate
            M = np.array([
                [cos_a, -sin_a, (1 - cos_a) * cx + sin_a * cy + dx],
                [sin_a, cos_a, -sin_a * cx + (1 - cos_a) * cy + dy],
            ], dtype=np.float64)
            stab_transforms[i] = M
            warped = cv2.warpAffine(
                frames[i], M, (w, h), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE
            )
            stab_frames.append(warped)
        stabilization_note = (
            f"Camera motion detected (median {med_motion:.2f}px, p98 {max_motion:.2f}px); "
            f"applied ORB+RANSAC affine trajectory stabilization (sigma={sigma:.1f} frames)."
        )
        warnings.append("Handheld camera motion was stabilized prior to tracking.")
    else:
        stab_frames = frames

    diagnostics = VideoDiagnostics(
        blur_score=round(blur_score, 2),
        blur_label=blur_label,
        brightness_mean=round(brightness_mean, 1),
        contrast_std=round(contrast_std, 1),
        lighting_label=lighting_label,
        camera_motion_median_px=round(med_motion, 3),
        camera_motion_max_px=round(max_motion, 3),
        motion_label=motion_label,
        stabilization_applied=stabilization_applied,
        stabilization_note=stabilization_note,
        warnings=warnings,
    )

    return diagnostics, stab_frames, stab_transforms
