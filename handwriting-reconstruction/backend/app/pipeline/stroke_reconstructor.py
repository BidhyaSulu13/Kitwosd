from __future__ import annotations

from pathlib import Path
from typing import Optional
import cv2
import numpy as np
from scipy.signal import savgol_filter

from ..models import (
    PaperCalibration,
    ReconstructedStroke,
    StrokePoint,
    TrackedPoint,
    UncertainRegion,
)


def _rdp_indices(pts: np.ndarray, eps: float, pinned: set[int]) -> list[int]:
    """Corner-preserving Ramer-Douglas-Peucker simplification returning kept point indices."""
    n = len(pts)
    if n <= 2:
        return list(range(n))

    keep = {0, n - 1} | {i for i in pinned if 0 <= i < n}
    sorted_anchors = sorted(keep)

    def simplify_segment(i0: int, i1: int) -> None:
        if i1 - i0 <= 1:
            return
        a, b = pts[i0], pts[i1]
        ab = b - a
        ab_len = float(np.linalg.norm(ab))
        max_d = -1.0
        max_idx = -1
        for k in range(i0 + 1, i1):
            if ab_len < 1e-8:
                d = float(np.linalg.norm(pts[k] - a))
            else:
                # Perpendicular distance to segment a-b
                t = np.clip(np.dot(pts[k] - a, ab) / (ab_len * ab_len), 0.0, 1.0)
                proj = a + t * ab
                d = float(np.linalg.norm(pts[k] - proj))
            if d > max_d:
                max_d = d
                max_idx = k
        if max_d > eps and max_idx > i0:
            keep.add(max_idx)
            simplify_segment(i0, max_idx)
            simplify_segment(max_idx, i1)

    for s in range(len(sorted_anchors) - 1):
        simplify_segment(sorted_anchors[s], sorted_anchors[s + 1])

    return sorted(keep)


def _smooth_preserving_corners(pts: np.ndarray, corner_angle_deg: float = 36.0) -> tuple[np.ndarray, set[int]]:
    """
    Smooth noisy tracking coordinates WITHOUT destroying genuine letter corners, loops, or cusps.
    Detects sharp direction changes, splits the stroke at those corners, and applies Savitzky-Golay
    smoothing strictly inside smooth sub-arcs while pinning corner vertices in place.
    """
    n = len(pts)
    if n <= 3:
        return pts.copy(), set()

    # Detect genuine corners (turning angle > corner_angle_deg with non-tiny legs)
    corners: set[int] = set()
    rad_thresh = np.radians(corner_angle_deg)
    for i in range(1, n - 1):
        v1 = pts[i] - pts[i - 1]
        v2 = pts[i + 1] - pts[i]
        n1, n2 = float(np.linalg.norm(v1)), float(np.linalg.norm(v2))
        if n1 > 0.0022 and n2 > 0.0022:
            cos_a = np.clip(np.dot(v1, v2) / (n1 * n2), -1.0, 1.0)
            turn = float(np.arccos(cos_a))
            if turn >= rad_thresh:
                corners.add(i)

    smoothed = pts.copy()
    anchors = sorted({0, n - 1} | corners)
    for k in range(len(anchors) - 1):
        a, b = anchors[k], anchors[k + 1]
        seg_len = b - a + 1
        if seg_len >= 5:
            win = min(7, seg_len if seg_len % 2 == 1 else seg_len - 1)
            if win >= 5:
                seg_x = savgol_filter(pts[a:b + 1, 0], window_length=win, polyorder=2)
                seg_y = savgol_filter(pts[a:b + 1, 1], window_length=win, polyorder=2)
                # Pin exact endpoints/corners so adjacent sub-arcs meet cleanly
                seg_x[0], seg_y[0] = pts[a, 0], pts[a, 1]
                seg_x[-1], seg_y[-1] = pts[b, 0], pts[b, 1]
                smoothed[a:b + 1, 0] = seg_x
                smoothed[a:b + 1, 1] = seg_y
        elif seg_len == 4:
            # Gentle 3-point weighted smoothing on interior points
            for idx in (a + 1, a + 2):
                smoothed[idx] = 0.2 * pts[idx - 1] + 0.6 * pts[idx] + 0.2 * pts[idx + 1]

    return smoothed, corners


def build_svg_path(points: list[StrokePoint], canvas_w: int, canvas_h: int) -> str:
    """
    Generate crisp vector SVG path using Catmull-Rom -> Cubic Bezier conversion,
    breaking tangents cleanly at sharp corner points so letters keep authentic geometry.
    """
    if not points:
        return ""
    if len(points) == 1:
        x = points[0].x * canvas_w
        y = points[0].y * canvas_h
        r = 2.2
        return f"M {x - r:.2f} {y:.2f} a {r:.2f} {r:.2f} 0 1 0 {2 * r:.2f} 0 a {r:.2f} {r:.2f} 0 1 0 {-2 * r:.2f} 0"

    coords = [(p.x * canvas_w, p.y * canvas_h) for p in points]
    if len(coords) == 2:
        return f"M {coords[0][0]:.2f} {coords[0][1]:.2f} L {coords[1][0]:.2f} {coords[1][1]:.2f}"

    cmds = [f"M {coords[0][0]:.2f} {coords[0][1]:.2f}"]
    tension = 0.22  # low tension preserves tight handwriting loops without overshoot

    for i in range(len(coords) - 1):
        p1 = coords[i]
        p2 = coords[i + 1]
        is_c1 = points[i].is_corner
        is_c2 = points[i + 1].is_corner

        if is_c1 and is_c2:
            cmds.append(f"L {p2[0]:.2f} {p2[1]:.2f}")
            continue

        p0 = coords[i - 1] if (i > 0 and not is_c1) else p1
        p3 = coords[i + 2] if (i + 2 < len(coords) and not is_c2) else p2

        c1x = p1[0] + (p2[0] - p0[0]) * tension
        c1y = p1[1] + (p2[1] - p0[1]) * tension
        c2x = p2[0] - (p3[0] - p1[0]) * tension
        c2y = p2[1] - (p3[1] - p1[1]) * tension

        cmds.append(f"C {c1x:.2f} {c1y:.2f}, {c2x:.2f} {c2y:.2f}, {p2[0]:.2f} {p2[1]:.2f}")

    return " ".join(cmds)


def reconstruct_strokes(
    tracking: list[TrackedPoint],
    calibration: PaperCalibration,
) -> tuple[list[ReconstructedStroke], list[UncertainRegion]]:
    """
    Convert frame-by-frame TrackedPoints into ordered vector handwriting strokes,
    assign writing lines, and explicitly annotate uncertain / occluded regions.
    """
    cw, ch = calibration.canvas_width, calibration.canvas_height
    occluded_mode = calibration.mode == "pen_barrel_occluded"

    # Segment consecutive active points (pen_down or uncertain) into raw runs
    runs: list[list[TrackedPoint]] = []
    curr_run: list[TrackedPoint] = []
    gap_regions: list[UncertainRegion] = []
    last_active_pt: Optional[TrackedPoint] = None
    lost_gap_start: Optional[int] = None

    jump_thresh = 0.085 if not occluded_mode else 0.11

    for pt in tracking:
        is_active = pt.state in ("pen_down", "uncertain") and pt.paper_x is not None and pt.paper_y is not None

        if not is_active:
            if pt.state == "lost" and lost_gap_start is None and last_active_pt is not None:
                lost_gap_start = pt.frame_index
            if curr_run:
                runs.append(curr_run)
                curr_run = []
            continue

        # If we just emerged from a tracking-loss gap, record an UncertainRegion (never hallucinate a stroke!)
        if lost_gap_start is not None and last_active_pt is not None:
            gap_len = pt.frame_index - lost_gap_start
            if gap_len >= 2 and last_active_pt.paper_x is not None and last_active_pt.paper_y is not None:
                x0 = min(last_active_pt.paper_x, pt.paper_x)
                y0 = min(last_active_pt.paper_y, pt.paper_y)
                x1 = max(last_active_pt.paper_x, pt.paper_x)
                y1 = max(last_active_pt.paper_y, pt.paper_y)
                pad = 0.015
                gap_regions.append(UncertainRegion(
                    id=f"gap_{lost_gap_start}_{pt.frame_index}",
                    bbox=[
                        round(max(0.0, x0 - pad), 4),
                        round(max(0.0, y0 - pad), 4),
                        round(min(1.0, x1 + pad), 4),
                        round(min(1.0, y1 + pad), 4),
                    ],
                    start_frame=lost_gap_start,
                    end_frame=pt.frame_index,
                    reason=f"Temporary tracking loss across {gap_len} frames — stroke omitted rather than guessed.",
                    severity="high" if gap_len >= 5 else "medium",
                ))
            lost_gap_start = None

        # Break stroke on abrupt spatial jump or frame gap > 2
        if curr_run:
            prev = curr_run[-1]
            dist = float(np.hypot(pt.paper_x - prev.paper_x, pt.paper_y - prev.paper_y))
            if dist > jump_thresh or (pt.frame_index - prev.frame_index) > 3:
                runs.append(curr_run)
                curr_run = []

        curr_run.append(pt)
        last_active_pt = pt

    if curr_run:
        runs.append(curr_run)

    # Also keep hover trajectories (pen_up runs with valid paper coords) as toggleable 'hover' strokes
    # so the user can inspect or reclassify a missed stroke in the UI!
    hover_runs: list[list[TrackedPoint]] = []
    h_run: list[TrackedPoint] = []
    for pt in tracking:
        if pt.state == "pen_up" and pt.paper_x is not None and pt.paper_y is not None:
            if h_run and (pt.frame_index - h_run[-1].frame_index) > 3:
                if len(h_run) >= 3:
                    hover_runs.append(h_run)
                h_run = []
            h_run.append(pt)
        else:
            if len(h_run) >= 3:
                hover_runs.append(h_run)
            h_run = []
    if len(h_run) >= 3:
        hover_runs.append(h_run)

    strokes: list[ReconstructedStroke] = []
    uncertain_regions: list[UncertainRegion] = list(gap_regions)

    # Build active strokes (ink / uncertain)
    order = 0
    for run in runs:
        if not run:
            continue
        raw_xy = np.array([[p.paper_x, p.paper_y] for p in run], dtype=np.float64)
        total_len = float(np.sum(np.hypot(np.diff(raw_xy[:, 0]), np.diff(raw_xy[:, 1])))) if len(raw_xy) > 1 else 0.0

        # Preserve deliberate dots/punctuation (e.g., dot on 'i' or period): 1-4 frames with high confidence or ink
        mean_conf = float(np.mean([p.confidence for p in run]))
        max_ink = float(np.max([p.ink_evidence for p in run]))
        if len(run) == 1 and max_ink < 0.35 and mean_conf < 0.72:
            continue  # isolated 1-frame noise glitch

        smooth_xy, corner_set = _smooth_preserving_corners(raw_xy, corner_angle_deg=35.0)
        # Update smoothed coordinates back onto TrackedPoint records for consistency
        for idx_r, p in enumerate(run):
            p.paper_x = round(float(np.clip(smooth_xy[idx_r, 0], 0.0, 1.0)), 5)
            p.paper_y = round(float(np.clip(smooth_xy[idx_r, 1], 0.0, 1.0)), 5)

        # Light RDP simplification keeping corners intact
        kept = _rdp_indices(smooth_xy, eps=0.0011, pinned=corner_set)

        stroke_pts: list[StrokePoint] = []
        for idx_k in kept:
            tp = run[idx_k]
            # Slower writing speed -> slightly heavier pressure (natural fountain/ballpoint look)
            pressure = float(np.clip(1.22 - tp.velocity * 0.55, 0.68, 1.32))
            stroke_pts.append(StrokePoint(
                x=round(float(np.clip(smooth_xy[idx_k, 0], 0.0, 1.0)), 5),
                y=round(float(np.clip(smooth_xy[idx_k, 1], 0.0, 1.0)), 5),
                t=tp.timestamp_ms,
                frame_index=tp.frame_index,
                confidence=tp.confidence,
                pressure=round(pressure, 3),
                is_corner=(idx_k in corner_set),
            ))

        xs = [p.x for p in stroke_pts]
        ys = [p.y for p in stroke_pts]
        bbox = [round(min(xs), 4), round(min(ys), 4), round(max(xs), 4), round(max(ys), 4)]
        svg_path = build_svg_path(stroke_pts, cw, ch)

        uncertain_frac = sum(1 for p in run if p.state == "uncertain") / float(len(run))
        ink_verified = max_ink >= 0.30

        uncertainty_reason: Optional[str] = None
        if occluded_mode:
            stroke_state = "uncertain"
            uncertainty_reason = (
                "Tracked from upper pen barrel (paper & nib out of frame); "
                "vertical geometry is foreshortened and depth-ambiguous."
            )
        elif mean_conf < 0.54 or uncertain_frac > 0.55:
            stroke_state = "uncertain"
            uncertainty_reason = (
                f"Low tracking confidence ({mean_conf:.0%}) or unverified ink deposit on paper."
            )
        else:
            stroke_state = "ink"

        order += 1
        st_id = f"stroke_{order:03d}"
        strokes.append(ReconstructedStroke(
            id=st_id,
            order=order,
            state=stroke_state,
            start_frame=run[0].frame_index,
            end_frame=run[-1].frame_index,
            start_ms=run[0].timestamp_ms,
            end_ms=run[-1].timestamp_ms,
            points=stroke_pts,
            svg_path=svg_path,
            bbox=bbox,
            mean_confidence=round(mean_conf, 3),
            ink_verified=ink_verified,
            uncertainty_reason=uncertainty_reason,
            deleted=False,
        ))

        if stroke_state == "uncertain" and total_len > 0.015:
            pad = 0.012
            uncertain_regions.append(UncertainRegion(
                id=f"unc_{st_id}",
                bbox=[
                    round(max(0.0, bbox[0] - pad), 4),
                    round(max(0.0, bbox[1] - pad), 4),
                    round(min(1.0, bbox[2] + pad), 4),
                    round(min(1.0, bbox[3] + pad), 4),
                ],
                start_frame=run[0].frame_index,
                end_frame=run[-1].frame_index,
                reason=uncertainty_reason or "Uncertain stroke geometry.",
                severity="high" if occluded_mode else "medium",
            ))

    # Append hover strokes (not counted as ink unless user toggles them in Stroke Refinement!)
    for h_idx, hrun in enumerate(hover_runs, start=1):
        h_xy = np.array([[p.paper_x, p.paper_y] for p in hrun], dtype=np.float64)
        kept = _rdp_indices(h_xy, eps=0.0025, pinned=set())
        h_pts = [
            StrokePoint(
                x=round(float(np.clip(h_xy[k, 0], 0.0, 1.0)), 5),
                y=round(float(np.clip(h_xy[k, 1], 0.0, 1.0)), 5),
                t=hrun[k].timestamp_ms,
                frame_index=hrun[k].frame_index,
                confidence=hrun[k].confidence,
                pressure=0.5,
                is_corner=False,
            )
            for k in kept
        ]
        xs = [p.x for p in h_pts]
        ys = [p.y for p in h_pts]
        strokes.append(ReconstructedStroke(
            id=f"hover_{h_idx:03d}",
            order=order + h_idx,
            state="hover",
            start_frame=hrun[0].frame_index,
            end_frame=hrun[-1].frame_index,
            start_ms=hrun[0].timestamp_ms,
            end_ms=hrun[-1].timestamp_ms,
            points=h_pts,
            svg_path=build_svg_path(h_pts, cw, ch),
            bbox=[round(min(xs), 4), round(min(ys), 4), round(max(xs), 4), round(max(ys), 4)],
            mean_confidence=round(float(np.mean([p.confidence for p in hrun])), 3),
            ink_verified=False,
            uncertainty_reason="Classified as pen-up transit / non-writing movement.",
            deleted=False,
        ))

    # Assign writing line numbers based on Y-band overlap of active strokes
    _assign_line_indices(strokes)
    return strokes, uncertain_regions


def _assign_line_indices(strokes: list[ReconstructedStroke]) -> None:
    active = [s for s in strokes if s.state != "hover" and not s.deleted]
    if not active:
        return
    # Sort top-to-bottom by vertical midpoint
    sorted_s = sorted(active, key=lambda s: 0.5 * (s.bbox[1] + s.bbox[3]))
    lines: list[list[ReconstructedStroke]] = []
    line_bands: list[tuple[float, float]] = []

    heights = [max(0.015, s.bbox[3] - s.bbox[1]) for s in active]
    med_h = float(np.median(heights)) if heights else 0.05

    for s in sorted_s:
        sy0, sy1 = s.bbox[1], s.bbox[3]
        sy_mid = 0.5 * (sy0 + sy1)
        placed = False
        for li, (by0, by1) in enumerate(line_bands):
            overlap = min(sy1, by1) - max(sy0, by0)
            b_mid = 0.5 * (by0 + by1)
            if overlap > -0.15 * med_h or abs(sy_mid - b_mid) < max(med_h * 0.65, 0.04):
                lines[li].append(s)
                line_bands[li] = (min(by0, sy0), max(by1, sy1))
                s.line_index = li
                placed = True
                break
        if not placed:
            s.line_index = len(lines)
            lines.append([s])
            line_bands.append((sy0, sy1))


def render_handwriting_png(
    strokes: list[ReconstructedStroke],
    uncertain_regions: list[UncertainRegion],
    calibration: PaperCalibration,
    out_path: Path,
    show_uncertainty: bool = True,
    show_ruled_lines: bool = True,
    ink_color_bgr: tuple[int, int, int] = (52, 34, 24),  # rich archival blue-black ink
) -> Path:
    """Render high-DPI anti-aliased reconstructed handwriting onto warm archival paper PNG."""
    cw, ch = calibration.canvas_width, calibration.canvas_height
    # Warm ivory paper background
    img = np.full((ch, cw, 3), (242, 248, 252), dtype=np.uint8)  # BGR for #fcf8f2

    if show_ruled_lines:
        # Subtle ruled paper guidelines
        line_step = max(36, int(round(ch / 18.0)))
        for y in range(line_step * 2, ch - line_step, line_step):
            cv2.line(img, (40, y), (cw - 40, y), (240, 232, 220), 1, cv2.LINE_AA)
        # Subtle left margin line
        cv2.line(img, (88, 28), (88, ch - 28), (222, 224, 244), 1, cv2.LINE_AA)

    # Subtle uncertain region highlights (never hiding strokes!)
    if show_uncertainty and uncertain_regions:
        overlay = img.copy()
        for r in uncertain_regions:
            x0, y0, x1, y1 = (
                int(r.bbox[0] * cw),
                int(r.bbox[1] * ch),
                int(r.bbox[2] * cw),
                int(r.bbox[3] * ch),
            )
            cv2.rectangle(overlay, (x0, y0), (x1, y1), (185, 228, 250), -1)  # soft amber tint
            cv2.rectangle(img, (x0, y0), (x1, y1), (70, 155, 225), 1, cv2.LINE_AA)
        cv2.addWeighted(overlay, 0.25, img, 0.75, 0, img)

    # Render strokes in chronological order
    active = [s for s in strokes if s.state != "hover" and not s.deleted]
    base_thickness = max(2, int(round(cw / 340.0)))

    for s in active:
        pts = s.points
        if not pts:
            continue
        color = ink_color_bgr if s.state == "ink" else (48, 125, 195)  # amber-brown for uncertain
        if len(pts) == 1:
            cx, cy = int(round(pts[0].x * cw)), int(round(pts[0].y * ch))
            cv2.circle(img, (cx, cy), base_thickness + 1, color, -1, cv2.LINE_AA)
            continue

        # Subdivide smooth Catmull-Rom spline for crisp anti-aliased rendering
        coords = np.array([[p.x * cw, p.y * ch] for p in pts], dtype=np.float64)
        for i in range(len(coords) - 1):
            p1, p2 = coords[i], coords[i + 1]
            p0 = coords[i - 1] if (i > 0 and not pts[i].is_corner) else p1
            p3 = coords[i + 2] if (i + 2 < len(coords) and not pts[i + 1].is_corner) else p2

            t_vals = np.linspace(0.0, 1.0, 10)
            tension = 0.22
            c1 = p1 + (p2 - p0) * tension
            c2 = p2 - (p3 - p1) * tension
            curve = []
            for t in t_vals:
                mt = 1.0 - t
                pt_b = (
                    (mt ** 3) * p1
                    + 3 * (mt ** 2) * t * c1
                    + 3 * mt * (t ** 2) * c2
                    + (t ** 3) * p2
                )
                curve.append(pt_b)

            thick = max(2, int(round(base_thickness * (0.8 + 0.35 * pts[i].pressure))))
            for j in range(len(curve) - 1):
                a = (int(round(curve[j][0])), int(round(curve[j][1])))
                b = (int(round(curve[j + 1][0])), int(round(curve[j + 1][1])))
                if s.state == "uncertain" and (j % 3 == 2):
                    continue  # dashed visual cue for uncertain strokes
                cv2.line(img, a, b, color, thick, cv2.LINE_AA)

    out_path.parent.mkdir(parents=True, exist_ok=True)
    cv2.imwrite(str(out_path), img)
    return out_path
