from __future__ import annotations

import base64
import json
from abc import ABC, abstractmethod
from pathlib import Path
from typing import Optional
import httpx
import numpy as np

from ..config import AI_PROVIDER, GEMINI_API_KEY, GEMINI_MODEL
from ..models import (
    AIContextualInference,
    AnalysisInterpretation,
    DirectVideoEvidence,
    IndependentAnswer,
    MathStep,
    PaperCalibration,
    ReconstructedStroke,
    TextToken,
    TrackedPoint,
    UncertainRegion,
    VideoDiagnostics,
)
from .math_solver import solve_math_independently


def build_direct_video_evidence(
    diagnostics: VideoDiagnostics,
    calibration: PaperCalibration,
    tracking: list[TrackedPoint],
    strokes: list[ReconstructedStroke],
    uncertain_regions: list[UncertainRegion],
) -> DirectVideoEvidence:
    """
    Deterministic, non-LLM summary strictly describing what the video pixels and CV pipeline
    directly observed. Never mixes AI contextual guesses into this object.
    """
    total = max(len(tracking), 1)
    tracked_pts = [p for p in tracking if p.state != "lost" and p.paper_x is not None]
    tracked_ratio = len(tracked_pts) / float(total)
    mean_conf = float(np.mean([p.confidence for p in tracked_pts])) if tracked_pts else 0.0

    active = [s for s in strokes if s.state != "hover" and not s.deleted]
    ink_strokes = [s for s in active if s.state == "ink"]
    unc_strokes = [s for s in active if s.state == "uncertain"]
    ink_verified_count = sum(1 for s in active if s.ink_verified)
    line_indices = {s.line_index for s in active if s.line_index is not None}

    paper_visible = calibration.mode == "paper_visible" and calibration.paper_detected
    ink_observed = paper_visible and ink_verified_count > 0
    tip_directly_visible = paper_visible

    observations: list[str] = []
    limitations: list[str] = []

    if paper_visible:
        observations.append(
            f"Paper surface calibrated ({'manual 4-corner homography' if calibration.manual_override else f'automatic detection {calibration.detection_confidence:.0%}'}, aspect ratio {calibration.paper_aspect_ratio:.2f})."
        )
        if ink_observed:
            observations.append(
                f"Persistent ink pixel darkening was directly observed on the rectified paper surface for {ink_verified_count} of {len(active)} active strokes."
            )
        else:
            limitations.append(
                "Paper surface was detected, but persistent ink contrast on paper was weak; pen-down segmentation relied primarily on tip kinematics."
            )
    else:
        observations.append(
            "Paper surface and writing nib were outside/occluded from the camera frame; tracked the visible upper pen shaft/cap landmark instead."
        )
        limitations.append(
            "Direct nib-to-paper contact was NOT visible in the video. Vertical stroke dimensions suffer from low-angle camera foreshortening and depth ambiguity."
        )
        limitations.append(
            "Pen-up vs pen-down transitions in occluded-paper mode are estimated kinematically (speed surges & shaft angle changes) rather than directly observed ink marks."
        )

    observations.append(
        f"Tracked pen position across {len(tracked_pts)}/{len(tracking)} analyzed frames ({tracked_ratio:.0%}) with mean tracking confidence {mean_conf:.0%}."
    )
    observations.append(
        f"Reconstructed {len(ink_strokes)} high-confidence stroke(s) and {len(unc_strokes)} uncertain stroke(s) spanning {max(len(line_indices), 0)} horizontal line band(s)."
    )

    if diagnostics.stabilization_applied:
        observations.append(diagnostics.stabilization_note)
    if diagnostics.warnings:
        limitations.extend(diagnostics.warnings)
    if uncertain_regions:
        limitations.append(
            f"{len(uncertain_regions)} uncertain region(s) flagged where tracking confidence dropped, occlusion occurred, or geometry was foreshortened."
        )

    return DirectVideoEvidence(
        capture_mode=calibration.mode,
        paper_visible=paper_visible,
        pen_tip_directly_visible=tip_directly_visible,
        ink_directly_observed_on_paper=ink_observed,
        tracked_frame_ratio=round(tracked_ratio, 3),
        mean_tracking_confidence=round(mean_conf, 3),
        ink_stroke_count=len(ink_strokes),
        uncertain_stroke_count=len(unc_strokes),
        detected_line_count=len(line_indices),
        directly_supported_observations=observations,
        limitations=limitations,
    )


class BaseHandwritingInterpreter(ABC):
    """Modular interface so Gemini can be swapped or extended with another VLM provider."""

    provider_name: str = "base"

    @abstractmethod
    def is_configured(self) -> bool:
        ...

    @abstractmethod
    async def interpret(
        self,
        reconstructed_png_path: Path,
        rectified_paper_path: Optional[Path],
        direct_evidence: DirectVideoEvidence,
        strokes: list[ReconstructedStroke],
        user_hint: Optional[str] = None,
    ) -> tuple[AIContextualInference, IndependentAnswer]:
        ...


class GeminiHandwritingInterpreter(BaseHandwritingInterpreter):
    """Multimodal Gemini API interpreter enforcing strict separation of video evidence vs inference."""

    def __init__(self, api_key: str = GEMINI_API_KEY, model: str = GEMINI_MODEL):
        self.api_key = api_key
        self.model = model
        self.provider_name = f"gemini:{model}"

    def is_configured(self) -> bool:
        return bool(self.api_key)

    async def interpret(
        self,
        reconstructed_png_path: Path,
        rectified_paper_path: Optional[Path],
        direct_evidence: DirectVideoEvidence,
        strokes: list[ReconstructedStroke],
        user_hint: Optional[str] = None,
    ) -> tuple[AIContextualInference, IndependentAnswer]:
        if not self.is_configured():
            return _local_unconfigured_result(direct_evidence)

        parts: list[dict] = []

        # Image 1: Reconstructed digital-paper vector handwriting
        if reconstructed_png_path.exists():
            b64_png = base64.b64encode(reconstructed_png_path.read_bytes()).decode("ascii")
            parts.append({"inline_data": {"mime_type": "image/png", "data": b64_png}})

        # Image 2: Rectified paper surface (ONLY when paper was actually visible in video!)
        if rectified_paper_path and rectified_paper_path.exists() and direct_evidence.paper_visible:
            b64_paper = base64.b64encode(rectified_paper_path.read_bytes()).decode("ascii")
            parts.append({"inline_data": {"mime_type": "image/jpeg", "data": b64_paper}})

        active_strokes = [s for s in strokes if s.state != "hover" and not s.deleted]
        stroke_summary = {
            "capture_mode": direct_evidence.capture_mode,
            "paper_visible": direct_evidence.paper_visible,
            "ink_directly_observed_on_paper": direct_evidence.ink_directly_observed_on_paper,
            "tracked_frame_ratio": direct_evidence.tracked_frame_ratio,
            "mean_tracking_confidence": direct_evidence.mean_tracking_confidence,
            "active_stroke_count": len(active_strokes),
            "ink_stroke_count": direct_evidence.ink_stroke_count,
            "uncertain_stroke_count": direct_evidence.uncertain_stroke_count,
            "detected_line_count": direct_evidence.detected_line_count,
            "limitations": direct_evidence.limitations,
        }

        prompt = f"""You are a forensic handwriting vision analyst assisting a computer vision reconstruction pipeline.
You are given the reconstructed vector handwriting canvas produced from pen tracking{(' AND the perspective-rectified paper surface' if direct_evidence.paper_visible else ' (NOTE: the paper and writing tip were NOT visible in the video; this trajectory comes from tracking the upper pen shaft with camera foreshortening)')}.

CRITICAL HONESTY & EPISTEMIC RULES:
1. NEVER hallucinate readable words, sentences, or math equations if the reconstructed strokes are unreadable, flat, foreshortened, or lack legible character shapes. If unreadable, set content_type="unreadable_insufficient_evidence", transcription="", overall_confidence <= 0.2, and explain honestly in caveat.
2. Separate what is directly legible in the strokes (token source="direct_observation") from ambiguous characters filled in by context (token source="contextual_inference", uncertain=true, with a clear reason).
3. List every ambiguous fill-in explicitly in "inferred_fill_ins".
4. If a clear question, instruction, or mathematical problem IS present, identify it and solve it step by step. If uncertain characters affect the problem, state that explicitly in epistemic_note.

CV Pipeline Telemetry:
{json.dumps(stroke_summary, indent=2)}
{f'User manual transcription/hint: {user_hint}' if user_hint else ''}

Return ONLY valid JSON matching this exact schema:
{{
  "transcription": "readable text transcription or empty string if unreadable",
  "content_type": "math_problem | question | text_note | diagram | mixed | unreadable_insufficient_evidence",
  "tokens": [
    {{
      "text": "word_or_symbol",
      "confidence": 0.0,
      "uncertain": true,
      "source": "direct_observation | contextual_inference",
      "reason": "optional short explanation"
    }}
  ],
  "detected_expressions": ["e.g. 2x + 5 = 17"],
  "intended_meaning": "plain explanation of what the note means, or statement of insufficient legibility",
  "inferred_fill_ins": ["list any characters/words inferred from context rather than clearly drawn"],
  "overall_confidence": 0.0,
  "caveat": "honest statement of reliability and any ambiguities",
  "question_detected": false,
  "identified_question": "",
  "answer": "",
  "reasoning_steps": [
    {{"step_number": 1, "description": "...", "expression": "..."}}
  ],
  "epistemic_note": "clearly state whether the answer relies on directly observed writing or AI-inferred text"
}}"""

        parts.append({"text": prompt})

        url = f"https://generativelanguage.googleapis.com/v1beta/models/{self.model}:generateContent"
        payload = {
            "contents": [{"parts": parts}],
            "generationConfig": {
                "temperature": 0.15,
                "responseMimeType": "application/json",
            },
        }

        try:
            async with httpx.AsyncClient(timeout=45.0) as client:
                resp = await client.post(
                    url,
                    params={"key": self.api_key},
                    json=payload,
                )
                resp.raise_for_status()
                data = resp.json()

            raw_text = (
                data.get("candidates", [{}])[0]
                .get("content", {})
                .get("parts", [{}])[0]
                .get("text", "{}")
            )
            parsed = json.loads(raw_text)
        except Exception as exc:
            return AIContextualInference(
                provider=self.provider_name,
                configured=True,
                transcription="",
                content_type="unreadable_insufficient_evidence",
                intended_meaning="Multimodal AI interpretation request failed.",
                overall_confidence=0.0,
                caveat=f"Gemini API request error: {exc}. Computer vision tracking & manual editing remain fully available.",
            ), IndependentAnswer(
                question_detected=False,
                epistemic_note="AI request failed; you can manually enter or edit text to run local SymPy math verification.",
            )

        tokens: list[TextToken] = []
        for tk in parsed.get("tokens", []):
            if not isinstance(tk, dict) or not tk.get("text"):
                continue
            src = tk.get("source", "contextual_inference")
            if src not in ("direct_observation", "contextual_inference"):
                src = "contextual_inference"
            tokens.append(TextToken(
                text=str(tk["text"]),
                confidence=float(np.clip(float(tk.get("confidence", 0.5)), 0.0, 1.0)),
                uncertain=bool(tk.get("uncertain", src == "contextual_inference")),
                source=src,
                reason=tk.get("reason"),
            ))

        ctype = parsed.get("content_type", "unreadable_insufficient_evidence")
        valid_ctypes = {
            "math_problem",
            "question",
            "text_note",
            "diagram",
            "mixed",
            "unreadable_insufficient_evidence",
        }
        if ctype not in valid_ctypes:
            ctype = "mixed"

        transcription = str(parsed.get("transcription", "")).strip()
        detected_exprs = [str(e) for e in parsed.get("detected_expressions", []) if e]

        ai_inf = AIContextualInference(
            provider=self.provider_name,
            configured=True,
            transcription=transcription,
            tokens=tokens,
            content_type=ctype,
            detected_expressions=detected_exprs,
            intended_meaning=str(parsed.get("intended_meaning", "")).strip(),
            inferred_fill_ins=[str(x) for x in parsed.get("inferred_fill_ins", []) if x],
            overall_confidence=round(float(np.clip(float(parsed.get("overall_confidence", 0.0)), 0.0, 1.0)), 3),
            caveat=str(parsed.get("caveat", "")).strip(),
        )

        # INDEPENDENTLY verify any math with SymPy!
        sympy_ans = solve_math_independently(
            transcription,
            extra_expressions=detected_exprs,
            epistemic_source_note=(
                "Math solution independently computed & verified with SymPy on top of "
                + ("CV-supported + Gemini transcription." if direct_evidence.paper_visible else "AI-inferred transcription (paper was occluded in video).")
            ),
        )

        if sympy_ans.sympy_verified and sympy_ans.question_detected:
            return ai_inf, sympy_ans

        # Otherwise return Gemini's non-math or symbolic answer with honest epistemic labeling
        raw_steps = []
        for idx_s, st in enumerate(parsed.get("reasoning_steps", []), start=1):
            if isinstance(st, dict):
                raw_steps.append(MathStep(
                    step_number=int(st.get("step_number", idx_s)),
                    description=str(st.get("description", "")),
                    expression=str(st.get("expression", "")),
                ))

        ans = IndependentAnswer(
            question_detected=bool(parsed.get("question_detected", False)),
            identified_question=str(parsed.get("identified_question", "")).strip(),
            answer=str(parsed.get("answer", "")).strip(),
            reasoning_steps=raw_steps,
            sympy_verified=False,
            sympy_details=None,
            epistemic_note=str(
                parsed.get(
                    "epistemic_note",
                    "Answer derived from AI interpretation of reconstructed strokes; verify transcription accuracy before trusting final result.",
                )
            ),
        )
        return ai_inf, ans


def _local_unconfigured_result(
    direct_evidence: DirectVideoEvidence,
) -> tuple[AIContextualInference, IndependentAnswer]:
    if not direct_evidence.paper_visible:
        caveat = (
            "GEMINI_API_KEY is not configured in backend/.env. Additionally, because the paper and pen nib "
            "were not visible in this footage, CV tracking captured upper pen-shaft motion only (with low-angle "
            "foreshortening). Configure GEMINI_API_KEY for multimodal interpretation, or refine strokes & enter text manually."
        )
    else:
        caveat = (
            "GEMINI_API_KEY is not configured in backend/.env. Computer vision paper calibration, pen-tip tracking, "
            "and vector handwriting reconstruction are complete. Add GEMINI_API_KEY in backend/.env for automatic "
            "multimodal OCR/reasoning, or type/edit the transcription below to run independent SymPy math solving."
        )

    ai_inf = AIContextualInference(
        provider="local-cv-only",
        configured=False,
        transcription="",
        tokens=[],
        content_type="unreadable_insufficient_evidence",
        detected_expressions=[],
        intended_meaning=(
            "Multimodal AI transcription is awaiting a server-side GEMINI_API_KEY in backend/.env. "
            "All geometric vector strokes have been reconstructed solely via OpenCV tracking."
        ),
        inferred_fill_ins=[],
        overall_confidence=0.0,
        caveat=caveat,
    )
    ans = IndependentAnswer(
        question_detected=False,
        identified_question="",
        answer="",
        reasoning_steps=[],
        sympy_verified=False,
        epistemic_note="Enter or edit a math expression in the Extracted Text tab (or enable Gemini API) to trigger independent SymPy solving.",
    )
    return ai_inf, ans


def get_interpreter() -> BaseHandwritingInterpreter:
    """Factory for modular AI provider selection."""
    if AI_PROVIDER == "gemini":
        return GeminiHandwritingInterpreter(api_key=GEMINI_API_KEY, model=GEMINI_MODEL)
    return GeminiHandwritingInterpreter(api_key=GEMINI_API_KEY, model=GEMINI_MODEL)


async def run_full_interpretation(
    diagnostics: VideoDiagnostics,
    calibration: PaperCalibration,
    tracking: list[TrackedPoint],
    strokes: list[ReconstructedStroke],
    uncertain_regions: list[UncertainRegion],
    reconstructed_png_path: Path,
    rectified_paper_path: Optional[Path] = None,
    user_hint: Optional[str] = None,
) -> AnalysisInterpretation:
    direct = build_direct_video_evidence(
        diagnostics=diagnostics,
        calibration=calibration,
        tracking=tracking,
        strokes=strokes,
        uncertain_regions=uncertain_regions,
    )
    interpreter = get_interpreter()
    ai_inf, ind_ans = await interpreter.interpret(
        reconstructed_png_path=reconstructed_png_path,
        rectified_paper_path=rectified_paper_path,
        direct_evidence=direct,
        strokes=strokes,
        user_hint=user_hint,
    )
    # If user gave a manual text override and AI is not configured, still solve math independently!
    if user_hint and not ai_inf.configured:
        ind_ans = solve_math_independently(
            user_hint,
            epistemic_source_note="Solved independently via SymPy from user-edited transcription.",
        )
    return AnalysisInterpretation(
        direct_video_evidence=direct,
        ai_contextual_inference=ai_inf,
        independent_answer=ind_ans,
        user_edited_text=user_hint,
    )
