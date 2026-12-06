import { useCallback, useEffect, useRef, useState } from 'react';
import { MEDIA, SITE_INFO } from '../../data/kitwosd';
import { buildSettleKeyframes, CIN, COUT, prefersReducedMotion, QOUT } from '../../utils/embers';
import { ArrowRight } from '../Primitives';
import VideoRibbon from './VideoRibbon';

const HERO_CAPTIONS = [
  { num: '01', title: 'Web Development', sub: 'Custom sites & web apps', sectionId: 'services' },
  { num: '02', title: 'Mobile Apps', sub: 'Android & iOS builds', sectionId: 'services' },
  { num: '03', title: 'Cloud & SEO', sub: 'Growth & daily support', sectionId: 'services' },
  { num: '04', title: 'IT Training', sub: 'Hands-on in Lalitpur', sectionId: 'courses' },
];

const HERO_CAPTION_WINGS = [HERO_CAPTIONS.slice(0, 2), HERO_CAPTIONS.slice(2, 4)];

const S2_CARDS = [
  { id: 'web', label: 'Web Development', sectionId: 'services', image: MEDIA.dualLaptops },
  { id: 'mobile', label: 'Mobile Apps', sectionId: 'services', image: MEDIA.tableCollab },
  { id: 'academy', label: 'Edu-kit Training', sectionId: 'courses', image: MEDIA.cohortLab },
];

/**
 * Two-state Embers-choreographed Kitwosd Hero stage:
 * - Fully GPU-composited WAAPI transitions (camera pan, masks, 55-keyframe settle)
 * - Scoped scroll/swipe inside Hero strictly above the V-split envelope flaps
 * - Dedicated 3-zone fluid layout for mobile & tablet (<lg) with zero overlap,
 *   plus edge-pinned responsive coordinates for laptops, desktops, and ultrawides (lg+)
 */
function Hero({ onSelectSection }) {
  // 'pre' | 'h1' | 'transitioning' | 's2'
  const [phase, setPhase] = useState('pre');

  const stageRef = useRef(null);
  const plateH1Ref = useRef(null);
  const plateS2Ref = useRef(null);
  const fgRef = useRef(null);
  const wordRef = useRef(null);
  const logoMarkRef = useRef(null);
  const flankLRef = useRef(null);
  const flankRRef = useRef(null);
  const titleInnerRef = useRef(null);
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

      trackAnim(
        p1,
        [
          { transform: p1Start, opacity: forward ? 1 : 0 },
          { transform: p1End, opacity: forward ? 0 : 1 },
        ],
        {
          delay,
          duration,
          easing: COUT,
        }
      );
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
        logoMarkRef.current,
        [
          { opacity: 0, transform: 'translate3d(0, 32px, 0) scale(0.9)' },
          { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' },
        ],
        {
          delay: baseOffset + 300,
          duration: 620,
          easing: COUT,
        }
      );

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

    if (prefersReducedMotion()) {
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
      dropPx = Math.max(220, fgRect.bottom - wRect.top + 12);
    }

    trackAnim(
      titleInnerRef.current,
      [{ transform: 'translate3d(0, 0, 0)' }, { transform: 'translate3d(0, -106%, 0)' }],
      { delay: 0, duration: 300, easing: CIN }
    );
    captionRefs.current.forEach((el, idx) => {
      trackAnim(
        el,
        [{ transform: 'translate3d(0, 0, 0)' }, { transform: 'translate3d(0, 108%, 0)' }],
        { delay: idx * 20, duration: 280, easing: CIN }
      );
    });
    trackAnim(
      logoMarkRef.current,
      [
        { transform: 'translate3d(0, 0, 0) scale(1)', opacity: 1 },
        { transform: `translate3d(0, ${dropPx.toFixed(1)}px, 0) scale(0.94)`, opacity: 0 },
      ],
      { delay: 40, duration: 440, easing: CIN }
    );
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

    const stageH = Math.min(stageRef.current?.clientHeight || window.innerHeight, 680);
    const s2Frames = buildSettleKeyframes(stageH * 0.62, false, 'smooth');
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

    if (prefersReducedMotion()) {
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
    const s2OutFrames = buildSettleKeyframes(stageH * 0.52, true, 'smooth');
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
    const reduced = prefersReducedMotion();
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
      ? plateH1Ref.current.decode().catch(() => { })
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

  // Scoped wheel & touch switcher: active inside the Hero stage ABOVE the V-split envelope flaps
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const isBlockedByOverlay = () => document.body.style.overflow === 'hidden';

    /**
     * Returns true only when (clientX, clientY) is inside the Hero section
     * and strictly ABOVE the white V-split envelope flaps at any breakpoint.
     * Mirrors the exact SVG polygon edges: (0,35) -> (720,395) -> (1440,35) in viewBox 1440x420.
     */
    const isInHeroScrollZone = (clientX, clientY) => {
      const stageRect = stage.getBoundingClientRect();
      if (
        clientX < stageRect.left ||
        clientX > stageRect.right ||
        clientY < stageRect.top ||
        clientY > stageRect.bottom
      ) {
        return false;
      }

      const flankRect = flankLRef.current?.getBoundingClientRect();
      const fgRect = fgRef.current?.getBoundingClientRect() || stageRect;
      const flankHeight = flankRect?.height || fgRect.height * 0.56;
      const flankTop = flankRect?.top ?? fgRect.bottom - flankHeight;

      const nx = Math.min(1, Math.max(0, (clientX - fgRect.left) / (fgRect.width || 1)));
      const distFromCenter = Math.abs(nx - 0.5) * 2;
      const ySvg = 395 - distFromCenter * 360;
      const diagonalY = flankTop + (ySvg / 420) * flankHeight;

      return clientY < diagonalY;
    };

    const accumulateWheel = (direction, delta, onTrigger) => {
      const sameDir = direction > 0 ? wheelAccRef.current >= 0 : wheelAccRef.current <= 0;
      wheelAccRef.current = sameDir ? wheelAccRef.current + delta : delta;
      clearTimeout(wheelResetTimerRef.current);
      wheelResetTimerRef.current = setTimeout(() => {
        wheelAccRef.current = 0;
      }, 220);

      if (direction > 0 ? wheelAccRef.current >= 10 : wheelAccRef.current <= -10) {
        wheelAccRef.current = 0;
        onTrigger();
      }
    };

    const onWheel = (e) => {
      if (isBlockedByOverlay()) return;
      if (window.scrollY > 24 || !isInHeroScrollZone(e.clientX, e.clientY)) return;

      const dy = e.deltaY;
      if (Math.abs(dy) < 0.5) return;

      const normalized =
        e.deltaMode === 1 ? dy * 28 : e.deltaMode === 2 ? dy * 320 : dy;

      if (lockedRef.current || performance.now() < inertiaUntilRef.current) {
        e.preventDefault();
        return;
      }

      if (stateRef.current === 'h1' && normalized > 0) {
        e.preventDefault();
        accumulateWheel(1, normalized, goS2);
      } else if (stateRef.current === 's2' && normalized < 0) {
        e.preventDefault();
        accumulateWheel(-1, normalized, goH1);
      }
    };

    const onKeyDown = (e) => {
      if (isBlockedByOverlay() || window.scrollY > 24) return;
      if (!stage.contains(document.activeElement)) return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (
        (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') &&
        stateRef.current === 'h1'
      ) {
        e.preventDefault();
        goS2();
      } else if ((e.key === 'ArrowUp' || e.key === 'PageUp') && stateRef.current === 's2') {
        e.preventDefault();
        goH1();
      }
    };

    const onTouchStart = (e) => {
      if (isBlockedByOverlay() || window.scrollY > 24) {
        touchStartYRef.current = null;
        return;
      }
      const touch = e.touches[0];
      if (!touch || !isInHeroScrollZone(touch.clientX, touch.clientY)) {
        touchStartYRef.current = null;
        return;
      }
      touchStartYRef.current = touch.clientY;
    };

    const onTouchMove = (e) => {
      if (touchStartYRef.current === null || isBlockedByOverlay() || window.scrollY > 24) return;
      const dy = touchStartYRef.current - (e.touches[0]?.clientY ?? touchStartYRef.current);

      if (lockedRef.current) {
        e.preventDefault();
        return;
      }
      if (stateRef.current === 'h1' && dy > 18) {
        e.preventDefault();
        touchStartYRef.current = null;
        goS2();
      } else if (stateRef.current === 's2' && dy < -18) {
        e.preventDefault();
        touchStartYRef.current = null;
        goH1();
      }
    };

    stage.addEventListener('wheel', onWheel, { passive: false });
    stage.addEventListener('keydown', onKeyDown);
    stage.addEventListener('touchstart', onTouchStart, { passive: true });
    stage.addEventListener('touchmove', onTouchMove, { passive: false });

    return () => {
      clearTimeout(wheelResetTimerRef.current);
      stage.removeEventListener('wheel', onWheel);
      stage.removeEventListener('keydown', onKeyDown);
      stage.removeEventListener('touchstart', onTouchStart);
      stage.removeEventListener('touchmove', onTouchMove);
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
      className={`kw-stage relative h-[calc(100svh-var(--header-h))] max-h-[820px] min-h-[560px] w-full overflow-hidden border-b border-[#E2E8F0] bg-[#EFF6FF] sm:min-h-[620px] lg:max-h-none lg:min-h-[440px] ${stageStateClass}`}
    >
      {/* Layer 1: 3D Video Ribbon (plays in State 1 inside the envelope; pauses in State 2) */}
      <div
        ref={plateH1Ref}
        aria-hidden="true"
        className="kw-plate-h1 pointer-events-none absolute inset-0 origin-center overflow-hidden bg-[#EFF6FF]"
      >
        <VideoRibbon active={phase !== 's2'} />
      </div>

      {/* Layer 2: Section 2 Plate */}
      <img
        ref={plateS2Ref}
        src={MEDIA.tableCollab}
        alt="Kitwosd collaborative product table"
        decoding="async"
        className="kw-plate-s2 pointer-events-none absolute inset-0 h-full w-full origin-center object-cover object-center"
      />

      {/* Layer 3: Bright Daylight Sky-Alabaster Editorial Shade */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(to bottom, rgba(248,250,252,0.94) 0%, rgba(248,250,252,0.74) 24%, rgba(239,246,255,0.44) 48%, rgba(248,250,252,0.56) 76%, rgba(248,250,252,0.92) 100%)',
        }}
      />

      {/* Layer 4: Foreground Box (Kitwosd Logo Emblem + V-Split Flanks) */}
      <div
        ref={fgRef}
        className="kw-fg pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[62%] overflow-hidden sm:h-[60%] lg:h-[min(100%,calc(720*var(--s)))]"
      >
        <div
          ref={wordRef}
          className="absolute inset-x-0 bottom-[38%] flex items-center justify-center sm:bottom-[34%] lg:bottom-[15%]"
        >
          <img
            ref={logoMarkRef}
            src={SITE_INFO.logo}
            alt=""
            aria-hidden="true"
            decoding="async"
            className="h-[clamp(112px,31vw,166px)] w-[clamp(112px,31vw,166px)] rounded-full object-contain shadow-[0_24px_60px_-14px_rgba(34,64,154,0.42)] ring-4 ring-white/85 sm:h-[clamp(152px,23vw,210px)] sm:w-[clamp(152px,23vw,210px)] lg:h-[clamp(150px,calc(275*var(--u)),300px)] lg:w-[clamp(150px,calc(275*var(--u)),300px)]"
          />
        </div>

        {/* Left V-Split Frosted Architectural Flank (untouched shape) */}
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

        {/* Right V-Split Frosted Architectural Flank (untouched shape) */}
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

      {/* Layer 5: State 1 (Hero) UI — clean centered headline + bottom caption bar */}
      <div className="kw-hero-ui pointer-events-none absolute inset-0 z-20 flex flex-col justify-between px-4 pb-3.5 pt-5 sm:px-6 sm:pb-4 sm:pt-7 lg:block lg:p-0">
        <h1
          className="font-display overflow-hidden pb-[0.08em] text-center text-[#0F172A] lg:absolute lg:left-[calc(38*var(--u))] lg:right-[calc(38*var(--u))] lg:top-[calc(30*var(--u))]"
          style={{
            fontSize: 'clamp(22px, 5.4vw, 42px)',
            lineHeight: 1.12,
          }}
        >
          <span
            ref={titleInnerRef}
            className="flex flex-col items-center justify-center gap-0.5 sm:flex-row sm:gap-4 lg:gap-[calc(18*var(--u))] lg:text-[clamp(26px,calc(44*var(--u)),50px)]"
          >
            <span className="font-extrabold tracking-[-0.035em] text-[#0F172A]">KITWOSD</span>
            <span
              aria-hidden="true"
              className="hidden h-[0.66em] w-[1.5px] shrink-0 bg-[#22409A]/35 sm:inline-block"
            />
            <span className="bg-gradient-to-r from-[#22409A] via-[#2563EB] to-[#0EA5E9] bg-clip-text font-semibold tracking-[-0.025em] text-transparent">
              Making Things Possible.
            </span>
          </span>
        </h1>

        {/* Bottom 4 Interactive Pillars — full-width 2x2 hairline dock on <lg, mirrored 2-wing V-split bar on lg+ */}
        <div className="pointer-events-auto overflow-hidden rounded-2xl border border-[#CBD5E1]/90 bg-white/94 shadow-[0_16px_38px_-18px_rgba(15,23,42,0.18)] backdrop-blur-md lg:absolute lg:inset-x-0 lg:bottom-[calc(18*var(--u))] lg:overflow-visible lg:rounded-none lg:border-0 lg:bg-transparent lg:px-[calc(38*var(--u))] lg:shadow-none lg:backdrop-blur-none">
          <div className="grid grid-cols-1 lg:grid-cols-2 lg:gap-36 xl:gap-48">
            {HERO_CAPTION_WINGS.map((pair, wingIdx) => (
              <div
                key={wingIdx}
                className={`grid grid-cols-2 divide-x divide-[#E2E8F0] lg:flex lg:items-center lg:justify-between lg:gap-6 lg:divide-x-0 ${wingIdx === 0 ? 'border-b border-[#E2E8F0] lg:border-b-0' : ''
                  }`}
              >
                {pair.map((cap, pairIdx) => {
                  const idx = wingIdx * 2 + pairIdx;
                  return (
                    <div key={cap.num} className="overflow-hidden">
                      <button
                        type="button"
                        ref={(el) => {
                          captionRefs.current[idx] = el;
                        }}
                        onClick={() => onSelectSection?.(cap.sectionId)}
                        className="kw-trace-host group relative flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left transition-colors hover:bg-[#EFF6FF]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#22409A] sm:px-4 sm:py-3 lg:w-auto lg:justify-start lg:gap-[calc(14*var(--u))] lg:rounded-lg lg:px-2 lg:py-1.5 lg:hover:bg-white/60"
                      >
                        {/* Desktop numeral on left */}
                        <span className="font-display hidden shrink-0 font-semibold tabular-nums leading-none tracking-[-0.03em] text-[#22409A]/85 transition-colors group-hover:text-[#22409A] lg:inline-block lg:text-[clamp(22px,calc(28*var(--u)),32px)]">
                          {cap.num}
                        </span>

                        {/* Title + subline with vertical cobalt rule on desktop */}
                        <span className="min-w-0 lg:border-l-[1.5px] lg:border-[#22409A]/30 lg:pl-3 lg:transition-colors lg:group-hover:border-[#22409A]">
                          <span className="font-display block truncate text-[12px] font-bold tracking-[-0.015em] text-[#0F172A] transition-colors group-hover:text-[#22409A] sm:text-[13px] lg:text-[max(12.5px,calc(13.5*var(--u)))]">
                            {cap.title}
                          </span>
                          <span className="mt-0.5 block truncate text-[10.5px] font-medium leading-tight text-[#64748B] sm:text-[11.5px] lg:text-[max(11px,calc(11.5*var(--u)))]">
                            {cap.sub}
                          </span>
                        </span>

                        {/* Mobile/tablet numeral anchored cleanly to right edge of each cell */}
                        <span className="font-display shrink-0 text-[15px] font-semibold tabular-nums leading-none tracking-[-0.02em] text-[#22409A]/75 sm:text-[18px] lg:hidden">
                          {cap.num}
                        </span>

                        <span className="kw-trace hidden lg:block" aria-hidden="true" />
                      </button>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Layer 7: State 2 (Showcase) UI — collision-proof flow stack at every viewport */}
      <div className="pointer-events-none absolute inset-0 z-30 flex flex-col justify-between gap-4 px-4 pb-4 pt-5 sm:px-6 sm:pb-6 sm:pt-8 lg:block lg:p-0">
        {/* Left Copy & Actions Stack (zero overlap on any height) */}
        <div className="flex flex-col items-start gap-3 sm:gap-4 lg:absolute lg:left-[calc(74*var(--u))] lg:top-[calc(64*var(--u))] lg:w-[clamp(260px,calc(310*var(--u)),350px)] lg:gap-[calc(22*var(--u))]">
          <h2
            ref={s2TitleRef}
            className="kw-s2-ui font-display font-bold tracking-[-0.03em] text-[#0F172A]"
            style={{
              fontSize: 'clamp(24px, 5vw, 44px)',
              lineHeight: 1.1,
            }}
          >
            <span className="lg:text-[clamp(26px,calc(38*var(--u)),44px)]">
              The future of
              <br />
              technology{' '}
              <span className="text-[#22409A]">starts here.</span>
            </span>
          </h2>

          <p
            ref={s2BodyRef}
            className="kw-s2-ui max-w-[380px] text-[13px] leading-[1.6] text-[#334155] sm:text-[14.5px] lg:max-w-none lg:text-[max(13px,calc(14.5*var(--u)))]"
          >
            At Kitwosd, we partner closely with businesses to build websites, mobile apps, and
            digital growth — while our Edu-kit hub mentors students with practical skills,
            interview prep, and career guidance to step confidently into tech.
          </p>

          <div ref={s2ArrowRef} className="kw-s2-ui flex flex-wrap items-center gap-3.5 sm:gap-4 lg:pt-1">
            <button
              type="button"
              onClick={() => onSelectSection?.('services')}
              aria-label="Explore Kitwosd services"
              className="kw-cta-sheen group relative inline-flex items-center gap-2 overflow-hidden rounded-xl bg-[#22409A] px-4 py-2.5 font-display text-[13px] font-bold text-white shadow-[0_12px_26px_-10px_rgba(34,64,154,0.5)] transition-colors hover:bg-[#2563EB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A] sm:text-[13.5px]"
            >
              <span className="relative z-10">Explore services</span>
              <ArrowRight className="relative z-10 h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
            </button>
          </div>
        </div>

        {/* Section 2 Three Interactive Photography Cards */}
        <div className="grid grid-cols-3 gap-2 sm:gap-4 lg:absolute lg:bottom-[calc(44*var(--u))] lg:right-[calc(44*var(--u))] lg:flex lg:gap-[calc(19*var(--u))]">
          {S2_CARDS.map((card, idx) => (
            <a
              key={card.id}
              ref={(el) => {
                s2CardRefs.current[idx] = el;
              }}
              href={`/${card.sectionId}`}
              onClick={(e) => {
                e.preventDefault();
                onSelectSection?.(card.sectionId);
              }}
              className="kw-s2-ui kw-stage-card relative block aspect-[4/4.3] overflow-hidden rounded-xl border border-[#22409A]/20 bg-white shadow-[0_22px_50px_-18px_rgba(15,23,42,0.22)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A] sm:aspect-[216/246] lg:aspect-auto lg:h-[calc(246*var(--u))] lg:w-[calc(216*var(--u))]"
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
                    'linear-gradient(to bottom, rgba(15,23,42,0) 42%, rgba(15,23,42,0.78) 100%)',
                }}
              />
              <span className="absolute bottom-2.5 left-2.5 right-2 font-display text-[11px] font-bold leading-tight tracking-[-0.01em] text-white sm:bottom-3.5 sm:left-3.5 sm:text-[13.5px] lg:bottom-[calc(14*var(--u))] lg:left-[calc(16*var(--u))] lg:right-auto lg:text-[max(12px,calc(15*var(--u)))]">
                {card.label}
              </span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}

export default Hero;
