import { useCallback, useEffect, useRef, useState } from 'react';
import { MEDIA, MILESTONES, SITE_INFO } from '../../data/kitwosd';
import { CIN, COUT, prefersReducedMotion, QOUT } from '../../utils/embers';
import { ArrowRight } from '../Primitives';
import SkyFlockLayer from '../SkyFlockLayer';
import VideoRibbon from './VideoRibbon';

const HERO_CAPTIONS = [
  { num: '01', title: 'Web Development', sub: 'Custom sites & web apps', sectionId: 'services' },
  { num: '02', title: 'Mobile Apps', sub: 'Android & iOS builds', sectionId: 'services' },
  { num: '03', title: 'Digital Marketing', sub: 'SEO, ads & online growth', sectionId: 'services' },
  { num: '04', title: 'IT Training', sub: 'Hands-on in Lalitpur', sectionId: 'courses' },
];

const HERO_BRAND_LETTERS = ['K', 'I', 'T', 'W', 'O', 'S', 'D'];
const HERO_CAPTION_WINGS = [HERO_CAPTIONS.slice(0, 2), HERO_CAPTIONS.slice(2, 4)];

/**
 * Two-state Embers-choreographed Kitwosd Hero stage:
 * - State 1 (closed envelope): automatic VideoRibbon -> 3x2 grid cycle inside the backdrop
 * - Scoped wheel/swipe above the V-split envelope flaps transitions State 1 <-> State 2
 * - State 2 (opened envelope): camera pans to collaborative studio plate + 3 service cards
 */
function Hero({ onSelectSection }) {
  // 'pre' | 'h1' | 'transitioning' | 's2'
  const [phase, setPhase] = useState('pre');
  const [heroSettled, setHeroSettled] = useState(() => prefersReducedMotion());

  const stageRef = useRef(null);
  const plateH1Ref = useRef(null);
  const plateS2Ref = useRef(null);
  const fgRef = useRef(null);
  const wordRef = useRef(null);
  const logoMarkRef = useRef(null);
  const flankLRef = useRef(null);
  const flankRRef = useRef(null);
  const titleInnerRef = useRef(null);
  const wingLRef = useRef(null);
  const wingRRef = useRef(null);
  const wingLInnerRef = useRef(null);
  const wingRInnerRef = useRef(null);
  const wingLineRefs = useRef([]);
  const wingItemRefs = useRef([]);
  const captionRefs = useRef([]);

  const s2CardRef = useRef(null);
  const s2TitleRef = useRef(null);
  const s2BodyRef = useRef(null);
  const s2ArrowRef = useRef(null);
  const s2PanelRef = useRef(null);

  const animsRef = useRef([]);
  const timersRef = useRef([]);
  const lockedRef = useRef(true);
  const stateRef = useRef('h1'); // logical target: 'h1' | 's2'
  const ribbonTargetRef = useRef(0.15); // automatic 0..1 progress inside State 1
  const ribbonExitRef = useRef(0); // 0 -> 1 staggered dissolve of 3-2-1 cards into Welcome headline
  const welcomeRef = useRef(null);
  const welcomeRingRef = useRef(null);
  const welcomeFlareRef = useRef(null);
  const welcomeHaloRef = useRef(null);
  const welcomeRuleTopRef = useRef(null);
  const welcomeRuleBotRef = useRef(null);
  const welcomeLineRef = useRef(null);
  const welcomeBrandRef = useRef(null);
  const welcomeLetterRefs = useRef([]);
  const welcomeGlintRef = useRef(null);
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
        { delay, duration, easing: COUT }
      );
      trackAnim(
        p2,
        [
          { transform: p2Start, opacity: forward ? 0 : 1 },
          { transform: p2End, opacity: forward ? 1 : 0 },
        ],
        { delay, duration, easing: COUT }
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
        { delay: baseOffset + 300, duration: 620, easing: COUT }
      );
      if (!includeInitialChrome) {
        trackAnim(
          wingLRef.current,
          [
            { opacity: 0, transform: 'translate3d(-32px, 10px, 0)' },
            { opacity: 1, transform: 'translate3d(0, 0, 0)' },
          ],
          { delay: baseOffset + 260, duration: 760, easing: COUT }
        );
        trackAnim(
          wingRRef.current,
          [
            { opacity: 0, transform: 'translate3d(32px, 10px, 0)' },
            { opacity: 1, transform: 'translate3d(0, 0, 0)' },
          ],
          { delay: baseOffset + 320, duration: 760, easing: COUT }
        );
      }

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
    trackAnim(
      wingLRef.current,
      [
        { opacity: 1, transform: 'translate3d(0, 0, 0)' },
        { opacity: 0, transform: 'translate3d(-28px, 0, 0)' },
      ],
      { delay: 0, duration: 320, easing: CIN }
    );
    trackAnim(
      wingRRef.current,
      [
        { opacity: 1, transform: 'translate3d(0, 0, 0)' },
        { opacity: 0, transform: 'translate3d(28px, 0, 0)' },
      ],
      { delay: 30, duration: 320, easing: CIN }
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
      [
        { transform: 'translate3d(0, 0, 0)', opacity: 1 },
        { transform: 'translate3d(-52%, 0, 0)', opacity: 0 },
      ],
      { delay: 20, duration: 500, easing: CIN }
    );
    trackAnim(
      flankRRef.current,
      [
        { transform: 'translate3d(0, 0, 0)', opacity: 1 },
        { transform: 'translate3d(52%, 0, 0)', opacity: 0 },
      ],
      { delay: 70, duration: 480, easing: CIN }
    );

    trackAnim(
      s2CardRef.current,
      [
        { opacity: 0, transform: 'translate3d(0, 36px, 0) scale(0.97)' },
        { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' },
      ],
      { delay: 180, duration: 780, easing: QOUT }
    );
    trackAnim(
      s2PanelRef.current,
      [
        { opacity: 0, transform: 'translate3d(0, 42px, 0) scale(0.97)' },
        { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' },
      ],
      { delay: 280, duration: 820, easing: QOUT }
    );

    [
      { el: s2TitleRef.current, delay: 260 },
      { el: s2BodyRef.current, delay: 330 },
      { el: s2ArrowRef.current, delay: 400 },
    ].forEach(({ el, delay }) => {
      trackAnim(
        el,
        [
          { opacity: 0, transform: 'translate3d(0, 16px, 0)' },
          { opacity: 1, transform: 'translate3d(0, 0, 0)' },
        ],
        { delay, duration: 620, easing: COUT }
      );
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

    [
      { el: s2ArrowRef.current, delay: 0 },
      { el: s2BodyRef.current, delay: 25 },
      { el: s2TitleRef.current, delay: 50 },
    ].forEach(({ el, delay }) => {
      trackAnim(
        el,
        [
          { opacity: 1, transform: 'translate3d(0, 0, 0)' },
          { opacity: 0, transform: 'translate3d(0, -10px, 0)' },
        ],
        { delay, duration: 260, easing: CIN }
      );
    });

    trackAnim(
      s2PanelRef.current,
      [
        { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' },
        { opacity: 0, transform: 'translate3d(0, 28px, 0) scale(0.97)' },
      ],
      { delay: 40, duration: 420, easing: CIN }
    );
    trackAnim(
      s2CardRef.current,
      [
        { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' },
        { opacity: 0, transform: 'translate3d(0, 24px, 0) scale(0.97)' },
      ],
      { delay: 80, duration: 420, easing: CIN }
    );

    runCamera(false, 100, 980);
    playHeroIn(240, false);

    schedule(() => {
      setPhase('h1');
      setHeroSettled(true);
      requestAnimationFrame(() => {
        cancelAllAnims();
        lockedRef.current = false;
        inertiaUntilRef.current = performance.now() + 220;
      });
    }, 1320);
  }, [cancelAllAnims, clearTimers, playHeroIn, runCamera, schedule, trackAnim]);

  // Initial Load Sequence + Automatic Ribbon-to-Grid Cycle strictly inside State 1 (closed envelope)
  useEffect(() => {
    const stage = stageRef.current;
    const reduced = prefersReducedMotion();
    let started = false;
    let inView = true;
    let rafId = null;
    let lastNow = performance.now();
    let cycleSec = 0;
    let wingSec = 0;
    let wingFocus = 0;

    const FORWARD_SEC = 3.8;
    const EXIT_START_SEC = 3.95;
    const EXIT_DURATION = 1.15;
    const WELCOME_START_SEC = 4.25;
    const WELCOME_DURATION = 1.10;
    const WING_START_SEC = 5.20;
    const WING_DURATION = 1.35;
    const TOTAL_INTRO_SEC = Math.max(
      EXIT_START_SEC + EXIT_DURATION,
      WING_START_SEC + WING_DURATION,
      WELCOME_START_SEC + WELCOME_DURATION
    );
    const CURVE_STEPS = 120;
    // Smooth cinematic speed ramp: glides through the near arc, then eases cleanly into the 3-2-1 settle
    const timeAtC = [0];
    for (let i = 1; i <= CURVE_STEPS; i++) {
      const c = (i - 0.5) / CURVE_STEPS;
      const slow = 1 + 4.8 * Math.exp(-(((c - 0.2) / 0.095) ** 2));
      const endEase = 1 + 0.55 * Math.exp(-(((1 - c) / 0.14) ** 2)) + 0.2 * Math.exp(-((c / 0.08) ** 2));
      timeAtC.push(timeAtC[i - 1] + slow * endEase);
    }
    const totalT = timeAtC[CURVE_STEPS];
    const cinematicCurve = (t) => {
      const target = Math.min(1, Math.max(0, t)) * totalT;
      let k = 0;
      while (k < CURVE_STEPS - 1 && timeAtC[k + 1] < target) k++;
      const spanT = timeAtC[k + 1] - timeAtC[k] || 1;
      return (k + (target - timeAtC[k]) / spanT) / CURVE_STEPS;
    };

    const startIntro = () => {
      if (started) return;
      started = true;
      setPhase('h1');
      if (reduced) {
        ribbonTargetRef.current = 1;
        ribbonExitRef.current = 1;
        if (welcomeRef.current) {
          welcomeRef.current.style.opacity = '1';
          welcomeRef.current.style.filter = 'none';
        }
        if (welcomeHaloRef.current) {
          welcomeHaloRef.current.style.opacity = '1';
          welcomeHaloRef.current.style.transform = 'scale(1)';
        }
        if (welcomeRingRef.current) {
          welcomeRingRef.current.style.opacity = '0';
        }
        if (welcomeFlareRef.current) {
          welcomeFlareRef.current.style.opacity = '0';
        }
        [welcomeRuleTopRef.current, welcomeRuleBotRef.current].forEach((el) => {
          if (el) {
            el.style.opacity = '1';
            el.style.transform = 'scaleX(1)';
          }
        });
        if (welcomeLineRef.current) {
          welcomeLineRef.current.style.opacity = '1';
          welcomeLineRef.current.style.transform = 'none';
          welcomeLineRef.current.style.letterSpacing = '-0.025em';
        }
        if (welcomeBrandRef.current) {
          welcomeBrandRef.current.style.letterSpacing = '0.04em';
        }
        welcomeLetterRefs.current.forEach((el) => {
          if (el) {
            el.style.opacity = '1';
            el.style.transform = 'none';
          }
        });
        if (welcomeGlintRef.current) {
          welcomeGlintRef.current.style.opacity = '0';
        }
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
      let settled = false;

      if (started && !reduced && inView && !document.hidden && stateRef.current === 'h1') {
        cycleSec = Math.min(TOTAL_INTRO_SEC, cycleSec + dt);
        const ribbonT = Math.min(1, cycleSec / FORWARD_SEC);
        ribbonTargetRef.current =
          cycleSec >= FORWARD_SEC ? 1 : 0.15 + cinematicCurve(ribbonT) * 0.85;

        if (cycleSec > EXIT_START_SEC) {
          ribbonExitRef.current = Math.min(1, (cycleSec - EXIT_START_SEC) / EXIT_DURATION);
        } else {
          ribbonExitRef.current = 0;
        }

        // Overlap wing entrance smoothly as the final 3-2-1 cards settle
        if (cycleSec > WING_START_SEC) {
          wingSec = Math.min(WING_DURATION, cycleSec - WING_START_SEC);
          wingFocus = wingSec / WING_DURATION;
        } else {
          wingFocus = 0;
        }

        const welcomeRaw =
          cycleSec > WELCOME_START_SEC
            ? Math.min(1, (cycleSec - WELCOME_START_SEC) / WELCOME_DURATION)
            : 0;
        const welcomeEase = 1 - (1 - welcomeRaw) ** 4;
        // Convergence shockwave ring & optical flare triggered as the 6 cards implode into center
        const burstRaw =
          cycleSec > EXIT_START_SEC + 0.35
            ? Math.min(1, (cycleSec - (EXIT_START_SEC + 0.35)) / 0.95)
            : 0;
        const ringEase = 1 - (1 - burstRaw) ** 3;
        const ringAlpha = burstRaw > 0 && burstRaw < 1 ? Math.sin(burstRaw * Math.PI) * 0.72 : 0;
        if (welcomeRingRef.current) {
          welcomeRingRef.current.style.opacity = ringAlpha.toFixed(3);
          welcomeRingRef.current.style.transform = `translate3d(-50%, -50%, 0) scale(${(0.18 + ringEase * 1.45).toFixed(4)})`;
        }
        const flareAlpha = burstRaw > 0 && burstRaw < 0.75 ? Math.sin((burstRaw / 0.75) * Math.PI) * 0.95 : 0;
        if (welcomeFlareRef.current) {
          welcomeFlareRef.current.style.opacity = flareAlpha.toFixed(3);
          welcomeFlareRef.current.style.transform = `translate3d(-50%, -50%, 0) scale(${(0.35 + ringEase * 0.95).toFixed(4)})`;
        }
        if (welcomeRef.current) {
          welcomeRef.current.style.opacity = welcomeRaw > 0 ? '1' : '0';
          welcomeRef.current.style.transform =
            welcomeEase >= 0.999
              ? 'none'
              : `perspective(900px) scale(${(0.88 + 0.12 * welcomeEase).toFixed(4)}) rotateX(${(7 * (1 - welcomeEase)).toFixed(2)}deg)`;
        }
        if (welcomeHaloRef.current) {
          welcomeHaloRef.current.style.opacity = welcomeEase.toFixed(3);
          welcomeHaloRef.current.style.transform = `scale(${(0.75 + 0.25 * welcomeEase).toFixed(4)})`;
        }
        const ruleT = Math.min(1, Math.max(0, (welcomeRaw - 0.1) / 0.55));
        const ruleEase = 1 - (1 - ruleT) ** 3;
        [welcomeRuleTopRef.current, welcomeRuleBotRef.current].forEach((el) => {
          if (!el) return;
          el.style.opacity = ruleEase.toFixed(3);
          el.style.transform = `scaleX(${ruleEase.toFixed(4)})`;
        });
        const lineT = Math.min(1, welcomeRaw / 0.48);
        const lineEase = 1 - (1 - lineT) ** 4;
        if (welcomeLineRef.current) {
          welcomeLineRef.current.style.opacity = lineEase.toFixed(3);
          welcomeLineRef.current.style.transform =
            lineEase >= 0.999
              ? 'none'
              : `translate3d(0, ${(108 * (1 - lineEase)).toFixed(2)}%, 0)`;
          welcomeLineRef.current.style.letterSpacing = `${(-0.025 + 0.085 * (1 - lineEase)).toFixed(4)}em`;
        }
        const brandT = Math.min(1, Math.max(0, (welcomeRaw - 0.08) / 0.72));
        const brandEase = 1 - (1 - brandT) ** 4;
        if (welcomeBrandRef.current) {
          welcomeBrandRef.current.style.letterSpacing = `${(0.04 + 0.1 * (1 - brandEase)).toFixed(4)}em`;
        }
        welcomeLetterRefs.current.forEach((el, idx) => {
          if (!el) return;
          const lStart = 0.08 + idx * 0.055;
          const lT = Math.min(1, Math.max(0, (welcomeRaw - lStart) / 0.44));
          const lEase = 1 - (1 - lT) ** 4;
          el.style.opacity = lEase.toFixed(3);
          el.style.transform =
            lEase >= 0.999
              ? 'none'
              : `translate3d(0, ${(112 * (1 - lEase)).toFixed(2)}%, 0) scale(${(0.92 + 0.08 * lEase).toFixed(4)})`;
        });
        const glintT = Math.min(1, Math.max(0, (welcomeRaw - 0.52) / 0.46));
        const glintPos = -120 + glintT * 340;
        const glintAlpha = Math.sin(glintT * Math.PI);
        if (welcomeGlintRef.current) {
          welcomeGlintRef.current.style.opacity = glintT > 0 && glintT < 1 ? glintAlpha.toFixed(3) : '0';
          welcomeGlintRef.current.style.backgroundPosition = `${glintPos.toFixed(1)}% 0`;
        }

        if (cycleSec >= TOTAL_INTRO_SEC) {
          wingFocus = 1;
          settled = true;
          setHeroSettled(true);
        }

        const eased = 1 - (1 - wingFocus) ** 3;
        const wingOpacity = eased.toFixed(3);
        const wingShift = (36 * (1 - eased)).toFixed(2);
        const wingScale = (0.95 + 0.05 * eased).toFixed(4);
        const wingBlur = (3 * (1 - eased)).toFixed(2);
        const barScale = eased.toFixed(3);
        if (wingLInnerRef.current) {
          wingLInnerRef.current.style.opacity = wingFocus > 0 ? '1' : '0';
        }
        if (wingRInnerRef.current) {
          wingRInnerRef.current.style.opacity = wingOpacity;
          wingRInnerRef.current.style.transform =
            eased >= 0.999 ? 'none' : `translate3d(${wingShift}px, 0, 0) scale(${wingScale})`;
          wingRInnerRef.current.style.filter = wingBlur > 0.05 ? `blur(${wingBlur}px)` : 'none';
          wingRInnerRef.current.style.setProperty('--wing-p', barScale);
        }

        // Masked line-by-line drop animation for Kitwosd's left-wing statement
        const lineStarts = [0.0, 0.1, 0.2, 0.34, 0.48];
        wingLineRefs.current.forEach((el, idx) => {
          if (!el) return;
          const start = lineStarts[idx] ?? 0;
          const u = Math.min(1, Math.max(0, (wingFocus - start) / 0.44));
          const dropOut = 1 - (1 - u) ** 3;
          const dropY = (-108 * (1 - dropOut)).toFixed(2);
          el.style.opacity = dropOut.toFixed(3);
          el.style.transform = u >= 0.999 ? 'none' : `translate3d(0, ${dropY}%, 0)`;
        });

        // Sequential 1 -> 2 -> 3 popup animation for the right-wing capability cards
        const itemStarts = [0.12, 0.38, 0.64];
        wingItemRefs.current.forEach((el, idx) => {
          if (!el) return;
          const start = itemStarts[idx] ?? 0;
          const u = Math.min(1, Math.max(0, (wingFocus - start) / 0.36));
          const popOut = 1 - (1 - u) ** 3;
          const back = u === 1 ? 1 : 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2;
          const itemScale = (0.84 + 0.16 * back).toFixed(4);
          const itemY = (22 * (1 - popOut)).toFixed(2);
          el.style.opacity = popOut.toFixed(3);
          el.style.transform =
            u >= 0.999 ? 'none' : `translate3d(0, ${itemY}px, 0) scale(${itemScale})`;
        });
      }

      rafId = settled ? null : requestAnimationFrame(tick);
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
      const ySvg = 335 - distFromCenter * 300;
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
      className={`kw-stage relative h-[calc(100svh-var(--header-h))] max-h-[660px] min-h-[540px] w-full overflow-hidden border-b border-[#E2E8F0] bg-[#EFF6FF] sm:max-h-[760px] sm:min-h-[600px] lg:max-h-none lg:min-h-[440px] ${stageStateClass}`}
    >
      {/* Layer 0: Clean Animated Architectural Daylight Backdrop */}
      <div
        aria-hidden="true"
        className="kw-aura-breath pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 68% 54% at 50% 34%, rgba(147,197,253,0.38) 0%, rgba(219,234,254,0.26) 44%, transparent 78%)',
        }}
      />
      <div
        aria-hidden="true"
        className="kw-arch-grid pointer-events-none absolute inset-0 opacity-45 [mask-image:radial-gradient(ellipse_82%_74%_at_50%_40%,#000_25%,transparent_100%)]"
      />
      {/* Layer 2: Section 2 Plate */}
      <img
        ref={plateS2Ref}
        src={MEDIA.tableCollab}
        alt="Kitwosd collaborative product table"
        decoding="async"
        className="kw-plate-s2 pointer-events-none absolute inset-0 h-full w-full origin-center object-cover object-center"
      />

      {/* Layer 3: Bright Daylight Sky-Alabaster Editorial Shade (veils background photos while keeping ribbon cards crisp) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(to bottom, rgba(248,250,252,0.82) 0%, rgba(248,250,252,0.36) 28%, rgba(239,246,255,0.28) 52%, rgba(248,250,252,0.48) 78%, rgba(248,250,252,0.92) 100%)',
        }}
      />

      {/* Layer 3B: Architectural V-Chevron Beams (visible throughout closed-envelope State 1) */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 760"
        preserveAspectRatio="none"
        className={`pointer-events-none absolute inset-0 z-[2] h-full w-full transition-opacity duration-500 ${
          phase === 's2' ? 'opacity-0' : 'opacity-95'
        }`}
      >
        <defs>
          <linearGradient id="kwStageBeam" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3B82F6" stopOpacity="0" />
            <stop offset="45%" stopColor="#22409A" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#0EA5E9" stopOpacity="0.9" />
          </linearGradient>
        </defs>
        <path
          d="M 120 40 L 720 610 L 1320 40"
          fill="none"
          stroke="rgba(34,64,154,0.16)"
          strokeWidth="1.4"
        />
        <path
          d="M 280 20 L 720 470 L 1160 20"
          fill="none"
          stroke="rgba(14,165,233,0.14)"
          strokeWidth="1.2"
        />
        <path
          d="M 120 40 L 720 610"
          fill="none"
          stroke="url(#kwStageBeam)"
          strokeWidth="2.2"
          strokeLinecap="round"
          className="kw-chevron-pulse"
        />
        <path
          d="M 1320 40 L 720 610"
          fill="none"
          stroke="url(#kwStageBeam)"
          strokeWidth="2.2"
          strokeLinecap="round"
          className="kw-chevron-pulse"
        />
        <path
          d="M 280 20 L 720 470"
          fill="none"
          stroke="url(#kwStageBeam)"
          strokeWidth="1.8"
          strokeLinecap="round"
          className="kw-chevron-pulse-delay"
        />
        <path
          d="M 1160 20 L 720 470"
          fill="none"
          stroke="url(#kwStageBeam)"
          strokeWidth="1.8"
          strokeLinecap="round"
          className="kw-chevron-pulse-delay"
        />
      </svg>

      {/* Layer 3C: Living Daylight Sky Flock shown softly after Hero intro finishes */}
      <SkyFlockLayer
        containerRef={stageRef}
        variant="hero"
        active={phase === 'h1' && heroSettled}
        enableRandomEvents
        obstacleRadius={145}
        className="z-[3]"
      />

      {/* Layer 1: Automatic VideoRibbon -> 3x2 Grid inside State 1 (renders crisp above the background veil) */}
      <div
        ref={plateH1Ref}
        aria-hidden="true"
        className="kw-plate-h1 pointer-events-none absolute inset-0 origin-center overflow-hidden"
      >
        <VideoRibbon targetRef={ribbonTargetRef} exitRef={ribbonExitRef} active={phase !== 's2'} />
      </div>

      {/* Layer 1B: Centered "Welcome to KITWOSD" headline revealed cleanly after the 3-2-1 cards dissolve */}
      <div
        aria-hidden={phase === 's2'}
        className={`pointer-events-none absolute inset-x-0 top-[7%] z-[25] flex justify-center px-4 text-center transition-opacity duration-300 sm:top-[12%] lg:z-[5] lg:top-[21%] ${
          phase === 's2' ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <div
          ref={welcomeRef}
          className="relative flex flex-col items-center"
          style={{ opacity: 0 }}
        >
          <div
            ref={welcomeRingRef}
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-56 w-56 rounded-full border border-[#2563EB]/45 shadow-[0_0_40px_rgba(37,99,235,0.28)] will-change-transform sm:h-72 sm:w-72"
            style={{ opacity: 0, transform: 'translate3d(-50%, -50%, 0) scale(0.18)' }}
          />
          <div
            ref={welcomeFlareRef}
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-44 w-44 rounded-full will-change-transform sm:h-60 sm:w-60"
            style={{
              opacity: 0,
              transform: 'translate3d(-50%, -50%, 0) scale(0.35)',
              background:
                'radial-gradient(circle, rgba(255,255,255,0.95) 0%, rgba(147,197,253,0.6) 42%, transparent 72%)',
            }}
          />
          <div
            ref={welcomeHaloRef}
            aria-hidden="true"
            className="pointer-events-none absolute -inset-x-14 -inset-y-8 -z-10 rounded-full will-change-transform"
            style={{
              opacity: 0,
              transform: 'scale(0.75)',
              background:
                'radial-gradient(ellipse 70% 60% at 50% 52%, rgba(147,197,253,0.34) 0%, rgba(219,234,254,0.16) 50%, transparent 78%)',
            }}
          />

          <div
            ref={welcomeRuleTopRef}
            aria-hidden="true"
            className="relative mb-3 h-[2px] w-28 origin-center overflow-hidden bg-gradient-to-r from-transparent via-[#22409A]/35 to-transparent will-change-transform sm:w-40"
            style={{ opacity: 0, transform: 'scaleX(0)' }}
          >
            <span className="kw-rule-sweep pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-[#0EA5E9] to-transparent" />
          </div>

          <div className="overflow-hidden py-0.5">
            <p
              ref={welcomeLineRef}
              className="font-display text-2xl font-medium tracking-[-0.025em] text-[#0F172A] will-change-transform sm:text-4xl lg:text-[clamp(1.75rem,3.1vw,2.75rem)]"
              style={{ opacity: 0, transform: 'translate3d(0, 108%, 0)' }}
            >
              Welcome to
            </p>
          </div>

          <div className="relative mt-1 overflow-hidden px-2 py-1">
            <h2
              ref={welcomeBrandRef}
              className="font-display flex items-center justify-center text-5xl font-extrabold leading-none tracking-[0.04em] sm:text-6xl lg:text-[clamp(3.25rem,6.4vw,5.5rem)]"
            >
              {HERO_BRAND_LETTERS.map((letter, idx) => (
                <span
                  key={letter + idx}
                  ref={(el) => {
                    welcomeLetterRefs.current[idx] = el;
                  }}
                  className="inline-block bg-gradient-to-b from-[#1E3A8A] via-[#2563EB] to-[#0EA5E9] bg-clip-text text-transparent will-change-transform"
                  style={{ opacity: 0, transform: 'translate3d(0, 112%, 0) scale(0.92)' }}
                >
                  {letter}
                </span>
              ))}
            </h2>
            <span
              ref={welcomeGlintRef}
              aria-hidden="true"
              className="font-display pointer-events-none absolute inset-0 flex items-center justify-center bg-clip-text text-5xl font-extrabold leading-none tracking-[0.04em] text-transparent sm:text-6xl lg:text-[clamp(3.25rem,6.4vw,5.5rem)]"
              style={{
                opacity: 0,
                backgroundImage:
                  'linear-gradient(112deg, transparent 36%, rgba(255,255,255,0.92) 50%, transparent 64%)',
                backgroundSize: '220% 100%',
                backgroundPosition: '-120% 0',
              }}
            >
              KITWOSD
            </span>
          </div>

          <div
            ref={welcomeRuleBotRef}
            aria-hidden="true"
            className="relative mt-3.5 h-[2px] w-40 origin-center overflow-hidden bg-gradient-to-r from-transparent via-[#0EA5E9]/45 to-transparent will-change-transform sm:w-56"
            style={{ opacity: 0, transform: 'scaleX(0)' }}
          >
            <span className="kw-rule-sweep-rev pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-[#22409A] to-transparent" />
          </div>

          <div
            className={`mt-4 flex max-w-[340px] flex-col items-center gap-3 sm:max-w-[440px] lg:hidden ${
              phase === 's2' ? 'pointer-events-none' : 'pointer-events-auto'
            }`}
          >
            <p className="text-[13px] font-medium leading-relaxed text-[#334155] sm:text-[14.5px]">
              Making things possible — custom web, mobile apps &amp; career-ready IT training in Lalitpur.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => onSelectSection?.('services')}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#22409A] px-4 py-2 font-display text-[12px] font-semibold text-white shadow-[0_12px_26px_-10px_rgba(34,64,154,0.55)] transition-all hover:bg-[#1B337A]"
              >
                <span>Our Services</span>
                <span aria-hidden="true">→</span>
              </button>
              <button
                type="button"
                onClick={() => onSelectSection?.('courses')}
                className="inline-flex items-center rounded-full border border-[#22409A]/25 bg-white/95 px-4 py-2 font-display text-[12px] font-semibold text-[#0F172A] shadow-sm transition-all hover:border-[#22409A] hover:text-[#22409A]"
              >
                Edu-kit Courses
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Layer 4: Foreground Box (V-Split Flanks + Wax-Seal Logo Emblem at the V Apex) */}
      <div
        ref={fgRef}
        className="kw-fg pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[58%] overflow-hidden sm:h-[56%] lg:h-[min(100%,calc(720*var(--s)))]"
      >
        {/* Mobile/Tablet lower frosted apron beneath the elevated V-flanks */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-[120px] bg-gradient-to-b from-[#DBEAFE]/92 to-[#EFF6FF]/96 sm:h-[86px] lg:hidden"
        />
        {/* Left V-Split Frosted Architectural Flank */}
        <div
          ref={flankLRef}
          aria-hidden="true"
          className="absolute bottom-[118px] left-0 h-[52%] w-full sm:bottom-[84px] sm:h-[52%] lg:bottom-0 lg:h-[56%]"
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
            <polygon points="0,35 720,335 720,420 0,420" fill="url(#kwFlankL)" />
            <line x1="0" y1="35" x2="720" y2="335" stroke="#22409A" strokeWidth="2.4" strokeOpacity="0.48" />
          </svg>
        </div>

        {/* Right V-Split Frosted Architectural Flank */}
        <div
          ref={flankRRef}
          aria-hidden="true"
          className="absolute bottom-[118px] left-0 h-[52%] w-full sm:bottom-[84px] sm:h-[52%] lg:bottom-0 lg:h-[56%]"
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
            <polygon points="1440,35 720,335 720,420 1440,420" fill="url(#kwFlankR)" />
            <line x1="1440" y1="35" x2="720" y2="335" stroke="#0EA5E9" strokeWidth="2.4" strokeOpacity="0.58" />
          </svg>
        </div>

        {/* Scaled-down Logo Seal anchored right over the V apex (clears 2x2 mobile dock cleanly) */}
        <div
          ref={wordRef}
          className="absolute inset-x-0 bottom-[31%] z-10 flex items-center justify-center sm:bottom-[26%] lg:bottom-[4.5%]"
        >
          <img
            ref={logoMarkRef}
            src={SITE_INFO.logo}
            alt=""
            aria-hidden="true"
            decoding="async"
            className="h-[68px] w-[68px] rounded-full object-contain shadow-[0_14px_34px_-8px_rgba(34,64,154,0.45)] ring-[3px] ring-white/95 sm:h-[88px] sm:w-[88px] lg:h-[clamp(98px,calc(154*var(--u)),168px)] lg:w-[clamp(98px,calc(154*var(--u)),168px)]"
          />
        </div>
      </div>

      {/* Layer 5: State 1 (Hero) UI — side wings aligned with navbar edges + bottom caption bar */}
      <div className="kw-hero-ui pointer-events-none absolute inset-0 z-20 flex flex-col justify-end px-4 pb-3.5 pt-5 sm:px-6 sm:pb-4 sm:pt-7 lg:px-10 lg:py-0">
        <div className="hidden lg:relative lg:mx-auto lg:block lg:h-full lg:w-full lg:max-w-[1340px]">
          {/* Left Wing: High-Impact Architectural Headline & CTAs (lg+ only) */}
          <div
            ref={wingLRef}
            className={`lg:absolute lg:left-0 lg:top-[11%] lg:w-[22%] lg:max-w-[280px] transition-opacity duration-300 ${
              phase === 's2' ? 'pointer-events-none opacity-0' : 'pointer-events-auto opacity-100'
            }`}
          >
          <div ref={wingLInnerRef} className="will-change-transform">
            <h2 className="font-display text-[clamp(28px,calc(38*var(--u)),44px)] font-extrabold leading-[1.04] tracking-[-0.035em] text-[#0F172A]">
              <span className="block overflow-hidden">
                <span
                  ref={(el) => {
                    wingLineRefs.current[0] = el;
                  }}
                  className="block will-change-transform"
                >
                  Making
                </span>
              </span>
              <span className="block overflow-hidden">
                <span
                  ref={(el) => {
                    wingLineRefs.current[1] = el;
                  }}
                  className="block will-change-transform"
                >
                  Things
                </span>
              </span>
              <span className="block overflow-hidden">
                <span
                  ref={(el) => {
                    wingLineRefs.current[2] = el;
                  }}
                  className="block bg-gradient-to-r from-[#22409A] via-[#0EA5E9] to-[#0F766E] bg-clip-text text-transparent will-change-transform"
                >
                  Possible.
                </span>
              </span>
            </h2>
            <div className="mt-3 max-w-[280px] overflow-hidden">
              <p
                ref={(el) => {
                  wingLineRefs.current[3] = el;
                }}
                className="text-[13px] font-medium leading-relaxed text-[#334155] will-change-transform"
              >
                Kitwosd IT Support Center &amp; Edu-kit Hub — custom web, apps &amp; career-ready tech training.
              </p>
            </div>
            <div className="mt-4 overflow-hidden py-1">
              <div
                ref={(el) => {
                  wingLineRefs.current[4] = el;
                }}
                className="flex flex-wrap items-center gap-2.5 will-change-transform"
              >
                <button
                  type="button"
                  onClick={() => onSelectSection?.('services')}
                  className="group inline-flex items-center gap-2 rounded-full bg-[#22409A] px-4.5 py-2.5 text-[12px] font-semibold text-white shadow-[0_14px_30px_-10px_rgba(34,64,154,0.6)] transition-all hover:-translate-y-0.5 hover:bg-[#1B337A]"
                >
                  <span>Our Services</span>
                  <span className="transition-transform group-hover:translate-x-0.5" aria-hidden="true">→</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSelectSection?.('courses')}
                  className="inline-flex items-center rounded-full border border-[#22409A]/25 bg-white/80 px-4 py-2.5 text-[12px] font-semibold text-[#0F172A] backdrop-blur-sm transition-all hover:-translate-y-0.5 hover:border-[#22409A] hover:text-[#22409A]"
                >
                  Edu-kit Courses
                </button>
              </div>
            </div>
          </div>
        </div>

          {/* Right Wing: Kinetic Studio Capability Matrix (lg+ only) */}
          <div
            ref={wingRRef}
            className={`lg:absolute lg:right-0 lg:top-[11%] lg:w-[22%] lg:max-w-[280px] transition-opacity duration-300 ${
              phase === 's2' ? 'pointer-events-none opacity-0' : 'pointer-events-auto opacity-100'
            }`}
          >
          <div ref={wingRInnerRef} className="will-change-transform" style={{ '--wing-p': 0 }}>
            <div className="text-[10.5px] font-bold uppercase tracking-[0.15em] text-[#475569]">
              What We Deliver
            </div>

            <div className="mt-3 space-y-2.5">
              <div
                ref={(el) => {
                  wingItemRefs.current[0] = el;
                }}
                className="will-change-transform"
              >
                <button
                  type="button"
                  onClick={() => onSelectSection?.('services')}
                  className="group relative block w-full overflow-hidden rounded-xl bg-white/75 px-3.5 py-2.5 text-left shadow-[0_8px_24px_-16px_rgba(15,23,42,0.2)] backdrop-blur-md transition-all hover:-translate-x-1 hover:bg-white/95"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-baseline gap-2.5">
                      <span className="font-display text-[13px] font-bold tabular-nums text-[#22409A]">01</span>
                      <span className="font-display text-[14.5px] font-bold tracking-[-0.015em] text-[#0F172A] group-hover:text-[#22409A]">
                        Web, Mobile &amp; SEO
                      </span>
                    </div>
                    <span className="text-[12px] font-bold text-[#22409A] opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-100" aria-hidden="true">→</span>
                  </div>
                  <div className="mt-0.5 pl-6 text-[11px] font-medium text-[#64748B]">
                    MERN · Django · Flutter · Marketing
                  </div>
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-0 h-[2px] w-full origin-left bg-[#22409A]"
                    style={{ transform: 'scaleX(var(--wing-p, 1))' }}
                  />
                </button>
              </div>

              <div
                ref={(el) => {
                  wingItemRefs.current[1] = el;
                }}
                className="will-change-transform"
              >
                <button
                  type="button"
                  onClick={() => onSelectSection?.('team')}
                  className="group relative block w-full overflow-hidden rounded-xl bg-white/75 px-3.5 py-2.5 text-left shadow-[0_8px_24px_-16px_rgba(15,23,42,0.2)] backdrop-blur-md transition-all hover:-translate-x-1 hover:bg-white/95"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-baseline gap-2.5">
                      <span className="font-display text-[13px] font-bold tabular-nums text-[#0F766E]">02</span>
                      <span className="font-display text-[14.5px] font-bold tracking-[-0.015em] text-[#0F172A] group-hover:text-[#0F766E]">
                        Engineering Team
                      </span>
                    </div>
                    <span className="text-[12px] font-bold text-[#0F766E] opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-100" aria-hidden="true">→</span>
                  </div>
                  <div className="mt-0.5 pl-6 text-[11px] font-medium text-[#64748B]">
                    MERN · Django · Flutter Specialists
                  </div>
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-0 h-[2px] w-full origin-left bg-[#0F766E]"
                    style={{ transform: 'scaleX(var(--wing-p, 1))' }}
                  />
                </button>
              </div>

              <div
                ref={(el) => {
                  wingItemRefs.current[2] = el;
                }}
                className="will-change-transform"
              >
                <button
                  type="button"
                  onClick={() => onSelectSection?.('courses')}
                  className="group relative block w-full overflow-hidden rounded-xl bg-white/75 px-3.5 py-2.5 text-left shadow-[0_8px_24px_-16px_rgba(15,23,42,0.2)] backdrop-blur-md transition-all hover:-translate-x-1 hover:bg-white/95"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-baseline gap-2.5">
                      <span className="font-display text-[13px] font-bold tabular-nums text-[#B45309]">03</span>
                      <span className="font-display text-[14.5px] font-bold tracking-[-0.015em] text-[#0F172A] group-hover:text-[#B45309]">
                        Edu-kit Tech Academy
                      </span>
                    </div>
                    <span className="text-[12px] font-bold text-[#B45309] opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-100" aria-hidden="true">→</span>
                  </div>
                  <div className="mt-0.5 pl-6 text-[11px] font-medium text-[#64748B]">
                    6 Career-Ready Mentorship Tracks
                  </div>
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-0 h-[2px] w-full origin-left bg-[#B45309]"
                    style={{ transform: 'scaleX(var(--wing-p, 1))' }}
                  />
                </button>
              </div>
            </div>
          </div>
          </div>
        </div>

        {/* Bottom 4 Interactive Pillars — full-width 2x2 hairline dock on <lg, mirrored 2-wing V-split bar on lg+ */}
        <div className="pointer-events-auto overflow-hidden rounded-2xl border border-[#CBD5E1]/90 bg-white/96 shadow-[0_16px_38px_-18px_rgba(15,23,42,0.18)] lg:absolute lg:inset-x-0 lg:bottom-[calc(18*var(--u))] lg:overflow-visible lg:rounded-none lg:border-0 lg:bg-transparent lg:px-[calc(38*var(--u))] lg:shadow-none">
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
                        <span className="font-display hidden shrink-0 font-semibold tabular-nums leading-none tracking-[-0.03em] text-[#22409A]/85 transition-colors group-hover:text-[#22409A] lg:inline-block lg:text-[clamp(22px,calc(28*var(--u)),32px)]">
                          {cap.num}
                        </span>

                        <span className="min-w-0 lg:border-l-[1.5px] lg:border-[#22409A]/30 lg:pl-3 lg:transition-colors lg:group-hover:border-[#22409A]">
                          <span className="font-display block truncate text-[12px] font-bold tracking-[-0.015em] text-[#0F172A] transition-colors group-hover:text-[#22409A] sm:text-[13px] lg:text-[max(12.5px,calc(13.5*var(--u)))]">
                            {cap.title}
                          </span>
                          <span className="mt-0.5 block truncate text-[10.5px] font-medium leading-tight text-[#64748B] sm:text-[11.5px] lg:text-[max(11px,calc(11.5*var(--u)))]">
                            {cap.sub}
                          </span>
                        </span>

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
      <div className="pointer-events-none absolute inset-0 z-30 flex flex-col justify-between gap-3 overflow-y-auto px-3.5 pb-3.5 pt-4 sm:gap-4 sm:px-6 sm:pb-6 sm:pt-8 lg:block lg:overflow-visible lg:p-0">
        <div
          ref={s2CardRef}
          className="kw-s2-ui pointer-events-auto flex flex-col items-start gap-2.5 rounded-2xl border border-white/80 bg-white/95 p-4 shadow-[0_24px_60px_-22px_rgba(15,23,42,0.22)] sm:gap-4 sm:p-6 lg:absolute lg:left-[calc(54*var(--u))] lg:top-[calc(52*var(--u))] lg:w-[clamp(290px,calc(376*var(--u)),420px)] lg:gap-[calc(18*var(--u))] lg:p-[calc(28*var(--u))]"
        >
          <h2
            ref={s2TitleRef}
            className="font-display font-bold tracking-[-0.03em] text-[#0F172A]"
            style={{
              fontSize: 'clamp(22px, 4.6vw, 40px)',
              lineHeight: 1.08,
            }}
          >
            <span className="lg:text-[clamp(24px,calc(36*var(--u)),42px)]">
              The future of
              <br />
              technology{' '}
              <span className="bg-gradient-to-r from-[#22409A] to-[#0F766E] bg-clip-text text-transparent">
                starts here.
              </span>
            </span>
          </h2>

          <p
            ref={s2BodyRef}
            className="max-w-[380px] text-[13px] leading-[1.6] text-[#334155] sm:text-[14.5px] lg:max-w-none lg:text-[max(13px,calc(14*var(--u)))]"
          >
            At Kitwosd, we partner closely with businesses to build websites, mobile apps, and
            digital growth — while our Edu-kit hub mentors students with practical skills,
            interview prep, and career guidance to step confidently into tech.
          </p>

          <div ref={s2ArrowRef} className="flex flex-wrap items-center gap-3 sm:gap-3.5 lg:pt-1">
            <button
              type="button"
              onClick={() => onSelectSection?.('services')}
              aria-label="Explore Kitwosd services"
              className="kw-cta-sheen group relative inline-flex cursor-pointer items-center gap-2 overflow-hidden rounded-full bg-[#22409A] px-4.5 py-2.5 font-display text-[13px] font-bold text-white shadow-[0_12px_26px_-10px_rgba(34,64,154,0.5)] transition-all hover:-translate-y-0.5 hover:bg-[#1B337A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A] sm:text-[13.5px]"
            >
              <span className="relative z-10">Explore services</span>
              <ArrowRight className="relative z-10 h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
            </button>
            <button
              type="button"
              onClick={() => onSelectSection?.('courses')}
              className="inline-flex cursor-pointer items-center rounded-full border border-[#CBD5E1] bg-white/85 px-4 py-2.5 font-display text-[12.5px] font-semibold text-[#0F172A] transition-all hover:-translate-y-0.5 hover:border-[#B45309]/50 hover:text-[#B45309] sm:text-[13px]"
            >
              Explore courses
            </button>
          </div>
        </div>

        {/* Right/Bottom Studio & Edu-kit Snapshot Panel */}
        <div
          ref={s2PanelRef}
          className="kw-s2-ui pointer-events-auto overflow-hidden rounded-2xl border border-[#CBD5E1]/90 bg-white/96 shadow-[0_26px_64px_-22px_rgba(15,23,42,0.22)] lg:absolute lg:bottom-[calc(44*var(--u))] lg:right-[calc(44*var(--u))] lg:w-[clamp(360px,calc(540*var(--u)),600px)]"
        >
          <div className="grid grid-cols-2 divide-x divide-y divide-[#E2E8F0] border-b border-[#E2E8F0] sm:grid-cols-4 sm:divide-y-0">
            {MILESTONES.map((stat, statIdx) => {
              const accents = ['text-[#22409A]', 'text-[#0F766E]', 'text-[#B45309]', 'text-[#4338CA]'];
              return (
                <div key={stat.id} className="px-3 py-3 text-center sm:px-4 sm:py-3.5">
                  <span
                    className={`font-display block text-[18px] font-bold tabular-nums leading-none tracking-[-0.03em] sm:text-[22px] ${
                      accents[statIdx % accents.length]
                    }`}
                  >
                    {stat.target}
                    {stat.suffix}
                  </span>
                  <span className="mt-1 block truncate text-[10px] font-semibold text-[#64748B] sm:text-[11px]">
                    {stat.label}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 divide-y divide-[#E2E8F0] sm:grid-cols-2 sm:divide-x sm:divide-y-0">
            <button
              type="button"
              onClick={() => onSelectSection?.('services')}
              className="group flex cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-[#EFF6FF]/70 sm:px-5 sm:py-4"
            >
              <div className="min-w-0">
                <span className="font-display block text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#22409A]">
                  IT Support Center
                </span>
                <span className="font-display mt-0.5 block truncate text-[14px] font-bold text-[#0F172A]">
                  Web, App &amp; SEO
                </span>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-[#22409A] transition-transform duration-200 group-hover:translate-x-1" />
            </button>

            <button
              type="button"
              onClick={() => onSelectSection?.('courses')}
              className="group flex cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-[#FFFBEB] sm:px-5 sm:py-4"
            >
              <div className="min-w-0">
                <span className="font-display block text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#B45309]">
                  Edu-kit Hub
                </span>
                <span className="font-display mt-0.5 block truncate text-[14px] font-bold text-[#0F172A]">
                  6 Hands-on Courses
                </span>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-[#B45309] transition-transform duration-200 group-hover:translate-x-1" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

export default Hero;