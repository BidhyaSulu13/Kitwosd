import { useEffect, useRef } from 'react';

export const QOUT = 'cubic-bezier(.25,1,.5,1)';
export const COUT = 'cubic-bezier(.33,1,.68,1)';
export const CIN = 'cubic-bezier(.32,0,.67,0)';

/**
 * Exact 55-keyframe smooth-scroll exponential-settle curve from Embers Foundry:
 * steady glide for t < 0.47s followed by a 0.232s exponential settle to 0.
 */
export function buildSettleKeyframes(distancePx, reverse = false, fade = false) {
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
    frames.push({
      offset,
      transform: `translateY(${(mult * distancePx).toFixed(2)}px)`,
      opacity: fade ? (k === 0 ? 0 : Math.min(1, offset * 3.8)) : 1,
    });
  }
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

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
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
            [{ transform: 'translateY(-102%)' }, { transform: 'translateY(0)' }],
            { delay: 60 + lag, duration: 900, easing: COUT }
          );
        } else if (kind === 'body') {
          startAnim(
            el,
            [{ transform: 'translateY(102%)' }, { transform: 'translateY(0)' }],
            { delay: 140 + lag, duration: 850, easing: COUT }
          );
        } else if (kind === 'caption') {
          startAnim(
            el,
            [{ transform: 'translateY(105%)' }, { transform: 'translateY(0)' }],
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
