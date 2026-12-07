import { useCallback, useEffect, useRef, useState } from 'react';
import { SITE_INFO } from '../../data/kitwosd';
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

  const animsRef = useRef([]);
  const timersRef = useRef([]);
  const stateRef = useRef('h1'); // logical state: 'h1' | 's2'
  const ribbonTargetRef = useRef(0.18); // continuous 0..1 automatic progress for VideoRibbon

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
    if (stateRef.current === 's2') return;

    if (prefersReducedMotion()) {
      stateRef.current = 's2';
      setPhase('s2');
      return;
    }

    stateRef.current = 's2';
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
    ];
    s2Entries.forEach(({ el, lag }) => {
      trackAnim(el, s2Frames, { delay: 140 + lag, duration: 1050, easing: 'linear' });
    });

    schedule(() => {
      setPhase('s2');
      requestAnimationFrame(() => {
        cancelAllAnims();
      });
    }, 1260);
  }, [cancelAllAnims, clearTimers, schedule, trackAnim]);

  /** Transition State 2 -> State 1 (Hero) smoothly in ~1.25s. */
  const goH1 = useCallback(() => {
    if (stateRef.current === 'h1') return;

    if (prefersReducedMotion()) {
      stateRef.current = 'h1';
      setPhase('h1');
      return;
    }

    stateRef.current = 'h1';
    clearTimers();
    cancelAllAnims();
    setPhase('transitioning');

    const stageH = Math.min(stageRef.current?.clientHeight || window.innerHeight, 680);
    const s2OutFrames = buildSettleKeyframes(stageH * 0.52, true, 'smooth');
    const s2ExitEntries = [
      { el: s2TitleRef.current, lag: 60 },
      { el: s2BodyRef.current, lag: 20 },
      { el: s2ArrowRef.current, lag: 0 },
    ];
    s2ExitEntries.forEach(({ el, lag }) => {
      trackAnim(el, s2OutFrames, { delay: lag, duration: 680, easing: 'linear' });
    });

    playHeroIn(240, false);

    schedule(() => {
      setPhase('h1');
      requestAnimationFrame(() => {
        cancelAllAnims();
      });
    }, 1320);
  }, [cancelAllAnims, clearTimers, playHeroIn, schedule, trackAnim]);

  // Initial Load Sequence + Automatic Ribbon-to-Grid Choreography (zero scroll hijacking)
  useEffect(() => {
    const stage = stageRef.current;
    const reduced = prefersReducedMotion();
    let started = false;
    let inView = true;
    let rafId = null;
    let lastNow = performance.now();
    let cycleSec = 0;

    const RIBBON_SWEEP_SEC = 5.8;
    const GRID_LAND_SEC = 2.4;
    const GRID_HOLD_SEC = 3.6;
    const RETURN_SEC = 2.2;
    const CYCLE_TOTAL = RIBBON_SWEEP_SEC + GRID_LAND_SEC + GRID_HOLD_SEC + RETURN_SEC;

    const startIntro = () => {
      if (started) return;
      started = true;
      setPhase('h1');
      if (!reduced) {
        playHeroIn(0, true);
        schedule(() => {
          if (stateRef.current === 'h1') cancelAllAnims();
        }, 1250);
      }
    };

    const fontsReady = document.fonts?.ready || Promise.resolve();
    fontsReady.then(() => {
      requestAnimationFrame(() => requestAnimationFrame(startIntro));
    });
    const failsafe = schedule(startIntro, 1200);

    const io = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    if (stage) io.observe(stage);

    const tick = (now) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000));
      lastNow = now;

      if (started && !reduced && inView && !document.hidden) {
        cycleSec = (cycleSec + dt) % CYCLE_TOTAL;

        if (cycleSec < RIBBON_SWEEP_SEC) {
          const t = cycleSec / RIBBON_SWEEP_SEC;
          ribbonTargetRef.current = 0.18 + t * 0.42;
          if (stateRef.current !== 'h1') goH1();
        } else if (cycleSec < RIBBON_SWEEP_SEC + GRID_LAND_SEC) {
          const t = (cycleSec - RIBBON_SWEEP_SEC) / GRID_LAND_SEC;
          ribbonTargetRef.current = 0.6 + t * 0.4;
          if (stateRef.current !== 's2') goS2();
        } else if (cycleSec < RIBBON_SWEEP_SEC + GRID_LAND_SEC + GRID_HOLD_SEC) {
          ribbonTargetRef.current = 1;
        } else {
          const t = (cycleSec - RIBBON_SWEEP_SEC - GRID_LAND_SEC - GRID_HOLD_SEC) / RETURN_SEC;
          ribbonTargetRef.current = 1 - t * 0.82;
          if (stateRef.current !== 'h1') goH1();
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    if (!reduced) {
      rafId = requestAnimationFrame(tick);
    }

    return () => {
      clearTimeout(failsafe);
      io.disconnect();
      if (rafId !== null) cancelAnimationFrame(rafId);
      clearTimers();
      cancelAllAnims();
    };
  }, [cancelAllAnims, clearTimers, goH1, goS2, playHeroIn, schedule]);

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
      {/* Layer 1: Scroll-driven 3D Video Ribbon -> 3x2 Grid */}
      <div
        ref={plateH1Ref}
        aria-hidden="true"
        className="kw-plate-h1 pointer-events-none absolute inset-0 origin-center overflow-hidden bg-[#EFF6FF]"
      >
        <VideoRibbon targetRef={ribbonTargetRef} />
      </div>

      {/* Layer 3: Bright Daylight Sky-Alabaster Editorial Shade */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(to bottom, rgba(248,250,252,0.88) 0%, rgba(248,250,252,0.42) 26%, rgba(239,246,255,0.28) 50%, rgba(248,250,252,0.48) 76%, rgba(248,250,252,0.90) 100%)',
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
      </div>
    </section>
  );
}

export default Hero;
