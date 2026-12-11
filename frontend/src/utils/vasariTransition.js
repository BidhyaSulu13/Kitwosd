import { createContext, useContext, useEffect } from 'react';

export const PAPER_GRAIN_URI =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220' viewBox='0 0 220 220'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix type='matrix' values='0 0 0 0 0.45  0 0 0 0 0.42  0 0 0 0 0.38  0 0 0 0.22 0'/%3E%3C/filter%3E%3Crect width='220' height='220' filter='url(%23g)'/%3E%3C/svg%3E\")";

export const SHEET_EASE = 'cubic-bezier(0.76, 0, 0.18, 1)';
export const LINE_EASE = 'cubic-bezier(0.2, 0.8, 0.2, 1)';
export const EMBER_EASE_OUT = 'cubic-bezier(0, 0, 0.58, 1)';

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

    root.dataset.vasariRevealed = '0';
    if (!immediate && !prefersReducedMotion()) {
      root.classList.add('vasari-reveal-pending');
    }

    const runReveal = () => {
      if (root.dataset.vasariRevealed === '1') return undefined;
      root.dataset.vasariRevealed = '1';
      root.classList.remove('vasari-reveal-pending');

      if (prefersReducedMotion()) return undefined;

      const anims = [];
      const cards = root.querySelectorAll('[data-vasari-card-scale]');
      cards.forEach((el) => {
        const delay = Number(el.getAttribute('data-vasari-delay') || 0);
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

      const slides = root.querySelectorAll('[data-vasari-slide]');
      slides.forEach((el) => {
        const delay = Number(el.getAttribute('data-vasari-delay') || 0);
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

      const rules = root.querySelectorAll('[data-vasari-rule]');
      rules.forEach((el) => {
        const delay = Number(el.getAttribute('data-vasari-delay') || 0);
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
  openBlogWithTransition: null,
});

export function useServiceTransition() {
  return useContext(ServiceTransitionContext);
}
