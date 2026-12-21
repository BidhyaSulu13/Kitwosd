from __future__ import annotations

from typing import Literal, Optional
from pydantic import BaseModel, Field


class VideoMetadata(BaseModel):
    filename: str
    file_size_bytes: int
    width: int
    height: int
    fps: float
    frame_count: int
    analyzed_frame_count: int
    frame_stride: int = 1
    duration_sec: float
    codec: str = "unknown"


class VideoDiagnostics(BaseModel):
    blur_score: float
    blur_label: Literal["sharp", "moderate", "blurry"]
    brightness_mean: float
    contrast_std: float
    lighting_label: Literal["good", "dim", "overexposed", "high_glare"]
    camera_motion_median_px: float
    camera_motion_max_px: float
    motion_label: Literal["steady", "slight_shake", "shaky"]
    stabilization_applied: bool = False
    stabilization_note: str = ""
    warnings: list[str] = Field(default_factory=list)


class BarrelCalibrationSettings(BaseModel):
    mirror_x: bool = True
    flip_y: bool = False
    y_stretch: float = 2.4
    lever_projection_px: float = 0.0
    seed_frame: Optional[int] = None
    seed_xy: Optional[list[float]] = None


class PaperCalibration(BaseModel):
    mode: Literal["paper_visible", "pen_barrel_occluded"] = "paper_visible"
    paper_detected: bool = False
    detection_confidence: float = 0.0
    corners: Optional[list[list[float]]] = None  # [TL, TR, BR, BL] in video px
    manual_override: bool = False
    paper_aspect_ratio: float = 1.414  # width / height
    homography_matrix: Optional[list[list[float]]] = None
    canvas_width: int = 1200
    canvas_height: int = 850
    barrel_settings: BarrelCalibrationSettings = Field(default_factory=BarrelCalibrationSettings)
    notes: list[str] = Field(default_factory=list)


class TrackedPoint(BaseModel):
    frame_index: int
    timestamp_ms: float
    video_x: Optional[float] = None
    video_y: Optional[float] = None
    shaft_top_x: Optional[float] = None
    shaft_top_y: Optional[float] = None
    shaft_angle_deg: Optional[float] = None
    paper_x: Optional[float] = None
    paper_y: Optional[float] = None
    raw_paper_x: Optional[float] = None
    raw_paper_y: Optional[float] = None
    velocity: float = 0.0
    curvature: float = 0.0
    state: Literal["pen_down", "pen_up", "uncertain", "lost"] = "lost"
    confidence: float = 0.0
    ink_evidence: float = 0.0
    source: Literal[
        "ink_verified",
        "contour_tip",
        "optical_flow",
        "barrel_tracker",
        "kalman_predicted",
        "manual_override",
        "lost",
    ] = "lost"
    manual_override: bool = False


class StrokePoint(BaseModel):
    x: float
    y: float
    t: float
    frame_index: int
    confidence: float
    pressure: float = 1.0
    is_corner: bool = False


class ReconstructedStroke(BaseModel):
    id: str
    order: int
    state: Literal["ink", "uncertain", "hover"] = "ink"
    start_frame: int
    end_frame: int
    start_ms: float
    end_ms: float
    points: list[StrokePoint] = Field(default_factory=list)
    svg_path: str = ""
    bbox: list[float] = Field(default_factory=lambda: [0.0, 0.0, 0.0, 0.0])
    mean_confidence: float = 0.0
    ink_verified: bool = False
    line_index: Optional[int] = None
    uncertainty_reason: Optional[str] = None
    deleted: bool = False


class UncertainRegion(BaseModel):
    id: str
    bbox: list[float]  # [min_x, min_y, max_x, max_y] normalized 0..1
    start_frame: int
    end_frame: int
    reason: str
    severity: Literal["low", "medium", "high"] = "medium"


class TextToken(BaseModel):
    text: str
    confidence: float = 0.0
    uncertain: bool = False
    source: Literal["direct_observation", "contextual_inference", "manual_edit"] = "contextual_inference"
    reason: Optional[str] = None
    bbox: Optional[list[float]] = None


class DirectVideoEvidence(BaseModel):
    capture_mode: str
    paper_visible: bool
    pen_tip_directly_visible: bool
    ink_directly_observed_on_paper: bool
    tracked_frame_ratio: float
    mean_tracking_confidence: float
    ink_stroke_count: int
    uncertain_stroke_count: int
    detected_line_count: int
    directly_supported_observations: list[str] = Field(default_factory=list)
    limitations: list[str] = Field(default_factory=list)


class AIContextualInference(BaseModel):
    provider: str = "local-cv-only"
    configured: bool = False
    transcription: str = ""
    tokens: list[TextToken] = Field(default_factory=list)
    content_type: Literal[
        "math_problem",
        "question",
        "text_note",
        "diagram",
        "mixed",
        "unreadable_insufficient_evidence",
    ] = "unreadable_insufficient_evidence"
    detected_expressions: list[str] = Field(default_factory=list)
    intended_meaning: str = ""
    inferred_fill_ins: list[str] = Field(default_factory=list)
    overall_confidence: float = 0.0
    caveat: str = ""


class MathStep(BaseModel):
    step_number: int
    description: str
    expression: str = ""


class IndependentAnswer(BaseModel):
    question_detected: bool = False
    identified_question: str = ""
    answer: str = ""
    reasoning_steps: list[MathStep] = Field(default_factory=list)
    sympy_verified: bool = False
    sympy_details: Optional[str] = None
    epistemic_note: str = ""


class AnalysisInterpretation(BaseModel):
    direct_video_evidence: DirectVideoEvidence
    ai_contextual_inference: AIContextualInference
    independent_answer: IndependentAnswer
    user_edited_text: Optional[str] = None


class SessionResult(BaseModel):
    session_id: str
    status: Literal["uploaded", "processing", "ready", "error"] = "processing"
    progress_stage: str = "Initializing"
    progress_pct: int = 0
    error: Optional[str] = None
    video_url: str = ""
    rectified_paper_image_url: Optional[str] = None
    ink_diff_image_url: Optional[str] = None
    reconstructed_png_url: Optional[str] = None
    metadata: Optional[VideoMetadata] = None
    diagnostics: Optional[VideoDiagnostics] = None
    calibration: Optional[PaperCalibration] = None
    tracking: list[TrackedPoint] = Field(default_factory=list)
    strokes: list[ReconstructedStroke] = Field(default_factory=list)
    uncertain_regions: list[UncertainRegion] = Field(default_factory=list)
    interpretation: Optional[AnalysisInterpretation] = None


# ---- Request Payloads ----

class PaperCornersUpdateRequest(BaseModel):
    corners: list[list[float]]  # 4 corners [[x,y], ...]
    paper_aspect_ratio: Optional[float] = None
    retrack: bool = True


class BarrelSettingsUpdateRequest(BaseModel):
    mirror_x: bool = True
    flip_y: bool = False
    y_stretch: float = 2.4
    lever_projection_px: float = 0.0
    seed_frame: Optional[int] = None
    seed_xy: Optional[list[float]] = None
    retrack: bool = False


class TrackingPointPatch(BaseModel):
    frame_index: int
    video_x: Optional[float] = None
    video_y: Optional[float] = None
    state: Optional[Literal["pen_down", "pen_up", "uncertain", "lost"]] = None
    propagate_retrack: bool = False


class StrokePatchItem(BaseModel):
    id: str
    state: Optional[Literal["ink", "uncertain", "hover"]] = None
    deleted: Optional[bool] = None
    points: Optional[list[StrokePoint]] = None


class StrokesUpdateRequest(BaseModel):
    strokes: list[StrokePatchItem]


class TextUpdateRequest(BaseModel):
    text: str
    recompute_answer: bool = True


class ReinterpretRequest(BaseModel):
    user_hint: Optional[str] = None
    force_ai: bool = True
