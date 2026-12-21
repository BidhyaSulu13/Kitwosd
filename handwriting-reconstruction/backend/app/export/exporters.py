from __future__ import annotations

from datetime import datetime
from html import escape
from pathlib import Path
from typing import Optional

from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import (
    Image as RLImage,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

from ..models import SessionResult
from ..pipeline.stroke_reconstructor import render_handwriting_png


def generate_editable_svg(
    session: SessionResult,
    show_ruled_lines: bool = True,
    show_uncertainty: bool = True,
) -> str:
    """Generate clean, vector-editable SVG with separate layers for paper, uncertainty, and strokes."""
    cal = session.calibration
    cw = cal.canvas_width if cal else 1200
    ch = cal.canvas_height if cal else 850

    lines: list[str] = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {cw} {ch}" width="{cw}" height="{ch}">',
        "  <title>Reconstructed Handwriting — ScriptTrace</title>",
        "  <desc>"
        + escape(
            f"Session {session.session_id} | Source: {session.metadata.filename if session.metadata else 'unknown'} | "
            f"Mode: {cal.mode if cal else 'unknown'}"
        )
        + "</desc>",
        '  <g id="paper-background">',
        f'    <rect x="0" y="0" width="{cw}" height="{ch}" fill="#fcf8f2" />',
    ]

    if show_ruled_lines:
        step = max(36, int(round(ch / 18.0)))
        for y in range(step * 2, ch - step, step):
            lines.append(
                f'    <line x1="40" y1="{y}" x2="{cw - 40}" y2="{y}" stroke="#dce7f5" stroke-width="1" />'
            )
        lines.append(
            f'    <line x1="88" y1="28" x2="88" y2="{ch - 28}" stroke="#f2d2d2" stroke-width="1.2" />'
        )
    lines.append("  </g>")

    if show_uncertainty and session.uncertain_regions:
        lines.append('  <g id="uncertain-regions">')
        for r in session.uncertain_regions:
            x = r.bbox[0] * cw
            y = r.bbox[1] * ch
            rw = max(8.0, (r.bbox[2] - r.bbox[0]) * cw)
            rh = max(8.0, (r.bbox[3] - r.bbox[1]) * ch)
            lines.append(
                f'    <rect id="{escape(r.id)}" x="{x:.1f}" y="{y:.1f}" width="{rw:.1f}" height="{rh:.1f}" '
                f'rx="6" fill="#f59e0b" fill-opacity="0.12" stroke="#d97706" stroke-width="1.4" stroke-dasharray="6 4">'
                f"<title>{escape(r.reason)}</title></rect>"
            )
        lines.append("  </g>")

    lines.append('  <g id="reconstructed-strokes" fill="none" stroke-linecap="round" stroke-linejoin="round">')
    active_strokes = [s for s in session.strokes if s.state != "hover" and not s.deleted and s.svg_path]
    for s in active_strokes:
        stroke_color = "#1b2434" if s.state == "ink" else "#b45309"
        stroke_width = 3.0 if s.state == "ink" else 2.5
        dash_attr = ' stroke-dasharray="7 5"' if s.state == "uncertain" else ""
        lines.append(
            f'    <path id="{escape(s.id)}" data-order="{s.order}" data-state="{s.state}" '
            f'data-confidence="{s.mean_confidence:.3f}" data-ink-verified="{str(s.ink_verified).lower()}" '
            f'data-frames="{s.start_frame}-{s.end_frame}" '
            f'd="{escape(s.svg_path)}" stroke="{stroke_color}" stroke-width="{stroke_width:.1f}"{dash_attr} />'
        )
    lines.append("  </g>")
    lines.append("</svg>")
    return "\n".join(lines)


def generate_png_export(
    session: SessionResult,
    out_path: Path,
    show_uncertainty: bool = True,
    show_ruled_lines: bool = True,
) -> Path:
    assert session.calibration is not None
    return render_handwriting_png(
        strokes=session.strokes,
        uncertain_regions=session.uncertain_regions,
        calibration=session.calibration,
        out_path=out_path,
        show_uncertainty=show_uncertainty,
        show_ruled_lines=show_ruled_lines,
    )


def generate_txt_export(session: SessionResult) -> str:
    meta = session.metadata
    diag = session.diagnostics
    cal = session.calibration
    interp = session.interpretation

    buf: list[str] = [
        "=" * 72,
        "SCRIPTTRACE — HANDWRITING RECONSTRUCTION REPORT",
        "=" * 72,
        f"Session ID : {session.session_id}",
        f"Generated  : {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}",
    ]
    if meta:
        buf.append(
            f"Source     : {meta.filename} ({meta.width}x{meta.height} @ {meta.fps} fps, {meta.duration_sec}s, {meta.analyzed_frame_count}/{meta.frame_count} frames analyzed)"
        )
    if diag:
        buf.append(
            f"Quality    : Blur={diag.blur_label} ({diag.blur_score}), Lighting={diag.lighting_label}, Camera={diag.motion_label}, Stabilized={diag.stabilization_applied}"
        )
    if cal:
        buf.append(
            f"Calibration: Mode={cal.mode}, PaperDetected={cal.paper_detected} ({cal.detection_confidence:.0%}), Aspect={cal.paper_aspect_ratio}"
        )

    buf.extend(["", "-" * 72, "1. DIRECT VIDEO EVIDENCE (COMPUTER VISION OBSERVATIONS ONLY)", "-" * 72])
    if interp:
        ev = interp.direct_video_evidence
        buf.append(f"Capture Mode                  : {ev.capture_mode}")
        buf.append(f"Paper Surface Visible         : {'Yes' if ev.paper_visible else 'No'}")
        buf.append(f"Pen Nib Directly Visible      : {'Yes' if ev.pen_tip_directly_visible else 'No'}")
        buf.append(f"Ink Directly Observed on Paper: {'Yes' if ev.ink_directly_observed_on_paper else 'No'}")
        buf.append(f"Tracked Frames                : {ev.tracked_frame_ratio:.0%} (mean confidence {ev.mean_tracking_confidence:.0%})")
        buf.append(f"Reconstructed Strokes         : {ev.ink_stroke_count} high-confidence, {ev.uncertain_stroke_count} uncertain, {ev.detected_line_count} line(s)")
        for obs in ev.directly_supported_observations:
            buf.append(f"  + {obs}")
        if ev.limitations:
            buf.append("Limitations:")
            for lim in ev.limitations:
                buf.append(f"  ! {lim}")

        buf.extend(["", "-" * 72, "2. TRANSCRIPTION & AI CONTEXTUAL INFERENCE", "-" * 72])
        ai = interp.ai_contextual_inference
        buf.append(f"AI Provider : {ai.provider} (configured={ai.configured})")
        buf.append(f"Content Type: {ai.content_type} | Overall Confidence: {ai.overall_confidence:.0%}")
        effective_text = interp.user_edited_text if interp.user_edited_text is not None else ai.transcription
        buf.append("")
        buf.append("Transcribed Text:")
        buf.append(effective_text if effective_text else "[No legible text transcribed]")
        if ai.tokens:
            annotated = " ".join(
                f"[?{t.text}]" if t.uncertain else t.text for t in ai.tokens
            )
            buf.append("")
            buf.append("Uncertainty-Annotated Tokens ([?word] = uncertain/inferred):")
            buf.append(annotated)
        if ai.intended_meaning:
            buf.append("")
            buf.append(f"Intended Meaning: {ai.intended_meaning}")
        if ai.inferred_fill_ins:
            buf.append("Contextually Inferred Fill-ins:")
            for item in ai.inferred_fill_ins:
                buf.append(f"  * {item}")
        if ai.caveat:
            buf.append(f"Caveat: {ai.caveat}")

        buf.extend(["", "-" * 72, "3. INDEPENDENTLY CALCULATED ANSWER", "-" * 72])
        ans = interp.independent_answer
        if ans.question_detected:
            buf.append(f"Identified Question: {ans.identified_question}")
            buf.append(f"Answer             : {ans.answer}")
            buf.append(f"SymPy Verified     : {'YES' if ans.sympy_verified else 'No'}")
            if ans.sympy_details:
                buf.append(f"Verification Note  : {ans.sympy_details}")
            if ans.reasoning_steps:
                buf.append("Reasoning Steps:")
                for st in ans.reasoning_steps:
                    expr_part = f"  [{st.expression}]" if st.expression else ""
                    buf.append(f"  {st.step_number}. {st.description}{expr_part}")
        else:
            buf.append("No question or solvable problem identified.")
        if ans.epistemic_note:
            buf.append(f"Epistemic Note: {ans.epistemic_note}")

    buf.append("=" * 72)
    return "\n".join(buf)


def generate_pdf_report(
    session: SessionResult,
    out_path: Path,
    reconstructed_png_path: Path,
    rectified_paper_path: Optional[Path] = None,
) -> Path:
    """Build a polished multi-section forensic PDF report using ReportLab."""
    out_path.parent.mkdir(parents=True, exist_ok=True)
    doc = SimpleDocTemplate(
        str(out_path),
        pagesize=letter,
        leftMargin=0.65 * inch,
        rightMargin=0.65 * inch,
        topMargin=0.65 * inch,
        bottomMargin=0.65 * inch,
        title=f"ScriptTrace Report — {session.session_id}",
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "STTitle",
        parent=styles["Title"],
        fontName="Helvetica-Bold",
        fontSize=18,
        textColor=colors.HexColor("#0f172a"),
        spaceAfter=4,
        alignment=0,
    )
    sub_style = ParagraphStyle(
        "STSub",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=9.5,
        textColor=colors.HexColor("#475569"),
        spaceAfter=12,
    )
    h2_style = ParagraphStyle(
        "STH2",
        parent=styles["Heading2"],
        fontName="Helvetica-Bold",
        fontSize=12,
        textColor=colors.HexColor("#1e293b"),
        spaceBefore=12,
        spaceAfter=6,
    )
    body_style = ParagraphStyle(
        "STBody",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=9.5,
        leading=13.5,
        textColor=colors.HexColor("#1f2937"),
        spaceAfter=4,
    )
    mono_style = ParagraphStyle(
        "STMono",
        parent=styles["Code"],
        fontName="Courier",
        fontSize=9,
        leading=12.5,
        textColor=colors.HexColor("#0f172a"),
        backColor=colors.HexColor("#f8fafc"),
        borderPadding=6,
    )

    story = []
    meta = session.metadata
    diag = session.diagnostics
    cal = session.calibration
    interp = session.interpretation

    story.append(Paragraph("ScriptTrace — Handwriting Reconstruction Report", title_style))
    story.append(
        Paragraph(
            escape(
                f"Session {session.session_id}  •  Generated {datetime.now().strftime('%Y-%m-%d %H:%M')}  •  "
                f"Source: {meta.filename if meta else 'N/A'}"
            ),
            sub_style,
        )
    )

    # Video & Calibration Summary Table
    rows = [["Parameter", "Measured Value", "Parameter", "Measured Value"]]
    if meta and diag and cal:
        rows.extend([
            ["Resolution / FPS", f"{meta.width}x{meta.height} @ {meta.fps} fps", "Duration / Frames", f"{meta.duration_sec}s ({meta.analyzed_frame_count} analyzed)"],
            ["Blur Score", f"{diag.blur_label} ({diag.blur_score})", "Lighting", f"{diag.lighting_label} (L={diag.brightness_mean})"],
            ["Camera Motion", f"{diag.motion_label} ({diag.camera_motion_median_px} px)", "Stabilization", "Applied" if diag.stabilization_applied else "Not needed"],
            ["Capture Mode", cal.mode.replace("_", " "), "Paper Detection", f"{'Yes' if cal.paper_detected else 'No'} ({cal.detection_confidence:.0%})"],
        ])
    t = Table(rows, colWidths=[1.4 * inch, 2.2 * inch, 1.4 * inch, 2.2 * inch])
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0f172a")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, -1), 8.5),
        ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#cbd5e1")),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
        ("PADDING", (0, 0), (-1, -1), 5),
    ]))
    story.append(t)
    story.append(Spacer(1, 10))

    # Embedded Reconstructed Handwriting Image
    if reconstructed_png_path.exists():
        story.append(Paragraph("Reconstructed Vector Handwriting", h2_style))
        aspect = cal.paper_aspect_ratio if cal else 1.414
        img_w = 7.1 * inch
        img_h = min(4.3 * inch, img_w / max(aspect, 0.5))
        img_w = img_h * max(aspect, 0.5)
        story.append(RLImage(str(reconstructed_png_path), width=img_w, height=img_h))
        story.append(Spacer(1, 8))

    # Optional Rectified Paper Surface comparison
    if rectified_paper_path and rectified_paper_path.exists() and cal and cal.paper_detected:
        story.append(Paragraph("Perspective-Rectified Paper Reference Frame", h2_style))
        aspect = cal.paper_aspect_ratio
        img_w = 5.4 * inch
        img_h = min(3.1 * inch, img_w / max(aspect, 0.5))
        img_w = img_h * max(aspect, 0.5)
        story.append(RLImage(str(rectified_paper_path), width=img_w, height=img_h))
        story.append(Spacer(1, 8))

    if interp:
        # 1. Direct Video Evidence
        ev = interp.direct_video_evidence
        story.append(Paragraph("1. What the Video Directly Supports (CV Evidence)", h2_style))
        story.append(
            Paragraph(
                escape(
                    f"Paper visible: {'Yes' if ev.paper_visible else 'No'} | "
                    f"Pen nib visible: {'Yes' if ev.pen_tip_directly_visible else 'No'} | "
                    f"Direct paper ink observed: {'Yes' if ev.ink_directly_observed_on_paper else 'No'} | "
                    f"Tracked frames: {ev.tracked_frame_ratio:.0%} (mean confidence {ev.mean_tracking_confidence:.0%})"
                ),
                body_style,
            )
        )
        for obs in ev.directly_supported_observations:
            story.append(Paragraph(f"• {escape(obs)}", body_style))
        if ev.limitations:
            story.append(Paragraph("<b>Observed Limitations & Uncertain Regions:</b>", body_style))
            for lim in ev.limitations:
                story.append(Paragraph(f"⚠ {escape(lim)}", body_style))

        # 2. AI Contextual Inference
        ai = interp.ai_contextual_inference
        story.append(Paragraph("2. Extracted Text & AI Contextual Inference", h2_style))
        effective_text = interp.user_edited_text if interp.user_edited_text is not None else ai.transcription
        story.append(
            Paragraph(
                escape(f"Provider: {ai.provider} | Type: {ai.content_type} | Confidence: {ai.overall_confidence:.0%}"),
                body_style,
            )
        )
        story.append(Paragraph(escape(effective_text or "[No legible transcription available]"), mono_style))
        story.append(Spacer(1, 4))
        if ai.intended_meaning:
            story.append(Paragraph(f"<b>Intended Meaning:</b> {escape(ai.intended_meaning)}", body_style))
        if ai.inferred_fill_ins:
            story.append(Paragraph("<b>Contextually Inferred (Not Directly Clear in Video):</b> " + escape("; ".join(ai.inferred_fill_ins)), body_style))
        if ai.caveat:
            story.append(Paragraph(f"<i>Caveat: {escape(ai.caveat)}</i>", body_style))

        # 3. Independently Calculated Answer
        ans = interp.independent_answer
        story.append(Paragraph("3. Independently Calculated Answer", h2_style))
        if ans.question_detected:
            story.append(Paragraph(f"<b>Identified Problem:</b> {escape(ans.identified_question)}", body_style))
            story.append(
                Paragraph(
                    f"<b>Answer:</b> {escape(ans.answer)}  "
                    f"({'SymPy Verified' if ans.sympy_verified else 'AI Reasoned'})",
                    body_style,
                )
            )
            for st in ans.reasoning_steps:
                expr_html = f" — <font face='Courier'>{escape(st.expression)}</font>" if st.expression else ""
                story.append(Paragraph(f"{st.step_number}. {escape(st.description)}{expr_html}", body_style))
        else:
            story.append(Paragraph("No question or mathematical problem was identified for solving.", body_style))
        if ans.epistemic_note:
            story.append(Paragraph(f"<i>Epistemic Separation Note: {escape(ans.epistemic_note)}</i>", body_style))

    doc.build(story)
    return out_path
