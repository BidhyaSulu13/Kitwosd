import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { prefersReducedMotion } from '../utils/embers';

const DEFAULT_COLORS = ['#22409A', '#1E3A8A', '#2563EB', '#0EA5E9'];
const HERO_COLORS = ['#22409A', '#2563EB', '#0EA5E9', '#0F766E'];

const FOOTER_SPECIES = [
  'crow',
  'crow',
  'swift',
  'crow',
  'glider',
  'feather',
  'crow',
  'swift',
  'feather',
  'crow',
  'glider',
  'swift',
  'crow',
  'feather',
  'crow',
];

const HERO_SPECIES = [
  'crow',
  'swift',
  'glider',
  'feather',
  'envelope',
  'crow',
  'swift',
  'kite',
  'feather',
  'crow',
  'glider',
  'swift',
  'envelope',
  'crow',
  'swift',
  'feather',
  'kite',
  'crow',
  'glider',
];

const rand = (min, max) => min + Math.random() * (max - min);

function buildFlock(speciesList, colors, minOpacity, maxOpacity) {
  return speciesList.map((kind, idx) => {
    const dir = idx % 3 === 0 ? -1 : 1;
    const isFeatherLike = kind === 'feather' || kind === 'envelope';
    return {
      id: `sky-${kind}-${idx}`,
      kind,
      dir,
      color: colors[idx % colors.length],
      scale: rand(0.58, 1.12),
      opacity: rand(minOpacity, maxOpacity),
      flapDur: rand(0.75, 1.4),
      initFrac: (idx + rand(0.08, 0.85)) / speciesList.length,
      homeYFrac: rand(0.08, 0.72),
      speed: rand(54, 112) * dir,
      waveAmp: rand(14, 34),
      waveFreq: rand(0.65, 1.45),
      phase: rand(0, Math.PI * 2),
      spinRate: isFeatherLike ? rand(16, 36) * dir : 0,
    };
  });
}

function SkyMotif({ kind, flapDur, dir }) {
  const mirror = dir === -1 ? 'scale-x-[-1]' : '';

  if (kind === 'feather') {
    return (
      <motion.svg
        viewBox="0 0 28 16"
        className={`h-3.5 w-6 ${mirror}`}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        animate={{ rotate: [-12, 16, -12], y: [-2, 4, -2] }}
        transition={{ duration: flapDur * 1.9, repeat: Infinity, ease: 'easeInOut' }}
      >
        <path d="M2 12 C8 4 17 2 26 4 C20 10 12 13 2 12 Z" fill="currentColor" fillOpacity="0.16" />
        <path d="M2 12 Q14 7 25 4" />
      </motion.svg>
    );
  }

  if (kind === 'glider') {
    return (
      <motion.svg
        viewBox="0 0 30 18"
        className={`h-4 w-7 ${mirror}`}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.45"
        strokeLinecap="round"
        strokeLinejoin="round"
        animate={{ y: [-3, 3, -3], rotate: [-4, 5, -4] }}
        transition={{ duration: flapDur * 1.8, repeat: Infinity, ease: 'easeInOut' }}
      >
        <polygon points="2,10 28,4 16,15 13,10" fill="currentColor" fillOpacity="0.14" />
        <path d="M13 10 L28 4" />
      </motion.svg>
    );
  }

  if (kind === 'envelope') {
    return (
      <motion.svg
        viewBox="0 0 24 18"
        className={`h-3.5 w-5 ${mirror}`}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
        animate={{ y: [-2, 3, -2], rotate: [-5, 5, -5] }}
        transition={{ duration: flapDur * 2.1, repeat: Infinity, ease: 'easeInOut' }}
      >
        <rect x="2" y="3" width="20" height="12" rx="1.5" fill="currentColor" fillOpacity="0.1" />
        <path d="M2 4 L12 11 L22 4" />
      </motion.svg>
    );
  }

  if (kind === 'kite') {
    return (
      <motion.svg
        viewBox="0 0 28 24"
        className={`h-4 w-5 ${mirror}`}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
        animate={{ rotate: [-6, 6, -6], scale: [0.95, 1.04, 0.95] }}
        transition={{ duration: flapDur * 1.6, repeat: Infinity, ease: 'easeInOut' }}
      >
        <polygon points="14,2 24,10 14,19 4,10" fill="currentColor" fillOpacity="0.12" />
        <path d="M14 2 L14 23 M4 10 L24 10" strokeOpacity="0.7" />
      </motion.svg>
    );
  }

  return (
    <motion.svg
      viewBox="0 0 40 20"
      className={`h-4 w-8 ${mirror}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={kind === 'swift' ? '1.75' : '2.1'}
      strokeLinecap="round"
      strokeLinejoin="round"
      animate={{ scaleY: [1, 0.38, 1, 0.52, 1] }}
      transition={{ duration: flapDur, repeat: Infinity, ease: 'easeInOut' }}
    >
      <path
        d={
          kind === 'swift'
            ? 'M2 14 Q12 4 20 12 Q28 2 38 11'
            : 'M2 12 Q11 2 20 11 Q29 2 38 12'
        }
      />
    </motion.svg>
  );
}

/**
 * Shared 60fps sky flock with cursor obstacle avoidance + optional random flock events.
 */
export default function SkyFlockLayer({
  containerRef,
  variant = 'footer',
  active = true,
  className = '',
  obstacleRadius = 135,
  enableRandomEvents = false,
  delayMs = 0,
}) {
  const [inView, setInView] = useState(variant === 'hero');
  const [reduced, setReduced] = useState(() => prefersReducedMotion());
  const [flock] = useState(() =>
    variant === 'hero'
      ? buildFlock(HERO_SPECIES, HERO_COLORS, 0.14, 0.28)
      : buildFlock(FOOTER_SPECIES, DEFAULT_COLORS, 0.16, 0.3)
  );

  const flyerRefs = useRef([]);
  const eventBirdRefs = useRef([]);
  const cursorRef = useRef({ active: false, x: 0, y: 0 });

  useEffect(() => {
    const query = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const onChange = () => setReduced(query.matches);
    query?.addEventListener?.('change', onChange);

    const host = containerRef?.current;
    if (!host) return () => query?.removeEventListener?.('change', onChange);

    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries[0]?.isIntersecting ?? false;
        setInView(variant === 'footer' ? (prev) => prev || visible : visible);
      },
      { threshold: 0.08 }
    );
    io.observe(host);

    const onPointerMove = (e) => {
      const rect = host.getBoundingClientRect();
      cursorRef.current = {
        active: true,
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      };
    };
    const onPointerLeave = () => {
      cursorRef.current.active = false;
    };

    host.addEventListener('pointermove', onPointerMove, { passive: true });
    host.addEventListener('pointerleave', onPointerLeave, { passive: true });

    return () => {
      io.disconnect();
      query?.removeEventListener?.('change', onChange);
      host.removeEventListener('pointermove', onPointerMove);
      host.removeEventListener('pointerleave', onPointerLeave);
    };
  }, [containerRef, variant]);

  useEffect(() => {
    const host = containerRef?.current;
    if (!host || reduced || !inView || !active) return undefined;

    let W = host.clientWidth || window.innerWidth;
    let H = host.clientHeight || 380;

    const maxYRatio = variant === 'hero' ? 0.72 : 0.92;
    const bodies = flock.map((spec, idx) => ({
      spec,
      x: -60 + spec.initFrac * (W + 120),
      y: spec.homeYFrac * H,
      avoidVx: 0,
      avoidVy: 0,
      bank: 0,
      t: spec.phase,
      popDelay: delayMs / 1000 + idx * 0.12,
    }));

    // Random sky event state: waits until initial flock pops in, then triggers natural aerial beats
    const eventState = {
      nextAt: performance.now() + delayMs + rand(2800, 5200),
      active: false,
      dir: 1,
      progress: 0,
      dur: 3.4,
      startY: 0.25 * H,
      endY: 0.45 * H,
      gustTimer: 0,
      gustVx: 0,
      gustVy: 0,
    };

    const onResize = () => {
      W = host.clientWidth || window.innerWidth;
      H = host.clientHeight || 380;
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(host);

    let rafId = 0;
    const mountNow = performance.now();
    let lastNow = mountNow;

    const tick = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      const elapsedSec = (now - mountNow) / 1000;
      lastNow = now;
      const cur = cursorRef.current;

      // Occasional randomized aerial events (swooping V-pair or cross-breeze gust)
      if (enableRandomEvents && !document.hidden) {
        if (!eventState.active && now >= eventState.nextAt) {
          if (Math.random() < 0.68) {
            eventState.active = true;
            eventState.dir = Math.random() < 0.5 ? 1 : -1;
            eventState.progress = 0;
            eventState.dur = rand(3.0, 4.4);
            eventState.startY = rand(0.12, 0.36) * H;
            eventState.endY = rand(0.28, 0.54) * H;
          } else {
            eventState.gustTimer = 1.6;
            eventState.gustVx = (Math.random() < 0.5 ? 1 : -1) * rand(90, 150);
            eventState.gustVy = rand(-55, -25);
          }
          eventState.nextAt = now + rand(4800, 8600);
        }

        if (eventState.gustTimer > 0) {
          eventState.gustTimer = Math.max(0, eventState.gustTimer - dt);
        } else {
          eventState.gustVx *= Math.exp(-2.5 * dt);
          eventState.gustVy *= Math.exp(-2.5 * dt);
        }

        if (eventState.active) {
          eventState.progress += dt / eventState.dur;
          if (eventState.progress >= 1) {
            eventState.active = false;
            eventBirdRefs.current.forEach((el) => {
              if (el) el.style.opacity = '0';
            });
          } else {
            const p = eventState.progress;
            const arc = Math.sin(p * Math.PI);
            const sx = eventState.dir === 1 ? -60 : W + 60;
            const ex = eventState.dir === 1 ? W + 60 : -60;
            const leadX = sx + (ex - sx) * p;
            const leadY =
              eventState.startY + (eventState.endY - eventState.startY) * p - arc * 52;
            const pairOffsets = [
              { dx: 0, dy: 0, s: 0.92, o: 0.3 },
              { dx: -28 * eventState.dir, dy: -22, s: 0.72, o: 0.22 },
              { dx: -44 * eventState.dir, dy: 20, s: 0.64, o: 0.19 },
            ];
            pairOffsets.forEach((off, k) => {
              const el = eventBirdRefs.current[k];
              if (!el) return;
              const bx = leadX + off.dx;
              const by = leadY + off.dy;
              const alpha = arc * off.o;
              const tilt = (0.5 - p) * -18 * eventState.dir;
              el.style.opacity = alpha.toFixed(3);
              el.style.transform = `translate3d(${bx.toFixed(1)}px, ${by.toFixed(
                1
              )}px, 0) translate(-50%, -50%) rotate(${tilt.toFixed(1)}deg) scale(${off.s}) scaleX(${
                eventState.dir
              })`;
            });
          }
        }
      }

      for (let i = 0; i < bodies.length; i += 1) {
        const b = bodies[i];
        const s = b.spec;
        b.t += dt;

        const targetY = s.homeYFrac * H + Math.sin(b.t * s.waveFreq) * s.waveAmp;
        const baseVy = (targetY - b.y) * 1.8;

        if (cur.active) {
          const dx = b.x - cur.x;
          const dy = b.y - cur.y;
          const dist = Math.hypot(dx, dy);
          if (dist < obstacleRadius) {
            const safeDist = Math.max(8, dist);
            const nx = dx / safeDist;
            const ny = dy / safeDist;
            const ratio = (obstacleRadius - dist) / obstacleRadius;
            const force = ratio * ratio * 920;
            const swirlSign = dy >= 0 ? 1 : -1;
            const tx = -ny * swirlSign * force * 0.55;
            const ty = nx * swirlSign * force * 0.55;
            b.avoidVx += (nx * force + tx) * dt;
            b.avoidVy += (ny * force + ty) * dt;
          }
        }

        const drag = Math.exp(-3.4 * dt);
        b.avoidVx *= drag;
        b.avoidVy *= drag;

        const vx = s.speed + b.avoidVx + (enableRandomEvents ? eventState.gustVx * 0.4 : 0);
        const vy = baseVy + b.avoidVy + (enableRandomEvents ? eventState.gustVy * 0.4 : 0);
        b.x += vx * dt;
        b.y = Math.max(14, Math.min(H * maxYRatio - 14, b.y + vy * dt));

        if (s.dir === 1 && b.x > W + 80) {
          b.x = -80;
          b.avoidVx = 0;
          b.avoidVy = 0;
        } else if (s.dir === -1 && b.x < -80) {
          b.x = W + 80;
          b.avoidVx = 0;
          b.avoidVy = 0;
        }

        const isFeatherLike = s.kind === 'feather' || s.kind === 'envelope';
        const speedTilt = isFeatherLike
          ? b.t * s.spinRate
          : Math.max(-34, Math.min(34, (vy / Math.max(45, Math.abs(vx))) * 32 * s.dir));
        b.bank += (speedTilt - b.bank) * (1 - Math.exp(-10 * dt));

        // Slow staggered pop-in curve after container animations complete
        const popRaw = Math.max(0, Math.min(1, (elapsedSec - b.popDelay) / 1.45));
        const popEase = 1 - (1 - popRaw) ** 3;
        const popScale = s.scale * (0.42 + 0.58 * popEase);

        const el = flyerRefs.current[i];
        if (el) {
          el.style.opacity = (s.opacity * popEase).toFixed(3);
          el.style.transform = `translate3d(${b.x.toFixed(1)}px, ${b.y.toFixed(
            1
          )}px, 0) translate(-50%, -50%) rotate(${b.bank.toFixed(1)}deg) scale(${popScale.toFixed(
            3
          )})`;
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [active, containerRef, delayMs, enableRandomEvents, flock, inView, obstacleRadius, reduced, variant]);

  if (reduced || !inView || !active) return null;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden select-none ${className}`}
    >
      {flock.map((flyer, idx) => (
        <div
          key={flyer.id}
          ref={(el) => {
            flyerRefs.current[idx] = el;
          }}
          className="absolute left-0 top-0 will-change-transform"
          style={{
            opacity: 0,
            color: flyer.color,
          }}
        >
          <SkyMotif kind={flyer.kind} flapDur={flyer.flapDur} dir={flyer.dir} />
        </div>
      ))}

      {enableRandomEvents &&
        [0, 1, 2].map((k) => (
          <div
            key={`event-${k}`}
            ref={(el) => {
              eventBirdRefs.current[k] = el;
            }}
            className="absolute left-0 top-0 text-[#22409A] will-change-transform"
            style={{ opacity: 0 }}
          >
            <SkyMotif kind="swift" flapDur={0.72 + k * 0.08} dir={1} />
          </div>
        ))}
    </div>
  );
}
