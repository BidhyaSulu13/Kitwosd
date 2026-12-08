import { createContext, useCallback, useContext, useEffect, useRef } from 'react';

export const PAPER_GRAIN_URI =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220' viewBox='0 0 220 220'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix type='matrix' values='0 0 0 0 0.45  0 0 0 0 0.42  0 0 0 0 0.38  0 0 0 0.22 0'/%3E%3C/filter%3E%3Crect width='220' height='220' filter='url(%23g)'/%3E%3C/svg%3E\")";

export const SHEET_EASE = 'cubic-bezier(0.76, 0, 0.18, 1)';
export const LINE_EASE = 'cubic-bezier(0.2, 0.8, 0.2, 1)';
export const STAGE_EASE_OUT = 'cubic-bezier(0, 0, 0.58, 1)';

// Exact 7-circle ink-blot coordinates & stagger delays (ms) in 474x900 poster space
export const INK_CIRCLES = [
  [150, 330, 0],
  [340, 600, 120],
  [250, 120, 220],
  [90, 760, 300],
  [400, 250, 360],
  [260, 860, 420],
  [230, 470, 180],
];

// Scaled 7-circle ink-blot coordinates & delays (ms) in 700x500 (aspect-[1.4]) landscape space
export const INK_CIRCLES_LANDSCAPE = [
  [221, 183, 0],
  [502, 333, 120],
  [369, 67, 220],
  [133, 422, 300],
  [591, 139, 360],
  [384, 478, 420],
  [340, 261, 180],
];

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export function computeClipInset(rect) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const top = Math.max(0, rect.top).toFixed(1);
  const right = Math.max(0, vw - rect.right).toFixed(1);
  const bottom = Math.max(0, vh - rect.bottom).toFixed(1);
  const left = Math.max(0, rect.left).toFixed(1);
  return `inset(${top}px ${right}px ${bottom}px ${left}px round 16px)`;
}

/**
 * Trigger zero-opacity mask slides, clip reveals, and rule draws once a section enters view.
 */
export function useMaskReveal(sectionRef, { immediate = false, triggerKey = '' } = {}) {
  useEffect(() => {
    const root = sectionRef.current;
    if (!root) return undefined;

    root.dataset.kwRevealed = '0';
    if (!immediate && !prefersReducedMotion()) {
      root.classList.add('kw-reveal-pending');
    }

    const runReveal = () => {
      if (root.dataset.kwRevealed === '1') return undefined;
      root.dataset.kwRevealed = '1';
      root.classList.remove('kw-reveal-pending');

      if (prefersReducedMotion()) return undefined;

      const anims = [];
      const cards = root.querySelectorAll('[data-kw-card-scale]');
      cards.forEach((el) => {
        const delay = Number(el.getAttribute('data-kw-delay') || 0);
        const anim = el.animate(
          [
            { clipPath: 'inset(100% 0 0 0 round 16px)', transform: 'scale(0.97)' },
            { clipPath: 'inset(0% 0 0 0 round 16px)', transform: 'scale(1)' },
          ],
          { duration: 760, delay, easing: LINE_EASE, fill: 'both' }
        );
        anim.onfinish = () => anim.cancel();
        anims.push(anim);
      });

      const slides = root.querySelectorAll('[data-kw-slide]');
      slides.forEach((el) => {
        const delay = Number(el.getAttribute('data-kw-delay') || 0);
        const anim = el.animate(
          [
            { transform: 'translate3d(0, 108%, 0)' },
            { transform: 'translate3d(0, 0, 0)' },
          ],
          { duration: 820, delay, easing: LINE_EASE, fill: 'both' }
        );
        anim.onfinish = () => anim.cancel();
        anims.push(anim);
      });

      const rules = root.querySelectorAll('[data-kw-rule]');
      rules.forEach((el) => {
        const delay = Number(el.getAttribute('data-kw-delay') || 0);
        const anim = el.animate(
          [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }],
          { duration: 680, delay, easing: LINE_EASE, fill: 'both' }
        );
        anim.onfinish = () => anim.cancel();
        anims.push(anim);
      });

      return anims;
    };

    if (immediate || prefersReducedMotion()) {
      const anims = runReveal();
      return () => {
        anims?.forEach((a) => a.cancel());
      };
    }

    let anims;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            anims = runReveal();
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.05 }
    );

    observer.observe(root);
    return () => {
      observer.disconnect();
      anims?.forEach((a) => a.cancel());
    };
  }, [immediate, sectionRef, triggerKey]);
}

export const ServiceTransitionContext = createContext({
  openServiceWithTransition: null,
  openCourseWithTransition: null,
});

export function useServiceTransition() {
  return useContext(ServiceTransitionContext);
}

/**
 * Shared 7-circle ragged ink-blot reveal animation for landscape posters and galleries.
 */
export function useInkCircles(
  inkCirclesRef,
  triggerDeps,
  { maxRadius = 620, initialDelay = 120, duration = 1150 } = {}
) {
  useEffect(() => {
    const circles = inkCirclesRef.current;
    if (prefersReducedMotion()) {
      circles.forEach((el) => el?.setAttribute('r', String(maxRadius)));
      return undefined;
    }

    circles.forEach((el) => el?.setAttribute('r', '0'));
    const startAt = performance.now();
    let rafId = 0;

    const tickInk = (now) => {
      let allDone = true;
      INK_CIRCLES_LANDSCAPE.forEach(([, , delay], idx) => {
        const circleEl = circles[idx];
        if (!circleEl) return;
        const t = clamp((now - startAt - initialDelay - delay) / duration, 0, 1);
        if (t < 1) allDone = false;
        const eased = 1 - Math.pow(1 - t, 3);
        circleEl.setAttribute('r', (eased * maxRadius).toFixed(1));
      });
      if (!allDone) {
        rafId = window.requestAnimationFrame(tickInk);
      }
    };

    rafId = window.requestAnimationFrame(tickInk);
    return () => window.cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, triggerDeps);
}

/**
 * Shared 3D card tilt, lift, ink-circle bloom, and optional OPEN ring cursor loop.
 * Sleeps automatically once all springs settle for zero idle CPU/GPU overhead.
 */
export function useCardTilt({
  cursorRef = null,
  tiltXRange = 10,
  tiltYRange = 14,
  liftPx = 7,
  inkWidth = 400,
  inkHeight = 276,
  inkRadius = 460,
} = {}) {
  const cardsMapRef = useRef(new Map());
  const rafIdRef = useRef(0);
  const lastTimeRef = useRef(0);
  const animStateRef = useRef({
    mx: -200,
    my: -200,
    cx: -200,
    cy: -200,
    cursorActive: false,
    hoveredId: null,
  });

  const wakeLoop = useCallback(() => {
    if (rafIdRef.current) return;
    lastTimeRef.current = performance.now();

    const tick = (now) => {
      rafIdRef.current = 0;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTimeRef.current) / 1000));
      lastTimeRef.current = now;

      const state = animStateRef.current;
      const reduced = prefersReducedMotion();
      const tiltEase = reduced ? 1 : 1 - Math.exp(-7 * dt);
      const liftEase = reduced ? 1 : 1 - Math.exp(-12 * dt);
      const inkEase = reduced ? 1 : 1 - Math.exp(-8 * dt);
      const cursorEase = reduced ? 1 : 1 - Math.exp(-16 * dt);

      let needsNextFrame = false;

      cardsMapRef.current.forEach((entry) => {
        entry.tiltX += (entry.targetTiltX - entry.tiltX) * tiltEase;
        entry.tiltY += (entry.targetTiltY - entry.tiltY) * tiltEase;
        entry.lift += (entry.targetLift - entry.lift) * liftEase;
        entry.inkR += (entry.targetInkR - entry.inkR) * inkEase;

        if (
          Math.abs(entry.targetTiltX - entry.tiltX) < 0.005 &&
          Math.abs(entry.targetTiltY - entry.tiltY) < 0.005 &&
          Math.abs(entry.targetLift - entry.lift) < 0.001 &&
          Math.abs(entry.targetInkR - entry.inkR) < 0.1
        ) {
          entry.tiltX = entry.targetTiltX;
          entry.tiltY = entry.targetTiltY;
          entry.lift = entry.targetLift;
          entry.inkR = entry.targetInkR;
        } else {
          needsNextFrame = true;
        }

        if (entry.surfaceEl) {
          const yOffset = -entry.lift * liftPx;
          entry.surfaceEl.style.transform = `translate3d(0, ${yOffset.toFixed(2)}px, 0) rotateX(${entry.tiltX.toFixed(2)}deg) rotateY(${entry.tiltY.toFixed(2)}deg)`;
          const shade = Math.min(0.16, Math.abs(entry.tiltY) * 0.012);
          entry.surfaceEl.style.setProperty('--shade', shade.toFixed(3));
        }

        if (entry.shadowEl) {
          const sy = entry.lift * 4;
          const sxScale = 1 - entry.lift * 0.06;
          const syScale = 1 - entry.lift * 0.1;
          entry.shadowEl.style.transform = `translate3d(0, ${sy.toFixed(2)}px, 0) scale(${sxScale.toFixed(3)}, ${syScale.toFixed(3)})`;
        }

        if (entry.inkCircleEl) {
          entry.inkCircleEl.setAttribute('r', Math.max(0, entry.inkR).toFixed(1));
        }
      });

      const cursorEl = cursorRef?.current;
      if (cursorEl) {
        if (state.cx < -100) {
          state.cx = state.mx;
          state.cy = state.my;
        } else {
          state.cx += (state.mx - state.cx) * cursorEase;
          state.cy += (state.my - state.cy) * cursorEase;
        }
        if (
          state.cursorActive ||
          Math.abs(state.mx - state.cx) >= 0.25 ||
          Math.abs(state.my - state.cy) >= 0.25
        ) {
          needsNextFrame = true;
        } else {
          state.cx = state.mx;
          state.cy = state.my;
        }
        cursorEl.style.transform = `translate3d(${state.cx.toFixed(1)}px, ${state.cy.toFixed(1)}px, 0)`;
        cursorEl.classList.toggle('is-active', state.cursorActive);
        cursorEl.classList.toggle('is-open', state.cursorActive);
      }

      if (needsNextFrame) {
        rafIdRef.current = window.requestAnimationFrame(tick);
      }
    };

    rafIdRef.current = window.requestAnimationFrame(tick);
  }, [cursorRef, liftPx]);

  const registerCard = useCallback((id, refs) => {
    cardsMapRef.current.set(id, {
      ...refs,
      tiltX: 0,
      tiltY: 0,
      targetTiltX: 0,
      targetTiltY: 0,
      lift: 0,
      targetLift: 0,
      inkR: 0,
      targetInkR: 0,
    });
    return () => {
      cardsMapRef.current.delete(id);
    };
  }, []);

  const handleHoverCard = useCallback(
    (id, event, cardEl) => {
      const entry = cardsMapRef.current.get(id);
      if (!entry || !cardEl) return;

      const state = animStateRef.current;
      state.mx = event.clientX;
      state.my = event.clientY;
      if (cursorRef && event.pointerType === 'mouse' && !prefersReducedMotion()) {
        state.cursorActive = true;
        state.hoveredId = id;
      }

      if (!prefersReducedMotion()) {
        const bounds = cardEl.getBoundingClientRect();
        const nx = clamp((event.clientX - bounds.left) / bounds.width, 0, 1);
        const ny = clamp((event.clientY - bounds.top) / bounds.height, 0, 1);

        entry.targetTiltY = (nx - 0.5) * tiltYRange;
        entry.targetTiltX = -(ny - 0.5) * tiltXRange;
        entry.targetLift = 1;

        if (entry.inkCircleEl) {
          entry.inkCircleEl.setAttribute('cx', (nx * inkWidth).toFixed(1));
          entry.inkCircleEl.setAttribute('cy', (ny * inkHeight).toFixed(1));
          entry.targetInkR = inkRadius;
        }
      }

      wakeLoop();
    },
    [cursorRef, inkHeight, inkRadius, inkWidth, tiltXRange, tiltYRange, wakeLoop]
  );

  const handleLeaveCard = useCallback(
    (id) => {
      const entry = cardsMapRef.current.get(id);
      if (entry) {
        entry.targetTiltX = 0;
        entry.targetTiltY = 0;
        entry.targetLift = 0;
        entry.targetInkR = 0;
      }
      const state = animStateRef.current;
      if (state.hoveredId === id) {
        state.hoveredId = null;
        state.cursorActive = false;
      }
      wakeLoop();
    },
    [wakeLoop]
  );

  const resetCursor = useCallback(() => {
    animStateRef.current.cursorActive = false;
    animStateRef.current.hoveredId = null;
    wakeLoop();
  }, [wakeLoop]);

  useEffect(() => {
    return () => {
      if (rafIdRef.current) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = 0;
      }
    };
  }, []);

  return { registerCard, handleHoverCard, handleLeaveCard, resetCursor };
}
