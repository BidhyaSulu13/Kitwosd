import React, { useEffect, useState } from 'react';
import {
  FileText,
  Sparkles,
  ShieldCheck,
  Calculator,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  Edit3,
  HelpCircle,
  Info,
} from 'lucide-react';

export default function TextAndAnswerView({
  session,
  activeSection = 'both', // 'both' | 'text' | 'answer'
  onSaveText,
  onReinterpret,
  busy,
}) {
  const interp = session?.interpretation;
  const direct = interp?.direct_video_evidence;
  const ai = interp?.ai_contextual_inference;
  const answer = interp?.independent_answer;

  const initialText =
    interp?.user_edited_text != null ? interp.user_edited_text : ai?.transcription || '';

  const [draftText, setDraftText] = useState(initialText);
  const [textDirty, setTextDirty] = useState(false);

  useEffect(() => {
    setDraftText(initialText);
    setTextDirty(false);
  }, [session?.session_id, initialText]);

  if (!interp) return null;

  return (
    <div className="space-y-4">
      {/* SECTION D: EXTRACTED TEXT */}
      {(activeSection === 'both' || activeSection === 'text') && (
        <div className="rounded-2xl border border-slate-800 bg-[#131720] p-5 shadow-xl">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-amber-400" />
              <h2 className="text-sm font-semibold text-slate-100">D. Extracted Text</h2>
              <span className="rounded-md bg-slate-800 px-2 py-0.5 font-mono text-[11px] text-slate-300">
                {ai.provider}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => onReinterpret(draftText.trim() || null)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-amber-400/50 hover:text-amber-200 disabled:opacity-40"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${busy ? 'animate-spin' : ''}`} />
                Re-run AI Analysis
              </button>
              <button
                type="button"
                disabled={busy || (!textDirty && !draftText.trim())}
                onClick={() => {
                  onSaveText(draftText, true);
                  setTextDirty(false);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-amber-300 disabled:opacity-40"
              >
                <Calculator className="h-3.5 w-3.5" />
                Save &amp; Solve Math (SymPy)
              </button>
            </div>
          </div>

          {/* Gemini Key Notice if running in Local CV-Only Mode */}
          {!ai.configured && (
            <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-100">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <div>
                <strong className="font-semibold">Local CV + SymPy Mode:</strong>{' '}
                Set <code className="rounded bg-slate-900 px-1.5 py-0.5 font-mono text-[11px]">GEMINI_API_KEY</code> inside{' '}
                <code className="rounded bg-slate-900 px-1.5 py-0.5 font-mono text-[11px]">backend/.env</code> and restart
                the backend to enable automatic Gemini multimodal handwriting transcription. Meanwhile,
                you can inspect the reconstructed strokes above and type or edit text below to run
                independent SymPy symbolic math verification immediately.
              </div>
            </div>
          )}

          {/* Uncertainty-Highlighted Token View */}
          {ai.tokens?.length > 0 && (
            <div className="mb-4 rounded-xl border border-slate-800 bg-[#0f131b] p-3.5">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                <span>Token-Level Epistemic Highlighting (hover tokens for reasoning)</span>
                <div className="flex items-center gap-3">
                  <span className="flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-emerald-400" /> Directly Readable
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-amber-400" /> Uncertain / AI-Inferred
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {ai.tokens.map((tk, i) => (
                  <span
                    key={i}
                    title={`${tk.source} • Confidence ${Math.round(tk.confidence * 100)}%${
                      tk.reason ? ` — ${tk.reason}` : ''
                    }`}
                    className={`rounded-md border px-2 py-0.5 font-mono text-xs ${
                      tk.uncertain || tk.source === 'contextual_inference'
                        ? 'border-amber-400/50 bg-amber-500/15 text-amber-200 underline decoration-amber-400/70 decoration-wavy underline-offset-2'
                        : 'border-emerald-500/35 bg-emerald-500/10 text-emerald-100'
                    }`}
                  >
                    {tk.text}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Editable Transcription Area */}
          <div className="space-y-1.5">
            <label className="flex items-center justify-between text-xs font-medium text-slate-400">
              <span className="flex items-center gap-1.5">
                <Edit3 className="h-3.5 w-3.5 text-slate-400" />
                Manual Editable Transcription (supports math expressions like{' '}
                <code className="font-mono text-slate-300">2x + 5 = 17</code> or{' '}
                <code className="font-mono text-slate-300">x^2 - 5x + 6 = 0</code>)
              </span>
              {interp.user_edited_text != null && (
                <span className="rounded bg-sky-500/15 px-2 py-0.5 text-[10px] font-semibold text-sky-300">
                  MANUALLY EDITED
                </span>
              )}
            </label>
            <textarea
              rows={3}
              value={draftText}
              onChange={(e) => {
                setDraftText(e.target.value);
                setTextDirty(true);
              }}
              placeholder="Transcribed text appears here. You can edit uncertain words or type a reconstructed equation to independently solve it with SymPy..."
              className="w-full rounded-xl border border-slate-700/80 bg-[#0d1118] px-3.5 py-2.5 font-mono text-sm text-slate-100 placeholder-slate-500 outline-none focus:border-amber-400/70"
            />
          </div>
        </div>
      )}

      {/* SECTION E: AI ANSWER — STRICT 3-PILLAR EPISTEMIC SEPARATION */}
      {(activeSection === 'both' || activeSection === 'answer') && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 px-1">
            <Sparkles className="h-4 w-4 text-sky-400" />
            <h2 className="text-sm font-semibold text-slate-100">
              E. Epistemic Analysis &amp; Independently Calculated Answer
            </h2>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            {/* OUTPUT 1: DIRECT VIDEO EVIDENCE */}
            <div className="flex flex-col rounded-2xl border border-emerald-500/30 bg-[#12191e] p-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-300">
                  <ShieldCheck className="h-4 w-4 text-emerald-400" />
                  1. Direct Video Evidence
                </span>
                <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-300">
                  CV VERIFIED
                </span>
              </div>

              <div className="mb-3 grid grid-cols-2 gap-2 text-[11px]">
                <div className="rounded-lg bg-slate-950/60 px-2.5 py-1.5">
                  <span className="text-slate-500">Paper Visible</span>
                  <div className={`font-semibold ${direct.paper_visible ? 'text-emerald-300' : 'text-amber-300'}`}>
                    {direct.paper_visible ? 'Yes' : 'No (Occluded)'}
                  </div>
                </div>
                <div className="rounded-lg bg-slate-950/60 px-2.5 py-1.5">
                  <span className="text-slate-500">Direct Paper Ink</span>
                  <div
                    className={`font-semibold ${
                      direct.ink_directly_observed_on_paper ? 'text-emerald-300' : 'text-amber-300'
                    }`}
                  >
                    {direct.ink_directly_observed_on_paper ? 'Observed' : 'Not Observed'}
                  </div>
                </div>
                <div className="rounded-lg bg-slate-950/60 px-2.5 py-1.5">
                  <span className="text-slate-500">Tracked Frames</span>
                  <div className="font-mono font-semibold text-slate-200">
                    {Math.round(direct.tracked_frame_ratio * 100)}% ({Math.round(direct.mean_tracking_confidence * 100)}% conf)
                  </div>
                </div>
                <div className="rounded-lg bg-slate-950/60 px-2.5 py-1.5">
                  <span className="text-slate-500">Strokes / Lines</span>
                  <div className="font-mono font-semibold text-slate-200">
                    {direct.ink_stroke_count} ink / {direct.uncertain_stroke_count} unc
                  </div>
                </div>
              </div>

              <ul className="space-y-1.5 text-xs leading-relaxed text-slate-300">
                {direct.directly_supported_observations.map((obs, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    <span>{obs}</span>
                  </li>
                ))}
              </ul>

              {direct.limitations.length > 0 && (
                <div className="mt-3 space-y-1.5 border-t border-slate-800/80 pt-3">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                    Observed Limitations
                  </div>
                  {direct.limitations.map((lim, i) => (
                    <div key={i} className="flex items-start gap-1.5 text-[11px] text-amber-200/90">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                      <span>{lim}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* OUTPUT 2: AI CONTEXTUAL INFERENCE */}
            <div className="flex flex-col rounded-2xl border border-amber-500/30 bg-[#17161e] p-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-300">
                  <Sparkles className="h-4 w-4 text-amber-400" />
                  2. AI Contextual Inference
                </span>
                <span className="rounded-md bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-200">
                  {Math.round(ai.overall_confidence * 100)}% CONF
                </span>
              </div>

              <div className="mb-3 flex flex-wrap items-center gap-2 text-[11px]">
                <span className="rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono text-slate-300">
                  Type: {ai.content_type.replace(/_/g, ' ')}
                </span>
              </div>

              <div className="space-y-3 text-xs leading-relaxed text-slate-300">
                <div>
                  <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Intended Meaning
                  </div>
                  <p className="text-slate-200">
                    {ai.intended_meaning || 'No contextual interpretation available.'}
                  </p>
                </div>

                {ai.detected_expressions?.length > 0 && (
                  <div>
                    <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Detected Expressions
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {ai.detected_expressions.map((ex, i) => (
                        <code
                          key={i}
                          className="rounded-md border border-amber-500/30 bg-slate-900 px-2 py-0.5 font-mono text-amber-200"
                        >
                          {ex}
                        </code>
                      ))}
                    </div>
                  </div>
                )}

                {ai.inferred_fill_ins?.length > 0 && (
                  <div className="rounded-lg border border-amber-500/25 bg-amber-500/8 p-2.5">
                    <div className="mb-1 text-[11px] font-semibold text-amber-300">
                      Contextually Guessed / Ambiguous Fill-ins
                    </div>
                    <ul className="list-disc space-y-1 pl-4 text-[11px] text-amber-100/90">
                      {ai.inferred_fill_ins.map((f, i) => (
                        <li key={i}>{f}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {ai.caveat && (
                  <p className="border-t border-slate-800/80 pt-2.5 text-[11px] italic text-slate-400">
                    {ai.caveat}
                  </p>
                )}
              </div>
            </div>

            {/* OUTPUT 3: INDEPENDENTLY CALCULATED ANSWER */}
            <div className="flex flex-col rounded-2xl border border-sky-500/30 bg-[#121722] p-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-sky-300">
                  <Calculator className="h-4 w-4 text-sky-400" />
                  3. Independent Answer
                </span>
                {answer.sympy_verified ? (
                  <span className="rounded-md bg-emerald-500/20 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-300">
                    SYMPY VERIFIED
                  </span>
                ) : (
                  <span className="rounded-md bg-sky-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-sky-200">
                    {answer.question_detected ? 'AI REASONED' : 'STANDBY'}
                  </span>
                )}
              </div>

              {answer.question_detected ? (
                <div className="space-y-3 text-xs">
                  <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                      Identified Question / Problem
                    </div>
                    <div className="mt-1 font-mono text-sm font-medium text-slate-100">
                      {answer.identified_question}
                    </div>
                  </div>

                  <div className="rounded-xl border border-sky-400/35 bg-sky-500/12 p-3.5">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-sky-300">
                      Calculated Answer
                    </div>
                    <div className="mt-1 font-mono text-lg font-bold text-white">
                      {answer.answer}
                    </div>
                    {answer.sympy_details && (
                      <div className="mt-1 text-[11px] text-emerald-300">{answer.sympy_details}</div>
                    )}
                  </div>

                  {answer.reasoning_steps?.length > 0 && (
                    <div className="space-y-2">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        Step-by-Step Reasoning
                      </div>
                      {answer.reasoning_steps.map((st) => (
                        <div
                          key={st.step_number}
                          className="rounded-lg border border-slate-800/90 bg-slate-900/70 px-3 py-2"
                        >
                          <div className="text-[11px] text-slate-300">
                            <span className="mr-1.5 font-mono font-semibold text-sky-400">
                              {st.step_number}.
                            </span>
                            {st.description}
                          </div>
                          {st.expression && (
                            <div className="mt-1 font-mono text-xs text-amber-200">
                              {st.expression}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 p-5 text-center text-xs text-slate-400">
                  <HelpCircle className="mb-2 h-6 w-6 text-slate-500" />
                  <p>No solvable question or mathematical expression detected yet.</p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Enter or refine an equation in Section D (e.g.{' '}
                    <code className="font-mono text-slate-300">2x + 5 = 17</code>) and click{' '}
                    <strong>Save &amp; Solve Math</strong>.
                  </p>
                </div>
              )}

              {answer.epistemic_note && (
                <div className="mt-3 border-t border-slate-800/80 pt-2.5 text-[11px] text-slate-400">
                  <strong className="text-slate-300">Epistemic Separation:</strong>{' '}
                  {answer.epistemic_note}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
