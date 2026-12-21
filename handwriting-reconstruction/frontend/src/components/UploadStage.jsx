import React, { useRef, useState } from 'react';
import {
  Upload,
  Film,
  Sparkles,
  Crosshair,
  FileCheck2,
  ShieldCheck,
  Loader2,
  PlayCircle,
  AlertCircle,
} from 'lucide-react';

export default function UploadStage({
  onUploadFile,
  onRunSample,
  samples = [],
  health,
  processingSession,
  error,
}) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  const handleFiles = (files) => {
    if (files && files[0]) {
      onUploadFile(files[0]);
    }
  };

  const stages = [
    { label: 'Video Ingestion & Stabilization', threshold: 18 },
    { label: 'Paper Detection & Homography', threshold: 38 },
    { label: 'CV Pen-Tip / Shaft Tracking', threshold: 62 },
    { label: 'Vector Stroke Reconstruction', threshold: 80 },
    { label: 'Multimodal AI & SymPy Verification', threshold: 92 },
  ];

  return (
    <div className="mx-auto max-w-5xl px-6 py-12">
      {/* Hero Title */}
      <div className="mb-10 text-center">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-amber-400/25 bg-amber-500/10 px-3.5 py-1 text-xs font-medium tracking-wide text-amber-200">
          <Crosshair className="h-3.5 w-3.5 text-amber-400" />
          <span>COMPUTER VISION PEN-TRACKING STUDIO</span>
        </div>
        <h1 className="font-serif text-4xl font-semibold tracking-tight text-slate-50 sm:text-5xl">
          Reconstruct Handwriting from Pen-Tip Video
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">
          Upload a recording of a pen moving across paper. ScriptTrace runs frame-by-frame OpenCV
          homography calibration, optical-flow &amp; ink-deposit pen tracking, corner-preserving vector
          reconstruction, and strictly separated Gemini + SymPy interpretation.
        </p>
      </div>

      {/* Processing Progress View */}
      {processingSession ? (
        <div className="mx-auto max-w-2xl rounded-2xl border border-slate-700/70 bg-[#151a24] p-8 shadow-2xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Loader2 className="h-6 w-6 animate-spin text-amber-400" />
              <div>
                <h2 className="text-base font-semibold text-slate-100">
                  Analyzing Video Frame-by-Frame
                </h2>
                <p className="text-xs text-slate-400">{processingSession.progress_stage}</p>
              </div>
            </div>
            <span className="font-mono text-lg font-semibold text-amber-300">
              {processingSession.progress_pct}%
            </span>
          </div>

          <div className="mt-5 h-2 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-500 via-amber-400 to-emerald-400 transition-all duration-300"
              style={{ width: `${Math.max(6, processingSession.progress_pct)}%` }}
            />
          </div>

          <div className="mt-6 space-y-2.5">
            {stages.map((st, idx) => {
              const done = processingSession.progress_pct > st.threshold;
              const active =
                processingSession.progress_pct >= (stages[idx - 1]?.threshold ?? 0) && !done;
              return (
                <div
                  key={st.label}
                  className={`flex items-center justify-between rounded-lg border px-3.5 py-2 text-xs ${
                    done
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                      : active
                      ? 'border-amber-400/40 bg-amber-500/10 text-amber-100'
                      : 'border-slate-800 bg-slate-900/40 text-slate-500'
                  }`}
                >
                  <span className="flex items-center gap-2 font-medium">
                    <span
                      className={`h-2 w-2 rounded-full ${
                        done
                          ? 'bg-emerald-400'
                          : active
                          ? 'animate-pulse bg-amber-400'
                          : 'bg-slate-700'
                      }`}
                    />
                    {st.label}
                  </span>
                  <span className="font-mono text-[11px]">
                    {done ? 'DONE' : active ? 'RUNNING' : 'QUEUED'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <>
          {/* Error Banner */}
          {error && (
            <div className="mx-auto mb-6 flex max-w-2xl items-start gap-3 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          {/* Upload Dropzone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              handleFiles(e.dataTransfer.files);
            }}
            onClick={() => inputRef.current?.click()}
            className={`group mx-auto max-w-2xl cursor-pointer rounded-2xl border-2 border-dashed p-10 text-center transition-all ${
              dragging
                ? 'border-amber-400 bg-amber-500/10 shadow-[0_0_40px_rgba(251,191,36,0.12)]'
                : 'border-slate-700/80 bg-[#141923] hover:border-amber-400/60 hover:bg-[#171d29]'
            }`}
          >
            <input
              ref={inputRef}
              type="file"
              accept="video/mp4,video/quicktime,video/webm,video/x-msvideo,.mp4,.mov,.avi,.webm,.mkv"
              className="hidden"
              onChange={(e) => handleFiles(e.target.files)}
            />
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-700 bg-slate-800/80 text-amber-400 transition group-hover:scale-105 group-hover:border-amber-400/50">
              <Upload className="h-6 w-6" />
            </div>
            <p className="text-base font-semibold text-slate-100">
              Drop a pen-writing video here, or click to browse
            </p>
            <p className="mt-1.5 text-xs text-slate-400">
              Supports MP4, MOV, AVI, WEBM, MKV • Overhead paper views &amp; occluded-paper pen-shaft views
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-2 text-[11px] text-slate-400">
              <span className="rounded-md border border-slate-700/70 bg-slate-900/70 px-2.5 py-1">
                4-Corner Homography
              </span>
              <span className="rounded-md border border-slate-700/70 bg-slate-900/70 px-2.5 py-1">
                Optical Flow + Ink Verification
              </span>
              <span className="rounded-md border border-slate-700/70 bg-slate-900/70 px-2.5 py-1">
                Editable SVG / PNG / PDF
              </span>
            </div>
          </div>

          {/* Sample Videos Row */}
          {samples.length > 0 && (
            <div className="mx-auto mt-6 max-w-2xl">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#131720] px-4 py-3">
                <div className="flex items-center gap-2.5">
                  <Film className="h-4 w-4 text-sky-400" />
                  <span className="text-xs font-medium text-slate-300">
                    Try a bundled calibration test video:
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {samples.map((s) => (
                    <button
                      key={s.name}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRunSample(s.name);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/35 bg-sky-500/10 px-3 py-1.5 text-xs font-medium text-sky-200 transition hover:bg-sky-500/20"
                    >
                      <PlayCircle className="h-3.5 w-3.5" />
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Epistemic Architecture Pillars */}
          <div className="mt-12 grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-800/90 bg-[#131720] p-5">
              <div className="mb-2.5 flex items-center gap-2 text-emerald-400">
                <ShieldCheck className="h-4 w-4" />
                <span className="text-xs font-semibold uppercase tracking-wider">
                  1. Direct Video Evidence
                </span>
              </div>
              <p className="text-xs leading-relaxed text-slate-400">
                Real OpenCV paper homography, pen-tip tracking, and ink-deposit verification.
                Uncertain or occluded regions are explicitly flagged — never invented.
              </p>
            </div>
            <div className="rounded-xl border border-slate-800/90 bg-[#131720] p-5">
              <div className="mb-2.5 flex items-center gap-2 text-amber-400">
                <Sparkles className="h-4 w-4" />
                <span className="text-xs font-semibold uppercase tracking-wider">
                  2. Modular AI Inference
                </span>
              </div>
              <p className="text-xs leading-relaxed text-slate-400">
                Server-side Gemini multimodal interpretation transcribes reconstructed vector
                handwriting while tagging every contextually guessed token separately.
              </p>
            </div>
            <div className="rounded-xl border border-slate-800/90 bg-[#131720] p-5">
              <div className="mb-2.5 flex items-center gap-2 text-sky-400">
                <FileCheck2 className="h-4 w-4" />
                <span className="text-xs font-semibold uppercase tracking-wider">
                  3. Independent Math Solving
                </span>
              </div>
              <p className="text-xs leading-relaxed text-slate-400">
                Mathematical equations are parsed and solved independently via SymPy symbolic algebra
                with step-by-step verification and exportable PNG, SVG, TXT &amp; PDF reports.
              </p>
            </div>
          </div>

          {/* System Status Footer */}
          {health && (
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4 text-[11px] text-slate-500">
              <span>Backend: Online (OpenCV {health.opencv_version})</span>
              <span>•</span>
              <span className={health.ai_configured ? 'text-emerald-400' : 'text-amber-400/90'}>
                {health.ai_configured
                  ? `Multimodal AI Ready (${health.ai_provider})`
                  : 'Local CV + SymPy Mode (set GEMINI_API_KEY in backend/.env to enable Gemini)'}
              </span>
            </div>
          )}
        </>
      )}
    </div>
  );
}
