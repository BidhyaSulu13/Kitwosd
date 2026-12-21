from __future__ import annotations

from typing import Optional
import cv2
import numpy as np

from ..models import BarrelCalibrationSettings, PaperCalibration


def order_quad_corners(pts: np.ndarray) -> np.ndarray:
    """Order 4 2D points clockwise starting at top-left: [TL, TR, BR, BL]."""
    pts = np.asarray(pts, dtype=np.float64).reshape(4, 2)
    s = pts.sum(axis=1)
    diff = np.diff(pts, axis=1).reshape(-1)
    tl = pts[np.argmin(s)]
    br = pts[np.argmax(s)]
    tr = pts[np.argmin(diff)]
    bl = pts[np.argmax(diff)]
    return np.array([tl, tr, br, bl], dtype=np.float64)


def _quad_angles_valid(quad: np.ndarray, min_deg: float = 42.0, max_deg: float = 142.0) -> bool:
    for i in range(4):
        p0 = quad[(i - 1) % 4]
        p1 = quad[i]
        p2 = quad[(i + 1) % 4]
        v1 = p0 - p1
        v2 = p2 - p1
        n1, n2 = np.linalg.norm(v1), np.linalg.norm(v2)
        if n1 < 25.0 or n2 < 25.0:
            return False
        cos_a = np.clip(np.dot(v1, v2) / (n1 * n2), -1.0, 1.0)
        deg = float(np.degrees(np.arccos(cos_a)))
        if deg < min_deg or deg > max_deg:
            return False
    return True


def _estimate_quad_aspect(quad: np.ndarray) -> float:
    tl, tr, br, bl = quad
    w_top = np.linalg.norm(tr - tl)
    w_bot = np.linalg.norm(br - bl)
    h_left = np.linalg.norm(bl - tl)
    h_right = np.linalg.norm(br - tr)
    w_avg = 0.5 * (w_top + w_bot)
    h_avg = 0.5 * (h_left + h_right)
    aspect = float(w_avg / max(h_avg, 1.0))
    return float(np.clip(aspect, 0.52, 1.95))


def _compute_motion_energy_map(frames: list[np.ndarray], bg: np.ndarray) -> np.ndarray:
    """Temporal foreground motion energy across the video."""
    h, w = bg.shape[:2]
    energy = np.zeros((h, w), dtype=np.float32)
    step = max(1, len(frames) // 45)
    bg_f = bg.astype(np.float32)
    prev_f = frames[0].astype(np.float32)
    for f in frames[step::step]:
        cf = f.astype(np.float32)
        # Instantaneous inter-frame motion highlights the actively moving pen/hand
        d_inst = np.abs(cf - prev_f).mean(axis=2)
        d_bg = np.abs(cf - bg_f).mean(axis=2)
        energy += np.clip(d_inst - 6.0, 0.0, 60.0) * (d_bg > 10.0)
        prev_f = cf
    if energy.max() > 0:
        energy /= energy.max()
    return energy


def compute_temporal_median_bg(frames: list[np.ndarray]) -> np.ndarray:
    sample = frames[:: max(1, len(frames) // 25)]
    stack = np.stack(sample, axis=0)
    return np.median(stack, axis=0).astype(np.uint8)


def detect_paper_and_calibrate(
    frames: list[np.ndarray],
    work_scale: float = 1.0,
    manual_corners_orig: Optional[list[list[float]]] = None,
    manual_aspect: Optional[float] = None,
) -> tuple[PaperCalibration, Optional[np.ndarray], np.ndarray]:
    """
    Detect paper surface & 4 boundaries, compute perspective homography, or honestly
    fall back to pen-barrel / occluded-paper mode when no paper sheet is in frame.

    Returns:
      - PaperCalibration (with corners in ORIGINAL video pixel coordinates)
      - H_work_to_canvas: 3x3 homography from working-frame px -> canvas px (None in barrel mode)
      - bg_median: temporal median background image (working frame size)
    """
    h, w = frames[0].shape[:2]
    frame_area = float(w * h)
    bg = compute_temporal_median_bg(frames)

    # Manual 4-corner override path
    if manual_corners_orig is not None and len(manual_corners_orig) == 4:
        corners_orig = order_quad_corners(np.array(manual_corners_orig, dtype=np.float64))
        corners_work = corners_orig * work_scale
        aspect = float(manual_aspect) if manual_aspect else _estimate_quad_aspect(corners_work)
        canvas_w = 1200
        canvas_h = int(round(canvas_w / aspect))
        dst = np.array(
            [[0, 0], [canvas_w - 1, 0], [canvas_w - 1, canvas_h - 1], [0, canvas_h - 1]],
            dtype=np.float32,
        )
        H_work = cv2.getPerspectiveTransform(corners_work.astype(np.float32), dst)
        H_orig = cv2.getPerspectiveTransform(corners_orig.astype(np.float32), dst)
        cal = PaperCalibration(
            mode="paper_visible",
            paper_detected=True,
            detection_confidence=1.0,
            corners=[[round(float(x), 2), round(float(y), 2)] for x, y in corners_orig],
            manual_override=True,
            paper_aspect_ratio=round(aspect, 4),
            homography_matrix=[[round(float(v), 6) for v in row] for row in H_orig.tolist()],
            canvas_width=canvas_w,
            canvas_height=canvas_h,
            notes=["Using user-calibrated 4 paper corners for perspective homography."],
        )
        return cal, H_work, bg

    # Automatic detection using 3 complementary segmentation cues on median background
    motion_map = _compute_motion_energy_map(frames, bg)
    hsv = cv2.cvtColor(bg, cv2.COLOR_BGR2HSV)
    lab = cv2.cvtColor(bg, cv2.COLOR_BGR2LAB)
    gray = cv2.cvtColor(bg, cv2.COLOR_BGR2GRAY)

    candidates: list[tuple[float, np.ndarray, str]] = []

    # Cue 1: Bright, low-saturation paper sheet mask (multiple luminance thresholds)
    for v_thresh, s_thresh in [(155, 58), (130, 72), (175, 48)]:
        mask = ((hsv[:, :, 2] >= v_thresh) & (hsv[:, :, 1] <= s_thresh)).astype(np.uint8) * 255
        mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, np.ones((11, 11), np.uint8))
        mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, np.ones((7, 7), np.uint8))
        _extract_quad_candidates(mask, gray, hsv, motion_map, frame_area, candidates, f"hsv_v{v_thresh}")

    # Cue 2: Otsu on LAB L-channel (catches warm/cream or dim paper)
    l_blur = cv2.GaussianBlur(lab[:, :, 0], (7, 7), 0)
    _, otsu_mask = cv2.threshold(l_blur, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
    otsu_mask = cv2.morphologyEx(otsu_mask, cv2.MORPH_CLOSE, np.ones((13, 13), np.uint8))
    _extract_quad_candidates(otsu_mask, gray, hsv, motion_map, frame_area, candidates, "lab_otsu")

    # Cue 3: Multi-scale Canny edges + dilation
    edges = cv2.Canny(cv2.GaussianBlur(gray, (5, 5), 0), 40, 120)
    edges = cv2.dilate(edges, np.ones((5, 5), np.uint8), iterations=1)
    _extract_quad_candidates(edges, gray, hsv, motion_map, frame_area, candidates, "canny")

    # Cue 4: Full-frame paper check (close-up macro shot where paper fills >= 82% of entire frame!)
    bright_uniform = float(((hsv[:, :, 2] > 140) & (hsv[:, :, 1] < 65)).mean())
    edge_density = float((cv2.Canny(gray, 50, 150) > 0).mean())
    border_bright = float(
        np.mean([
            hsv[:20, :, 2].mean(),
            hsv[-20:, :, 2].mean(),
            hsv[:, :20, 2].mean(),
            hsv[:, -20:, 2].mean(),
        ])
    )
    if bright_uniform > 0.78 and border_bright > 145 and edge_density < 0.08:
        full_quad = np.array([[0, 0], [w - 1, 0], [w - 1, h - 1], [0, h - 1]], dtype=np.float64)
        candidates.append((0.72, full_quad, "full_frame_paper"))

    best_score = 0.0
    best_quad: Optional[np.ndarray] = None
    best_src = ""
    for sc, q, src in candidates:
        if sc > best_score:
            best_score = sc
            best_quad = q
            best_src = src

    if best_quad is not None and best_score >= 0.48:
        corners_work = order_quad_corners(best_quad)
        corners_orig = corners_work / work_scale
        aspect = _estimate_quad_aspect(corners_work)
        canvas_w = 1200
        canvas_h = int(round(canvas_w / aspect))
        dst = np.array(
            [[0, 0], [canvas_w - 1, 0], [canvas_w - 1, canvas_h - 1], [0, canvas_h - 1]],
            dtype=np.float32,
        )
        H_work = cv2.getPerspectiveTransform(corners_work.astype(np.float32), dst)
        H_orig = cv2.getPerspectiveTransform(corners_orig.astype(np.float32), dst)
        conf = float(np.clip(best_score, 0.0, 0.99))
        notes = [
            f"Paper surface detected automatically ({best_src}, confidence {conf:.0%}).",
            "Perspective homography applied to normalize writing to paper proportions.",
        ]
        cal = PaperCalibration(
            mode="paper_visible",
            paper_detected=True,
            detection_confidence=round(conf, 3),
            corners=[[round(float(x), 2), round(float(y), 2)] for x, y in corners_orig],
            manual_override=False,
            paper_aspect_ratio=round(aspect, 4),
            homography_matrix=[[round(float(v), 6) for v in row] for row in H_orig.tolist()],
            canvas_width=canvas_w,
            canvas_height=canvas_h,
            notes=notes,
        )
        return cal, H_work, bg

    # Honest fallback: No paper sheet with writing motion found in frame!
    # E.g., front-facing webcam where only upper pen shaft/hand is visible above desk.
    cal = PaperCalibration(
        mode="pen_barrel_occluded",
        paper_detected=False,
        detection_confidence=round(float(best_score), 3),
        corners=None,
        manual_override=False,
        paper_aspect_ratio=1.65,
        homography_matrix=None,
        canvas_width=1200,
        canvas_height=728,
        barrel_settings=BarrelCalibrationSettings(
            mirror_x=True,
            flip_y=False,
            y_stretch=2.4,
            lever_projection_px=0.0,
        ),
        notes=[
            "No writing paper surface was detected under the active pen motion.",
            "Switched to Occluded-Paper / Pen-Shaft Tracking Mode (tracks the visible upper pen shaft/cap).",
            "Because the paper and actual nib contact point are outside the camera frame, reconstructed shapes carry foreshortening/depth uncertainty unless you manually calibrate paper corners.",
        ],
    )
    return cal, None, bg


def _extract_quad_candidates(
    binary_mask: np.ndarray,
    gray: np.ndarray,
    hsv: np.ndarray,
    motion_map: np.ndarray,
    frame_area: float,
    out: list[tuple[float, np.ndarray, str]],
    tag: str,
) -> None:
    h, w = gray.shape[:2]
    contours, _ = cv2.findContours(binary_mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    contours = sorted(contours, key=cv2.contourArea, reverse=True)[:6]
    total_motion = float(motion_map.sum()) + 1e-6

    for cnt in contours:
        area = float(cv2.contourArea(cnt))
        area_ratio = area / frame_area
        if area_ratio < 0.14 or area_ratio > 0.97:
            continue

        peri = cv2.arcLength(cnt, True)
        quad = None
        for eps in (0.02, 0.035, 0.05, 0.07):
            approx = cv2.approxPolyDP(cnt, eps * peri, True)
            if len(approx) == 4 and cv2.isContourConvex(approx):
                quad = approx.reshape(4, 2).astype(np.float64)
                break

        if quad is None:
            # Try convex hull -> approxPolyDP
            hull = cv2.convexHull(cnt)
            hull_peri = cv2.arcLength(hull, True)
            for eps in (0.025, 0.045, 0.065):
                approx = cv2.approxPolyDP(hull, eps * hull_peri, True)
                if len(approx) == 4:
                    quad = approx.reshape(4, 2).astype(np.float64)
                    break

        if quad is None:
            continue

        quad = order_quad_corners(quad)
        if not _quad_angles_valid(quad):
            continue

        quad_area = float(cv2.contourArea(quad.astype(np.float32)))
        solidity = area / max(quad_area, 1.0)
        if solidity < 0.72:
            continue

        # Check interior properties inside the quad
        q_mask = np.zeros((h, w), dtype=np.uint8)
        cv2.fillConvexPoly(q_mask, quad.astype(np.int32), 255)
        inside = q_mask > 0
        if int(inside.sum()) < 500:
            continue

        mean_v = float(hsv[:, :, 2][inside].mean())
        mean_s = float(hsv[:, :, 1][inside].mean())
        std_v = float(gray[inside].std())

        # Paper homogeneity checks: a real sheet of paper is predominantly bright & low-saturation
        # with very few dark clutter pixels (rejects walls/ceilings/people/jackets in front-facing videos!)
        v_in = hsv[:, :, 2][inside]
        s_in = hsv[:, :, 1][inside]
        bright_neutral_frac = float(((v_in >= 128) & (s_in <= 72)).mean())
        dark_clutter_frac = float((v_in < 85).mean())
        high_sat_frac = float((s_in > 95).mean())
        v_iqr = float(np.percentile(v_in, 85) - np.percentile(v_in, 15))

        if (
            mean_v < 125.0
            or mean_s > 68.0
            or bright_neutral_frac < 0.72
            or dark_clutter_frac > 0.12
            or high_sat_frac > 0.10
            or v_iqr > 62.0
        ):
            continue

        # CRITICAL: Writing motion must actually overlap this sheet!
        motion_inside = float(motion_map[inside].sum()) / total_motion
        centroid_y = float(quad[:, 1].mean()) / float(h)

        if motion_inside < 0.24:
            continue
        if centroid_y < 0.30 and motion_inside < 0.55:
            continue

        # Score candidate (0..1)
        bright_score = np.clip((mean_v - 125.0) / 100.0, 0.0, 1.0)
        sat_score = np.clip(1.0 - mean_s / 72.0, 0.0, 1.0)
        uniform_score = np.clip(1.0 - v_iqr / 65.0, 0.0, 1.0)
        homog_score = np.clip((bright_neutral_frac - 0.70) / 0.28, 0.0, 1.0)
        motion_score = np.clip(motion_inside / 0.65, 0.0, 1.0)
        size_score = np.clip((area_ratio - 0.14) / 0.50, 0.0, 1.0)

        score = (
            0.20 * bright_score
            + 0.14 * sat_score
            + 0.18 * uniform_score
            + 0.14 * homog_score
            + 0.22 * motion_score
            + 0.08 * solidity
            + 0.04 * size_score
        )
        out.append((float(np.clip(score, 0.0, 0.99)), quad, tag))


def build_rectified_paper_and_ink_diff(
    frames: list[np.ndarray],
    H_work: np.ndarray,
    canvas_w: int,
    canvas_h: int,
) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """
    Warp first & last frames (and clean ink accumulation map) into normalized paper space.
    Returns:
      - baseline_paper: clean paper image (minimum/initial state without hand)
      - final_paper: rectified final paper image (temporal bright-quantile removes hand/pen shadow!)
      - ink_diff_map: float32 [0..1] map of darkening pixels that appeared on paper over time
    """
    # Warp sampled frames to compute clean initial paper and clean final paper (occluding hand filtered!)
    n = len(frames)
    early_idxs = np.linspace(0, min(n - 1, max(2, int(n * 0.08))), min(6, n), dtype=int)
    late_idxs = np.linspace(max(0, int(n * 0.88)), n - 1, min(8, n), dtype=int)

    early_warps = [cv2.warpPerspective(frames[i], H_work, (canvas_w, canvas_h)) for i in early_idxs]
    late_warps = [cv2.warpPerspective(frames[i], H_work, (canvas_w, canvas_h)) for i in late_idxs]

    # Taking a high percentile (75th) across early frames removes the moving hand/pen from baseline paper!
    baseline_paper = np.percentile(np.stack(early_warps, axis=0), 75, axis=0).astype(np.uint8)
    # Taking median across late frames shows accumulated ink while filtering transient hand movement
    final_paper = np.median(np.stack(late_warps, axis=0), axis=0).astype(np.uint8)

    base_gray = cv2.cvtColor(baseline_paper, cv2.COLOR_BGR2GRAY).astype(np.float32)
    final_gray = cv2.cvtColor(final_paper, cv2.COLOR_BGR2GRAY).astype(np.float32)

    # Positive diff = pixels that became persistently darker on the paper (actual ink!)
    darkening = np.clip(base_gray - final_gray, 0.0, 255.0)
    # Suppress tiny illumination drift (< 14 gray levels)
    ink_diff = np.clip((darkening - 14.0) / 70.0, 0.0, 1.0)
    return baseline_paper, final_paper, ink_diff
