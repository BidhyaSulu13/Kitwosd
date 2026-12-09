import { useCallback, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { SITE_INFO } from '../../data/kitwosd';
import {
  INK_CIRCLES,
  LINE_EASE,
  SHEET_EASE,
  clamp,
  computeClipInset,
  prefersReducedMotion,
} from '../../utils/pageTransitions';
import { ArrowRight } from '../Primitives';
import { PaperGrainOverlay } from './Effects';

/** Full-screen paper-grow editorial dialog for Why Kitwosd principles. */
export function ServiceDetailSheet({ activeSheet, sourceCardElRef, onClose }) {
  const sheetRef = useRef(null);
  const closeBtnRef = useRef(null);
  const linesRef = useRef([]);
  const inkCirclesRef = useRef([]);
  const animsRef = useRef([]);
  const isClosingRef = useRef(false);

  const cancelAnimations = useCallback(() => {
    animsRef.current.forEach((anim) => {
      try {
        anim.cancel();
      } catch {
        // Ignore already-finished animations
      }
    });
    animsRef.current = [];
  }, []);

  useEffect(() => {
    if (!activeSheet) return undefined;

    const sheetEl = sheetRef.current;
    const cardEl = sourceCardElRef?.current;
    if (!sheetEl) return undefined;

    isClosingRef.current = false;
    cancelAnimations();

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const reduced = prefersReducedMotion();
    const startRect = cardEl?.getBoundingClientRect() ?? {
      top: window.innerHeight * 0.2,
      right: window.innerWidth * 0.75,
      bottom: window.innerHeight * 0.8,
      left: window.innerWidth * 0.25,
    };

    const anims = [];
    anims.push(
      sheetEl.animate(
        [{ clipPath: computeClipInset(startRect) }, { clipPath: 'inset(0px 0px 0px 0px round 0px)' }],
        { duration: reduced ? 1 : 1050, easing: SHEET_EASE, fill: 'both' }
      )
    );

    linesRef.current.forEach((lineEl, idx) => {
      if (!lineEl) return;
      anims.push(
        lineEl.animate(
          [{ transform: 'translate3d(0, 110%, 0)' }, { transform: 'translate3d(0, 0, 0)' }],
          {
            duration: reduced ? 1 : 900,
            delay: reduced ? 0 : 620 + idx * 75,
            easing: LINE_EASE,
            fill: 'both',
          }
        )
      );
    });
    animsRef.current = anims;

    let rafId = 0;
    if (reduced) {
      inkCirclesRef.current.forEach((el) => el?.setAttribute('r', '720'));
    } else {
      inkCirclesRef.current.forEach((el) => el?.setAttribute('r', '0'));
      const openAt = performance.now();
      const tickInk = (now) => {
        let allComplete = true;
        INK_CIRCLES.forEach(([, , delay], idx) => {
          const circleEl = inkCirclesRef.current[idx];
          if (!circleEl) return;
          const t = clamp((now - openAt - 520 - delay) / 1250, 0, 1);
          if (t < 1) allComplete = false;
          const eased = 1 - Math.pow(1 - t, 3);
          circleEl.setAttribute('r', (eased * 720).toFixed(1));
        });
        if (!allComplete) {
          rafId = window.requestAnimationFrame(tickInk);
        }
      };
      rafId = window.requestAnimationFrame(tickInk);
    }

    closeBtnRef.current?.focus({ preventScroll: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      cancelAnimations();
      document.body.style.overflow = prevOverflow;
    };
  }, [activeSheet, cancelAnimations, sourceCardElRef]);

  const handleClose = useCallback(() => {
    if (!activeSheet || isClosingRef.current) return;
    const sheetEl = sheetRef.current;
    if (!sheetEl) {
      onClose?.();
      return;
    }

    isClosingRef.current = true;
    cancelAnimations();

    const reduced = prefersReducedMotion();
    const cardEl = sourceCardElRef?.current;
    const targetRect = cardEl?.getBoundingClientRect() ?? {
      top: window.innerHeight * 0.35,
      right: window.innerWidth * 0.65,
      bottom: window.innerHeight * 0.65,
      left: window.innerWidth * 0.35,
    };

    const closeClip = computeClipInset(targetRect);
    const closeAnim = sheetEl.animate(
      [{ clipPath: 'inset(0px 0px 0px 0px round 0px)' }, { clipPath: closeClip }],
      { duration: reduced ? 1 : 850, easing: SHEET_EASE, fill: 'both' }
    );
    animsRef.current = [closeAnim];
    closeAnim.onfinish = () => {
      sheetEl.style.clipPath = closeClip;
      sheetEl.style.visibility = 'hidden';
      cancelAnimations();
      isClosingRef.current = false;
      onClose?.();
      cardEl?.focus({ preventScroll: true });
    };
  }, [activeSheet, cancelAnimations, onClose, sourceCardElRef]);

  useEffect(() => {
    if (!activeSheet) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeSheet, handleClose]);

  if (!activeSheet) return null;

  return (
    <div
      ref={sheetRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="service-detail-title"
      className="fixed inset-0 z-[120] overflow-y-auto overscroll-contain bg-[#F3F0EA] text-[#0F172A] will-change-[clip-path]"
    >
      <PaperGrainOverlay sheet />

      <header className="relative z-[4] flex items-center justify-between px-5 pt-[18px] md:px-9 md:pt-6">
        <button
          ref={closeBtnRef}
          type="button"
          onClick={handleClose}
          className="font-service inline-flex h-[26px] items-center gap-2 border border-[#141414]/85 px-[11px] text-[10.5px] font-semibold uppercase leading-none tracking-[0.14em] text-[#0F172A] transition-colors duration-200 hover:border-[#22409A] hover:text-[#22409A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A]"
        >
          <span>CLOSE</span>
          <span aria-hidden="true" className="text-[13px] leading-none">
            &times;
          </span>
        </button>

        <div className="font-service hidden items-center gap-3 text-[10.5px] font-semibold uppercase leading-none tracking-[0.14em] text-[#22409A] sm:flex">
          <span>{SITE_INFO.brand.toUpperCase()}</span>
          <span className="inline-block h-px w-10 bg-[#22409A]" aria-hidden="true" />
          <span>SERVICE ARCHIVE</span>
        </div>
      </header>

      <div className="relative z-[4] grid grid-cols-1 items-center gap-7 px-5 pb-11 pt-6 md:min-h-[calc(100svh-64px)] md:grid-cols-[minmax(0,1fr)_minmax(300px,0.85fr)] md:gap-[4vw] md:py-9 md:pl-[7vw] md:pr-[6vw]">
        <div className="flex max-w-[540px] flex-col gap-[18px]">
          <div className="overflow-hidden">
            <p
              ref={(el) => {
                linesRef.current[0] = el;
              }}
              className="font-service block text-[10.5px] font-semibold uppercase leading-none tracking-[0.14em] text-[#22409A] will-change-transform"
            >
              {activeSheet.eyebrow}
            </p>
          </div>

          <div className="overflow-hidden">
            <h2
              id="service-detail-title"
              ref={(el) => {
                linesRef.current[1] = el;
              }}
              className="font-service block text-[38px] font-semibold leading-[1.02] tracking-[-0.03em] text-[#22409A] will-change-transform md:text-[clamp(36px,4.8vw,72px)]"
            >
              {activeSheet.title}
            </h2>
          </div>

          <div className="overflow-hidden">
            <p
              ref={(el) => {
                linesRef.current[2] = el;
              }}
              className="font-service block text-xs font-medium tracking-[0.06em] text-[#6D6A63] will-change-transform"
            >
              {activeSheet.meta}
            </p>
          </div>

          <div className="overflow-hidden">
            <p
              ref={(el) => {
                linesRef.current[3] = el;
              }}
              className="block max-w-[44ch] text-[16px] leading-[1.6] text-[#141414] will-change-transform"
            >
              {activeSheet.description}
            </p>
          </div>

          <div className="overflow-hidden">
            <p
              ref={(el) => {
                linesRef.current[4] = el;
              }}
              className="block text-sm italic text-[#6D6A63] will-change-transform"
            >
              {activeSheet.note}
            </p>
          </div>

          <div className="overflow-hidden pt-2">
            <div
              ref={(el) => {
                linesRef.current[5] = el;
              }}
              className="flex flex-wrap items-center gap-3 will-change-transform"
            >
              <Link
                to={activeSheet.primaryHref}
                onClick={() => {
                  document.body.style.overflow = '';
                }}
                className="font-service inline-flex h-11 items-center justify-center gap-2.5 border border-[#22409A] bg-[#22409A] px-[22px] text-[11px] font-semibold uppercase tracking-[0.14em] text-white transition-[background-color,color,transform] duration-350 ease-[cubic-bezier(0.2,0.8,0.2,1)] hover:border-[#1a3380] hover:bg-[#1a3380] focus-visible:border-[#1a3380] focus-visible:bg-[#1a3380]"
              >
                <span>{activeSheet.primaryLabel}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>

              <a
                href={activeSheet.secondaryHref}
                className="font-service inline-flex h-11 items-center justify-center gap-2.5 border border-[#22409A] bg-transparent px-[22px] text-[11px] font-semibold uppercase tracking-[0.14em] text-[#22409A] transition-[background-color,color,transform] duration-350 ease-[cubic-bezier(0.2,0.8,0.2,1)] hover:bg-[#22409A] hover:text-white focus-visible:bg-[#22409A] focus-visible:text-white"
              >
                {activeSheet.secondaryLabel}
              </a>
            </div>
          </div>
        </div>

        <div className="-order-1 flex items-center justify-center md:order-none">
          <svg
            viewBox="0 0 474 900"
            className="block h-[min(44svh,380px)] w-auto max-w-full drop-shadow-[0_32px_54px_rgba(20,24,40,0.24)] md:h-[min(76vh,720px)]"
            role="img"
            aria-label={`${activeSheet.title} poster preview`}
          >
            <defs>
              <filter
                id="kw-why-ink-filter"
                x="-25%"
                y="-25%"
                width="150%"
                height="150%"
              >
                <feTurbulence
                  type="fractalNoise"
                  baseFrequency="0.011"
                  numOctaves="3"
                  seed="7"
                  result="noise"
                />
                <feDisplacementMap
                  in="SourceGraphic"
                  in2="noise"
                  scale="120"
                  xChannelSelector="R"
                  yChannelSelector="G"
                />
              </filter>

              <mask id="kw-why-ink-mask">
                <rect width="474" height="900" fill="#000" />
                <g filter="url(#kw-why-ink-filter)">
                  {INK_CIRCLES.map(([cx, cy], idx) => (
                    <circle
                      key={`${cx}-${cy}`}
                      ref={(el) => {
                        inkCirclesRef.current[idx] = el;
                      }}
                      cx={cx}
                      cy={cy}
                      r="0"
                      fill="#fff"
                    />
                  ))}
                </g>
              </mask>
            </defs>

            <rect width="474" height="900" rx="6" fill="#E6E1D6" />
            <image
              href={activeSheet.image}
              x="0"
              y="0"
              width="474"
              height="900"
              preserveAspectRatio="xMidYMid slice"
              mask="url(#kw-why-ink-mask)"
            />
          </svg>
        </div>
      </div>
    </div>
  );
}
