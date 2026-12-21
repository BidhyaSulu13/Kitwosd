import React, { useCallback, useEffect, useState } from 'react';
import {
  Crosshair,
  Upload,
  LayoutGrid,
  Film,
  PenTool,
  FileText,
  Sparkles,
  Loader2,
  AlertCircle,
  Scan,
  EyeOff,
} from 'lucide-react';
import {
  getHealth,
  getSession,
  listSamples,
  patchStrokes,
  patchText,
  patchTrackingPoint,
  reinterpretSession,
  startSampleSession,
  updateBarrelSettings,
  updatePaperCorners,
  uploadVideo,
} from './api';
import UploadStage from './components/UploadStage';
import ExportBar from './components/ExportBar';
import VideoAndTrackingView from './components/VideoAndTrackingView';
import HandwritingCanvasView from './components/HandwritingCanvasView';
import TextAndAnswerView from './components/TextAndAnswerView';

const WORKSPACE_TABS = [
  { id: 'studio', label: 'Full Studio', icon: LayoutGrid },
  { id: 'video', label: 'A. Original Video', icon: Film },
  { id: 'tracking', label: 'B. Pen Tracking', icon: Crosshair },
  { id: 'handwriting', label: 'C. Reconstructed Handwriting', icon: PenTool },
  { id: 'text', label: 'D. Extracted Text', icon: FileText },
  { id: 'answer', label: 'E. AI Answer', icon: Sparkles },
];

export default function App() {
  const [health, setHealth] = useState(null);
  const [samples, setSamples] = useState([]);
  const [session, setSession] = useState(null);
  const [activeTab, setActiveTab] = useState('studio');
  const [currentFrameIdx, setCurrentFrameIdx] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    getHealth().then(setHealth).catch(() => {});
    listSamples()
      .then((res) => setSamples(res.samples || []))
      .catch(() => {});
  }, []);

  // Poll session while processing
  useEffect(() => {
    if (!session || session.status !== 'processing') return;
    let alive = true;
    const poll = setInterval(async () => {
      try {
        const latest = await getSession(session.session_id);
        if (!alive) return;
        setSession(latest);
        if (latest.status === 'error') {
          setError(latest.error || 'Processing failed.');
        }
      } catch (err) {
        if (!alive) return;
        setError(err.message);
      }
    }, 650);
    return () => {
      alive = false;
      clearInterval(poll);
    };
  }, [session?.session_id, session?.status]);

  const handleUploadFile = async (file) => {
    setError(null);
    setCurrentFrameIdx(0);
    try {
      const { session_id } = await uploadVideo(file);
      const initial = await getSession(session_id);
      setSession(initial);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleRunSample = async (sampleName) => {
    setError(null);
    setCurrentFrameIdx(0);
    try {
      const { session_id } = await startSampleSession(sampleName);
      const initial = await getSession(session_id);
      setSession(initial);
    } catch (err) {
      setError(err.message);
    }
  };

  const runAction = useCallback(async (fn) => {
    setBusy(true);
    setError(null);
    try {
      const updated = await fn();
      setSession(updated);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }, []);

  const isReady = session && session.status === 'ready';
  const isProcessing = session && session.status === 'processing';

  return (
    <div className="min-h-screen bg-[#0e1116] text-slate-100">
      {/* Top Studio Header */}
      <header className="sticky top-0 z-30 border-b border-slate-800/90 bg-[#0e1116]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950 shadow-lg shadow-amber-500/20">
              <Crosshair className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-serif text-lg font-semibold tracking-tight text-white">
                  ScriptTrace
                </span>
                <span className="rounded-md border border-slate-700 bg-slate-800/80 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
                  CV + AI
                </span>
              </div>
              {isReady && session.metadata && (
                <div className="text-[11px] text-slate-400">
                  {session.metadata.filename} • {session.metadata.width}×{session.metadata.height} @{' '}
                  {session.metadata.fps}fps
                </div>
              )}
            </div>
          </div>

          {/* Right Header Controls */}
          <div className="flex flex-wrap items-center gap-2.5">
            {isReady && session.calibration && (
              <span
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium ${
                  session.calibration.mode === 'paper_visible'
                    ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-200'
                    : 'border-amber-500/40 bg-amber-500/12 text-amber-200'
                }`}
              >
                {session.calibration.mode === 'paper_visible' ? (
                  <>
                    <Scan className="h-3.5 w-3.5 text-emerald-400" />
                    Paper Homography Mode
                  </>
                ) : (
                  <>
                    <EyeOff className="h-3.5 w-3.5 text-amber-400" />
                    Occluded-Paper / Pen-Shaft Mode
                  </>
                )}
              </span>
            )}

            {isReady && <ExportBar sessionId={session.session_id} />}

            {session && (
              <button
                type="button"
                onClick={() => {
                  setSession(null);
                  setError(null);
                  setCurrentFrameIdx(0);
                  setActiveTab('studio');
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-amber-400/50 hover:text-white"
              >
                <Upload className="h-3.5 w-3.5" />
                New Video
              </button>
            )}
          </div>
        </div>

        {/* Navigation Tabs when session is ready */}
        {isReady && (
          <div className="border-t border-slate-800/70 bg-[#11151d]">
            <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-2 overflow-x-auto px-4 py-2 sm:px-6">
              <div className="flex items-center gap-1">
                {WORKSPACE_TABS.map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setActiveTab(id)}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                      activeTab === id
                        ? 'bg-amber-400 text-slate-950 shadow-sm'
                        : 'text-slate-400 hover:bg-slate-800/80 hover:text-slate-100'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {label}
                  </button>
                ))}
              </div>
              {busy && (
                <span className="inline-flex shrink-0 items-center gap-1.5 text-xs text-amber-300">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Updating pipeline…
                </span>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-[1600px] px-4 py-5 sm:px-6">
        {!isReady ? (
          <UploadStage
            onUploadFile={handleUploadFile}
            onRunSample={handleRunSample}
            samples={samples}
            health={health}
            processingSession={isProcessing ? session : null}
            error={error}
          />
        ) : (
          <div className="space-y-5">
            {error && (
              <div className="flex items-center gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
                <span>{error}</span>
              </div>
            )}

            {/* Studio Split View OR Focused Single-Section Views */}
            {activeTab === 'studio' && (
              <>
                <div className="grid gap-5 xl:grid-cols-2">
                  <VideoAndTrackingView
                    session={session}
                    currentFrameIdx={currentFrameIdx}
                    onSelectFrame={setCurrentFrameIdx}
                    defaultSubMode="tracking"
                    busy={busy}
                    onSaveCorners={(corners) =>
                      runAction(() => updatePaperCorners(session.session_id, corners, true))
                    }
                    onSaveBarrelSettings={(settings) =>
                      runAction(() => updateBarrelSettings(session.session_id, settings))
                    }
                    onPatchPoint={(patch) =>
                      runAction(() => patchTrackingPoint(session.session_id, patch))
                    }
                  />
                  <HandwritingCanvasView
                    session={session}
                    currentFrameIdx={currentFrameIdx}
                    onSelectFrame={setCurrentFrameIdx}
                    busy={busy}
                    onSaveStrokes={(strokes) =>
                      runAction(() => patchStrokes(session.session_id, strokes))
                    }
                  />
                </div>
                <TextAndAnswerView
                  session={session}
                  activeSection="both"
                  busy={busy}
                  onSaveText={(text, recompute) =>
                    runAction(() => patchText(session.session_id, text, recompute))
                  }
                  onReinterpret={(hint) =>
                    runAction(() => reinterpretSession(session.session_id, hint))
                  }
                />
              </>
            )}

            {(activeTab === 'video' || activeTab === 'tracking') && (
              <div className="mx-auto max-w-5xl">
                <VideoAndTrackingView
                  session={session}
                  currentFrameIdx={currentFrameIdx}
                  onSelectFrame={setCurrentFrameIdx}
                  defaultSubMode={activeTab === 'video' ? 'video' : 'tracking'}
                  busy={busy}
                  onSaveCorners={(corners) =>
                    runAction(() => updatePaperCorners(session.session_id, corners, true))
                  }
                  onSaveBarrelSettings={(settings) =>
                    runAction(() => updateBarrelSettings(session.session_id, settings))
                  }
                  onPatchPoint={(patch) =>
                    runAction(() => patchTrackingPoint(session.session_id, patch))
                  }
                />
              </div>
            )}

            {activeTab === 'handwriting' && (
              <div className="mx-auto max-w-5xl">
                <HandwritingCanvasView
                  session={session}
                  currentFrameIdx={currentFrameIdx}
                  onSelectFrame={setCurrentFrameIdx}
                  busy={busy}
                  onSaveStrokes={(strokes) =>
                    runAction(() => patchStrokes(session.session_id, strokes))
                  }
                />
              </div>
            )}

            {(activeTab === 'text' || activeTab === 'answer') && (
              <div className="mx-auto max-w-6xl">
                <TextAndAnswerView
                  session={session}
                  activeSection={activeTab}
                  busy={busy}
                  onSaveText={(text, recompute) =>
                    runAction(() => patchText(session.session_id, text, recompute))
                  }
                  onReinterpret={(hint) =>
                    runAction(() => reinterpretSession(session.session_id, hint))
                  }
                />
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
