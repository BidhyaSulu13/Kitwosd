import { useEffect, useRef } from 'react';

export const QOUT = 'cubic-bezier(.25,1,.5,1)';
export const COUT = 'cubic-bezier(.33,1,.68,1)';
export const CIN = 'cubic-bezier(.32,0,.67,0)';

/** Shared Motion easing & spring presets for consistent interaction cadence. */
export const EASE_OUT = [0.16, 1, 0.3, 1];
export const EASE_SMOOTH = [0.33, 1, 0.68, 1];
export const SPRING_SNAPPY = { type: 'spring', stiffness: 440, damping: 32, mass: 0.68 };

const settleCache = new Map();

/** Check user's reduced-motion OS preference safely. */
export function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * GPU-composited 55-keyframe smooth-scroll exponential-settle curve (Embers Foundry):
 * steady glide for t < 0.47s followed by a 0.232s exponential settle to 0.
 * Cached by rounded distance + options to avoid redundant keyframe allocations.
 */
export function buildSettleKeyframes(distancePx, reverse = false, fade = false) {
  const roundedDist = Math.round(distancePx);
  const cacheKey = `${roundedDist}:${reverse ? 1 : 0}:${fade}`;
  const cached = settleCache.get(cacheKey);
  if (cached) return cached;

  const frames = [];
  for (let k = 0; k < 55; k++) {
    const offset = k / 54;
    const t = offset * 1.8;
    const f =
      k === 54
        ? 0
        : t < 0.47
          ? 1 - 1.506 * t
          : 0.293 * Math.exp(-(t - 0.47) / 0.232);
    const mult = reverse ? 1 - f : f;

    let opacity = 1;
    if (fade === 'smooth') {
      opacity = reverse
        ? Math.max(0, 1 - Math.pow(offset, 1.8) * 1.15)
        : Math.min(1, offset * 3.4);
    } else if (fade) {
      opacity = k === 0 ? 0 : Math.min(1, offset * 3.8);
    }

    frames.push({
      offset,
      transform: `translate3d(0, ${(mult * roundedDist).toFixed(2)}px, 0)`,
      opacity: Number(opacity.toFixed(3)),
    });
  }

  settleCache.set(cacheKey, frames);
  return frames;
}

/**
 * Trigger Embers-choreographed WAAPI entrances once a section scrolls into view
 * (title drop-mask, body rise-mask, caption slip, hairline draw, and 55-keyframe
 * settle cards). Cancels animations on finish so compositor layers are released.
 */
export function useEmbersReveal({ threshold = 0.04 } = {}) {
  const containerRef = useRef(null);

  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;

    if (prefersReducedMotion()) {
      root.classList.add('is-revealed');
      return;
    }

    const activeAnims = [];
    let triggered = false;

    const startAnim = (el, keyframes, options) => {
      const anim = el.animate(keyframes, { fill: 'both', ...options });
      anim.onfinish = () => anim.cancel();
      activeAnims.push(anim);
    };

    const run = () => {
      if (triggered) return;
      triggered = true;
      root.classList.add('is-revealed');

      const nodes = root.querySelectorAll('[data-embers]');
      nodes.forEach((el) => {
        if (typeof el.animate !== 'function') return;
        const kind = el.getAttribute('data-embers');
        const lag = Number(el.getAttribute('data-lag') || 0);

        if (kind === 'title') {
          startAnim(
            el,
            [{ transform: 'translate3d(0, -102%, 0)' }, { transform: 'translate3d(0, 0, 0)' }],
            { delay: 60 + lag, duration: 900, easing: COUT }
          );
        } else if (kind === 'body') {
          startAnim(
            el,
            [{ transform: 'translate3d(0, 102%, 0)' }, { transform: 'translate3d(0, 0, 0)' }],
            { delay: 140 + lag, duration: 850, easing: COUT }
          );
        } else if (kind === 'caption') {
          startAnim(
            el,
            [{ transform: 'translate3d(0, 105%, 0)' }, { transform: 'translate3d(0, 0, 0)' }],
            { delay: 100 + lag, duration: 300, easing: COUT }
          );
        } else if (kind === 'line') {
          startAnim(
            el,
            [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }],
            { delay: 40 + lag, duration: 950, easing: QOUT }
          );
        } else if (kind === 'settle') {
          const dist = Number(el.getAttribute('data-dist') || 96);
          startAnim(el, buildSettleKeyframes(dist, false, true), {
            delay: 120 + lag,
            duration: 1500,
            easing: 'linear',
          });
        }
      });
    };

    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          run();
          io.disconnect();
        }
      },
      { threshold, rootMargin: '0px 0px -30px 0px' }
    );
    io.observe(root);

    return () => {
      io.disconnect();
      activeAnims.forEach((a) => a.cancel());
    };
  }, [threshold]);

  return containerRef;
}
