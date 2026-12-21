import React, { useEffect, useMemo, useState } from 'react';
import {
  PenTool,
  Layers,
  Trash2,
  RotateCcw,
  Save,
  Eye,
  AlertTriangle,
  Sparkles,
  Palette,
  ArrowRightLeft,
} from 'lucide-react';
import { getFrameUrl } from '../api';

export default function HandwritingCanvasView({
  session,
  currentFrameIdx,
  onSaveStrokes,
  onSelectFrame,
  busy,
}) {
  const [paperStyle, setPaperStyle] = useState('ruled'); // 'ruled' | 'grid' | 'blank'
  const [colorMode, setColorMode] = useState('ink'); // 'ink' | 'order' | 'confidence'
  const [syncToVideo, setSyncToVideo] = useState(false);
  const [showHover, setShowHover] = useState(false);
  const [showUncertainBoxes, setShowUncertainBoxes] = useState(true);
  const [compareMode, setCompareMode] = useState('off'); // 'off' | 'rectified' | 'frame'
  const [compareOpacity, setCompareOpacity] = useState(0.38);

  // Interactive stroke refinement state
  const [localStrokes, setLocalStrokes] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    setLocalStrokes(session?.strokes || []);
    setDirty(false);
    setSelectedId(null);
  }, [session?.session_id, session?.strokes]);

  const cal = session?.calibration;
  const tracking = session?.tracking || [];
  const uncertainRegions = session?.uncertain_regions || [];
  const currentFrameNumber = tracking[currentFrameIdx]?.frame_index ?? Infinity;

  const cw = cal?.canvas_width || 1200;
  const ch = cal?.canvas_height || 850;

  const selectedStroke = useMemo(
    () => localStrokes.find((s) => s.id === selectedId) || null,
    [localStrokes, selectedId]
  );

  const activeCount = useMemo(
    () => localStrokes.filter((s) => s.state !== 'hover' && !s.deleted).length,
    [localStrokes]
  );

  const toggleStrokeDeleted = (id) => {
    setLocalStrokes((prev) =>
      prev.map((s) => (s.id === id ? { ...s, deleted: !s.deleted } : s))
    );
    setDirty(true);
  };

  const cycleStrokeState = (id) => {
    const order = ['ink', 'uncertain', 'hover'];
    setLocalStrokes((prev) =>
      prev.map((s) => {
        if (s.id !== id) return s;
        const next = order[(order.indexOf(s.state) + 1) % order.length];
        return { ...s, state: next, deleted: false };
      })
    );
    setDirty(true);
  };

  const resetEdits = () => {
    setLocalStrokes(session?.strokes || []);
    setDirty(false);
  };

  const commitEdits = () => {
    const patches = localStrokes.map((s) => ({
      id: s.id,
      state: s.state,
      deleted: s.deleted,
    }));
    onSaveStrokes(patches);
    setDirty(false);
  };

  const strokeColor = (s, idx, total) => {
    if (s.id === selectedId) return '#e11d48';
    if (s.state === 'hover') return '#94a3b8';
    if (colorMode === 'order') {
      const t = idx / Math.max(1, total - 1);
      const hue = Math.round(220 - t * 180); // blue -> teal -> amber -> crimson
      return `hsl(${hue}, 78%, 40%)`;
    }
    if (colorMode === 'confidence') {
      if (s.mean_confidence >= 0.78) return '#047857';
      if (s.mean_confidence >= 0.52) return '#d97706';
      return '#dc2626';
    }
    return s.state === 'uncertain' ? '#b45309' : '#1b2434';
  };

  const visibleStrokes = useMemo(() => {
    return localStrokes.filter((s) => {
      if (s.deleted) return false;
      if (s.state === 'hover' && !showHover) return false;
      if (syncToVideo && s.start_frame > currentFrameNumber) return false;
      return true;
    });
  }, [localStrokes, showHover, syncToVideo, currentFrameNumber]);

  const paperClass =
    paperStyle === 'ruled'
      ? 'paper-surface'
      : paperStyle === 'grid'
      ? 'paper-surface-grid'
      : 'paper-surface-blank';

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-slate-800 bg-[#131720] p-4 shadow-xl">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <PenTool className="h-4 w-4 text-amber-400" />
          <h2 className="text-sm font-semibold text-slate-100">
            C. Reconstructed Handwriting Canvas
          </h2>
          <span className="rounded-md bg-slate-800 px-2 py-0.5 font-mono text-[11px] text-slate-300">
            {activeCount} strokes
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          {/* Paper style */}
          <select
            value={paperStyle}
            onChange={(e) => setPaperStyle(e.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-slate-200"
          >
            <option value="ruled">Ruled Paper</option>
            <option value="grid">Grid Paper</option>
            <option value="blank">Archival Blank</option>
          </select>

          {/* Stroke coloring */}
          <select
            value={colorMode}
            onChange={(e) => setColorMode(e.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-slate-200"
          >
            <option value="ink">Natural Ink</option>
            <option value="order">Stroke Order Gradient</option>
            <option value="confidence">Confidence Heatmap</option>
          </select>

          {/* Compare against video / rectified paper */}
          <select
            value={compareMode}
            onChange={(e) => setCompareMode(e.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-slate-200"
          >
            <option value="off">Compare: Off</option>
            {session?.rectified_paper_image_url && (
              <option value="rectified">Overlay Rectified Paper</option>
            )}
            <option value="frame">Overlay Video Frame</option>
          </select>
        </div>
      </div>

      {/* Secondary Toggle Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800/80 bg-[#0f131b] px-3 py-2 text-[11px]">
        <div className="flex flex-wrap items-center gap-3 text-slate-300">
          <label className="flex cursor-pointer items-center gap-1.5">
            <input
              type="checkbox"
              checked={syncToVideo}
              onChange={(e) => setSyncToVideo(e.target.checked)}
              className="accent-amber-400"
            />
            Sync Replay to Video Frame
          </label>
          <label className="flex cursor-pointer items-center gap-1.5">
            <input
              type="checkbox"
              checked={showHover}
              onChange={(e) => setShowHover(e.target.checked)}
              className="accent-sky-400"
            />
            Show Pen-Up Hovers
          </label>
          <label className="flex cursor-pointer items-center gap-1.5">
            <input
              type="checkbox"
              checked={showUncertainBoxes}
              onChange={(e) => setShowUncertainBoxes(e.target.checked)}
              className="accent-amber-400"
            />
            Highlight Uncertain Regions ({uncertainRegions.length})
          </label>
        </div>

        {compareMode !== 'off' && (
          <div className="flex items-center gap-2 text-slate-400">
            <Layers className="h-3.5 w-3.5 text-sky-400" />
            <span>Overlay</span>
            <input
              type="range"
              min="0.1"
              max="0.85"
              step="0.05"
              value={compareOpacity}
              onChange={(e) => setCompareOpacity(parseFloat(e.target.value))}
              className="w-20 accent-sky-400"
            />
          </div>
        )}
      </div>

      {/* Digital-Paper Vector Canvas */}
      <div
        className={`relative w-full overflow-hidden rounded-xl border border-amber-900/20 shadow-inner ${paperClass}`}
        style={{ aspectRatio: `${cw} / ${ch}` }}
      >
        {/* Optional Comparison Image Behind Vector Handwriting */}
        {compareMode === 'rectified' && session?.rectified_paper_image_url && (
          <img
            src={session.rectified_paper_image_url}
            alt="Rectified paper comparison"
            className="pointer-events-none absolute inset-0 h-full w-full object-fill"
            style={{ opacity: compareOpacity }}
          />
        )}
        {compareMode === 'frame' && tracking[currentFrameIdx] && (
          <img
            src={getFrameUrl(session.session_id, tracking[currentFrameIdx].frame_index)}
            alt="Video frame comparison"
            className="pointer-events-none absolute inset-0 h-full w-full object-contain"
            style={{ opacity: compareOpacity }}
          />
        )}

        {/* Vector SVG Strokes */}
        <svg
          viewBox={`0 0 ${cw} ${ch}`}
          className="relative z-10 h-full w-full select-none"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedId(null);
          }}
        >
          {/* Left Notebook Margin Line for ruled style */}
          {paperStyle === 'ruled' && (
            <line
              x1={88}
              y1={24}
              x2={88}
              y2={ch - 24}
              stroke="rgba(225, 29, 72, 0.22)"
              strokeWidth="1.5"
            />
          )}

          {/* Uncertain Regions */}
          {showUncertainBoxes &&
            uncertainRegions.map((r) => {
              const x = r.bbox[0] * cw;
              const y = r.bbox[1] * ch;
              const rw = Math.max(12, (r.bbox[2] - r.bbox[0]) * cw);
              const rh = Math.max(12, (r.bbox[3] - r.bbox[1]) * ch);
              return (
                <g key={r.id}>
                  <rect
                    x={x}
                    y={y}
                    width={rw}
                    height={rh}
                    rx={8}
                    fill="#f59e0b"
                    fillOpacity="0.11"
                    stroke="#d97706"
                    strokeWidth="1.6"
                    strokeDasharray="7 5"
                  >
                    <title>{r.reason}</title>
                  </rect>
                </g>
              );
            })}

          {/* Reconstructed Vector Strokes (clickable for refinement!) */}
          {visibleStrokes.map((s, idx) => {
            const color = strokeColor(s, idx, visibleStrokes.length);
            const isSelected = s.id === selectedId;
            const isHover = s.state === 'hover';
            const isUncertain = s.state === 'uncertain';
            return (
              <g
                key={s.id}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedId(s.id);
                  // Jump video player to the start of this stroke!
                  const matchIdx = tracking.findIndex((p) => p.frame_index >= s.start_frame);
                  if (matchIdx >= 0) onSelectFrame(matchIdx);
                }}
                className="cursor-pointer"
              >
                {/* Invisible wider hit target for effortless clicking */}
                <path
                  d={s.svg_path}
                  fill="none"
                  stroke="transparent"
                  strokeWidth={18}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {/* Visible ink stroke */}
                <path
                  d={s.svg_path}
                  fill="none"
                  stroke={color}
                  strokeWidth={isSelected ? 5.2 : isHover ? 1.8 : isUncertain ? 3.0 : 3.6}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray={isHover ? '4 5' : isUncertain ? '8 5' : undefined}
                  opacity={isHover ? 0.55 : 0.96}
                />
                {/* Stroke order start badge when in order mode */}
                {colorMode === 'order' && !isHover && s.points?.[0] && (
                  <g>
                    <circle
                      cx={s.points[0].x * cw}
                      cy={s.points[0].y * ch}
                      r="7"
                      fill={color}
                      stroke="#ffffff"
                      strokeWidth="1.5"
                    />
                    <text
                      x={s.points[0].x * cw}
                      y={s.points[0].y * ch + 3}
                      textAnchor="middle"
                      fill="#ffffff"
                      fontSize="8.5"
                      fontWeight="700"
                    >
                      {s.order}
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {/* Live Pen Position Dot Synced with Video */}
          {tracking[currentFrameIdx]?.paper_x != null && (
            <circle
              cx={tracking[currentFrameIdx].paper_x * cw}
              cy={tracking[currentFrameIdx].paper_y * ch}
              r="7"
              fill={
                tracking[currentFrameIdx].state === 'pen_down'
                  ? '#10b981'
                  : tracking[currentFrameIdx].state === 'uncertain'
                  ? '#f59e0b'
                  : '#64748b'
              }
              stroke="#ffffff"
              strokeWidth="2.2"
            />
          )}
        </svg>

        {/* Empty State */}
        {visibleStrokes.length === 0 && (
          <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center p-6 text-center text-slate-600">
            <AlertTriangle className="mb-2 h-6 w-6 text-amber-600" />
            <p className="text-sm font-medium">
              {syncToVideo
                ? 'Advance the video playhead to see strokes drawn in order.'
                : 'No active strokes visible. Try toggling "Show Pen-Up Hovers" or recalibrating corners.'}
            </p>
          </div>
        )}
      </div>

      {/* Stroke Refinement Inspector Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800/90 bg-[#0f131b] px-3.5 py-2.5 text-xs">
        {selectedStroke ? (
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono font-semibold text-amber-300">
              {selectedStroke.id}
            </span>
            <span className="text-slate-400">
              Frames {selectedStroke.start_frame}–{selectedStroke.end_frame} • Conf{' '}
              {Math.round(selectedStroke.mean_confidence * 100)}% •{' '}
              {selectedStroke.ink_verified ? 'Ink Verified' : 'Kinematic'}
            </span>
            <button
              type="button"
              onClick={() => cycleStrokeState(selectedStroke.id)}
              className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800 px-2 py-1 text-[11px] text-slate-200 hover:border-amber-400/50"
            >
              <ArrowRightLeft className="h-3 w-3 text-amber-400" />
              State: <strong className="uppercase">{selectedStroke.state}</strong>
            </button>
            <button
              type="button"
              onClick={() => toggleStrokeDeleted(selectedStroke.id)}
              className="inline-flex items-center gap-1 rounded-md border border-rose-500/40 bg-rose-500/10 px-2 py-1 text-[11px] text-rose-200 hover:bg-rose-500/20"
            >
              <Trash2 className="h-3 w-3" /> Delete Stroke
            </button>
          </div>
        ) : (
          <span className="text-slate-400">
            Click any vector stroke on the paper canvas to inspect its frame span, toggle ink/hover
            state, or delete false artifacts.
          </span>
        )}

        {dirty && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={resetEdits}
              className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] text-slate-300 hover:text-white"
            >
              <RotateCcw className="h-3 w-3" /> Undo All
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={commitEdits}
              className="inline-flex items-center gap-1 rounded-md bg-emerald-500 px-3 py-1 text-[11px] font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
            >
              <Save className="h-3 w-3" /> Save Stroke Refinements
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
