import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Scan,
  MousePointerClick,
  Sliders,
  Check,
  RotateCcw,
  AlertTriangle,
  Activity,
  Eye,
  Wand2,
} from 'lucide-react';
import { getFrameUrl } from '../api';

const SPEEDS = [0.1, 0.25, 0.5, 1, 1.5, 2];
const CORNER_LABELS = ['TL', 'TR', 'BR', 'BL'];

export default function VideoAndTrackingView({
  session,
  currentFrameIdx,
  onSelectFrame,
  defaultSubMode = 'tracking', // 'video' | 'tracking'
  onSaveCorners,
  onSaveBarrelSettings,
  onPatchPoint,
  busy,
}) {
  const videoRef = useRef(null);
  const stageRef = useRef(null);

  const [subMode, setSubMode] = useState(defaultSubMode); // 'video' | 'tracking' | 'corners' | 'correct'
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [showTrail, setShowTrail] = useState(true);
  const [showPaperBox, setShowPaperBox] = useState(true);
  const [showShaft, setShowShaft] = useState(true);
  const [useExactFrames, setUseExactFrames] = useState(false);
  const [videoCanPlay, setVideoCanPlay] = useState(false);

  // Manual 4-corner calibration state
  const [draftCorners, setDraftCorners] = useState([]);
  // Manual point correction state
  const [pointState, setPointState] = useState('pen_down');
  const [propagateRetrack, setPropagateRetrack] = useState(false);
  // Barrel calibration controls
  const [barrelForm, setBarrelForm] = useState({
    mirror_x: true,
    flip_y: false,
    y_stretch: 2.4,
    lever_projection_px: 0,
  });

  useEffect(() => {
    setSubMode(defaultSubMode);
  }, [defaultSubMode]);

  useEffect(() => {
    if (session?.calibration?.corners) {
      setDraftCorners(session.calibration.corners);
    } else if (session?.metadata) {
      const { width: w, height: h } = session.metadata;
      setDraftCorners([
        [w * 0.15, h * 0.12],
        [w * 0.85, h * 0.12],
        [w * 0.88, h * 0.88],
        [w * 0.12, h * 0.88],
      ]);
    }
    if (session?.calibration?.barrel_settings) {
      setBarrelForm({
        mirror_x: session.calibration.barrel_settings.mirror_x,
        flip_y: session.calibration.barrel_settings.flip_y,
        y_stretch: session.calibration.barrel_settings.y_stretch,
        lever_projection_px: session.calibration.barrel_settings.lever_projection_px,
      });
    }
  }, [session?.session_id, session?.calibration]);

  const tracking = session?.tracking || [];
  const meta = session?.metadata;
  const diag = session?.diagnostics;
  const cal = session?.calibration;
  const maxIdx = Math.max(0, tracking.length - 1);
  const safeIdx = Math.min(Math.max(0, currentFrameIdx), maxIdx);
  const currentPoint = tracking[safeIdx] || null;

  // Sync HTML5 video playback
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.playbackRate = speed;
  }, [speed]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v || playing || !currentPoint) return;
    const targetSec = currentPoint.timestamp_ms / 1000;
    if (Math.abs(v.currentTime - targetSec) > 0.04) {
      v.currentTime = targetSec;
    }
  }, [safeIdx, playing, currentPoint]);

  useEffect(() => {
    setVideoCanPlay(false);
  }, [session?.session_id, session?.video_url]);

  useEffect(() => {
    if (!playing) return;
    const v = videoRef.current;
    if (v && !useExactFrames && videoCanPlay) {
      v.playbackRate = speed;
      v.play().catch(() => {
        setVideoCanPlay(false);
      });
      let raf = 0;
      const tick = () => {
        if (!v || v.paused || v.ended) {
          setPlaying(false);
          return;
        }
        const ms = v.currentTime * 1000;
        let best = 0;
        let bestD = Infinity;
        for (let i = 0; i < tracking.length; i++) {
          const d = Math.abs(tracking[i].timestamp_ms - ms);
          if (d < bestD) {
            bestD = d;
            best = i;
          }
        }
        onSelectFrame(best);
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
      return () => {
        cancelAnimationFrame(raf);
        v.pause();
      };
    } else {
      // Universal frame-accurate playback (works for all codecs including mp4v/MOV/AVI/MKV!)
      const intervalMs = Math.max(25, Math.round(1000 / ((meta?.fps || 30) * speed)));
      const timer = setInterval(() => {
        onSelectFrame((prev) => {
          if (prev >= maxIdx) {
            setPlaying(false);
            return prev;
          }
          return prev + 1;
        });
      }, intervalMs);
      return () => clearInterval(timer);
    }
  }, [playing, speed, useExactFrames, videoCanPlay, tracking, meta?.fps, maxIdx, onSelectFrame]);

  // Keyboard shortcuts (Space = play/pause, Left/Right = step frame)
  useEffect(() => {
    const onKey = (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target?.tagName)) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setPlaying((p) => !p);
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        setPlaying(false);
        onSelectFrame(Math.max(0, safeIdx - (e.shiftKey ? 10 : 1)));
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        setPlaying(false);
        onSelectFrame(Math.min(maxIdx, safeIdx + (e.shiftKey ? 10 : 1)));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [safeIdx, maxIdx, onSelectFrame]);

  const handleStageClick = (e) => {
    if (!stageRef.current || !meta) return;
    if (subMode !== 'corners' && subMode !== 'correct') return;

    const rect = stageRef.current.getBoundingClientRect();
    const rx = (e.clientX - rect.left) / rect.width;
    const ry = (e.clientY - rect.top) / rect.height;
    const vx = Math.max(0, Math.min(meta.width, rx * meta.width));
    const vy = Math.max(0, Math.min(meta.height, ry * meta.height));

    if (subMode === 'corners') {
      setDraftCorners((prev) => {
        if (prev.length < 4) return [...prev, [vx, vy]];
        // Move nearest corner
        let bestIdx = 0;
        let bestDist = Infinity;
        prev.forEach(([cx, cy], idx) => {
          const d = Math.hypot(cx - vx, cy - vy);
          if (d < bestDist) {
            bestDist = d;
            bestIdx = idx;
          }
        });
        const next = [...prev];
        next[bestIdx] = [vx, vy];
        return next;
      });
    } else if (subMode === 'correct' && currentPoint) {
      onPatchPoint({
        frame_index: currentPoint.frame_index,
        video_x: Math.round(vx * 10) / 10,
        video_y: Math.round(vy * 10) / 10,
        state: pointState,
        propagate_retrack: propagateRetrack,
      });
    }
  };

  // Build trajectory segments up to current frame
  const trailSegments = useMemo(() => {
    if (!showTrail || subMode === 'video') return [];
    const segs = [];
    for (let i = 1; i <= safeIdx && i < tracking.length; i++) {
      const a = tracking[i - 1];
      const b = tracking[i];
      if (a.video_x == null || b.video_x == null) continue;
      if (b.frame_index - a.frame_index > 3) continue;
      const color =
        b.state === 'pen_down'
          ? '#34d399'
          : b.state === 'uncertain'
          ? '#fbbf24'
          : 'rgba(148,163,184,0.45)';
      segs.push({
        key: i,
        x1: a.video_x,
        y1: a.video_y,
        x2: b.video_x,
        y2: b.video_y,
        color,
        dashed: b.state === 'pen_up',
      });
    }
    return segs;
  }, [tracking, safeIdx, showTrail, subMode]);

  if (!meta) return null;

  const confPct = currentPoint ? Math.round(currentPoint.confidence * 100) : 0;

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-slate-800 bg-[#131720] p-4 shadow-xl">
      {/* Panel Header + Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'video', label: 'A. Original Video', icon: Eye },
            { id: 'tracking', label: 'B. Pen Tracking', icon: Crosshair },
            { id: 'corners', label: 'Paper Corners', icon: Scan },
            { id: 'correct', label: 'Correct Point', icon: MousePointerClick },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setSubMode(id);
                if (id === 'corners' || id === 'correct') {
                  setPlaying(false);
                  setUseExactFrames(true);
                }
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                subMode === id
                  ? 'bg-amber-400/15 text-amber-200 ring-1 ring-amber-400/50'
                  : 'bg-slate-800/70 text-slate-400 hover:bg-slate-800 hover:text-slate-200'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>

        {/* Overlay toggles */}
        <div className="flex items-center gap-2 text-[11px]">
          <label className="flex cursor-pointer items-center gap-1.5 text-slate-400 hover:text-slate-200">
            <input
              type="checkbox"
              checked={useExactFrames}
              onChange={(e) => setUseExactFrames(e.target.checked)}
              className="accent-amber-400"
            />
            Exact Frame Mode
          </label>
          {subMode !== 'video' && (
            <label className="flex cursor-pointer items-center gap-1.5 text-slate-400 hover:text-slate-200">
              <input
                type="checkbox"
                checked={showTrail}
                onChange={(e) => setShowTrail(e.target.checked)}
                className="accent-emerald-400"
              />
              Trail
            </label>
          )}
        </div>
      </div>

      {/* Mode Instruction Helper Banner */}
      {subMode === 'corners' && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-500/30 bg-sky-500/10 px-3.5 py-2 text-xs text-sky-100">
          <span>
            Click on the video frame to place or adjust the 4 paper corners (TL → TR → BR → BL).
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDraftCorners([])}
              className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900/80 px-2.5 py-1 text-[11px] text-slate-300 hover:text-white"
            >
              <RotateCcw className="h-3 w-3" /> Clear
            </button>
            <button
              type="button"
              disabled={busy || draftCorners.length !== 4}
              onClick={() => onSaveCorners(draftCorners)}
              className="inline-flex items-center gap-1 rounded-md bg-sky-500 px-3 py-1 text-[11px] font-semibold text-slate-950 transition hover:bg-sky-400 disabled:opacity-40"
            >
              <Check className="h-3.5 w-3.5" /> Apply Homography &amp; Retrack
            </button>
          </div>
        </div>
      )}

      {subMode === 'correct' && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-100">
          <span>
            Click exact pen-tip location on frame <strong>#{currentPoint?.frame_index ?? 0}</strong> to
            override tracking.
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={pointState}
              onChange={(e) => setPointState(e.target.value)}
              className="rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-200"
            >
              <option value="pen_down">Pen Down (Ink)</option>
              <option value="pen_up">Pen Up (Hover)</option>
              <option value="uncertain">Uncertain</option>
              <option value="lost">Mark Lost</option>
            </select>
            <label className="flex cursor-pointer items-center gap-1 text-[11px]">
              <input
                type="checkbox"
                checked={propagateRetrack}
                onChange={(e) => setPropagateRetrack(e.target.checked)}
                className="accent-amber-400"
              />
              Re-track from this seed
            </label>
          </div>
        </div>
      )}

      {/* Main Video / Frame Viewport + Vector Overlay */}
      <div
        ref={stageRef}
        onClick={handleStageClick}
        className={`relative w-full overflow-hidden rounded-xl border border-slate-800 bg-black ${
          subMode === 'corners' || subMode === 'correct' ? 'cursor-crosshair' : ''
        }`}
        style={{ aspectRatio: `${meta.width} / ${meta.height}` }}
      >
        {/* Native Video Player OR Exact Decoded JPEG Frame (universal codec support + pixel-exact frame step) */}
        <video
          ref={videoRef}
          src={session.video_url}
          playsInline
          muted
          preload="auto"
          onLoadedData={(e) => {
            if (e.currentTarget.videoWidth > 0) setVideoCanPlay(true);
          }}
          onError={() => setVideoCanPlay(false)}
          className={`h-full w-full object-contain ${
            playing && videoCanPlay && !useExactFrames ? 'block' : 'hidden'
          }`}
        />
        {(!playing || !videoCanPlay || useExactFrames) && currentPoint && (
          <img
            src={getFrameUrl(session.session_id, currentPoint.frame_index)}
            alt={`Frame ${currentPoint.frame_index}`}
            draggable={false}
            className="h-full w-full select-none object-contain"
          />
        )}

        {/* Precision SVG Tracking & Calibration Overlay */}
        {subMode !== 'video' && (
          <svg
            viewBox={`0 0 ${meta.width} ${meta.height}`}
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            {/* Calibrated Paper Boundary */}
            {showPaperBox && cal?.corners && cal.corners.length === 4 && subMode !== 'corners' && (
              <polygon
                points={cal.corners.map(([x, y]) => `${x},${y}`).join(' ')}
                fill="rgba(56, 189, 248, 0.04)"
                stroke="#38bdf8"
                strokeWidth={Math.max(2, meta.width / 420)}
                strokeDasharray="10 6"
              />
            )}

            {/* Manual Draft Paper Corners */}
            {subMode === 'corners' && draftCorners.length > 0 && (
              <>
                {draftCorners.length === 4 && (
                  <polygon
                    points={draftCorners.map(([x, y]) => `${x},${y}`).join(' ')}
                    fill="rgba(56, 189, 248, 0.14)"
                    stroke="#38bdf8"
                    strokeWidth={Math.max(2.5, meta.width / 350)}
                  />
                )}
                {draftCorners.map(([x, y], i) => (
                  <g key={i}>
                    <circle
                      cx={x}
                      cy={y}
                      r={Math.max(10, meta.width / 80)}
                      fill="#0ea5e9"
                      fillOpacity="0.3"
                      stroke="#38bdf8"
                      strokeWidth="2.5"
                    />
                    <text
                      x={x}
                      y={y - 14}
                      textAnchor="middle"
                      fill="#e0f2fe"
                      fontSize={Math.max(14, meta.width / 55)}
                      fontWeight="700"
                    >
                      {CORNER_LABELS[i] || i + 1}
                    </text>
                  </g>
                ))}
              </>
            )}

            {/* Pen Trajectory Trail */}
            {trailSegments.map((seg) => (
              <line
                key={seg.key}
                x1={seg.x1}
                y1={seg.y1}
                x2={seg.x2}
                y2={seg.y2}
                stroke={seg.color}
                strokeWidth={seg.dashed ? 1.8 : Math.max(2.4, meta.width / 340)}
                strokeDasharray={seg.dashed ? '5 4' : undefined}
                strokeLinecap="round"
                opacity="0.88"
              />
            ))}

            {/* Pen Shaft Axis Line (Barrel Mode) */}
            {showShaft &&
              currentPoint?.video_x != null &&
              currentPoint?.shaft_top_x != null && (
                <line
                  x1={currentPoint.shaft_top_x}
                  y1={currentPoint.shaft_top_y}
                  x2={currentPoint.video_x}
                  y2={currentPoint.video_y}
                  stroke="#38bdf8"
                  strokeWidth={Math.max(3, meta.width / 280)}
                  strokeLinecap="round"
                />
              )}

            {/* Active Pen-Tip Reticle */}
            {currentPoint?.video_x != null && (
              <g>
                <circle
                  cx={currentPoint.video_x}
                  cy={currentPoint.video_y}
                  r={Math.max(14, meta.width / 62)}
                  fill="none"
                  stroke={
                    currentPoint.state === 'pen_down'
                      ? '#34d399'
                      : currentPoint.state === 'uncertain'
                      ? '#fbbf24'
                      : '#94a3b8'
                  }
                  strokeWidth="2.5"
                  opacity="0.9"
                />
                <circle
                  cx={currentPoint.video_x}
                  cy={currentPoint.video_y}
                  r={Math.max(4, meta.width / 220)}
                  fill={currentPoint.manual_override ? '#f43f5e' : '#ffffff'}
                  stroke="#0f172a"
                  strokeWidth="1.5"
                />
              </g>
            )}
          </svg>
        )}

        {/* HUD Badge Top-Left */}
        <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
          <span className="rounded-md bg-slate-950/80 px-2 py-0.5 font-mono text-[11px] text-slate-200 backdrop-blur">
            Frame #{currentPoint?.frame_index ?? 0} / {meta.frame_count} •{' '}
            {((currentPoint?.timestamp_ms ?? 0) / 1000).toFixed(2)}s
          </span>
          {subMode !== 'video' && currentPoint && (
            <span
              className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-semibold backdrop-blur ${
                currentPoint.state === 'pen_down'
                  ? 'bg-emerald-500/85 text-slate-950'
                  : currentPoint.state === 'uncertain'
                  ? 'bg-amber-400/90 text-slate-950'
                  : currentPoint.state === 'pen_up'
                  ? 'bg-slate-700/85 text-slate-200'
                  : 'bg-rose-500/85 text-white'
              }`}
            >
              {currentPoint.state.replace('_', ' ').toUpperCase()} • {confPct}%
            </span>
          )}
        </div>
      </div>

      {/* Frame-by-Frame Playback & Speed Controls */}
      <div className="space-y-2.5 rounded-xl border border-slate-800/80 bg-[#0f131b] p-3">
        {/* Scrubber */}
        <input
          type="range"
          min={0}
          max={maxIdx}
          value={safeIdx}
          onChange={(e) => {
            setPlaying(false);
            onSelectFrame(Number(e.target.value));
          }}
          className="h-1.5 w-full cursor-pointer accent-amber-400"
        />

        {/* Confidence Sparkline (clickable!) */}
        {tracking.length > 1 && (
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10px] text-slate-500">
              <span className="flex items-center gap-1">
                <Activity className="h-3 w-3 text-emerald-400" />
                Tracking Confidence &amp; Pen-State Timeline (click to jump)
              </span>
              <span className="font-mono">
                Source: {currentPoint?.source || 'n/a'} • Ink:{' '}
                {Math.round((currentPoint?.ink_evidence || 0) * 100)}%
              </span>
            </div>
            <div
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                setPlaying(false);
                onSelectFrame(Math.round(ratio * maxIdx));
              }}
              className="relative flex h-7 w-full cursor-pointer items-end gap-px overflow-hidden rounded-md bg-slate-900/90 px-0.5 py-0.5"
            >
              {tracking.map((p, idx) => {
                // Downsample bars cleanly if > 240 frames
                const step = Math.max(1, Math.floor(tracking.length / 220));
                if (idx % step !== 0) return null;
                const hPct = Math.max(12, Math.round(p.confidence * 100));
                const bg =
                  p.state === 'pen_down'
                    ? 'bg-emerald-400/85'
                    : p.state === 'uncertain'
                    ? 'bg-amber-400/85'
                    : p.state === 'pen_up'
                    ? 'bg-slate-600/70'
                    : 'bg-rose-500/80';
                return (
                  <div
                    key={idx}
                    className={`flex-1 rounded-t-xs ${bg}`}
                    style={{ height: `${hPct}%` }}
                  />
                );
              })}
              {/* Current playhead indicator */}
              <div
                className="pointer-events-none absolute bottom-0 top-0 w-0.5 bg-white shadow-[0_0_6px_white]"
                style={{ left: `${(safeIdx / Math.max(1, maxIdx)) * 100}%` }}
              />
            </div>
          </div>
        )}

        {/* Controls Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-1">
            <button
              type="button"
              title="Back 10 frames"
              onClick={() => {
                setPlaying(false);
                onSelectFrame(Math.max(0, safeIdx - 10));
              }}
              className="rounded-lg border border-slate-800 bg-slate-900 p-1.5 text-slate-300 hover:border-slate-700 hover:text-white"
            >
              <SkipBack className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              title="Previous frame (←)"
              onClick={() => {
                setPlaying(false);
                onSelectFrame(Math.max(0, safeIdx - 1));
              }}
              className="rounded-lg border border-slate-800 bg-slate-900 p-1.5 text-slate-300 hover:border-slate-700 hover:text-white"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-amber-300"
            >
              {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {playing ? 'Pause' : 'Play'}
            </button>
            <button
              type="button"
              title="Next frame (→)"
              onClick={() => {
                setPlaying(false);
                onSelectFrame(Math.min(maxIdx, safeIdx + 1));
              }}
              className="rounded-lg border border-slate-800 bg-slate-900 p-1.5 text-slate-300 hover:border-slate-700 hover:text-white"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              title="Forward 10 frames"
              onClick={() => {
                setPlaying(false);
                onSelectFrame(Math.min(maxIdx, safeIdx + 10));
              }}
              className="rounded-lg border border-slate-800 bg-slate-900 p-1.5 text-slate-300 hover:border-slate-700 hover:text-white"
            >
              <SkipForward className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Playback Speed Selector */}
          <div className="flex items-center gap-1">
            <span className="mr-1 text-[10px] uppercase tracking-wider text-slate-500">Speed</span>
            {SPEEDS.map((sp) => (
              <button
                key={sp}
                type="button"
                onClick={() => setSpeed(sp)}
                className={`rounded-md px-2 py-1 font-mono text-[11px] transition ${
                  speed === sp
                    ? 'bg-slate-700 font-semibold text-amber-300'
                    : 'bg-slate-900 text-slate-400 hover:text-slate-200'
                }`}
              >
                {sp}x
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Occluded-Paper / Pen-Barrel Calibration Drawer */}
      {cal?.mode === 'pen_barrel_occluded' && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/8 p-3.5">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-200">
              <Sliders className="h-3.5 w-3.5 text-amber-400" />
              <span>Pen-Shaft Projection &amp; Foreshortening Calibration (Paper Outside Frame)</span>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() => onSaveBarrelSettings(barrelForm)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3 py-1 text-xs font-semibold text-slate-950 hover:bg-amber-300 disabled:opacity-50"
            >
              <Wand2 className="h-3.5 w-3.5" /> Re-project Trajectory
            </button>
          </div>
          <div className="grid gap-3 text-xs sm:grid-cols-4">
            <label className="flex items-center gap-2 text-slate-300">
              <input
                type="checkbox"
                checked={barrelForm.mirror_x}
                onChange={(e) => setBarrelForm((f) => ({ ...f, mirror_x: e.target.checked }))}
                className="accent-amber-400"
              />
              Mirror X (Front Cam)
            </label>
            <label className="flex items-center gap-2 text-slate-300">
              <input
                type="checkbox"
                checked={barrelForm.flip_y}
                onChange={(e) => setBarrelForm((f) => ({ ...f, flip_y: e.target.checked }))}
                className="accent-amber-400"
              />
              Flip Vertical Y
            </label>
            <label className="flex flex-col gap-1 text-slate-300">
              <span className="flex justify-between text-[11px]">
                <span>Y Stretch</span>
                <span className="font-mono text-amber-300">{barrelForm.y_stretch.toFixed(1)}x</span>
              </span>
              <input
                type="range"
                min="1.0"
                max="5.0"
                step="0.2"
                value={barrelForm.y_stretch}
                onChange={(e) =>
                  setBarrelForm((f) => ({ ...f, y_stretch: parseFloat(e.target.value) }))
                }
                className="accent-amber-400"
              />
            </label>
            <label className="flex flex-col gap-1 text-slate-300">
              <span className="flex justify-between text-[11px]">
                <span>Nib Lever Offset</span>
                <span className="font-mono text-amber-300">{barrelForm.lever_projection_px}px</span>
              </span>
              <input
                type="range"
                min="-40"
                max="220"
                step="10"
                value={barrelForm.lever_projection_px}
                onChange={(e) =>
                  setBarrelForm((f) => ({ ...f, lever_projection_px: parseFloat(e.target.value) }))
                }
                className="accent-amber-400"
              />
            </label>
          </div>
        </div>
      )}

      {/* Video Quality Diagnostics Bar */}
      {diag && (
        <div className="grid grid-cols-2 gap-2 text-[11px] sm:grid-cols-4">
          <div className="rounded-lg border border-slate-800 bg-slate-900/70 px-2.5 py-2">
            <div className="text-slate-500">Resolution</div>
            <div className="font-mono font-medium text-slate-200">
              {meta.width}×{meta.height} @ {meta.fps}fps
            </div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-900/70 px-2.5 py-2">
            <div className="text-slate-500">Sharpness</div>
            <div className="font-mono font-medium capitalize text-slate-200">
              {diag.blur_label} ({diag.blur_score})
            </div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-900/70 px-2.5 py-2">
            <div className="text-slate-500">Lighting</div>
            <div className="font-mono font-medium capitalize text-slate-200">
              {diag.lighting_label.replace('_', ' ')}
            </div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-900/70 px-2.5 py-2">
            <div className="text-slate-500">Camera Stability</div>
            <div className="font-mono font-medium capitalize text-slate-200">
              {diag.stabilization_applied ? 'Stabilized' : diag.motion_label.replace('_', ' ')}
            </div>
          </div>
        </div>
      )}

      {diag?.warnings?.length > 0 && (
        <div className="space-y-1 rounded-lg border border-amber-500/25 bg-amber-500/8 px-3 py-2 text-[11px] text-amber-200">
          {diag.warnings.map((w, idx) => (
            <div key={idx} className="flex items-start gap-1.5">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
              <span>{w}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
