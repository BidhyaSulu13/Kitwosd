import { useCallback, useEffect, useRef, useState } from 'react';
import { MEDIA } from '../../data/kitwosd';
import { buildSettleKeyframes, CIN, COUT, QOUT } from '../../utils/embers';
import { UpRightArrow } from '../Primitives';

const LOGO_TAG_CHARS = ['<', 'k', 'w', '/', '>'];
const WORD_LETTERS = ['K', 'I', 'T', 'W', 'O', 'S', 'D'];
const LETTER_DELAYS = [20, 80, 140, 100, 170, 0, 65, 165, 145, 120, 220, 185];

const HERO_CAPTIONS = [
  { num: '01', leftDesktop: '2.6%', lines: ['Custom web builds,', 'engineered right.'] },
  { num: '02', leftDesktop: '28.5%', lines: ['Cross-platform apps,', 'built to perform.'] },
  { num: '03', leftDesktop: '54.6%', lines: ['Cloud & search,', 'measurable growth.'] },
  { num: '04', leftDesktop: '80.5%', lines: ['Hands-on cohorts,', 'built in Lalitpur.'] },
];

const S2_CARDS = [
  { id: 'web', label: 'Web Platforms', sectionId: 'services', image: MEDIA.dualLaptops },
  { id: 'mobile', label: 'Mobile Craft', sectionId: 'services', image: MEDIA.tableCollab },
  { id: 'academy', label: 'IT Academy', sectionId: 'courses', image: MEDIA.cohortLab },
];

const GLYPH_SIZE = 'h-[max(12px,calc(17*var(--u)))] w-[max(12px,calc(17*var(--u)))]';

/** Smooth GPU-composited settle curve using translate3d for 60/120fps fluidity. */
function buildSmoothSettle(distancePx, reverse = false) {
  return buildSettleKeyframes(distancePx, reverse, false).map((frame) => {
    const match = frame.transform.match(/translateY\(([-\d.]+)px\)/);
    const y = match ? Number(match[1]) : 0;
    const opacity = reverse
      ? Math.max(0, 1 - Math.pow(frame.offset, 1.8) * 1.15)
      : Math.min(1, frame.offset * 3.4);
    return {
      offset: frame.offset,
      transform: `translate3d(0, ${y.toFixed(2)}px, 0)`,
      opacity: Number(opacity.toFixed(3)),
    };
  });
}

/** 7 precision architectural geometric glyphs in Royal Cobalt. */
function GlyphColumn({ glyphRef }) {
  return (
    <div
      ref={glyphRef}
      aria-hidden="true"
      className="kw-glyphs pointer-events-none absolute left-4 top-6 z-20 hidden flex-row items-center gap-3 text-[#22409A]/75 sm:flex lg:left-[calc(32*var(--u))] lg:top-[calc(146*var(--u))] lg:flex-col lg:gap-[calc(13.8*var(--u))]"
    >
      <svg viewBox="0 0 16 16" className={GLYPH_SIZE} fill="none" stroke="currentColor" strokeWidth="1.4">
        <path d="M8 1.5v13M4.5 5h7" />
      </svg>
      <svg viewBox="0 0 16 16" className={GLYPH_SIZE} fill="none" stroke="currentColor" strokeWidth="1.4">
        <path d="M8 2 14 8 8 14 2 8Z" />
      </svg>
      <svg viewBox="0 0 16 16" className={GLYPH_SIZE} fill="none" stroke="currentColor" strokeWidth="1.4">
        <path d="M8 2v12M2 8h12" />
      </svg>
      <svg viewBox="0 0 16 16" className={GLYPH_SIZE} fill="currentColor">
        <circle cx="8" cy="8" r="1.4" />
        <circle cx="8" cy="3.2" r="1.15" />
        <circle cx="8" cy="12.8" r="1.15" />
        <circle cx="3.2" cy="8" r="1.15" />
        <circle cx="12.8" cy="8" r="1.15" />
      </svg>
      <svg viewBox="0 0 16 16" className={GLYPH_SIZE} fill="none" stroke="currentColor" strokeWidth="1.3">
        <path d="M8 1.8v12.4M1.8 8h12.4M3.6 3.6l8.8 8.8M12.4 3.6l-8.8 8.8" />
      </svg>
      <svg viewBox="0 0 16 16" className={GLYPH_SIZE} fill="currentColor">
        <path d="M8 1.5 9.8 6.2 14.5 8 9.8 9.8 8 14.5 6.2 9.8 1.5 8 6.2 6.2Z" />
      </svg>
      <svg viewBox="0 0 16 16" className={GLYPH_SIZE} fill="none" stroke="currentColor" strokeWidth="1.4">
        <path d="M8 2.2 13.8 13H2.2L8 2.2ZM5.6 9.5h4.8" />
      </svg>
    </div>
  );
}

/**
 * Two-state Embers-choreographed Kitwosd Hero stage:
 * - Fully GPU-composited WAAPI transitions (camera pan, masks, 55-keyframe settle)
 * - Accumulated wheel/trackpad delta + forgiving top-zone detection so activation works every try
 * - Seamless handoff between State 1, State 2, and normal page scroll
 */
export default function Hero({ onSelectSection }) {
  // 'pre' | 'h1' | 'transitioning' | 's2'
  const [phase, setPhase] = useState('pre');

  const stageRef = useRef(null);
  const plateH1Ref = useRef(null);
  const plateS2Ref = useRef(null);
  const fgRef = useRef(null);
  const wordRef = useRef(null);
  const letterRefs = useRef([]);
  const flankLRef = useRef(null);
  const flankRRef = useRef(null);
  const glyphRef = useRef(null);
  const titleInnerRef = useRef(null);
  const bodyInnerRef = useRef(null);
  const videoCardRef = useRef(null);
  const playTriRef = useRef(null);
  const captionRefs = useRef([]);

  const s2TitleRef = useRef(null);
  const s2BodyRef = useRef(null);
  const s2ArrowRef = useRef(null);
  const s2CardRefs = useRef([]);

  const animsRef = useRef([]);
  const timersRef = useRef([]);
  const lockedRef = useRef(true);
  const stateRef = useRef('h1'); // logical target: 'h1' | 's2'
  const wheelAccRef = useRef(0);
  const wheelResetTimerRef = useRef(null);
  const inertiaUntilRef = useRef(0);
  const touchStartYRef = useRef(null);

  const trackAnim = useCallback((el, keyframes, options) => {
    if (!el || typeof el.animate !== 'function') return null;
    const anim = el.animate(keyframes, { fill: 'both', ...options });
    animsRef.current.push(anim);
    return anim;
  }, []);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => clearTimeout(id));
    timersRef.current = [];
  }, []);

  const cancelAllAnims = useCallback(() => {
    animsRef.current.forEach((a) => a.cancel());
    animsRef.current = [];
  }, []);

  const schedule = useCallback((fn, ms) => {
    const id = setTimeout(fn, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  /**
   * GPU-composited camera arc panning & cross-dissolving between plate-h1 and plate-s2.
   * Runs off the main thread via WAAPI so there is zero rAF jank.
   */
  const runCamera = useCallback(
    (forward, delay, duration) => {
      const p1 = plateH1Ref.current;
      const p2 = plateS2Ref.current;
      if (!p1 || !p2) return;

      const p1Start = forward
        ? 'translate3d(0%, 0, 0) scale(1)'
        : 'translate3d(-3.2%, 0, 0) scale(1.08)';
      const p1End = forward
        ? 'translate3d(-3.2%, 0, 0) scale(1.08)'
        : 'translate3d(0%, 0, 0) scale(1)';

      const p2Start = forward
        ? 'translate3d(3.2%, 0, 0) scale(1.08)'
        : 'translate3d(0%, 0, 0) scale(1)';
      const p2End = forward
        ? 'translate3d(0%, 0, 0) scale(1)'
        : 'translate3d(3.2%, 0, 0) scale(1.08)';

      trackAnim(p1, [{ transform: p1Start }, { transform: p1End }], {
        delay,
        duration,
        easing: COUT,
      });
      trackAnim(
        p2,
        [
          { transform: p2Start, opacity: forward ? 0 : 1 },
          { transform: p2End, opacity: forward ? 1 : 0 },
        ],
        {
          delay,
          duration,
          easing: COUT,
        }
      );
    },
    [trackAnim]
  );

  /** Play Hero entrance choreography (initial load & reverse return). */
  const playHeroIn = useCallback(
    (baseOffset = 0, includeInitialChrome = true) => {
      if (includeInitialChrome) {
        trackAnim(
          plateH1Ref.current,
          [
            { transform: 'translate3d(0, 0, 0) scale(1.22)' },
            { transform: 'translate3d(0, 0, 0) scale(1)' },
          ],
          { delay: baseOffset, duration: 1100, easing: QOUT }
        );
        trackAnim(
          glyphRef.current,
          [
            { opacity: 0, transform: 'translate3d(10px, 0, 0)' },
            { opacity: 1, transform: 'translate3d(0, 0, 0)' },
          ],
          { delay: baseOffset + 380, duration: 360, easing: COUT }
        );
      }

      trackAnim(
        flankRRef.current,
        [{ transform: 'translate3d(44%, 0, 0)' }, { transform: 'translate3d(0, 0, 0)' }],
        { delay: baseOffset, duration: 1050, easing: QOUT }
      );
      trackAnim(
        flankLRef.current,
        [{ transform: 'translate3d(-44%, 0, 0)' }, { transform: 'translate3d(0, 0, 0)' }],
        { delay: baseOffset + 30, duration: 1050, easing: QOUT }
      );
      trackAnim(
        titleInnerRef.current,
        [{ transform: 'translate3d(0, -104%, 0)' }, { transform: 'translate3d(0, 0, 0)' }],
        { delay: baseOffset + 220, duration: 760, easing: COUT }
      );
      trackAnim(
        bodyInnerRef.current,
        [{ transform: 'translate3d(0, 104%, 0)' }, { transform: 'translate3d(0, 0, 0)' }],
        { delay: baseOffset + 280, duration: 720, easing: COUT }
      );
      trackAnim(
        videoCardRef.current,
        [
          { opacity: 0, transform: 'translate3d(0, 10px, 0)' },
          { opacity: 1, transform: 'translate3d(0, 0, 0)' },
        ],
        { delay: baseOffset + 360, duration: 420, easing: COUT }
      );
      trackAnim(
        playTriRef.current,
        [{ opacity: 0 }, { opacity: 1 }],
        { delay: baseOffset + 560, duration: 240, easing: 'ease-out' }
      );

      letterRefs.current.forEach((el, idx) => {
        trackAnim(
          el,
          [
            { opacity: 0, transform: 'translate3d(0, 0.08em, 0)' },
            { opacity: 1, transform: 'translate3d(0, 0, 0)' },
          ],
          {
            delay: baseOffset + 340 + (LETTER_DELAYS[idx] ?? idx * 45),
            duration: 420,
            easing: COUT,
          }
        );
      });

      const captionDelays = [460, 540, 610, 660];
      captionRefs.current.forEach((el, idx) => {
        trackAnim(
          el,
          [{ transform: 'translate3d(0, 105%, 0)' }, { transform: 'translate3d(0, 0, 0)' }],
          {
            delay: baseOffset + (captionDelays[idx] ?? 640),
            duration: 320,
            easing: COUT,
          }
        );
      });
    },
    [trackAnim]
  );

  /** Transition State 1 (Hero) -> State 2 (Showcase) smoothly in ~1.25s. */
  const goS2 = useCallback(() => {
    if (lockedRef.current || stateRef.current === 's2') return;
    if (window.scrollY > 0) window.scrollTo({ top: 0, behavior: 'instant' });

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      stateRef.current = 's2';
      setPhase('s2');
      return;
    }

    lockedRef.current = true;
    stateRef.current = 's2';
    wheelAccRef.current = 0;
    clearTimers();
    cancelAllAnims();
    setPhase('transitioning');

    let dropPx = 420;
    if (wordRef.current && fgRef.current) {
      const wRect = wordRef.current.getBoundingClientRect();
      const fgRect = fgRef.current.getBoundingClientRect();
      dropPx = Math.max(220, fgRect.bottom - wRect.top + 8);
    }

    // Hero Out (crisp & fluid)
    trackAnim(
      titleInnerRef.current,
      [{ transform: 'translate3d(0, 0, 0)' }, { transform: 'translate3d(0, -106%, 0)' }],
      { delay: 0, duration: 300, easing: CIN }
    );
    trackAnim(
      bodyInnerRef.current,
      [{ transform: 'translate3d(0, 0, 0)' }, { transform: 'translate3d(0, 106%, 0)' }],
      { delay: 30, duration: 280, easing: CIN }
    );
    captionRefs.current.forEach((el, idx) => {
      trackAnim(
        el,
        [{ transform: 'translate3d(0, 0, 0)' }, { transform: 'translate3d(0, 108%, 0)' }],
        { delay: idx * 20, duration: 280, easing: CIN }
      );
    });
    trackAnim(
      videoCardRef.current,
      [{ opacity: 1 }, { opacity: 0 }],
      { delay: 120, duration: 220, easing: 'ease-out' }
    );
    letterRefs.current.forEach((el, idx) => {
      trackAnim(
        el,
        [
          { transform: 'translate3d(0, 0, 0)', opacity: 1 },
          { transform: `translate3d(0, ${dropPx.toFixed(1)}px, 0)`, opacity: 0 },
        ],
        { delay: idx * 24, duration: 420, easing: CIN }
      );
    });
    trackAnim(
      flankLRef.current,
      [{ transform: 'translate3d(0, 0, 0)' }, { transform: 'translate3d(-52%, 0, 0)' }],
      { delay: 20, duration: 480, easing: CIN }
    );
    trackAnim(
      flankRRef.current,
      [{ transform: 'translate3d(0, 0, 0)' }, { transform: 'translate3d(52%, 0, 0)' }],
      { delay: 70, duration: 450, easing: CIN }
    );

    // Section 2 In on GPU-composited 55-keyframe smooth-scroll settle curve
    const stageH = Math.min(stageRef.current?.clientHeight || window.innerHeight, 680);
    const s2Frames = buildSmoothSettle(stageH * 0.62, false);
    const s2Entries = [
      { el: s2TitleRef.current, lag: 0 },
      { el: s2BodyRef.current, lag: 70 },
      { el: s2ArrowRef.current, lag: 110 },
      { el: s2CardRefs.current[0], lag: 40 },
      { el: s2CardRefs.current[1], lag: 120 },
      { el: s2CardRefs.current[2], lag: 200 },
    ];
    s2Entries.forEach(({ el, lag }) => {
      trackAnim(el, s2Frames, { delay: 140 + lag, duration: 1050, easing: 'linear' });
    });

    runCamera(true, 180, 1020);

    schedule(() => {
      setPhase('s2');
      requestAnimationFrame(() => {
        cancelAllAnims();
        lockedRef.current = false;
        inertiaUntilRef.current = performance.now() + 260;
      });
    }, 1260);
  }, [cancelAllAnims, clearTimers, runCamera, schedule, trackAnim]);

  /** Transition State 2 -> State 1 (Hero) smoothly in ~1.25s. */
  const goH1 = useCallback(() => {
    if (lockedRef.current || stateRef.current === 'h1') return;
    if (window.scrollY > 0) window.scrollTo({ top: 0, behavior: 'instant' });

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      stateRef.current = 'h1';
      setPhase('h1');
      return;
    }

    lockedRef.current = true;
    stateRef.current = 'h1';
    wheelAccRef.current = 0;
    clearTimers();
    cancelAllAnims();
    setPhase('transitioning');

    const stageH = Math.min(stageRef.current?.clientHeight || window.innerHeight, 680);
    const s2OutFrames = buildSmoothSettle(stageH * 0.52, true);
    const s2ExitEntries = [
      { el: s2TitleRef.current, lag: 60 },
      { el: s2BodyRef.current, lag: 20 },
      { el: s2ArrowRef.current, lag: 0 },
      { el: s2CardRefs.current[0], lag: 140 },
      { el: s2CardRefs.current[1], lag: 70 },
      { el: s2CardRefs.current[2], lag: 0 },
    ];
    s2ExitEntries.forEach(({ el, lag }) => {
      trackAnim(el, s2OutFrames, { delay: lag, duration: 680, easing: 'linear' });
    });

    runCamera(false, 100, 980);
    playHeroIn(240, false);

    schedule(() => {
      setPhase('h1');
      requestAnimationFrame(() => {
        cancelAllAnims();
        lockedRef.current = false;
        inertiaUntilRef.current = performance.now() + 220;
      });
    }, 1320);
  }, [cancelAllAnims, clearTimers, playHeroIn, runCamera, schedule, trackAnim]);

  // Initial Load Sequence (fast unlock at 650ms so scrolling never feels ignored)
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let started = false;

    const startIntro = () => {
      if (started) return;
      started = true;
      setPhase('h1');
      if (reduced) {
        lockedRef.current = false;
        return;
      }
      playHeroIn(0, true);
      schedule(() => {
        lockedRef.current = false;
      }, 650);
      schedule(() => {
        if (stateRef.current === 'h1' && !lockedRef.current) {
          cancelAllAnims();
        }
      }, 1250);
    };

    const imgReady = plateH1Ref.current?.decode
      ? plateH1Ref.current.decode().catch(() => {})
      : Promise.resolve();
    const fontsReady = document.fonts?.ready || Promise.resolve();

    Promise.all([fontsReady, imgReady]).then(() => {
      requestAnimationFrame(() => requestAnimationFrame(startIntro));
    });

    const failsafe = schedule(startIntro, 1800);

    return () => {
      clearTimeout(failsafe);
      clearTimers();
      cancelAllAnims();
    };
  }, [cancelAllAnims, clearTimers, playHeroIn, schedule]);

  // Forgiving, trackpad-friendly wheel, swipe & keyboard switcher
  useEffect(() => {
    const isBlockedByOverlay = () => document.body.style.overflow === 'hidden';

    const onWheel = (e) => {
      if (isBlockedByOverlay()) return;

      const y = window.scrollY;
      const dy = e.deltaY;
      if (Math.abs(dy) < 0.5) return;

      // Normalize line/page wheel modes to pixel-like deltas
      const normalized =
        e.deltaMode === 1 ? dy * 28 : e.deltaMode === 2 ? dy * 320 : dy;

      // Absorb active transition & brief post-transition tail inertia near top
      if (lockedRef.current && y < 180) {
        e.preventDefault();
        return;
      }

      if (performance.now() < inertiaUntilRef.current && y < 120) {
        e.preventDefault();
        return;
      }

      // State 1 -> State 2: triggers reliably anywhere near top of Hero (y < 160)
      if (stateRef.current === 'h1' && y < 160 && normalized > 0) {
        e.preventDefault();
        wheelAccRef.current = wheelAccRef.current < 0 ? normalized : wheelAccRef.current + normalized;
        clearTimeout(wheelResetTimerRef.current);
        wheelResetTimerRef.current = setTimeout(() => {
          wheelAccRef.current = 0;
        }, 220);

        if (wheelAccRef.current >= 10) {
          wheelAccRef.current = 0;
          goS2();
        }
        return;
      }

      // State 2 -> State 1: triggers cleanly when wheeling up near the top (y <= 48)
      if (stateRef.current === 's2' && y <= 48 && normalized < 0) {
        e.preventDefault();
        wheelAccRef.current = wheelAccRef.current > 0 ? normalized : wheelAccRef.current + normalized;
        clearTimeout(wheelResetTimerRef.current);
        wheelResetTimerRef.current = setTimeout(() => {
          wheelAccRef.current = 0;
        }, 220);

        if (wheelAccRef.current <= -10) {
          wheelAccRef.current = 0;
          goH1();
        }
      }
    };

    const onKeyDown = (e) => {
      if (isBlockedByOverlay()) return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const y = window.scrollY;
      if (
        (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') &&
        stateRef.current === 'h1' &&
        y < 160
      ) {
        e.preventDefault();
        goS2();
      } else if ((e.key === 'ArrowUp' || e.key === 'PageUp') && stateRef.current === 's2' && y <= 48) {
        e.preventDefault();
        goH1();
      }
    };

    const onTouchStart = (e) => {
      if (isBlockedByOverlay()) return;
      touchStartYRef.current = e.touches[0]?.clientY ?? null;
    };

    const onTouchMove = (e) => {
      if (touchStartYRef.current === null || isBlockedByOverlay()) return;
      const y = window.scrollY;
      const dy = touchStartYRef.current - (e.touches[0]?.clientY ?? touchStartYRef.current);

      if (lockedRef.current && y < 180) {
        e.preventDefault();
        return;
      }
      if (stateRef.current === 'h1' && y < 160 && dy > 18) {
        e.preventDefault();
        touchStartYRef.current = null;
        goS2();
      } else if (stateRef.current === 's2' && y <= 48 && dy < -18) {
        e.preventDefault();
        touchStartYRef.current = null;
        goH1();
      }
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: false });

    return () => {
      clearTimeout(wheelResetTimerRef.current);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
    };
  }, [goH1, goS2]);

  const stageStateClass =
    phase === 'pre'
      ? 'pre'
      : phase === 'transitioning'
        ? 'is-transitioning'
        : phase === 's2'
          ? 'is-s2'
          : '';

  return (
    <section
      id="home"
      ref={stageRef}
      aria-label="Kitwosd showcase"
      className={`kw-stage relative h-[calc(100svh-var(--header-h))] min-h-[560px] w-full overflow-hidden border-b border-[#E2E8F0] bg-[#EFF6FF] ${stageStateClass}`}
    >
      {/* Layer 1: Hero Plate */}
      <img
        ref={plateH1Ref}
        src={MEDIA.studioWide}
        alt="Kitwosd software engineering studio"
        fetchPriority="high"
        decoding="async"
        className="kw-plate-h1 pointer-events-none absolute inset-0 h-full w-full origin-center object-cover object-center"
      />

      {/* Layer 2: Section 2 Plate */}
      <img
        ref={plateS2Ref}
        src={MEDIA.tableCollab}
        alt="Kitwosd collaborative product table"
        decoding="async"
        className="kw-plate-s2 pointer-events-none absolute inset-0 h-full w-full origin-center object-cover object-center opacity-0"
      />

      {/* Layer 3: Bright Daylight Sky-Alabaster Editorial Shade */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(to bottom, rgba(248,250,252,0.92) 0%, rgba(248,250,252,0.72) 24%, rgba(239,246,255,0.44) 48%, rgba(248,250,252,0.52) 78%, rgba(248,250,252,0.88) 100%)',
        }}
      />

      {/* Layer 4: Foreground Box (Giant Edge-to-Edge KITWOSD Word + V-Split Flanks) */}
      <div
        ref={fgRef}
        className="kw-fg pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[min(100%,calc(720*var(--s)))] overflow-hidden"
      >
        <div
          ref={wordRef}
          aria-hidden="true"
          className="kw-stage-archivo absolute inset-x-0 bottom-[21%] flex flex-col items-center justify-center whitespace-nowrap text-[#22409A] sm:bottom-[19%]"
        >
          <span
            className="inline-block font-bold leading-[0.88] tracking-[-0.03em]"
            style={{
              fontSize: 'clamp(42px, 9.6vw, 142px)',
              fontStretch: '108%',
            }}
          >
            {LOGO_TAG_CHARS.map((ch, idx) => (
              <i
                key={`tag-${ch}-${idx}`}
                ref={(el) => {
                  letterRefs.current[idx] = el;
                }}
                className="inline-block not-italic drop-shadow-[0_10px_28px_rgba(34,64,154,0.18)]"
              >
                {ch}
              </i>
            ))}
          </span>
          <span
            className="mt-1 inline-block font-semibold uppercase leading-[0.94] tracking-[0.08em]"
            style={{
              fontSize: 'clamp(40px, 11.2vw, 162px)',
              fontStretch: '112%',
            }}
          >
            {WORD_LETTERS.map((ch, idx) => (
              <i
                key={`word-${ch}-${idx}`}
                ref={(el) => {
                  letterRefs.current[LOGO_TAG_CHARS.length + idx] = el;
                }}
                className="inline-block not-italic drop-shadow-[0_12px_32px_rgba(34,64,154,0.2)]"
              >
                {ch}
              </i>
            ))}
          </span>
        </div>

        {/* Left V-Split Frosted Architectural Flank */}
        <div
          ref={flankLRef}
          aria-hidden="true"
          className="absolute bottom-0 left-0 h-[56%] w-full"
          style={{ clipPath: 'inset(0 50% 0 0)' }}
        >
          <svg viewBox="0 0 1440 420" preserveAspectRatio="none" className="h-full w-full">
            <defs>
              <linearGradient id="kwFlankL" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.97" />
                <stop offset="65%" stopColor="#EFF6FF" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#DBEAFE" stopOpacity="0.92" />
              </linearGradient>
            </defs>
            <polygon points="0,35 720,395 720,420 0,420" fill="url(#kwFlankL)" />
            <line x1="0" y1="35" x2="720" y2="395" stroke="#22409A" strokeWidth="2.4" strokeOpacity="0.48" />
          </svg>
        </div>

        {/* Right V-Split Frosted Architectural Flank */}
        <div
          ref={flankRRef}
          aria-hidden="true"
          className="absolute bottom-0 left-0 h-[56%] w-full"
          style={{ clipPath: 'inset(0 0 0 50%)' }}
        >
          <svg viewBox="0 0 1440 420" preserveAspectRatio="none" className="h-full w-full">
            <defs>
              <linearGradient id="kwFlankR" x1="1" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.97" />
                <stop offset="65%" stopColor="#EFF6FF" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#DBEAFE" stopOpacity="0.92" />
              </linearGradient>
            </defs>
            <polygon points="1440,35 720,395 720,420 1440,420" fill="url(#kwFlankR)" />
            <line x1="1440" y1="35" x2="720" y2="395" stroke="#0EA5E9" strokeWidth="2.4" strokeOpacity="0.58" />
          </svg>
        </div>
      </div>

      {/* Layer 5: Persistent 7-Glyph Architectural Column */}
      <GlyphColumn glyphRef={glyphRef} />

      {/* Layer 6: State 1 (Hero) UI */}
      <div className="kw-hero-ui pointer-events-none absolute inset-0 z-20">
        <h1
          className="kw-stage-archivo absolute left-4 right-4 top-6 overflow-hidden pb-[0.08em] font-normal uppercase tracking-[-0.015em] text-[#0F172A] sm:top-14 lg:left-[calc(38*var(--u))] lg:right-auto lg:top-[calc(34*var(--u))] lg:whitespace-nowrap"
          style={{
            fontSize: 'clamp(20px, calc(42 * var(--u)), 48px)',
            lineHeight: 1.16,
          }}
        >
          <span ref={titleInnerRef} className="block">
            Shaping digital craft into{' '}
            <span className="font-semibold text-[#22409A]">lasting work.</span>
          </span>
        </h1>

        <p className="absolute left-4 top-[104px] w-[min(280px,60vw)] overflow-hidden text-[max(12px,calc(12.6*var(--u)))] leading-[1.38] text-[#334155] sm:top-[136px] lg:left-[calc(1205*var(--u))] lg:top-[calc(38*var(--u))] lg:w-[calc(198*var(--u))]">
          <span ref={bodyInnerRef} className="block">
            Custom web platforms, mobile apps, and hands-on IT cohorts engineered from our studio
            in Lalitpur.
          </span>
        </p>

        <button
          ref={videoCardRef}
          type="button"
          onClick={goS2}
          aria-label="Explore Kitwosd showcase"
          className="pointer-events-auto group absolute right-4 top-[110px] h-[min(86px,20vw)] w-[min(126px,30vw)] overflow-hidden rounded-lg border border-[#22409A]/25 bg-white shadow-[0_14px_34px_-12px_rgba(15,23,42,0.22)] transition-transform duration-300 hover:scale-[1.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A] sm:top-[136px] lg:left-[calc(92*var(--u))] lg:right-auto lg:top-[calc(146*var(--u))] lg:h-[calc(114*var(--u))] lg:w-[calc(164*var(--u))]"
        >
          <img
            src={MEDIA.tableCollab}
            alt=""
            aria-hidden="true"
            className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-105"
          />
          <span
            aria-hidden="true"
            className="absolute inset-0 bg-[#0F172A]/25 transition-colors group-hover:bg-[#22409A]/35"
          />
          <svg
            ref={playTriRef}
            viewBox="0 0 24 24"
            className="absolute left-1/2 top-1/2 h-[max(18px,calc(26*var(--u)))] w-[max(18px,calc(26*var(--u)))] -translate-x-1/2 -translate-y-1/2"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="1.6"
            aria-hidden="true"
          >
            <path d="M7 4 L19 12 L7 20 Z" />
          </svg>
        </button>

        {/* Bottom 4 Numbered Captions */}
        <div className="pointer-events-none absolute inset-x-4 bottom-4 grid grid-cols-2 gap-3 lg:inset-x-0 lg:bottom-[calc(18*var(--u))] lg:block lg:h-[calc(44*var(--u))]">
          {HERO_CAPTIONS.map((cap, idx) => (
            <div
              key={cap.num}
              style={{ left: cap.leftDesktop }}
              className="overflow-hidden lg:absolute lg:bottom-0"
            >
              <div
                ref={(el) => {
                  captionRefs.current[idx] = el;
                }}
                className="flex items-center gap-2.5 lg:gap-[calc(14*var(--u))]"
              >
                <span
                  className="kw-stage-archivo font-light leading-none text-[#22409A]"
                  style={{
                    fontSize: 'clamp(20px, calc(33 * var(--u)), 36px)',
                    fontStretch: '104%',
                  }}
                >
                  {cap.num}
                </span>
                <span className="border-l border-[#22409A]/35 pl-2.5 text-[max(11px,calc(11.6*var(--u)))] leading-[1.3] font-medium text-[#1E293B]">
                  {cap.lines[0]}
                  <br />
                  {cap.lines[1]}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Layer 7: State 2 (Showcase) UI */}
      <div className="pointer-events-none absolute inset-0 z-30">
        <h2
          ref={s2TitleRef}
          className="kw-s2-ui kw-stage-archivo absolute left-4 top-6 font-normal uppercase text-[#0F172A] sm:top-12 lg:left-[calc(74*var(--u))] lg:top-[calc(64*var(--u))]"
          style={{
            fontSize: 'clamp(22px, calc(37.7 * var(--u)), 44px)',
            lineHeight: 1.14,
            fontStretch: '90%',
          }}
        >
          Shaping
          <br />
          modern tech
          <br />
          <span className="font-semibold text-[#22409A]">in Lalitpur.</span>
        </h2>

        <p
          ref={s2BodyRef}
          className="kw-s2-ui absolute left-4 top-[132px] w-[min(320px,calc(100vw-32px))] text-[max(12.5px,calc(14.2*var(--u)))] leading-[1.52] text-[#334155] sm:top-[168px] lg:left-[calc(74*var(--u))] lg:top-[calc(236*var(--u))] lg:w-[calc(285*var(--u))]"
        >
          Step inside Kitwosd, where clean software engineering and mentor-led training work
          together. Every web platform, mobile app, and student cohort is crafted for real
          production reliability.
        </p>

        <div
          ref={s2ArrowRef}
          className="kw-s2-ui absolute left-4 top-[256px] flex items-center gap-4 sm:top-[290px] lg:left-[calc(73*var(--u))] lg:top-[calc(424*var(--u))]"
        >
          <button
            type="button"
            onClick={() => onSelectSection?.('services')}
            aria-label="Explore Kitwosd services"
            className="kw-cta-sheen group relative inline-flex items-center gap-2 overflow-hidden rounded-xl bg-[#22409A] px-4 py-2 font-display text-[13px] font-bold text-white shadow-[0_12px_26px_-10px_rgba(34,64,154,0.5)] transition-colors hover:bg-[#2563EB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A]"
          >
            <span className="relative z-10">Explore Services</span>
            <UpRightArrow className="relative z-10 h-4 w-4 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </button>

          <button
            type="button"
            onClick={goH1}
            className="font-display text-[12px] font-bold uppercase tracking-[0.14em] text-[#22409A] underline underline-offset-4 hover:text-[#0F172A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A]"
          >
            Replay Intro
          </button>
        </div>

        {/* Section 2 Three Interactive Photography Cards */}
        <div className="absolute inset-x-4 bottom-5 grid grid-cols-3 gap-2.5 sm:gap-4 lg:inset-x-auto lg:bottom-[calc(44*var(--u))] lg:right-[calc(44*var(--u))] lg:flex lg:gap-[calc(19*var(--u))]">
          {S2_CARDS.map((card, idx) => (
            <a
              key={card.id}
              ref={(el) => {
                s2CardRefs.current[idx] = el;
              }}
              href={`#${card.sectionId}`}
              onClick={(e) => {
                e.preventDefault();
                onSelectSection?.(card.sectionId);
              }}
              className="kw-s2-ui kw-stage-card relative block aspect-[216/246] overflow-hidden rounded-xl border border-[#22409A]/20 bg-white shadow-[0_22px_50px_-18px_rgba(15,23,42,0.22)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A] lg:aspect-auto lg:h-[calc(246*var(--u))] lg:w-[calc(216*var(--u))]"
            >
              <img
                src={card.image}
                alt={card.label}
                loading="lazy"
                className="kw-stage-card-img absolute inset-0 h-full w-full object-cover"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'linear-gradient(to bottom, rgba(15,23,42,0) 50%, rgba(15,23,42,0.72) 100%)',
                }}
              />
              <span className="absolute bottom-3 left-3 font-display text-[max(11px,calc(15*var(--u)))] font-semibold uppercase tracking-[0.04em] text-white lg:bottom-[calc(14*var(--u))] lg:left-[calc(16*var(--u))]">
                {card.label}
              </span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
