# ScriptTrace — AI-Powered Handwriting Reconstruction from Pen-Tip Video

ScriptTrace is a full-stack computer vision and multimodal AI studio that reconstructs handwritten notes from video recordings of a moving pen tip.

## Architecture

- **Frontend (`frontend/`)**: React 19 + Vite 6 + Tailwind CSS v4 + SVG vector handwriting & video-overlay studio.
- **Backend (`backend/`)**: Python FastAPI + OpenCV + NumPy + SciPy + SymPy + ReportLab + modular Gemini REST API client.

### Dual-Mode Computer Vision Pipeline
1. **Video Ingestion & Stabilization (`backend/app/pipeline/video_ingest.py`)**
   - Supports MP4, MOV, AVI, WEBM, MKV while preserving original frame indices and timestamps.
   - Computes Laplacian sharpness/blur score, luminance/contrast/glare diagnostics, and ORB+RANSAC global camera motion.
   - Applies Gaussian-smoothed affine stabilization automatically when handheld camera shake is detected.
2. **Paper Detection & Perspective Homography (`backend/app/pipeline/paper_calibration.py`)**
   - Uses a temporal median background frame (removing the moving hand/pen) with multi-cue HSV/LAB-Otsu/Canny segmentation and interior paper homogeneity + writing-motion overlap checks.
   - Computes 3×3 perspective homography (`cv2.getPerspectiveTransform`) into normalized paper proportions.
   - Supports **manual 4-corner paper calibration** directly on any video frame.
   - Honestly detects when no writing surface is in frame (e.g., front-facing webcam footage where paper and nib are below the frame) and switches to **Occluded-Paper / Pen-Shaft Mode**.
3. **Multi-Cue Pen-Tip & Pen-Shaft Tracking (`backend/app/pipeline/pen_tracker.py`)**
   - **Paper-Visible Mode**: Exact per-pixel ink-deposition timestamping (`last_bright + 1` frontier immune to transient pen shadows), moving pen-contour PCA tip extraction, pyramidal Lucas-Kanade optical flow (`cv2.calcOpticalFlowPyrLK`), and constant-velocity 2D Kalman filtering.
   - **Occluded-Paper / Pen-Shaft Mode**: Global anchor discovery + bi-directional tracking (forward & backward) fusing elongated barrel PCA segmentation, NCC template correlation, optical flow, and Kalman state estimation, with foreshortening stretch, mirroring, and kinematic pen-up/carriage-return detection.
   - Supports **manual frame point correction** and **click-to-seed re-tracking**.
4. **Corner-Preserving Vector Reconstruction (`backend/app/pipeline/stroke_reconstructor.py`)**
   - Splits strokes at sharp turning angles before applying Savitzky-Golay smoothing so letter corners, cusps, loops, and dots are preserved.
   - Outputs ordered Catmull-Rom → Cubic Bézier SVG paths, assigns horizontal writing lines, and explicitly flags uncertain or tracking-loss regions rather than fabricating strokes.
5. **Epistemically Separated AI Interpretation & SymPy Verification (`backend/app/ai/`)**
   - Keeps **three strict outputs**:
     1. **Direct Video Evidence** (deterministic CV telemetry only — never modified by an LLM).
     2. **AI Contextual Inference** (modular `BaseHandwritingInterpreter` with `GeminiHandwritingInterpreter`, token-level uncertainty highlights, and explicit `inferred_fill_ins`).
     3. **Independently Calculated Answer** (symbolic algebra verification & step-by-step solving via SymPy).
6. **Exports (`backend/app/export/exporters.py`)**
   - High-DPI **PNG**, editable layered **SVG**, structured **TXT**, and complete **PDF** forensic report.

## Setup & Running Locally

### 1. Backend (FastAPI + OpenCV)
```powershell
cd d:\Kitwosd\handwriting-reconstruction\backend
copy .env.example .env
# Optional: Add your GEMINI_API_KEY in backend/.env (NEVER expose in frontend!)
pip install -r requirements.txt
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

### 2. Frontend (React + Vite + Tailwind CSS v4)
```powershell
cd d:\Kitwosd\handwriting-reconstruction\frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser. Vite proxies `/api` and `/storage` to `http://127.0.0.1:8000`.
