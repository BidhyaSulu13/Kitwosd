import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useInView } from 'motion/react';
import { ABOUT_SUMMARIES, MILESTONES, TEAM_MEMBERS } from '../../data/kitwosd';
import { EASE_OUT, prefersReducedMotion, SPRING_SNAPPY, useEmbersReveal } from '../../utils/embers';
import { SectionHeader } from '../Primitives';

const TOTAL = TEAM_MEMBERS.length;
const SLIDE_DURATION = 1400;
const AUTOPLAY_WAIT = 2000;
const SIDE_SCALE = 740 / 1240; // ~0.596774
const SIDE_BLUR_PX = 4.5;

const MEMBER_THEMES = [
  [34, 64, 154], // Aashish — Royal Cobalt #22409A
  [30, 58, 138], // Nita — Deep Indigo #1E3A8A
  [37, 99, 235], // Bibek — Electric Cobalt #2563EB
  [3, 105, 161], // Sachin — Cerulean Blue #0369A1
  [29, 78, 216], // Biplav — Vivid Sapphire #1D4ED8
  [14, 116, 144], // Dev — Cyan Slate #0E7490
];

const GRADIENT_STOPS = [
  { pos: 0, amt: -0.28 },
  { pos: 10, amt: -0.18 },
  { pos: 18, amt: -0.08 },
  { pos: 28, amt: 0.04 },
  { pos: 38, amt: 0.18 },
  { pos: 48, amt: 0.34 },
  { pos: 58, amt: 0.52 },
  { pos: 68, amt: 0.68 },
  { pos: 78, amt: 0.8 },
  { pos: 88, amt: 0.89 },
  { pos: 95, amt: 0.94 },
  { pos: 100, amt: 0.97 },
];

function mod(n, m) {
  return ((n % m) + m) % m;
}

function clamp(v, min, max) {
  return Math.min(max, Math.max(min, v));
}

function bezierAxis(t, p1, p2) {
  const u = 1 - t;
  return 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t;
}

/** Bisect cubic-bezier(0.51, 0, 0, 0.98) along `in1/in2` and return `out1/out2`. */
function solveBezier(value, in1, in2, out1, out2) {
  const v = clamp(value, 0, 1);
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) * 0.5;
    if (bezierAxis(mid, in1, in2) < v) lo = mid;
    else hi = mid;
  }
  return bezierAxis((lo + hi) * 0.5, out1, out2);
}

const easeCurve = (x) => solveBezier(x, 0.51, 0, 0, 0.98);
const inverseEaseCurve = (y) => solveBezier(y, 0, 0.98, 0.51, 0);

function mixRgb(rgbA, rgbB, t) {
  return [
    rgbA[0] + (rgbB[0] - rgbA[0]) * t,
    rgbA[1] + (rgbB[1] - rgbA[1]) * t,
    rgbA[2] + (rgbB[2] - rgbA[2]) * t,
  ];
}

function shadeTintRgb(rgb, amt) {
  if (amt < 0) {
    const f = 1 + amt;
    return `rgb(${Math.round(rgb[0] * f)}, ${Math.round(rgb[1] * f)}, ${Math.round(rgb[2] * f)})`;
  }
  return `rgb(${Math.round(rgb[0] + (255 - rgb[0]) * amt)}, ${Math.round(
    rgb[1] + (255 - rgb[1]) * amt
  )}, ${Math.round(rgb[2] + (255 - rgb[2]) * amt)})`;
}

function buildStageGradient(pos) {
  const baseIdx = Math.floor(pos);
  const frac = pos - baseIdx;
  const c0 = MEMBER_THEMES[mod(baseIdx, TOTAL)];
  const c1 = MEMBER_THEMES[mod(baseIdx + 1, TOTAL)];
  const rgb = mixRgb(c0, c1, frac);
  const stops = GRADIENT_STOPS.map((s) => `${shadeTintRgb(rgb, s.amt)} ${s.pos}%`).join(', ');
  return `linear-gradient(to bottom, ${stops})`;
}

const INITIAL_STAGE_GRADIENT = buildStageGradient(0);
const INITIAL_STAGE_STYLE = { background: INITIAL_STAGE_GRADIENT };
const DOT_GRID_STYLE = {
  backgroundImage:
    'radial-gradient(circle, rgba(255,255,255,0.29) 0px, rgba(255,255,255,0.29) 1.15px, transparent 1.75px)',
  backgroundSize: '42px 38px',
  backgroundPosition: 'calc(50% - 21px) 12px',
  WebkitMaskImage: 'linear-gradient(to bottom, #000 25%, transparent 100%)',
  maskImage: 'linear-gradient(to bottom, #000 25%, transparent 100%)',
};
const FLOOR_SHADOW_STYLE = {
  background:
    'radial-gradient(ellipse at center, rgba(15,23,42,0.32) 0%, rgba(34,64,154,0.14) 55%, transparent 78%)',
  transform: 'translate3d(-50%, 0, 0)',
  willChange: 'transform, opacity',
};
const CARD_BASE_STYLE = {
  left: '50%',
  top: '43%',
  backfaceVisibility: 'hidden',
  willChange: 'transform, filter, opacity',
};
const DRAG_SURFACE_STYLE = { touchAction: 'pan-y' };
const ARROW_BTN_CLASS =
  "group absolute top-[43%] z-[5] grid h-10 w-10 -translate-y-1/2 cursor-pointer place-items-center rounded-full border border-[#CBD5E1] bg-white/95 text-[#22409A] shadow-[0_12px_28px_-10px_rgba(15,23,42,0.3)] backdrop-blur-md transition-all duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] before:absolute before:-inset-1.5 before:content-[''] hover:scale-108 hover:border-[#22409A] hover:bg-[#22409A] hover:text-white hover:shadow-[0_16px_32px_-10px_rgba(34,64,154,0.45)] active:scale-90 active:shadow-[0_4px_12px_-4px_rgba(15,23,42,0.35)] focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-white sm:h-11 sm:w-11";

/** Scroll-triggered cubic ease-out counter respecting reduced motion. */
function AnimatedStat({ target, suffix }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-40px' });
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!inView) return;
    if (prefersReducedMotion()) {
      const id = requestAnimationFrame(() => setValue(target));
      return () => cancelAnimationFrame(id);
    }

    let rafId = null;
    const duration = 950;
    const start = performance.now();

    const step = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(target * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [inView, target]);

  return (
    <span ref={ref} className="tabular-nums">
      {value}
      {suffix}
    </span>
  );
}

/**
 * Official Kitwosd Team section (03) featuring a single-progress continuous
 * portrait carousel inspired by the HalvenMotos hero:
 * - Huge background word behind the sharp centre card
 * - Blurred, scaled & elevated side cards peeking from the left/right edges
 * - Smooth 1400ms cubic-bezier(0.51, 0, 0, 0.98) transitions, 2000ms autoplay,
 *   queued arrow clicks, and 1:1 pointer drag with seamless velocity release
 * - Live interpolated room gradient & dot grid synced to `pos`
 */
export default function Team() {
  const sectionRef = useEmbersReveal();
  const stageRef = useRef(null);
  const floorShadowRef = useRef(null);
  const cardRefs = useRef([]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [announcement, setAnnouncement] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [isAutoplayWaiting, setIsAutoplayWaiting] = useState(false);

  const engineRef = useRef({
    pos: 0,
    moving: false,
    from: 0,
    to: 0,
    startTime: 0,
    queuedDir: 0,
    rafId: null,
    autoplayTimer: null,
    focusPaused: false,
    dragging: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    dragActive: false,
    dragStartPos: 0,
    interruptedTo: null,
    trail: [],
    lastReportedIdx: 0,
    stepPx: 380,
    cardW: 340,
  });

  /** Measure stage geometry once on mount/resize so animation frames stay layout-free. */
  const measureStage = useCallback(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const w = stage.clientWidth || 1000;
    const cardW = clamp(w * 0.34, 240, 380);
    const stepPx = Math.max(cardW * 0.96, w * 0.33);
    engineRef.current.cardW = cardW;
    engineRef.current.stepPx = stepPx;

    for (let i = 0; i < TOTAL; i++) {
      const el = cardRefs.current[i];
      if (el) el.style.width = `${cardW}px`;
    }
  }, []);

  /** Render background gradient + every visible card from the single `pos` value (compositor-only). */
  const renderFrame = useCallback(() => {
    const eng = engineRef.current;
    const stage = stageRef.current;
    if (!stage) return;

    stage.style.background = buildStageGradient(eng.pos);

    const w = stage.clientWidth || 1000;
    const { cardW, stepPx } = eng;
    const nearest = Math.round(eng.pos);
    const currentIdx = mod(nearest, TOTAL);
    const settleFrac = Math.abs(eng.pos - nearest);

    if (floorShadowRef.current) {
      const shadowScale = 1 - settleFrac * 0.28;
      const shadowOpacity = 1 - settleFrac * 0.45;
      floorShadowRef.current.style.transform = `translate3d(-50%, 0, 0) scaleX(${shadowScale.toFixed(
        3
      )})`;
      floorShadowRef.current.style.opacity = shadowOpacity.toFixed(3);
    }

    if (currentIdx !== eng.lastReportedIdx) {
      eng.lastReportedIdx = currentIdx;
      setActiveIndex(currentIdx);
    }

    // Map each of the 6 unique DOM cards to its closest wrapped slot around `pos`
    for (let slideIdx = 0; slideIdx < TOTAL; slideIdx++) {
      const el = cardRefs.current[slideIdx];
      if (!el) continue;

      let offset = slideIdx - mod(eng.pos, TOTAL);
      if (offset > TOTAL / 2) offset -= TOTAL;
      if (offset < -TOTAL / 2) offset += TOTAL;

      const absOffset = Math.abs(offset);
      const t = Math.min(1, absOffset);
      const scale = 1 + (SIDE_SCALE - 1) * t;
      const x = offset * stepPx;
      const y = -t * 28;
      const blur = SIDE_BLUR_PX * t;
      const opacity = clamp(1 - Math.max(0, absOffset - 1.15) * 0.72, 0, 1);
      const zIndex = Math.round(50 - absOffset * 10);
      const offScreen = Math.abs(x) > w * 0.62 + cardW * 0.5;

      el.style.transform = `translate3d(calc(-50% + ${x.toFixed(2)}px), calc(-50% + ${y.toFixed(
        2
      )}px), 0) scale(${scale.toFixed(4)})`;
      el.style.filter = blur <= 0.06 ? 'none' : `blur(${blur.toFixed(2)}px)`;
      el.style.opacity = offScreen ? '0' : opacity.toFixed(3);
      el.style.zIndex = String(zIndex);
    }
  }, []);

  const clearAutoplay = useCallback(() => {
    const eng = engineRef.current;
    if (eng.autoplayTimer) {
      clearTimeout(eng.autoplayTimer);
      eng.autoplayTimer = null;
    }
    setIsAutoplayWaiting(false);
  }, []);

  const stopRaf = useCallback(() => {
    const eng = engineRef.current;
    if (eng.rafId !== null) {
      cancelAnimationFrame(eng.rafId);
      eng.rafId = null;
    }
  }, []);

  const startMoveRef = useRef(null);

  const scheduleAutoplay = useCallback(() => {
    const eng = engineRef.current;
    clearAutoplay();
    if (
      eng.moving ||
      eng.dragging ||
      eng.focusPaused ||
      document.hidden ||
      prefersReducedMotion()
    ) {
      setIsAutoplayWaiting(false);
      return;
    }
    setIsAutoplayWaiting(true);
    eng.autoplayTimer = setTimeout(() => {
      if (!eng.moving && !eng.dragging && !eng.focusPaused && !document.hidden) {
        const base = Math.round(eng.pos);
        startMoveRef.current?.(base, base + 1, performance.now(), false);
      }
    }, AUTOPLAY_WAIT);
  }, [clearAutoplay]);

  const startMove = useCallback(
    (from, to, customStartTime = performance.now(), announce = false) => {
      const eng = engineRef.current;
      clearAutoplay();
      stopRaf();

      if (prefersReducedMotion()) {
        eng.pos = to;
        eng.moving = false;
        eng.queuedDir = 0;
        renderFrame();
        if (announce) {
          const m = TEAM_MEMBERS[mod(Math.round(to), TOTAL)];
          setAnnouncement(`${m.name}, ${m.role}`);
        }
        return;
      }

      eng.from = from;
      eng.to = to;
      eng.startTime = customStartTime;
      eng.moving = true;

      if (announce) {
        const m = TEAM_MEMBERS[mod(Math.round(to), TOTAL)];
        setAnnouncement(`${m.name}, ${m.role}`);
      }

      const tick = (now) => {
        const x = clamp((now - eng.startTime) / SLIDE_DURATION, 0, 1);
        eng.pos = eng.from + (eng.to - eng.from) * easeCurve(x);
        renderFrame();

        if (x < 1) {
          eng.rafId = requestAnimationFrame(tick);
          return;
        }

        eng.pos = eng.to;
        eng.moving = false;
        eng.rafId = null;
        renderFrame();

        if (eng.queuedDir !== 0) {
          const dir = eng.queuedDir;
          eng.queuedDir = 0;
          const nextBase = Math.round(eng.pos);
          startMoveRef.current?.(nextBase, nextBase + dir, performance.now(), true);
        } else {
          scheduleAutoplay();
        }
      };

      eng.rafId = requestAnimationFrame(tick);
    },
    [clearAutoplay, renderFrame, scheduleAutoplay, stopRaf]
  );

  useEffect(() => {
    startMoveRef.current = startMove;
  }, [startMove]);

  const stepBy = useCallback(
    (dir) => {
      const eng = engineRef.current;
      if (eng.dragging) return;
      if (eng.moving) {
        eng.queuedDir = dir;
        return;
      }
      const base = Math.round(eng.pos);
      startMove(base, base + dir, performance.now(), true);
    },
    [startMove]
  );

  const jumpToSlide = useCallback(
    (targetIdx) => {
      const eng = engineRef.current;
      if (eng.dragging) return;
      const base = eng.moving ? eng.to : Math.round(eng.pos);
      let delta = targetIdx - mod(base, TOTAL);
      if (delta > TOTAL / 2) delta -= TOTAL;
      if (delta < -TOTAL / 2) delta += TOTAL;
      if (delta === 0) return;

      if (eng.moving) {
        eng.queuedDir = Math.sign(delta);
        return;
      }
      startMove(base, base + delta, performance.now(), true);
    },
    [startMove]
  );

  // Lifecycle: ResizeObserver, initial render, autoplay, visibility & reduced-motion listeners
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    measureStage();
    renderFrame();
    scheduleAutoplay();

    const ro = new ResizeObserver(() => {
      measureStage();
      renderFrame();
    });
    ro.observe(stage);

    const onVisibilityChange = () => {
      if (document.hidden) clearAutoplay();
      else scheduleAutoplay();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onMotionChange = () => {
      if (mq.matches) clearAutoplay();
      else scheduleAutoplay();
    };
    mq.addEventListener?.('change', onMotionChange);

    return () => {
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      mq.removeEventListener?.('change', onMotionChange);
      clearAutoplay();
      stopRaf();
    };
  }, [clearAutoplay, measureStage, renderFrame, scheduleAutoplay, stopRaf]);

  // Drag & swipe handlers (1:1 follow + 90ms velocity trail + inverse-ease continuation)
  const onPointerDown = (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const eng = engineRef.current;
    if (eng.dragging) return;

    eng.interruptedTo = eng.moving ? eng.to : null;
    eng.moving = false;
    eng.queuedDir = 0;
    stopRaf();
    clearAutoplay();

    eng.dragging = true;
    eng.dragActive = false;
    eng.pointerId = e.pointerId;
    eng.startX = e.clientX;
    eng.startY = e.clientY;
    eng.dragStartPos = eng.pos;
    eng.trail = [{ x: e.clientX, t: performance.now() }];

    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const onPointerMove = (e) => {
    const eng = engineRef.current;
    if (!eng.dragging || e.pointerId !== eng.pointerId) return;

    const dx = e.clientX - eng.startX;
    const dy = e.clientY - eng.startY;

    if (!eng.dragActive) {
      if (Math.abs(dx) < 5 && Math.abs(dy) < 5) return;
      if (Math.abs(dy) > Math.abs(dx)) {
        eng.dragging = false;
        eng.pointerId = null;
        scheduleAutoplay();
        return;
      }
      eng.dragActive = true;
      setIsDragging(true);
    }

    const now = performance.now();
    eng.trail.push({ x: e.clientX, t: now });
    eng.trail = eng.trail.filter((pt) => now - pt.t <= 90);

    eng.pos = eng.dragStartPos - dx / eng.stepPx;
    renderFrame();
  };

  const finishDrag = (e, cancelled = false) => {
    const eng = engineRef.current;
    if (!eng.dragging || e.pointerId !== eng.pointerId) return;

    const wasActive = eng.dragActive;
    eng.dragging = false;
    eng.dragActive = false;
    eng.pointerId = null;
    setIsDragging(false);

    if (!wasActive) {
      if (eng.interruptedTo !== null && Math.abs(eng.interruptedTo - eng.pos) > 0.01) {
        const target = eng.interruptedTo;
        const remaining = clamp(Math.abs(target - eng.pos), 0, 1);
        const dir = Math.sign(target - eng.pos) || 1;
        const virtualStart = performance.now() - inverseEaseCurve(1 - remaining) * SLIDE_DURATION;
        startMove(target - dir, target, virtualStart, false);
      } else {
        scheduleAutoplay();
      }
      return;
    }

    const now = performance.now();
    const recent = eng.trail.filter((pt) => now - pt.t <= 90);
    let speed = 0;
    if (recent.length >= 2) {
      const first = recent[0];
      const last = recent[recent.length - 1];
      const dt = last.t - first.t;
      if (dt > 0) speed = (last.x - first.x) / dt;
    }

    let target = Math.round(eng.pos);
    if (!cancelled && Math.abs(speed) > 0.45) {
      target = speed < 0 ? Math.ceil(eng.pos) : Math.floor(eng.pos);
    }

    if (prefersReducedMotion()) {
      eng.pos = target;
      renderFrame();
      const m = TEAM_MEMBERS[mod(target, TOTAL)];
      setAnnouncement(`${m.name}, ${m.role}`);
      return;
    }

    const diff = target - eng.pos;
    if (Math.abs(diff) < 0.004) {
      eng.pos = target;
      renderFrame();
      scheduleAutoplay();
      return;
    }

    const remaining = clamp(Math.abs(diff), 0, 1);
    const dir = Math.sign(diff);
    const virtualStart = now - inverseEaseCurve(1 - remaining) * SLIDE_DURATION;
    startMove(target - dir, target, virtualStart, true);
  };

  const handleFocusIn = (e) => {
    if (e.target.matches?.(':focus-visible')) {
      engineRef.current.focusPaused = true;
      clearAutoplay();
    }
  };

  const handleFocusOut = () => {
    setTimeout(() => {
      const stage = stageRef.current;
      const activeEl = document.activeElement;
      const hasVisibleFocus =
        stage && activeEl && stage.contains(activeEl) && activeEl.matches?.(':focus-visible');
      engineRef.current.focusPaused = Boolean(hasVisibleFocus);
      if (!hasVisibleFocus) scheduleAutoplay();
    }, 0);
  };

  const activeMember = TEAM_MEMBERS[activeIndex] || TEAM_MEMBERS[0];

  return (
    <section
      id="about"
      ref={sectionRef}
      aria-labelledby="team-heading"
      className="kw-embers-section relative overflow-hidden border-b border-[#E2E8F0] bg-white py-16 sm:py-22 lg:py-28"
    >
      <div className="mx-auto max-w-[1340px] px-4 sm:px-6 lg:px-10">
        <SectionHeader
          index="03"
          eyebrow="Meet the team"
          headingId="team-heading"
          title="The people behind"
          accent="Kitwosd."
          description={ABOUT_SUMMARIES.company}
        />

        {/* Single-Progress Immersive Carousel Stage */}
        <div
          ref={stageRef}
          role="region"
          aria-roledescription="carousel"
          aria-label="Kitwosd team members"
          onFocusCapture={handleFocusIn}
          onBlurCapture={handleFocusOut}
          className="relative isolate mt-10 h-[560px] w-full overflow-hidden rounded-3xl border border-[#CBD5E1]/90 shadow-[0_34px_80px_-28px_rgba(15,23,42,0.22)] sm:h-[620px] lg:h-[660px]"
          style={INITIAL_STAGE_STYLE}
        >
          {/* Layer 0: Radial white dot grid fading toward the floor */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[56%]"
            style={DOT_GRID_STYLE}
          />

          {/* Layer 1: Ground contact shadow beneath the active centre card */}
          <div
            ref={floorShadowRef}
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-[72%] z-[1] h-10 w-[min(64%,390px)] rounded-full blur-xl sm:top-[73%]"
            style={FLOOR_SHADOW_STYLE}
          />

          {/* Layer 2: Continuous single-progress employee portrait cards */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[2]">
            {TEAM_MEMBERS.map((member, idx) => (
              <div
                key={member.id}
                ref={(el) => {
                  cardRefs.current[idx] = el;
                }}
                style={CARD_BASE_STYLE}
                className="absolute overflow-hidden rounded-2xl border border-white/60 bg-white shadow-[0_32px_70px_-18px_rgba(15,23,42,0.42)]"
              >
                <div className="relative aspect-[4/4.35] w-full overflow-hidden bg-[#EFF6FF]">
                  <img
                    src={member.image}
                    alt={member.name}
                    width="390"
                    height="424"
                    decoding="async"
                    draggable="false"
                    className="h-full w-full select-none object-cover object-top"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0F172A]/82 via-[#0F172A]/12 to-transparent"
                  />
                  <span className="font-display absolute left-3.5 top-3.5 rounded-lg bg-white/92 px-2.5 py-1 text-[11px] font-bold tabular-nums text-[#0F172A] backdrop-blur-md">
                    0{idx + 1}
                  </span>
                  <div className="absolute inset-x-4 bottom-4">
                    <span className="inline-block rounded-md bg-white/92 px-2.5 py-0.5 font-display text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#22409A] backdrop-blur-md">
                      {member.role}
                    </span>
                    <h3 className="font-display mt-1.5 text-[20px] font-bold leading-tight tracking-[-0.025em] text-white sm:text-[22px]">
                      {member.name}
                    </h3>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Layer 3: Interactive drag & swipe surface */}
          <div
            aria-hidden="true"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={(e) => finishDrag(e, false)}
            onPointerCancel={(e) => finishDrag(e, true)}
            onLostPointerCapture={(e) => finishDrag(e, true)}
            className={`absolute inset-0 z-[3] select-none ${
              isDragging ? 'cursor-grabbing' : 'cursor-grab'
            }`}
            style={DRAG_SURFACE_STYLE}
          />

          {/* Layer 5: Stationary Royal Cobalt / White arrow buttons with tactile press feedback */}
          <button
            type="button"
            onClick={() => stepBy(-1)}
            aria-label="Previous team member"
            className={`${ARROW_BTN_CLASS} left-3 sm:left-7`}
          >
            <svg
              viewBox="0 0 16 16"
              className="h-[42%] w-[42%] transition-transform duration-150 group-hover:-translate-x-0.5 group-active:-translate-x-1"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              aria-hidden="true"
            >
              <path d="M15 8H1.6M7 2.4 1.4 8 7 13.6" />
            </svg>
          </button>

          <button
            type="button"
            onClick={() => stepBy(1)}
            aria-label="Next team member"
            className={`${ARROW_BTN_CLASS} right-3 sm:right-7`}
          >
            <svg
              viewBox="0 0 16 16"
              className="h-[42%] w-[42%] transition-transform duration-150 group-hover:translate-x-0.5 group-active:translate-x-1"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              aria-hidden="true"
            >
              <path d="M1 8h13.4M9 2.4 14.6 8 9 13.6" />
            </svg>
          </button>

          {/* Layer 4: Stationary translucent bottom spec bar */}
          <section
            aria-label="Active team member details"
            className="absolute bottom-3 left-1/2 z-[4] w-[calc(100%-24px)] max-w-[1120px] -translate-x-1/2 rounded-2xl border border-[#E2E8F0]/90 bg-white/92 px-4 py-3 text-[#1D222B] shadow-[0_16px_40px_-16px_rgba(15,23,42,0.18)] backdrop-blur-md sm:bottom-5 sm:w-[calc(100%-48px)] sm:px-6 sm:py-3.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="font-display shrink-0 text-[12px] font-bold tabular-nums text-[#22409A]">
                  0{activeIndex + 1} / 0{TOTAL}
                </span>
                <span className="h-3.5 w-px shrink-0 bg-[#1D222B]/15" aria-hidden="true" />
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={activeMember.id}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.18, ease: EASE_OUT }}
                    className="flex min-w-0 items-center gap-2.5"
                  >
                    <h3 className="font-display truncate text-[15px] font-semibold tracking-[-0.013em] text-[#1D222B] sm:text-[17px]">
                      {activeMember.name}
                    </h3>
                    <span className="hidden truncate text-[13px] text-[#4B4F57] sm:inline">
                      — {activeMember.role}
                    </span>
                  </motion.div>
                </AnimatePresence>
              </div>

              <div className="flex items-center gap-1.5" role="tablist" aria-label="Choose team member">
                {TEAM_MEMBERS.map((m, idx) => {
                  const selected = idx === activeIndex;
                  return (
                    <motion.button
                      key={m.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      aria-label={`Show ${m.name}`}
                      whileHover={{ scale: 1.18 }}
                      whileTap={{ scale: 0.85 }}
                      transition={SPRING_SNAPPY}
                      onClick={() => jumpToSlide(idx)}
                      className={`relative h-2.5 cursor-pointer overflow-hidden rounded-full transition-[width] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D222B] ${
                        selected ? 'w-7 bg-[#22409A]/20' : 'w-2.5 bg-[#1D222B]/20 hover:bg-[#1D222B]/40'
                      }`}
                    >
                      {selected && (
                        <motion.span
                          layoutId="kw-team-dot-pill"
                          transition={SPRING_SNAPPY}
                          className="absolute inset-0 rounded-full bg-[#22409A]"
                          aria-hidden="true"
                        />
                      )}
                      {selected && isAutoplayWaiting && (
                        <motion.span
                          key={`progress-${activeIndex}`}
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: 1 }}
                          transition={{ duration: AUTOPLAY_WAIT / 1000, ease: 'linear' }}
                          className="absolute inset-0 origin-left rounded-full bg-gradient-to-r from-[#2563EB] to-[#0EA5E9]"
                          aria-hidden="true"
                        />
                      )}
                    </motion.button>
                  );
                })}
              </div>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center gap-x-5 gap-y-1.5 border-t border-[#1D222B]/11 pt-2.5 text-[12.5px]">
              <span className="font-medium text-[#4B4F57]">Core Focus:</span>
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={activeMember.id}
                  initial={{ opacity: 0, y: 3 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -3 }}
                  transition={{ duration: 0.18, ease: EASE_OUT }}
                  className="flex flex-wrap items-center gap-x-5 gap-y-1.5"
                >
                  {activeMember.skills.map((skill, sIdx) => (
                    <span key={skill} className="inline-flex items-center gap-2 font-semibold text-[#1D222B]">
                      {sIdx > 0 && <span className="h-3 w-px bg-[#1D222B]/15" aria-hidden="true" />}
                      {skill}
                    </span>
                  ))}
                </motion.div>
              </AnimatePresence>
            </div>
          </section>

          {/* Screen-reader live region for manual team changes */}
          <p className="sr-only" aria-live="polite">
            {announcement}
          </p>
        </div>

        {/* Verified Milestones Bar from kitwosd.com */}
        <div
          data-embers="settle"
          data-lag="180"
          data-dist="72"
          className="mt-10 grid grid-cols-2 overflow-hidden rounded-2xl border border-[#CBD5E1]/85 bg-[#EFF6FF]/55 divide-x divide-y divide-[#CBD5E1]/70 lg:grid-cols-4 lg:divide-y-0"
        >
          {MILESTONES.map((stat) => (
            <div
              key={stat.id}
              className="flex flex-col items-start gap-2 px-5 py-6 sm:flex-row sm:items-end sm:gap-3.5 sm:px-7 sm:py-7"
            >
              <span
                className="font-display font-bold leading-none tracking-[-0.035em] text-[#22409A]"
                style={{ fontSize: 'clamp(30px, 3.4vw, 44px)' }}
              >
                <AnimatedStat target={stat.target} suffix={stat.suffix} />
              </span>
              <span className="border-l border-[#22409A]/35 pl-2.5 text-[12.5px] font-semibold leading-snug text-[#334155] sm:pb-1 sm:pl-3">
                {stat.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
