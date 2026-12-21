"""
Generates a realistic perspective-angled overhead test video of a pen tip writing
"2x + 5 = 17" on ruled notebook paper on a dark wood desk.
Used for end-to-end verification of paper detection, homography rectification,
ink-verified pen-tip tracking, stroke reconstruction, and SymPy math solving.
"""
from __future__ import annotations

from pathlib import Path
import cv2
import numpy as np


def _sample_polyline(pts: list[tuple[float, float]], n_steps: int) -> list[tuple[float, float]]:
    arr = np.array(pts, dtype=np.float64)
    diffs = np.diff(arr, axis=0)
    seg_lens = np.hypot(diffs[:, 0], diffs[:, 1])
    cum = np.concatenate([[0.0], np.cumsum(seg_lens)])
    total = cum[-1]
    if total < 1e-6:
        return [pts[0]] * n_steps
    ts = np.linspace(0.0, total, n_steps)
    out = []
    for t in ts:
        idx = int(np.searchsorted(cum, t, side="right")) - 1
        idx = max(0, min(idx, len(pts) - 2))
        frac = (t - cum[idx]) / max(seg_lens[idx], 1e-6)
        p = arr[idx] * (1 - frac) + arr[idx + 1] * frac
        out.append((float(p[0]), float(p[1])))
    return out


def build_equation_strokes() -> list[list[tuple[float, float]]]:
    """Handwritten strokes for '2x + 5 = 17' in normalized paper space [0..1]x[0..1]."""
    y0, h = 0.42, 0.16
    strokes: list[list[tuple[float, float]]] = []

    # '2'
    strokes.append([
        (0.12, y0 + 0.25 * h), (0.14, y0 + 0.04 * h), (0.19, y0 + 0.02 * h),
        (0.21, y0 + 0.22 * h), (0.18, y0 + 0.55 * h), (0.12, y0 + 0.98 * h),
        (0.22, y0 + 0.96 * h),
    ])
    # 'x' (2 strokes)
    strokes.append([(0.26, y0 + 0.35 * h), (0.33, y0 + 0.96 * h)])
    strokes.append([(0.33, y0 + 0.35 * h), (0.26, y0 + 0.96 * h)])
    # '+' (2 strokes)
    strokes.append([(0.41, y0 + 0.32 * h), (0.41, y0 + 0.88 * h)])
    strokes.append([(0.37, y0 + 0.60 * h), (0.45, y0 + 0.60 * h)])
    # '5'
    strokes.append([
        (0.57, y0 + 0.06 * h), (0.50, y0 + 0.06 * h), (0.50, y0 + 0.48 * h),
        (0.55, y0 + 0.46 * h), (0.58, y0 + 0.68 * h), (0.56, y0 + 0.94 * h),
        (0.50, y0 + 0.96 * h),
    ])
    # '=' (2 strokes)
    strokes.append([(0.63, y0 + 0.48 * h), (0.70, y0 + 0.48 * h)])
    strokes.append([(0.63, y0 + 0.72 * h), (0.70, y0 + 0.72 * h)])
    # '1'
    strokes.append([(0.75, y0 + 0.16 * h), (0.77, y0 + 0.05 * h), (0.77, y0 + 0.96 * h)])
    # '7'
    strokes.append([
        (0.81, y0 + 0.08 * h), (0.89, y0 + 0.08 * h), (0.83, y0 + 0.97 * h),
    ])
    return strokes


def generate_demo_video(out_path: Path) -> Path:
    W, H = 960, 540
    fps = 30.0
    pw, ph = 900, 620

    # Build clean ruled notebook sheet texture
    paper = np.full((ph, pw, 3), (236, 243, 247), dtype=np.uint8)
    rng = np.random.default_rng(42)
    noise = rng.integers(-4, 5, size=(ph, pw, 1), dtype=np.int16)
    paper = np.clip(paper.astype(np.int16) + noise, 0, 255).astype(np.uint8)
    for y in range(70, ph - 40, 48):
        cv2.line(paper, (30, y), (pw - 30, y), (235, 224, 210), 1, cv2.LINE_AA)
    cv2.line(paper, (72, 20), (72, ph - 20), (205, 205, 238), 1, cv2.LINE_AA)

    # Dark wood desk background
    desk = np.full((H, W, 3), (38, 49, 64), dtype=np.uint8)
    for y in range(0, H, 3):
        grain = int(6 * np.sin(y * 0.09))
        desk[y:y + 3, :] = np.clip(desk[y:y + 3, :].astype(np.int16) + grain, 0, 255).astype(np.uint8)

    # Realistic perspective trapezoid for angled overhead camera
    dst_quad = np.array([[155, 68], [818, 52], [872, 484], [108, 496]], dtype=np.float32)
    src_quad = np.array([[0, 0], [pw - 1, 0], [pw - 1, ph - 1], [0, ph - 1]], dtype=np.float32)
    H_p2v = cv2.getPerspectiveTransform(src_quad, dst_quad)

    # Build frame-by-frame trajectory (pen-down writing + pen-up transits)
    strokes = build_equation_strokes()
    timeline: list[tuple[float, float, bool]] = []  # (nx, ny, pen_down)
    # 10 clean initial frames (empty paper)
    for _ in range(10):
        timeline.append((0.06, 0.35, False))

    prev_end = (0.06, 0.35)
    for st in strokes:
        # Pen-up transit (6 frames)
        transit = _sample_polyline([prev_end, st[0]], 7)[1:-1]
        for pt in transit:
            timeline.append((pt[0], pt[1], False))
        # Pen-down stroke (16..24 frames)
        n_st = max(14, len(st) * 4)
        samples = _sample_polyline(st, n_st)
        for pt in samples:
            timeline.append((pt[0], pt[1], True))
        prev_end = st[-1]

    # Lift pen away and hold 18 clean final frames
    exit_pts = _sample_polyline([prev_end, (0.95, 0.85)], 8)
    for pt in exit_pts:
        timeline.append((pt[0], pt[1], False))
    for _ in range(15):
        timeline.append((0.97, 0.90, False))

    out_path.parent.mkdir(parents=True, exist_ok=True)
    # Use mp4v or avc1
    fourcc = cv2.VideoWriter_fourcc(*"mp4v")
    writer = cv2.VideoWriter(str(out_path), fourcc, fps, (W, H))

    paper_inked = paper.copy()
    prev_down_pt = None

    for (nx, ny, down) in timeline:
        px, py = nx * pw, ny * ph
        if down:
            if prev_down_pt is not None:
                cv2.line(
                    paper_inked,
                    (int(round(prev_down_pt[0])), int(round(prev_down_pt[1]))),
                    (int(round(px)), int(round(py))),
                    (65, 38, 22),
                    4,
                    cv2.LINE_AA,
                )
            else:
                cv2.circle(paper_inked, (int(round(px)), int(round(py))), 2, (65, 38, 22), -1, cv2.LINE_AA)
            prev_down_pt = (px, py)
        else:
            prev_down_pt = None

        # Warp inked paper onto desk
        warped_paper = cv2.warpPerspective(paper_inked, H_p2v, (W, H))
        mask = np.zeros((H, W), dtype=np.uint8)
        cv2.fillConvexPoly(mask, dst_quad.astype(np.int32), 255)
        frame = desk.copy()
        frame[mask > 0] = warped_paper[mask > 0]

        # Project nib to video coordinates and draw realistic angled pen body + nib + subtle shadow
        pt_v = cv2.perspectiveTransform(np.array([[[px, py]]], dtype=np.float32), H_p2v)[0, 0]
        vx, vy = float(pt_v[0]), float(pt_v[1])
        lift_offset = 0.0 if down else -14.0
        tip = (int(round(vx)), int(round(vy + lift_offset)))
        shaft_end = (int(round(vx + 130)), int(round(vy + lift_offset + 150)))

        # Shadow offset depends on pen lift!
        sh_off = (5, 7) if down else (18, 22)
        shadow_layer = frame.copy()
        cv2.line(
            shadow_layer,
            (tip[0] + sh_off[0], tip[1] + sh_off[1]),
            (shaft_end[0] + sh_off[0], shaft_end[1] + sh_off[1]),
            (30, 30, 35),
            12,
            cv2.LINE_AA,
        )
        frame = cv2.addWeighted(shadow_layer, 0.28, frame, 0.72, 0)

        # Draw pen barrel (dark navy body, metallic cone, dark nib tip)
        cone_end = (int(round(vx + 22)), int(round(vy + lift_offset + 25)))
        cv2.line(frame, cone_end, shaft_end, (110, 62, 32), 14, cv2.LINE_AA)
        cv2.line(frame, cone_end, shaft_end, (165, 118, 80), 4, cv2.LINE_AA)
        cv2.line(frame, tip, cone_end, (160, 165, 175), 6, cv2.LINE_AA)
        cv2.circle(frame, tip, 3, (20, 20, 25), -1, cv2.LINE_AA)

        writer.write(frame)

    writer.release()
    return out_path


if __name__ == "__main__":
    out = Path(__file__).resolve().parent / "overhead_math_equation_demo.mp4"
    generate_demo_video(out)
    print(f"Generated overhead demo video at: {out}")
