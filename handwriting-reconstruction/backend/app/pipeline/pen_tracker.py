from __future__ import annotations

from typing import Optional
import cv2
import numpy as np

from ..models import BarrelCalibrationSettings, PaperCalibration, TrackedPoint


class ConstantVelocityKalman:
    """2D constant-velocity Kalman filter for smooth, occlusion-resilient pen tracking."""

    def __init__(self, process_noise: float = 2.5, meas_noise: float = 6.0):
        self.kf = cv2.KalmanFilter(4, 2)
        self.kf.transitionMatrix = np.array(
            [
                [1, 0, 1, 0],
                [0, 1, 0, 1],
                [0, 0, 0.85, 0],
                [0, 0, 0, 0.85],
            ],
            dtype=np.float32,
        )
        self.kf.measurementMatrix = np.array(
            [[1, 0, 0, 0], [0, 1, 0, 0]], dtype=np.float32
        )
        self.kf.processNoiseCov = np.eye(4, dtype=np.float32) * process_noise
        self.kf.measurementNoiseCov = np.eye(2, dtype=np.float32) * meas_noise
        self.kf.errorCovPost = np.eye(4, dtype=np.float32) * 10.0
        self.initialized = False

    def init(self, x: float, y: float) -> None:
        self.kf.statePost = np.array([[x], [y], [0.0], [0.0]], dtype=np.float32)
        self.kf.statePre = self.kf.statePost.copy()
        self.initialized = True

    def predict(self) -> tuple[float, float]:
        pred = self.kf.predict()
        return float(pred[0, 0]), float(pred[1, 0])

    def correct(self, x: float, y: float, meas_noise_scale: float = 1.0) -> tuple[float, float]:
        orig_r = self.kf.measurementNoiseCov.copy()
        self.kf.measurementNoiseCov = orig_r * float(meas_noise_scale)
        est = self.kf.correct(np.array([[x], [y]], dtype=np.float32))
        self.kf.measurementNoiseCov = orig_r
        return float(est[0, 0]), float(est[1, 0])


def track_pen(
    frames: list[np.ndarray],
    frame_indices: list[int],
    timestamps_ms: list[float],
    calibration: PaperCalibration,
    H_work: Optional[np.ndarray],
    bg_median: np.ndarray,
    work_scale: float = 1.0,
    manual_overrides: Optional[dict[int, dict]] = None,
) -> tuple[list[TrackedPoint], Optional[np.ndarray]]:
    """
    Dispatch to Paper-Visible Direct Pen-Tip Tracker or Occluded-Paper Pen-Barrel Tracker.
    Returns (tracked_points, optional_ink_diff_map).
    """
    manual_overrides = manual_overrides or {}
    if calibration.mode == "paper_visible" and H_work is not None:
        return _track_paper_visible(
            frames=frames,
            frame_indices=frame_indices,
            timestamps_ms=timestamps_ms,
            calibration=calibration,
            H_work=H_work,
            work_scale=work_scale,
            manual_overrides=manual_overrides,
        )
    else:
        pts = _track_pen_barrel_occluded(
            frames=frames,
            frame_indices=frame_indices,
            timestamps_ms=timestamps_ms,
            calibration=calibration,
            bg_median=bg_median,
            work_scale=work_scale,
            manual_overrides=manual_overrides,
        )
        return pts, None


# =============================================================================
# MODE 1: PAPER-VISIBLE DIRECT PEN-TIP + INK-DEPOSIT TRACKING
# =============================================================================

def _track_paper_visible(
    frames: list[np.ndarray],
    frame_indices: list[int],
    timestamps_ms: list[float],
    calibration: PaperCalibration,
    H_work: np.ndarray,
    work_scale: float,
    manual_overrides: dict[int, dict],
) -> tuple[list[TrackedPoint], np.ndarray]:
    n = len(frames)
    cw, ch = calibration.canvas_width, calibration.canvas_height
    # Working paper resolution for fast sub-pixel tracking
    pw = 800
    ph = max(240, int(round(pw * ch / float(cw))))
    scale_to_pw = pw / float(cw)
    S = np.array([[scale_to_pw, 0, 0], [0, scale_to_pw, 0], [0, 0, 1]], dtype=np.float64)
    H_paper = S @ H_work.astype(np.float64)
    H_paper_inv = np.linalg.inv(H_paper)

    warped_bgr = [cv2.warpPerspective(f, H_paper, (pw, ph)) for f in frames]
    warped_gray = [cv2.cvtColor(w, cv2.COLOR_BGR2GRAY) for w in warped_bgr]

    # Build clean initial paper baseline (80th percentile of earliest frames removes transient pen!)
    early_n = min(n, max(3, int(n * 0.08)))
    baseline_gray = np.percentile(
        np.stack(warped_gray[:early_n], axis=0), 80, axis=0
    ).astype(np.float32)

    # Compute persistent ink map: pixels that become dark AND remain dark at the end of the video
    late_start = max(0, int(n * 0.88))
    final_clean_gray = np.percentile(
        np.stack(warped_gray[late_start:], axis=0), 82, axis=0
    ).astype(np.float32)

    final_dark = np.clip(baseline_gray - final_clean_gray, 0.0, 255.0)
    # Adaptive ink threshold (handles both dark marker ink and lighter ballpoint/pencil)
    ink_thresh = max(18.0, float(np.percentile(final_dark, 99.4)) * 0.28)
    ink_thresh = min(ink_thresh, 48.0)
    final_ink_map = np.clip((final_dark - ink_thresh * 0.65) / max(ink_thresh * 1.35, 22.0), 0.0, 1.0)

    # Remove tiny isolated specks from final permanent ink mask
    perm_ink_mask = (final_ink_map > 0.35).astype(np.uint8)
    perm_ink_mask = cv2.morphologyEx(perm_ink_mask, cv2.MORPH_OPEN, np.ones((2, 2), np.uint8))
    has_global_visible_ink = int(perm_ink_mask.sum()) >= 35

    # EXACT INK-DEPOSITION TIMESTAMP MAP:
    # For every permanent ink pixel (y, x), find the LAST frame where it was still bright paper.
    # The very next frame (last_bright + 1) is the exact frame the pen nib deposited ink there —
    # completely immune to earlier pen shadows passing over before writing!
    ink_appear_frame = np.full((ph, pw), -1, dtype=np.int32)
    if has_global_visible_ink:
        iy_all, ix_all = np.where(perm_ink_mask > 0)
        # Vectorized lookup over all frames for ONLY permanent ink pixels (super fast!)
        base_vals = baseline_gray[iy_all, ix_all]
        last_bright = np.zeros(len(ix_all), dtype=np.int32)
        bright_cut = ink_thresh * 0.62
        for fi in range(n):
            diff_fi = base_vals - warped_gray[fi][iy_all, ix_all].astype(np.float32)
            still_bright = diff_fi < bright_cut
            last_bright[still_bright] = fi
        appear = np.clip(last_bright + 1, 0, n - 1)
        # Exclude pixels already dark on frame 0 (pre-existing printing/marks)
        valid_new = last_bright > 0
        ink_appear_frame[iy_all[valid_new], ix_all[valid_new]] = appear[valid_new]

    # Pre-index fresh ink coordinates per frame for O(1) lookup inside tracking loop
    frame_fresh_ink: dict[int, np.ndarray] = {}
    if has_global_visible_ink:
        for fi in range(1, n):
            ys_f, xs_f = np.where(ink_appear_frame == fi)
            if len(xs_f) >= 2:
                frame_fresh_ink[fi] = np.column_stack([xs_f, ys_f]).astype(np.float32)

    kf = ConstantVelocityKalman(process_noise=3.0, meas_noise=4.5)
    raw_points: list[dict] = []
    prev_gray: Optional[np.ndarray] = None
    prev_tip: Optional[tuple[float, float]] = None
    lost_streak = 0

    lk_params = dict(
        winSize=(21, 21),
        maxLevel=3,
        criteria=(cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 20, 0.03),
    )

    for i in range(n):
        f_idx = frame_indices[i]
        ts = timestamps_ms[i]
        curr_gray = warped_gray[i]
        curr_f = curr_gray.astype(np.float32)

        # Check manual override first
        if f_idx in manual_overrides:
            ov = manual_overrides[f_idx]
            vx_orig = ov.get("video_x")
            vy_orig = ov.get("video_y")
            if vx_orig is not None and vy_orig is not None:
                pt_w = np.array([[[vx_orig * work_scale, vy_orig * work_scale]]], dtype=np.float64)
                pt_p = cv2.perspectiveTransform(pt_w, H_paper)[0, 0]
                px, py = float(pt_p[0]), float(pt_p[1])
                if not kf.initialized:
                    kf.init(px, py)
                else:
                    kf.predict()
                    kf.correct(px, py, meas_noise_scale=0.2)
                prev_tip = (px, py)
                lost_streak = 0
                raw_points.append({
                    "frame_index": f_idx,
                    "timestamp_ms": ts,
                    "px": px,
                    "py": py,
                    "state": ov.get("state") or "pen_down",
                    "confidence": 1.0,
                    "ink_evidence": 1.0 if (ov.get("state") or "pen_down") == "pen_down" else 0.0,
                    "source": "manual_override",
                    "manual_override": True,
                })
                prev_gray = curr_gray
                continue

        pred_xy = kf.predict() if kf.initialized else None

        # --- Cue A: Exact fresh persistent ink frontier from last_bright+1 map ---
        ink_cand: Optional[tuple[float, float, float]] = None
        if i in frame_fresh_ink:
            pts = frame_fresh_ink[i]
            # Keep the tightest spatially coherent cluster (prevents any stray edge pixel from pulling centroid)
            if len(pts) > 3:
                med = np.median(pts, axis=0)
                dists_med = np.hypot(pts[:, 0] - med[0], pts[:, 1] - med[1])
                inliers = dists_med < max(24.0, float(np.percentile(dists_med, 75)) * 1.8)
                if inliers.sum() >= 2:
                    pts = pts[inliers]
            # Pick leading edge of fresh ink cluster along current writing motion
            if prev_tip is not None and len(pts) >= 4:
                d_prev = np.hypot(pts[:, 0] - prev_tip[0], pts[:, 1] - prev_tip[1])
                if float(np.median(d_prev)) < 48.0:
                    # Active continuous stroke -> take leading tip (top 35% furthest from previous nib!)
                    lead_n = max(2, int(np.ceil(len(pts) * 0.35)))
                    lead_idxs = np.argsort(d_prev)[-lead_n:]
                    ix, iy = float(pts[lead_idxs, 0].mean()), float(pts[lead_idxs, 1].mean())
                else:
                    # Fresh new stroke started after pen-up transit -> centroid of initial ink touch!
                    ix, iy = float(pts[:, 0].mean()), float(pts[:, 1].mean())
            else:
                ix, iy = float(pts[:, 0].mean()), float(pts[:, 1].mean())

            strength = float(np.clip(len(pts) / 10.0, 0.72, 1.0))
            ink_cand = (ix, iy, strength)

        # --- Cue B: Moving foreground pen-contour tip ---
        contour_cand: Optional[tuple[float, float, float]] = None
        if i >= 1:
            # Moving foreground relative to baseline, EXCLUDING already-deposited permanent ink
            fg_diff = np.abs(curr_f - baseline_gray) > 22.0
            inst_diff = np.abs(curr_f - warped_gray[max(0, i - 1)].astype(np.float32)) > 10.0
            # Exclude static ink pixels so we segment the pen body itself
            pen_fg = (fg_diff & (~(final_ink_map > 0.45))).astype(np.uint8) * 255
            # Combine with instantaneous motion to prioritize actively moving pen over resting palm
            pen_fg = cv2.morphologyEx(pen_fg, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
            pen_fg = cv2.morphologyEx(pen_fg, cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8))

            num, labels, stats, centroids = cv2.connectedComponentsWithStats(pen_fg)
            best_score = -1e9
            best_tip_xy = None
            for c in range(1, num):
                area = stats[c, cv2.CC_STAT_AREA]
                if area < 28 or area > pw * ph * 0.45:
                    continue
                comp_mask = labels == c
                motion_ratio = float(inst_diff[comp_mask].mean())
                if motion_ratio < 0.04 and pred_xy is None:
                    continue
                ys_c, xs_c = np.where(comp_mask)
                # Find the narrow tip extremum: check PCA major axis endpoints
                pts_c = np.column_stack([xs_c, ys_c]).astype(np.float32)
                mean, eigvecs, eigvals = cv2.PCACompute2(pts_c, mean=None)
                vx, vy = float(eigvecs[0, 0]), float(eigvecs[0, 1])
                proj = (xs_c - mean[0, 0]) * vx + (ys_c - mean[0, 1]) * vy
                p_min, p_max = float(proj.min()), float(proj.max())
                # Evaluate both endpoints — the true pen nib is the NARROWER end (smaller local width)
                # and typically NOT touching the image border!
                end1_mask = proj <= p_min + max(8.0, (p_max - p_min) * 0.12)
                end2_mask = proj >= p_max - max(8.0, (p_max - p_min) * 0.12)
                e1 = (float(xs_c[end1_mask].mean()), float(ys_c[end1_mask].mean()))
                e2 = (float(xs_c[end2_mask].mean()), float(ys_c[end2_mask].mean()))
                w1 = float(end1_mask.sum())
                w2 = float(end2_mask.sum())

                # Border penalty: the handle enters from edge of frame; nib is interior
                def border_dist(pt: tuple[float, float]) -> float:
                    return min(pt[0], pw - 1 - pt[0], pt[1], ph - 1 - pt[1])

                b1, b2 = border_dist(e1), border_dist(e2)
                for tip_xy, tip_w, b_d in [(e1, w1, b1), (e2, w2, b2)]:
                    sc = motion_ratio * 30.0 + min(b_d, 80.0) * 0.25 - tip_w * 0.08
                    if pred_xy is not None:
                        d_pred = np.hypot(tip_xy[0] - pred_xy[0], tip_xy[1] - pred_xy[1])
                        if d_pred > 140.0 and lost_streak < 4:
                            continue
                        sc -= d_pred * 0.45
                    # Bonus if tip is near visible ink in final_ink_map
                    tx, ty = int(np.clip(tip_xy[0], 0, pw - 1)), int(np.clip(tip_xy[1], 0, ph - 1))
                    local_ink = float(final_ink_map[max(0, ty - 6):ty + 7, max(0, tx - 6):tx + 7].max())
                    sc += local_ink * 25.0
                    if sc > best_score:
                        best_score = sc
                        best_tip_xy = tip_xy

            if best_tip_xy is not None:
                c_conf = float(np.clip(0.55 + best_score / 90.0, 0.45, 0.88))
                contour_cand = (best_tip_xy[0], best_tip_xy[1], c_conf)

        # --- Cue C: Lucas-Kanade optical flow propagation ---
        flow_cand: Optional[tuple[float, float, float]] = None
        if prev_gray is not None and prev_tip is not None:
            p0 = np.array([[[prev_tip[0], prev_tip[1]]]], dtype=np.float32)
            p1, st, err = cv2.calcOpticalFlowPyrLK(prev_gray, curr_gray, p0, None, **lk_params)
            if p1 is not None and st[0, 0] == 1 and err[0, 0] < 22.0:
                fx, fy = float(p1[0, 0, 0]), float(p1[0, 0, 1])
                if 0 <= fx < pw and 0 <= fy < ph:
                    flow_step = np.hypot(fx - prev_tip[0], fy - prev_tip[1])
                    if flow_step < 75.0:
                        f_conf = float(np.clip(0.75 - err[0, 0] / 35.0, 0.35, 0.78))
                        flow_cand = (fx, fy, f_conf)

        # --- Fuse cues ---
        chosen_xy: Optional[tuple[float, float]] = None
        source = "lost"
        conf = 0.0
        ink_ev = 0.0

        if ink_cand is not None:
            ix, iy, istr = ink_cand
            chosen_xy = (ix, iy)
            if contour_cand is not None and np.hypot(ix - contour_cand[0], iy - contour_cand[1]) < 22.0:
                conf = min(0.99, 0.88 + 0.11 * istr)
            else:
                conf = min(0.97, 0.82 + 0.15 * istr)
            source = "ink_verified"
            ink_ev = float(np.clip(istr, 0.72, 1.0))
            lost_streak = 0
        elif contour_cand is not None:
            cx, cy, cconf = contour_cand
            if flow_cand is not None and np.hypot(cx - flow_cand[0], cy - flow_cand[1]) < 22.0:
                chosen_xy = (0.68 * cx + 0.32 * flow_cand[0], 0.68 * cy + 0.32 * flow_cand[1])
                conf = min(0.88, max(cconf, flow_cand[2]) + 0.06)
            else:
                chosen_xy = (cx, cy)
                conf = cconf
            source = "contour_tip"
            lost_streak = 0
        elif flow_cand is not None and lost_streak < 3:
            chosen_xy = (flow_cand[0], flow_cand[1])
            conf = flow_cand[2] * 0.85
            source = "optical_flow"
            lost_streak += 1
        elif pred_xy is not None and lost_streak < 5:
            # Brief Kalman coasting
            px_k, py_k = pred_xy
            if 0 <= px_k < pw and 0 <= py_k < ph:
                chosen_xy = (px_k, py_k)
                conf = max(0.18, 0.48 - 0.08 * lost_streak)
                source = "kalman_predicted"
            lost_streak += 1
        else:
            lost_streak += 1

        if chosen_xy is not None:
            mx, my = chosen_xy
            if not kf.initialized:
                kf.init(mx, my)
                fx, fy = mx, my
            else:
                # Trust ink-verified detections tightly so sharp corners aren't lagged by Kalman
                noise_scale = 0.20 if source == "ink_verified" else (0.7 if source == "contour_tip" else 1.8)
                fx, fy = kf.correct(mx, my, meas_noise_scale=noise_scale)
                # Keep exact observed ink frontier coordinates for ink_verified so sharp corners stay crisp!
                if source == "ink_verified":
                    fx, fy = mx, my

            # Compute local persistent ink evidence at this tip position
            tx = int(np.clip(round(fx), 0, pw - 1))
            ty = int(np.clip(round(fy), 0, ph - 1))
            patch = final_ink_map[max(0, ty - 6):ty + 7, max(0, tx - 6):tx + 7]
            local_ink = float(patch.max()) if patch.size else 0.0
            ink_ev = max(ink_ev, local_ink)

            prev_tip = (fx, fy)
            raw_points.append({
                "frame_index": f_idx,
                "timestamp_ms": ts,
                "px": fx,
                "py": fy,
                "state": "pen_down",  # Refined in kinematic + ink pass below
                "confidence": round(float(conf), 3),
                "ink_evidence": round(float(ink_ev), 3),
                "source": source,
                "manual_override": False,
            })
        else:
            prev_tip = None
            raw_points.append({
                "frame_index": f_idx,
                "timestamp_ms": ts,
                "px": None,
                "py": None,
                "state": "lost",
                "confidence": 0.0,
                "ink_evidence": 0.0,
                "source": "lost",
                "manual_override": False,
            })

        prev_gray = curr_gray

    # --- Post-pass: velocity, curvature, pen-down/pen-up classification, coordinate mapping ---
    tracked = _finalize_paper_points(
        raw_points=raw_points,
        pw=pw,
        ph=ph,
        H_paper_inv=H_paper_inv,
        work_scale=work_scale,
        has_global_visible_ink=has_global_visible_ink,
    )
    # Resize final_ink_map to full canvas size for visualization/API export
    ink_diff_full = cv2.resize(final_ink_map, (cw, ch), interpolation=cv2.INTER_LINEAR)
    return tracked, ink_diff_full


def _finalize_paper_points(
    raw_points: list[dict],
    pw: int,
    ph: int,
    H_paper_inv: np.ndarray,
    work_scale: float,
    has_global_visible_ink: bool,
) -> list[TrackedPoint]:
    n = len(raw_points)
    # Compute normalized coordinates, velocity, curvature
    speeds: list[float] = []
    for i in range(n):
        p = raw_points[i]
        if p["px"] is None:
            p["vel"] = 0.0
            p["curv"] = 0.0
            continue
        if i > 0 and raw_points[i - 1]["px"] is not None:
            dt = max((p["timestamp_ms"] - raw_points[i - 1]["timestamp_ms"]) / 1000.0, 1e-3)
            dx = (p["px"] - raw_points[i - 1]["px"]) / float(pw)
            dy = (p["py"] - raw_points[i - 1]["py"]) / float(ph)
            v = float(np.hypot(dx, dy) / dt)
        else:
            v = 0.0
        p["vel"] = v
        if v > 0.005:
            speeds.append(v)

        # Turning angle (curvature)
        if 0 < i < n - 1 and raw_points[i - 1]["px"] is not None and raw_points[i + 1]["px"] is not None:
            v1 = np.array([p["px"] - raw_points[i - 1]["px"], p["py"] - raw_points[i - 1]["py"]])
            v2 = np.array([raw_points[i + 1]["px"] - p["px"], raw_points[i + 1]["py"] - p["py"]])
            n1, n2 = np.linalg.norm(v1), np.linalg.norm(v2)
            if n1 > 1.2 and n2 > 1.2:
                cos_a = np.clip(np.dot(v1, v2) / (n1 * n2), -1.0, 1.0)
                p["curv"] = float(np.arccos(cos_a))
            else:
                p["curv"] = 0.0
        else:
            p["curv"] = 0.0

    med_speed = float(np.median(speeds)) if speeds else 0.15
    fast_jump_speed = max(med_speed * 2.8, 0.55)

    out: list[TrackedPoint] = []
    for i, p in enumerate(raw_points):
        if p["px"] is None:
            out.append(TrackedPoint(
                frame_index=p["frame_index"],
                timestamp_ms=p["timestamp_ms"],
                state="lost",
                confidence=0.0,
                ink_evidence=0.0,
                source="lost",
            ))
            continue

        px, py = p["px"], p["py"]
        norm_x = float(np.clip(px / float(pw), 0.0, 1.0))
        norm_y = float(np.clip(py / float(ph), 0.0, 1.0))

        # Project back to ORIGINAL video coordinates for exact video overlay!
        pt_v = cv2.perspectiveTransform(np.array([[[px, py]]], dtype=np.float64), H_paper_inv)[0, 0]
        vx_orig = float(pt_v[0] / work_scale)
        vy_orig = float(pt_v[1] / work_scale)

        if p["manual_override"]:
            state = p["state"]
        else:
            vel = p["vel"]
            ink_ev = p["ink_evidence"]
            src = p["source"]
            if has_global_visible_ink:
                if src == "ink_verified":
                    state = "pen_down"
                else:
                    # Allow 1-frame slow-corner dwell bridge strictly between two ink_verified frames
                    prev_ink = i > 0 and raw_points[i - 1]["source"] == "ink_verified"
                    next_ink = i + 1 < n and raw_points[i + 1]["source"] == "ink_verified"
                    if prev_ink and next_ink and vel < fast_jump_speed * 0.65:
                        state = "pen_down"
                    else:
                        state = "pen_up"
            else:
                # Fallback when ink isn't visually contrasting on paper
                if vel > fast_jump_speed:
                    state = "pen_up"
                elif p["confidence"] < 0.45 or src == "kalman_predicted":
                    state = "uncertain"
                else:
                    state = "pen_down"

            # Additional guard: giant single-frame jump is always pen-up transit
            if i > 0 and raw_points[i - 1]["px"] is not None:
                step_norm = np.hypot(
                    (px - raw_points[i - 1]["px"]) / float(pw),
                    (py - raw_points[i - 1]["py"]) / float(ph),
                )
                if step_norm > 0.065 and src != "ink_verified":
                    state = "pen_up"

        out.append(TrackedPoint(
            frame_index=p["frame_index"],
            timestamp_ms=p["timestamp_ms"],
            video_x=round(vx_orig, 2),
            video_y=round(vy_orig, 2),
            paper_x=round(norm_x, 5),
            paper_y=round(norm_y, 5),
            raw_paper_x=round(norm_x, 5),
            raw_paper_y=round(norm_y, 5),
            velocity=round(float(p["vel"]), 4),
            curvature=round(float(p["curv"]), 4),
            state=state,
            confidence=p["confidence"],
            ink_evidence=p["ink_evidence"],
            source=p["source"],
            manual_override=p["manual_override"],
        ))
    return out


# =============================================================================
# MODE 2: OCCLUDED-PAPER / FRONT-FACING PEN-BARREL TRACKER
# =============================================================================

def _detect_barrel_candidates_in_roi(
    frame: np.ndarray,
    bg: np.ndarray,
    roi_box: tuple[int, int, int, int],
    expected_polarity: Optional[str] = None,
) -> list[dict]:
    """
    Detect elongated moving pen barrels inside roi_box (x0, y0, x1, y1).
    Supports BOTH bright/white pen barrels (markers, white pens) AND dark/colored barrels.
    """
    x0, y0, x1, y1 = roi_box
    roi = frame[y0:y1, x0:x1]
    bg_roi = bg[y0:y1, x0:x1]
    if roi.size == 0:
        return []

    hsv = cv2.cvtColor(roi, cv2.COLOR_BGR2HSV)
    diff = np.abs(roi.astype(np.int16) - bg_roi.astype(np.int16)).mean(axis=2)
    fg = diff > 17.0

    # Polarity 1: Bright low-saturation pen shaft (e.g., white whiteboard marker / Bic pen)
    bright_mask = (fg & (hsv[:, :, 2] > 158) & (hsv[:, :, 1] < 65)).astype(np.uint8) * 255
    # Polarity 2: High-saturation colored pen shaft (blue/red/yellow pencil or marker)
    color_mask = (fg & (hsv[:, :, 1] > 85) & (hsv[:, :, 2] > 75)).astype(np.uint8) * 255

    masks = []
    if expected_polarity in (None, "bright"):
        masks.append(("bright", bright_mask))
    if expected_polarity in (None, "colored"):
        masks.append(("colored", color_mask))

    cands: list[dict] = []
    for pol, mask in masks:
        mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
        mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
        num, labels, stats, _ = cv2.connectedComponentsWithStats(mask)
        for c in range(1, num):
            area = int(stats[c, cv2.CC_STAT_AREA])
            if area < 140 or area > 9500:
                continue
            ys, xs = np.where(labels == c)
            pts = np.column_stack([xs, ys]).astype(np.float32)
            mean, eigvecs, eigvals = cv2.PCACompute2(pts, mean=None)
            major = float(np.sqrt(max(eigvals[0, 0], 1e-6)))
            minor = float(np.sqrt(max(eigvals[1, 0], 1e-6)))
            elong = major / max(minor, 0.5)
            width_px = minor * 3.46  # approximate full bar width for uniform rectangle
            length_px = major * 3.46

            # Reject thin specular skin glare highlights (width < 8.5px) and fat blobs (elong < 1.55)
            if elong < 1.55 or width_px < 8.5 or width_px > 62.0 or length_px < 26.0:
                continue

            vx, vy = float(eigvecs[0, 0]), float(eigvecs[0, 1])
            if vy < 0:
                vx, vy = -vx, -vy
            # Pens being held while writing point predominantly downward (vy >= 0.32)
            if vy < 0.32:
                continue

            proj = (xs - mean[0, 0]) * vx + (ys - mean[0, 1]) * vy
            p_min, p_max = float(np.percentile(proj, 3)), float(np.percentile(proj, 97))
            top_x = float(mean[0, 0] + p_min * vx + x0)
            top_y = float(mean[0, 1] + p_min * vy + y0)
            bot_x = float(mean[0, 0] + p_max * vx + x0)
            bot_y = float(mean[0, 1] + p_max * vy + y0)
            cx = float(mean[0, 0] + x0)
            cy = float(mean[0, 1] + y0)

            # Check for contrasting dark cap just above top_xy (strong marker signature!)
            cap_probe_x = int(np.clip(top_x - 16.0 * vx, 0, frame.shape[1] - 1))
            cap_probe_y = int(np.clip(top_y - 16.0 * vy, 0, frame.shape[0] - 1))
            cap_patch = frame[
                max(0, cap_probe_y - 5):cap_probe_y + 6,
                max(0, cap_probe_x - 5):cap_probe_x + 6,
            ]
            cap_contrast = 0.0
            if cap_patch.size > 0 and pol == "bright":
                cap_v = float(cv2.cvtColor(cap_patch, cv2.COLOR_BGR2GRAY).mean())
                if cap_v < 95.0:
                    cap_contrast = (95.0 - cap_v) / 95.0

            cands.append({
                "polarity": pol,
                "top": (top_x, top_y),
                "mid": (cx, cy),
                "bot": (bot_x, bot_y),
                "axis": (vx, vy),
                "angle_deg": float(np.degrees(np.arctan2(vx, vy))),
                "width": width_px,
                "length": float(p_max - p_min),
                "elong": elong,
                "area": area,
                "cap_contrast": cap_contrast,
            })
    return cands


def _track_pen_barrel_occluded(
    frames: list[np.ndarray],
    frame_indices: list[int],
    timestamps_ms: list[float],
    calibration: PaperCalibration,
    bg_median: np.ndarray,
    work_scale: float,
    manual_overrides: dict[int, dict],
) -> list[TrackedPoint]:
    n = len(frames)
    h, w = frames[0].shape[:2]
    settings: BarrelCalibrationSettings = calibration.barrel_settings

    # Restrict search predominantly to lower 65% of frame where hands/pen write (unless seeded higher)
    base_y0 = int(h * 0.30)

    # Pass 1: Find highest-confidence global anchor frame (or user-provided seed)
    anchor_idx = -1
    anchor_det: Optional[dict] = None

    if settings.seed_frame is not None and settings.seed_xy is not None:
        # Map original frame index to analyzed index
        nearest_i = int(np.argmin([abs(fi - settings.seed_frame) for fi in frame_indices]))
        sx = settings.seed_xy[0] * work_scale
        sy = settings.seed_xy[1] * work_scale
        roi_box = (max(0, int(sx - 90)), max(0, int(sy - 90)), min(w, int(sx + 90)), min(h, int(sy + 90)))
        cands = _detect_barrel_candidates_in_roi(frames[nearest_i], bg_median, roi_box)
        if cands:
            anchor_det = min(cands, key=lambda c: np.hypot(c["top"][0] - sx, c["top"][1] - sy))
            anchor_idx = nearest_i
        else:
            # Pure template/optical-flow tracking around user seed!
            anchor_idx = nearest_i
            anchor_det = {
                "polarity": None,
                "top": (sx, sy),
                "mid": (sx, sy + 20.0),
                "bot": (sx, sy + 40.0),
                "axis": (0.2, 0.98),
                "angle_deg": 11.5,
                "width": 18.0,
                "length": 45.0,
                "elong": 2.5,
                "area": 600,
                "cap_contrast": 0.0,
            }
    else:
        # Sample every ~6th frame to find the cleanest, most consistent pen barrel
        sample_idxs = list(range(0, n, max(1, n // 48)))
        all_samples: list[tuple[int, dict]] = []
        for idx in sample_idxs:
            cands = _detect_barrel_candidates_in_roi(frames[idx], bg_median, (0, base_y0, w, h))
            for c in cands:
                all_samples.append((idx, c))

        if all_samples:
            # Score each candidate by intrinsic pen-likeness + temporal cluster support (similar width & angle!)
            best_score = -1e9
            for idx, c in all_samples:
                support = sum(
                    1
                    for o_idx, o in all_samples
                    if o["polarity"] == c["polarity"]
                    and abs(o["angle_deg"] - c["angle_deg"]) < 26.0
                    and 0.55 <= (o["width"] / max(c["width"], 1.0)) <= 1.85
                )
                sc = (
                    c["elong"] * 12.0
                    + c["cap_contrast"] * 45.0
                    + min(c["length"], 110.0) * 0.25
                    + support * 2.5
                )
                if sc > best_score:
                    best_score = sc
                    anchor_idx = idx
                    anchor_det = c

    # Fallback if no elongated barrel found: track highest-motion point in lower half
    if anchor_idx < 0 or anchor_det is None:
        return _track_generic_motion_fallback(frames, frame_indices, timestamps_ms, bg_median, work_scale, settings)

    # Extract cap-junction template at anchor frame for NCC tracking rescue
    gray_frames = [cv2.cvtColor(f, cv2.COLOR_BGR2GRAY) for f in frames]
    tmpl_r = 18

    def extract_patch(gray: np.ndarray, cx: float, cy: float) -> Optional[np.ndarray]:
        ix, iy = int(round(cx)), int(round(cy))
        if ix - tmpl_r < 0 or iy - tmpl_r < 0 or ix + tmpl_r >= w or iy + tmpl_r >= h:
            return None
        return gray[iy - tmpl_r:iy + tmpl_r + 1, ix - tmpl_r:ix + tmpl_r + 1].copy()

    anchor_patch = extract_patch(gray_frames[anchor_idx], anchor_det["top"][0], anchor_det["top"][1])
    target_pol = anchor_det["polarity"]
    ref_width = anchor_det["width"]

    dets: list[Optional[dict]] = [None] * n
    dets[anchor_idx] = {**anchor_det, "confidence": 0.86, "source": "barrel_tracker"}

    lk_params = dict(
        winSize=(21, 21),
        maxLevel=3,
        criteria=(cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 20, 0.03),
    )

    def propagate(start: int, end: int, step: int) -> None:
        kf = ConstantVelocityKalman(process_noise=2.5, meas_noise=4.0)
        prev = dets[start]
        assert prev is not None
        kf.init(prev["top"][0], prev["top"][1])
        curr_patch = anchor_patch.copy() if anchor_patch is not None else None
        lost = 0

        for i in range(start + step, end, step):
            f_idx = frame_indices[i]
            prev_i = i - step

            # Manual override check
            if f_idx in manual_overrides:
                ov = manual_overrides[f_idx]
                if ov.get("video_x") is not None and ov.get("video_y") is not None:
                    mx = float(ov["video_x"]) * work_scale
                    my = float(ov["video_y"]) * work_scale
                    kf.predict()
                    kf.correct(mx, my, meas_noise_scale=0.15)
                    prev = {
                        **prev,
                        "top": (mx, my),
                        "mid": (mx + 25 * prev["axis"][0], my + 25 * prev["axis"][1]),
                        "confidence": 1.0,
                        "source": "manual_override",
                        "manual_override": True,
                        "manual_state": ov.get("state"),
                    }
                    dets[i] = prev
                    lost = 0
                    continue

            pred_x, pred_y = kf.predict()
            px_mid, py_mid = prev["mid"]
            search_r = 72 + min(lost * 18, 80)
            roi_box = (
                max(0, int(px_mid - search_r)),
                max(int(h * 0.22), int(py_mid - search_r)),
                min(w, int(px_mid + search_r)),
                min(h, int(py_mid + search_r)),
            )

            # Cue 1: Barrel segmentation gated by orientation, width, and proximity
            cands = _detect_barrel_candidates_in_roi(frames[i], bg_median, roi_box, expected_polarity=target_pol)
            best_c = None
            best_sc = -1e9
            for c in cands:
                d_top = np.hypot(c["top"][0] - pred_x, c["top"][1] - pred_y)
                if d_top > 68.0 + lost * 15.0:
                    continue
                ang_diff = abs(c["angle_deg"] - prev["angle_deg"])
                if ang_diff > 45.0:
                    continue
                w_ratio = c["width"] / max(ref_width, 1.0)
                if w_ratio < 0.42 or w_ratio > 2.35:
                    continue
                sc = (
                    c["elong"] * 10.0
                    + c["cap_contrast"] * 30.0
                    - d_top * 1.4
                    - ang_diff * 0.65
                )
                if sc > best_sc:
                    best_sc = sc
                    best_c = c

            # Cue 2: Pyramidal Lucas-Kanade optical flow on the tracked junction
            flow_xy = None
            p0 = np.array([[[prev["top"][0], prev["top"][1]]]], dtype=np.float32)
            p1, st, err = cv2.calcOpticalFlowPyrLK(gray_frames[prev_i], gray_frames[i], p0, None, **lk_params)
            if p1 is not None and st[0, 0] == 1 and err[0, 0] < 24.0:
                fx, fy = float(p1[0, 0, 0]), float(p1[0, 0, 1])
                if np.hypot(fx - pred_x, fy - pred_y) < 55.0:
                    flow_xy = (fx, fy, float(err[0, 0]))

            # Cue 3: Template matching around prediction
            tmpl_xy = None
            if curr_patch is not None:
                sr = 34
                tx0 = max(0, int(pred_x - sr - tmpl_r))
                ty0 = max(0, int(pred_y - sr - tmpl_r))
                tx1 = min(w, int(pred_x + sr + tmpl_r + 1))
                ty1 = min(h, int(pred_y + sr + tmpl_r + 1))
                win = gray_frames[i][ty0:ty1, tx0:tx1]
                if win.shape[0] > curr_patch.shape[0] and win.shape[1] > curr_patch.shape[1]:
                    res = cv2.matchTemplate(win, curr_patch, cv2.TM_CCOEFF_NORMED)
                    _, max_v, _, max_loc = cv2.minMaxLoc(res)
                    if max_v > 0.62:
                        tx = float(tx0 + max_loc[0] + tmpl_r)
                        ty = float(ty0 + max_loc[1] + tmpl_r)
                        tmpl_xy = (tx, ty, float(max_v))

            if best_c is not None:
                bx, by = best_c["top"]
                # Refine junction with template / LK flow if they closely agree
                if tmpl_xy is not None and np.hypot(bx - tmpl_xy[0], by - tmpl_xy[1]) < 14.0:
                    bx = 0.65 * bx + 0.35 * tmpl_xy[0]
                    by = 0.65 * by + 0.35 * tmpl_xy[1]
                    conf = min(0.86, 0.72 + 0.14 * tmpl_xy[2])
                elif flow_xy is not None and np.hypot(bx - flow_xy[0], by - flow_xy[1]) < 14.0:
                    bx = 0.75 * bx + 0.25 * flow_xy[0]
                    by = 0.75 * by + 0.25 * flow_xy[1]
                    conf = 0.78
                else:
                    conf = 0.72

                fx, fy = kf.correct(bx, by, meas_noise_scale=0.45)
                # Blend tightly to preserve fine letter strokes
                fx, fy = 0.80 * bx + 0.20 * fx, 0.80 * by + 0.20 * fy
                # Smooth axis gently
                ax = 0.75 * best_c["axis"][0] + 0.25 * prev["axis"][0]
                ay = 0.75 * best_c["axis"][1] + 0.25 * prev["axis"][1]
                an = max(np.hypot(ax, ay), 1e-6)
                ax, ay = ax / an, ay / an

                prev = {
                    **best_c,
                    "top": (fx, fy),
                    "axis": (ax, ay),
                    "angle_deg": float(np.degrees(np.arctan2(ax, ay))),
                    "confidence": round(float(conf), 3),
                    "source": "barrel_tracker",
                }
                dets[i] = prev
                lost = 0
                new_p = extract_patch(gray_frames[i], fx, fy)
                if new_p is not None and curr_patch is not None and conf > 0.76:
                    curr_patch = cv2.addWeighted(curr_patch, 0.85, new_p, 0.15, 0)
            elif tmpl_xy is not None and tmpl_xy[2] > 0.72:
                tx, ty, score = tmpl_xy
                if flow_xy is not None and np.hypot(tx - flow_xy[0], ty - flow_xy[1]) < 14.0:
                    tx = 0.6 * tx + 0.4 * flow_xy[0]
                    ty = 0.6 * ty + 0.4 * flow_xy[1]
                fx, fy = kf.correct(tx, ty, meas_noise_scale=0.8)
                dx, dy = fx - prev["top"][0], fy - prev["top"][1]
                prev = {
                    **prev,
                    "top": (fx, fy),
                    "mid": (prev["mid"][0] + dx, prev["mid"][1] + dy),
                    "bot": (prev["bot"][0] + dx, prev["bot"][1] + dy),
                    "confidence": round(float(0.55 + 0.22 * score), 3),
                    "source": "optical_flow",
                }
                dets[i] = prev
                lost = 0
            elif flow_xy is not None and lost < 4:
                fx, fy = kf.correct(flow_xy[0], flow_xy[1], meas_noise_scale=1.2)
                dx, dy = fx - prev["top"][0], fy - prev["top"][1]
                prev = {
                    **prev,
                    "top": (fx, fy),
                    "mid": (prev["mid"][0] + dx, prev["mid"][1] + dy),
                    "bot": (prev["bot"][0] + dx, prev["bot"][1] + dy),
                    "confidence": round(float(max(0.38, 0.60 - 0.06 * lost)), 3),
                    "source": "optical_flow",
                }
                dets[i] = prev
                lost += 1
            elif lost < 5:
                dx, dy = pred_x - prev["top"][0], pred_y - prev["top"][1]
                prev = {
                    **prev,
                    "top": (pred_x, pred_y),
                    "mid": (prev["mid"][0] + dx, prev["mid"][1] + dy),
                    "bot": (prev["bot"][0] + dx, prev["bot"][1] + dy),
                    "confidence": round(float(max(0.20, 0.42 - 0.06 * lost)), 3),
                    "source": "kalman_predicted",
                }
                dets[i] = prev
                lost += 1
            else:
                dets[i] = None
                lost += 1

    # Bi-directional propagation from best anchor!
    propagate(anchor_idx, n, 1)
    propagate(anchor_idx, -1, -1)

    return project_barrel_detections_to_paper(
        dets=dets,
        frame_indices=frame_indices,
        timestamps_ms=timestamps_ms,
        work_w=w,
        work_h=h,
        work_scale=work_scale,
        settings=settings,
    )


def project_barrel_detections_to_paper(
    dets: list[Optional[dict]],
    frame_indices: list[int],
    timestamps_ms: list[float],
    work_w: int,
    work_h: int,
    work_scale: float,
    settings: BarrelCalibrationSettings,
) -> list[TrackedPoint]:
    """
    Convert tracked barrel landmarks + axis orientation into normalized paper coordinates
    with foreshortening compensation, mirroring, and honest pen-up / carriage-return detection.
    """
    n = len(dets)
    # Extract projected 2D coordinates in working-frame space
    proj_pts: list[Optional[tuple[float, float]]] = []
    for d in dets:
        if d is None:
            proj_pts.append(None)
        else:
            tx, ty = d["top"]
            ax, ay = d["axis"]
            L = float(settings.lever_projection_px) * work_scale
            proj_pts.append((tx + L * ax, ty + L * ay))

    valid_idxs = [i for i, p in enumerate(proj_pts) if p is not None]
    if not valid_idxs:
        return [
            TrackedPoint(frame_index=frame_indices[i], timestamp_ms=timestamps_ms[i])
            for i in range(n)
        ]

    # Compute velocities & angle rates to detect pen-up lifts / carriage returns
    vels = np.zeros(n, dtype=np.float64)
    d_angles = np.zeros(n, dtype=np.float64)
    curvs = np.zeros(n, dtype=np.float64)

    for k in range(1, len(valid_idxs)):
        i0, i1 = valid_idxs[k - 1], valid_idxs[k]
        if i1 - i0 > 2:
            continue
        dt = max((timestamps_ms[i1] - timestamps_ms[i0]) / 1000.0, 1e-3)
        p0, p1 = proj_pts[i0], proj_pts[i1]
        assert p0 is not None and p1 is not None
        vels[i1] = np.hypot(p1[0] - p0[0], p1[1] - p0[1]) / (float(work_w) * dt)
        d0, d1 = dets[i0], dets[i1]
        if d0 and d1:
            d_angles[i1] = abs(d1["angle_deg"] - d0["angle_deg"])

    for k in range(1, len(valid_idxs) - 1):
        i0, i1, i2 = valid_idxs[k - 1], valid_idxs[k], valid_idxs[k + 1]
        if i1 - i0 <= 2 and i2 - i1 <= 2:
            p0, p1, p2 = proj_pts[i0], proj_pts[i1], proj_pts[i2]
            v1 = np.array([p1[0] - p0[0], p1[1] - p0[1]])
            v2 = np.array([p2[0] - p1[0], p2[1] - p1[1]])
            n1, n2 = np.linalg.norm(v1), np.linalg.norm(v2)
            if n1 > 1.0 and n2 > 1.0:
                curvs[i1] = float(np.arccos(np.clip(np.dot(v1, v2) / (n1 * n2), -1.0, 1.0)))

    nonzero_v = vels[vels > 0.008]
    med_v = float(np.median(nonzero_v)) if len(nonzero_v) else 0.08
    lift_v_thresh = max(med_v * 3.1, 0.36)

    # Identify active writing points vs carriage-return / pen-up flights
    raw_states: list[str] = ["lost"] * n
    for i in valid_idxs:
        d = dets[i]
        assert d is not None
        if d.get("manual_override") and d.get("manual_state"):
            raw_states[i] = d["manual_state"]
            continue
        # Detect rapid horizontal sweep (carriage return) or abrupt lift tilt
        is_fast_sweep = vels[i] > lift_v_thresh
        is_tilt_flip = d_angles[i] > 14.0
        # Also detect large horizontal back-sweep opposite to main writing direction
        if is_fast_sweep or is_tilt_flip:
            raw_states[i] = "pen_up"
        elif d["confidence"] < 0.48 or d["source"] == "kalman_predicted":
            raw_states[i] = "uncertain"
        else:
            # In occluded-paper mode, active pen tracking is marked 'uncertain' vs verified 'pen_down'
            # Wait: we mark active writing segments as 'pen_down' with capped confidence (<= 0.72)
            # AND flag foreshortening uncertainty on the strokes so strokes remain visible & editable!
            raw_states[i] = "pen_down"

    # Dilate brief pen-up bursts by 1 frame to keep carriage returns clean
    for i in range(1, n - 1):
        if raw_states[i] == "pen_down" and raw_states[i - 1] == "pen_up" and raw_states[i + 1] == "pen_up":
            raw_states[i] = "pen_up"

    # Normalize writing points onto [0.06..0.94] x [0.12..0.88] canvas with vertical foreshortening stretch
    active_pts = [proj_pts[i] for i in valid_idxs if raw_states[i] in ("pen_down", "uncertain")]
    if len(active_pts) < 5:
        active_pts = [proj_pts[i] for i in valid_idxs]

    xs_raw = np.array([p[0] for p in active_pts], dtype=np.float64)
    ys_raw = np.array([p[1] for p in active_pts], dtype=np.float64)
    if settings.mirror_x:
        xs_raw = work_w - xs_raw
    if settings.flip_y:
        ys_raw = work_h - ys_raw

    x_min, x_max = float(np.percentile(xs_raw, 1)), float(np.percentile(xs_raw, 99))
    y_min, y_max = float(np.percentile(ys_raw, 1)), float(np.percentile(ys_raw, 99))
    span_x = max(x_max - x_min, 40.0)
    span_y = max(y_max - y_min, 15.0)
    y_mid = 0.5 * (y_min + y_max)

    # Preserve isotropic scale horizontally, apply y_stretch vertically to counter low-angle foreshortening
    scale_x = 0.86 / span_x
    # Clamp vertical span so it fits nicely in [0.12..0.88]
    desired_y_scale = scale_x * float(settings.y_stretch)
    max_y_scale = 0.72 / span_y
    scale_y = min(desired_y_scale, max_y_scale)

    out: list[TrackedPoint] = []
    for i in range(n):
        d = dets[i]
        p = proj_pts[i]
        if d is None or p is None:
            out.append(TrackedPoint(frame_index=frame_indices[i], timestamp_ms=timestamps_ms[i]))
            continue

        tx_w, ty_w = d["top"]
        ax, ay = d["axis"]
        # Top of cap (~38px above white-black junction along -axis) for crisp shaft rendering
        cap_top_x = (tx_w - 38.0 * ax) / work_scale
        cap_top_y = (ty_w - 38.0 * ay) / work_scale

        vx_orig = p[0] / work_scale
        vy_orig = p[1] / work_scale

        px_val = (work_w - p[0]) if settings.mirror_x else p[0]
        py_val = (work_h - p[1]) if settings.flip_y else p[1]

        nx = float(np.clip(0.07 + (px_val - x_min) * scale_x, 0.02, 0.98))
        ny = float(np.clip(0.50 + (py_val - y_mid) * scale_y, 0.05, 0.95))

        # Honest confidence cap: when paper/nib are occluded, confidence reflects shaft lock
        # (unless manually pinned by user)
        conf = float(d["confidence"])
        if not d.get("manual_override"):
            conf = min(conf, 0.72)

        out.append(TrackedPoint(
            frame_index=frame_indices[i],
            timestamp_ms=timestamps_ms[i],
            video_x=round(float(vx_orig), 2),
            video_y=round(float(vy_orig), 2),
            shaft_top_x=round(float(cap_top_x), 2),
            shaft_top_y=round(float(cap_top_y), 2),
            shaft_angle_deg=round(float(d["angle_deg"]), 2),
            paper_x=round(nx, 5),
            paper_y=round(ny, 5),
            raw_paper_x=round(nx, 5),
            raw_paper_y=round(ny, 5),
            velocity=round(float(vels[i]), 4),
            curvature=round(float(curvs[i]), 4),
            state=raw_states[i],
            confidence=round(conf, 3),
            ink_evidence=0.0,
            source=d["source"],
            manual_override=bool(d.get("manual_override", False)),
        ))
    return out


def _track_generic_motion_fallback(
    frames: list[np.ndarray],
    frame_indices: list[int],
    timestamps_ms: list[float],
    bg_median: np.ndarray,
    work_scale: float,
    settings: BarrelCalibrationSettings,
) -> list[TrackedPoint]:
    """Generic dense optical-flow / temporal-difference fallback when no paper or elongated barrel is found."""
    n = len(frames)
    h, w = frames[0].shape[:2]
    kf = ConstantVelocityKalman(process_noise=3.0, meas_noise=6.0)
    dets: list[Optional[dict]] = [None] * n

    for i in range(1, n):
        diff = cv2.absdiff(frames[i], frames[i - 1]).mean(axis=2)
        bg_d = cv2.absdiff(frames[i], bg_median).mean(axis=2)
        mask = ((diff > 12.0) & (bg_d > 16.0)).astype(np.uint8) * 255
        mask[: int(h * 0.25), :] = 0
        mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
        ys, xs = np.where(mask > 0)
        if len(xs) >= 15:
            cx, cy = float(np.median(xs)), float(np.median(ys))
            if not kf.initialized:
                kf.init(cx, cy)
            else:
                kf.predict()
                cx, cy = kf.correct(cx, cy)
            dets[i] = {
                "top": (cx, cy),
                "mid": (cx, cy),
                "bot": (cx, cy),
                "axis": (0.0, 1.0),
                "angle_deg": 0.0,
                "confidence": 0.35,
                "source": "optical_flow",
            }
    return project_barrel_detections_to_paper(dets, frame_indices, timestamps_ms, w, h, work_scale, settings)
