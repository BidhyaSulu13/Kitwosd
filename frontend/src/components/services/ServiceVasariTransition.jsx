import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useNavigate } from 'react-router-dom';
import { SITE_INFO } from '../../data/kitwosd';
import {
  LINE_EASE,
  PAPER_GRAIN_URI,
  SHEET_EASE,
  ServiceTransitionContext,
  computeClipInset,
  prefersReducedMotion,
} from '../../utils/vasariTransition';
import './servicesTransition.css';

/**
 * Provides the global card/dropdown-to-detail paper-grow transition overlay
 * for both /services/:serviceId and /courses/:courseId.
 *
 * Phase 1 (0 -> 620ms): Paper sheet grows out of the clicked element's rect to fill
 * the viewport at z-[120] (cleanly above any scrolled header), rising masked title lines.
 * Phase 2 (620ms): Navigates once to target route and resets scroll behind the sheet.
 * Phase 3 (660 -> 1180ms): Sheet wipes away upward via clip-path to reveal the live
 * detail page with its 7-circle ink-blot poster and masked lines.
 */
export function ServiceTransitionProvider({ children }) {
  const navigate = useNavigate();
  const navigateRef = useRef(navigate);

  const [transition, setTransition] = useState(null);
  const transitionRef = useRef(null);

  useEffect(() => {
    navigateRef.current = navigate;
  }, [navigate]);

  useEffect(() => {
    transitionRef.current = transition;
  }, [transition]);

  const sheetRef = useRef(null);
  const linesRef = useRef([]);
  const animsRef = useRef([]);
  const startedKeyRef = useRef(null);
  const navigatedKeyRef = useRef(null);
  const isBusyRef = useRef(false);
  const timersRef = useRef([]);

  const clearTimersAndAnims = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    animsRef.current.forEach((anim) => {
      try {
        anim.cancel();
      } catch {
        // Ignore already-finished animations
      }
    });
    animsRef.current = [];
  }, []);

  const startTransition = useCallback(
    (item, cardEl, kind) => {
      if (!item || !item.href) return;
      if (isBusyRef.current) return;

      if (prefersReducedMotion()) {
        clearTimersAndAnims();
        navigateRef.current(item.href);
        window.scrollTo({ top: 0, behavior: 'instant' });
        return;
      }

      isBusyRef.current = true;
      clearTimersAndAnims();
      startedKeyRef.current = null;
      navigatedKeyRef.current = null;

      const fallbackRect = {
        top: window.innerHeight * 0.25,
        right: window.innerWidth * 0.75,
        bottom: window.innerHeight * 0.75,
        left: window.innerWidth * 0.25,
      };
      const rawRect = cardEl?.getBoundingClientRect();
      const hasValidRect = rawRect && rawRect.width > 4 && rawRect.height > 4;

      setTransition({
        kind,
        item,
        rect: hasValidRect ? rawRect : fallbackRect,
        key: `${kind}-${item.id}-${Date.now()}`,
      });
    },
    [clearTimersAndAnims]
  );

  const openServiceWithTransition = useCallback(
    (service, cardEl) => startTransition(service, cardEl, 'service'),
    [startTransition]
  );

  const openCourseWithTransition = useCallback(
    (course, cardEl) => startTransition(course, cardEl, 'course'),
    [startTransition]
  );

  const openBlogWithTransition = useCallback(
    (article, cardEl) => startTransition({
      id: article.id,
      href: `/blog/${article.id}`,
      label: article.title,
      desc: article.excerpt,
      specLabel: 'JOURNAL ARTICLE',
      specValue: article.readTime,
      duration: article.readTime,
    }, cardEl, 'blog'),
    [startTransition]
  );

  const transitionKey = transition?.key ?? null;

  useEffect(() => {
    const current = transitionRef.current;
    if (!transitionKey || !current) return undefined;

    if (startedKeyRef.current === transitionKey) return undefined;
    startedKeyRef.current = transitionKey;

    const sheetEl = sheetRef.current;
    if (!sheetEl) return undefined;

    const { item, rect } = current;
    const startClip = computeClipInset(rect);
    const fullClip = 'inset(0px 0px 0px 0px round 0px)';
    const exitClip = 'inset(0px 0px 100% 0px round 0px)';

    const anims = [];
    const openAnim = sheetEl.animate(
      [{ clipPath: startClip }, { clipPath: fullClip }],
      { duration: 300, easing: SHEET_EASE, fill: 'both' }
    );
    anims.push(openAnim);

    linesRef.current.forEach((lineEl, idx) => {
      if (!lineEl) return;
      const lineAnim = lineEl.animate(
        [
          { transform: 'translate3d(0, 110%, 0)' },
          { transform: 'translate3d(0, 0, 0)' },
        ],
        {
          duration: 280,
          delay: 50 + idx * 25,
          easing: LINE_EASE,
          fill: 'both',
        }
      );
      anims.push(lineAnim);
    });

    animsRef.current = anims;

    const navTimer = window.setTimeout(() => {
      if (navigatedKeyRef.current !== transitionKey) {
        navigatedKeyRef.current = transitionKey;
        navigateRef.current(item.href);
        window.scrollTo({ top: 0, behavior: 'instant' });
      }
    }, 310);

    const revealTimer = window.setTimeout(() => {
      if (!sheetEl) return;
      const wipeAnim = sheetEl.animate(
        [{ clipPath: fullClip }, { clipPath: exitClip }],
        { duration: 290, easing: SHEET_EASE, fill: 'both' }
      );
      animsRef.current.push(wipeAnim);
      wipeAnim.onfinish = () => {
        clearTimersAndAnims();
        startedKeyRef.current = null;
        isBusyRef.current = false;
        setTransition(null);
      };
    }, 330);

    // Failsafe cleanup in case tab was backgrounded
    const failsafeTimer = window.setTimeout(() => {
      clearTimersAndAnims();
      startedKeyRef.current = null;
      isBusyRef.current = false;
      setTransition(null);
    }, 900);

    timersRef.current = [navTimer, revealTimer, failsafeTimer];

    return () => {
      clearTimersAndAnims();
    };
  }, [clearTimersAndAnims, transitionKey]);

  const contextValue = useMemo(
    () => ({ openServiceWithTransition, openCourseWithTransition, openBlogWithTransition }),
    [openBlogWithTransition, openCourseWithTransition, openServiceWithTransition]
  );

  const activeItem = transition?.item;
  const activeKind = transition?.kind;

  return (
    <ServiceTransitionContext.Provider value={contextValue}>
      {children}

      {activeItem && (
        <div
          key={transition.key}
          ref={sheetRef}
          aria-hidden="true"
          className="vasari-services-scope vasari-detail flex flex-col justify-between overflow-hidden"
        >
          <div
            className="vasari-paper-grain vasari-paper-grain--sheet"
            style={{ backgroundImage: PAPER_GRAIN_URI }}
          />

          <div className="relative z-10 flex items-center justify-between px-6 pt-7 sm:px-10">
            <div className="vasari-mask">
              <span
                ref={(el) => {
                  linesRef.current[0] = el;
                }}
                className="vasari-mask-line vasari-lbl text-[#22409A]"
              >
                {SITE_INFO.brand.toUpperCase()} — {activeKind === 'course' ? 'EDU-KIT COURSE' : activeKind === 'blog' ? 'JOURNAL' : 'SERVICE'}
              </span>
            </div>
            <div className="vasari-mask">
              <span
                ref={(el) => {
                  linesRef.current[1] = el;
                }}
                className="vasari-mask-line vasari-lbl text-[#64748B]"
              >
                {activeItem.specValue}
              </span>
            </div>
          </div>

          <div className="relative z-10 mx-auto w-full max-w-[1100px] px-6 sm:px-10">
            <div className="vasari-mask">
              <p
                ref={(el) => {
                  linesRef.current[2] = el;
                }}
                className="vasari-mask-line vasari-lbl mb-3 text-[#22409A]"
              >
                {activeKind === 'course' ? `Duration · ${activeItem.duration}` : activeItem.specLabel}
              </p>
            </div>
            <div className="vasari-mask">
              <h2
                ref={(el) => {
                  linesRef.current[3] = el;
                }}
                className="vasari-mask-line font-service text-4xl font-semibold leading-[1.03] tracking-[-0.04em] text-[#22409A] sm:text-6xl lg:text-7xl"
              >
                {activeItem.label}
              </h2>
            </div>
            <div className="vasari-mask mt-4 max-w-2xl">
              <p
                ref={(el) => {
                  linesRef.current[4] = el;
                }}
                className="vasari-mask-line text-base leading-7 text-[#0F172A]/80 sm:text-lg"
              >
                {activeItem.desc}
              </p>
            </div>
          </div>

          <div className="relative z-10 px-6 pb-8 sm:px-10">
            <div className="h-px w-full bg-[#CBD5E1]" />
          </div>
        </div>
      )}
    </ServiceTransitionContext.Provider>
  );
}
