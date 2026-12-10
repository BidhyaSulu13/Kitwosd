import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { SITE_INFO } from '../../data/kitwosd';
import { mountLilacArbor } from '../../utils/canopyArbor';
import { prefersReducedMotion } from '../../utils/embers';

const SCOPED_CSS = `
.kw-arbor-scope {
  --ink: #0f172a;
  --muted: #475569;
  --cobalt: #22409a;
  --cobalt-hover: #2563eb;
  --canvas: #f8fafc;
  --u: min(calc(100cqw / 860), calc(100cqh / 680));
  container-type: size;
  background: var(--canvas);
  color: var(--ink);
}
.kw-arbor-scope .la-valley,
.kw-arbor-scope .la-petals,
.kw-arbor-scope .la-ui,
.kw-arbor-scope .la-loader {
  position: absolute;
  inset: 0;
}
.kw-arbor-scope .la-valley { z-index: 0; }
.kw-arbor-scope .js-canvas-container { width: 100%; height: 100%; }
.kw-arbor-scope .la-petals { z-index: 1; pointer-events: none; width: 100%; height: 100%; }
.kw-arbor-scope .la-ui {
  z-index: 2;
  pointer-events: none;
  opacity: 0;
  transition: opacity 1.4s ease;
}
.kw-arbor-scope .la-ui.on { opacity: 1; }
.kw-arbor-scope .la-ui a,
.kw-arbor-scope .la-ui button { pointer-events: auto; }

.kw-arbor-scope header {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: calc(22 * var(--u)) calc(32 * var(--u)) 0;
}
.kw-arbor-scope .logo {
  display: inline-flex;
  align-items: center;
  gap: calc(8 * var(--u));
  font-weight: 700;
  font-size: calc(18 * var(--u));
  letter-spacing: -0.02em;
  color: var(--ink);
  text-decoration: none;
  transition: opacity 0.2s ease;
}
.kw-arbor-scope .logo img {
  width: calc(24 * var(--u));
  height: calc(24 * var(--u));
  border-radius: 999px;
  object-fit: contain;
}
.kw-arbor-scope .logo:hover { opacity: 0.72; }
.kw-arbor-scope nav {
  display: flex;
  align-items: center;
  gap: calc(26 * var(--u));
  font-weight: 600;
  font-size: calc(12 * var(--u));
  letter-spacing: 0.14em;
  text-transform: uppercase;
}
.kw-arbor-scope nav a:not(.pill) {
  color: var(--muted);
  text-decoration: none;
  transition: color 0.2s ease;
}
.kw-arbor-scope nav a:not(.pill):hover { color: var(--cobalt); }
.kw-arbor-scope .pill {
  display: inline-flex;
  align-items: center;
  height: calc(38 * var(--u));
  padding: 0 calc(20 * var(--u));
  border-radius: 99px;
  background: var(--cobalt);
  color: #ffffff;
  text-decoration: none;
  white-space: nowrap;
  box-shadow: 0 10px 24px -10px rgba(34, 64, 154, 0.45);
  transition: transform 0.25s ease, background-color 0.2s ease;
}
.kw-arbor-scope .pill:hover {
  transform: translateY(-1px);
  background: var(--cobalt-hover);
}
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useAnimationFrame,
  useReducedMotion,
} from 'motion/react';
import { SITE_INFO } from '../../data/kitwosd';

const PANEL_EASE = [0.16, 1, 0.3, 1];
const VW = 420;
const VH = 340;
const CX = 210;
const CY = 205;
const M_PER_PX = 3.2;
const TIME_SCALE = 8.5;
const SPEED_LIMIT = 40;
const ACCENT = '#38BDF8';
const ACCENT_CORE = '#2563EB';

const GWARKO_ROUTE_PTS = [
  [320, 1020],
  [320, 840],
  [560, 840],
  [560, 560],
  [710, 420],
  [710, 220],
];

const GWARKO_STREETS = [
  'Ring Rd · NH39',
  'Gwarko Chowk',
  'Gwarko–Imadol Rd',
  'NH15 Corridor',
  'Near NMB Bank',
];

const GRID_X = [60, 190, 320, 440, 560, 710, 840, 970, 1100];
const GRID_Y = [100, 220, 320, 420, 560, 700, 840, 960, 1080, 1200];

// Crisp city building parcels flanking Gwarko Chowk, NH15, and Imadol blocks
const MAP_BLOCKS = [
  [215, 745, 86, 68],
  [215, 872, 84, 72],
  [360, 745, 92, 68],
  [360, 872, 165, 68],
  [465, 600, 72, 105],
  [465, 455, 72, 112],
  [596, 600, 84, 110],
  [596, 738, 110, 78],
  [596, 455, 68, 72],
  [596, 338, 78, 88],
  [596, 192, 82, 108],
  [745, 200, 88, 92],
  [745, 325, 96, 78],
  [745, 445, 86, 86],
  [465, 320, 90, 92],
  [465, 190, 90, 96],
  [345, 595, 92, 108],
  [345, 455, 92, 106],
  [860, 205, 84, 92],
  [860, 330, 84, 88],
];

const MAP_LANDMARKS = [
  { x: 320, y: 980, label: 'Gwarko Chowk', sub: 'Ring Rd', tone: '#94A3B8' },
  { x: 525, y: 695, label: 'Balkumari Link', sub: '', tone: '#64748B' },
  { x: 762, y: 245, label: 'NMB Bank', sub: 'Imadol', tone: '#38BDF8' },
  { x: 790, y: 365, label: 'Imadol', sub: '44700', tone: '#94A3B8' },
];

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

function buildRoute(pts, streets, r = 32) {
  const s = [pts[0]];
  const marks = [];
  for (let i = 1; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i - 1];
    const [bx, by] = pts[i];
    const [cx, cy] = pts[i + 1];
    const l1 = Math.hypot(bx - ax, by - ay);
    const l2 = Math.hypot(cx - bx, cy - by);
    if (l1 < 1 || l2 < 1) continue;
    const rr = Math.min(r, l1 / 2, l2 / 2);
    const p1 = [bx - ((bx - ax) / l1) * rr, by - ((by - ay) / l1) * rr];
    const p2 = [bx + ((cx - bx) / l2) * rr, by + ((cy - by) / l2) * rr];
    const cross = (bx - ax) * (cy - by) - (by - ay) * (cx - bx);
    const dot =
      ((bx - ax) * (cx - bx) + (by - ay) * (cy - by)) / (l1 * l2);

    for (let k = 0; k <= 8; k++) {
      const t = k / 8;
      const u = 1 - t;
      s.push([
        u * u * p1[0] + 2 * u * t * bx + t * t * p2[0],
        u * u * p1[1] + 2 * u * t * by + t * t * p2[1],
      ]);
      if (k === 4) {
        marks.push({
          i: s.length - 1,
          dir: dot > 0.94 ? 'straight' : cross > 0 ? 'right' : 'left',
          street: streets[i] ?? 'Gwarko–Imadol Rd',
        });
      }
    }
  }
  s.push(pts[pts.length - 1]);
  const cum = [0];
  for (let i = 1; i < s.length; i++) {
    cum.push(
      cum[i - 1] + Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1])
    );
  }
  return {
    d:
      'M' +
      s.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('L'),
    samples: s,
    cum,
    total: cum[cum.length - 1],
    turns: marks.map((m) => ({
      at: cum[m.i],
      dir: m.dir,
      street: m.street,
    })),
    start: pts[0],
    end: pts[pts.length - 1],
  };
}

function pointAt(route, d) {
  const { samples: s, cum } = route;
  let i = 1;
  while (i < cum.length - 1 && cum[i] < d) i++;
  const span = cum[i] - cum[i - 1] || 1;
  const t = clamp((d - cum[i - 1]) / span, 0, 1);
  return {
    x: s[i - 1][0] + (s[i][0] - s[i - 1][0]) * t,
    y: s[i - 1][1] + (s[i][1] - s[i - 1][1]) * t,
    angle:
      (Math.atan2(s[i][1] - s[i - 1][1], s[i][0] - s[i - 1][0]) * 180) /
      Math.PI,
  };
}

const GWARKO_ROUTE = buildRoute(GWARKO_ROUTE_PTS, GWARKO_STREETS);

function TurnGlyph({ kind, className, style }) {
  if (kind === 'done') {
    return (
      <svg viewBox="0 0 24 24" className={className} style={style} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 21V4" />
        <path d="M5 4h11l-2 4 2 4H5" />
      </svg>
    );
  }
  if (kind === 'left') {
    return (
      <svg viewBox="0 0 24 24" className={className} style={style} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 14 4 9l5-5" />
        <path d="M20 20v-7a4 4 0 0 0-4-4H4" />
      </svg>
    );
  }
  if (kind === 'right') {
    return (
      <svg viewBox="0 0 24 24" className={className} style={style} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="m15 14 5-5-5-5" />
        <path d="M4 20v-7a4 4 0 0 1 4-4h12" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className={className} style={style} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m12 4-5 5M12 4l5 5M12 4v16" />
    </svg>
  );
}

const TURN_TEXT = {
  left: 'Turn left',
  right: 'Turn right',
  straight: 'Continue',
};

function formatArrivalClock(etaMinutes) {
  const t = new Date(Date.now() + etaMinutes * 60000);
  const h = t.getHours() % 12 || 12;
  const m = String(t.getMinutes()).padStart(2, '0');
  return `${h}:${m} ${t.getHours() < 12 ? 'AM' : 'PM'}`;
}

/**
 * Left Contact Book Page (Page 01): visualizes the Gwarko -> Imadol street grid,
 * Ring Road roundabout, river curve, building blocks, and NMB Bank landmark with
 * live turn-by-turn navigation straight to Kitwosd IT Support Center.
 */
export default function StudioPanel({
  isFormEngaged = false,
  onStartMessage,
}) {
  const uid = useId().replace(/:/g, '');
  const reduce = useReducedMotion();

  const worldRef = useRef(null);
  const aheadRef = useRef(null);
  const glowRef = useRef(null);
  const restartTimerRef = useRef(null);

  const [moving, setMoving] = useState(true);
  const [run, setRun] = useState(0);
  const [hud, setHud] = useState(() => ({
    turn: 0,
    dist: 420,
    speed: 32,
    eta: 5,
    rem: 2.1,
    done: false,
    last: false,
    clock: formatArrivalClock(5),
  }));

  const simRef = useRef({
    d: 0,
    heading: null,
    speed: 0,
    t: 0,
    done: false,
    key: '',
  });

  const liveRef = useRef({ moving, isFormEngaged });
  useEffect(() => {
    liveRef.current = { moving, isFormEngaged };
  }, [moving, isFormEngaged]);

  useEffect(() => {
    return () => {
      if (restartTimerRef.current) window.clearTimeout(restartTimerRef.current);
    };
  }, []);

  useAnimationFrame((_, delta) => {
    const s = simRef.current;
    const r = GWARKO_ROUTE;
    const { moving: isMoving } = liveRef.current;
    const dt = Math.min(delta, 60) / 1000;
    s.t += dt;

    const next = r.turns.find((t) => t.at > s.d + 0.5);
    const toTurn = (next ? next.at : r.total) - s.d;
    const toEnd = r.total - s.d;

    const cruise =
      SPEED_LIMIT * 0.94 +
      SPEED_LIMIT * 0.2 * Math.sin(s.t * 0.55) +
      SPEED_LIMIT * 0.06 * Math.sin(s.t * 1.9);
    const wantSpeed =
      !isMoving || s.done
        ? 0
        : Math.min(cruise, 18 + toTurn * 0.72, 10 + toEnd * 0.68);
    s.speed += (wantSpeed - s.speed) * Math.min(1, dt * 2.5);

    if (isMoving && !s.done && !reduce) {
      s.d = Math.min(
        r.total,
        s.d + ((s.speed / 3.6) * dt * TIME_SCALE) / M_PER_PX
      );
      if (s.d >= r.total - 0.5) {
        s.done = true;
        if (restartTimerRef.current) window.clearTimeout(restartTimerRef.current);
        restartTimerRef.current = window.setTimeout(() => {
          simRef.current.d = 0;
          simRef.current.done = false;
          simRef.current.heading = null;
          setRun((n) => n + 1);
        }, 2600);
      }
    }

    const p = pointAt(r, s.d);
    const wantHeading = -90 - p.angle;
    if (s.heading == null) {
      s.heading = wantHeading;
    } else {
      s.heading +=
        ((((wantHeading - s.heading) % 360) + 540) % 360 - 180) *
        Math.min(1, dt * 5.5);
    }

    worldRef.current?.setAttribute(
      'transform',
      `translate(${CX} ${CY}) rotate(${s.heading.toFixed(2)}) translate(${(-p.x).toFixed(1)} ${(-p.y).toFixed(1)})`
    );

    const dash = `${Math.max(0.01, r.total - s.d).toFixed(1)} ${(r.total + 20).toFixed(1)}`;
    for (const el of [aheadRef.current, glowRef.current]) {
      el?.setAttribute('stroke-dasharray', dash);
      el?.setAttribute('stroke-dashoffset', (-s.d).toFixed(1));
    }

    const turn = Math.max(
      0,
      r.turns.findIndex((t) => t.at > s.d + 0.5)
    );
    const m = toTurn * M_PER_PX;
    const dist =
      m >= 1000
        ? Math.round(m / 100) * 100
        : m >= 100
          ? Math.round(m / 10) * 10
          : Math.round(m / 5) * 5;
    const eta = Math.max(
      1,
      Math.ceil((toEnd * M_PER_PX) / (SPEED_LIMIT / 3.6) / 60)
    );
    const nextHud = {
      turn,
      dist,
      speed: Math.round(s.speed),
      eta,
      rem: Math.round((toEnd * M_PER_PX) / 100) / 10,
      done: s.done,
      last: !next,
      clock: formatArrivalClock(eta),
    };
    const key = `${nextHud.turn}|${nextHud.dist}|${nextHud.speed}|${nextHud.eta}|${nextHud.rem}|${nextHud.done}|${nextHud.last}`;
    if (key !== s.key) {
      s.key = key;
      setHud(nextHud);
    }
  });

  // Rich high-visibility dark vector cartography (parcels, Ring Rd roundabout, river bend, NH15, landmarks)
  const mapLayer = useMemo(
    () => (
      <g>
        {/* Subtle coordinate map ground grid */}
        <g stroke="#1E3A8A" strokeOpacity="0.22" strokeWidth="1" fill="none">
          {GRID_X.map((x) => (
            <line key={`gx${x}`} x1={x} x2={x} y1={-150} y2={1350} />
          ))}
          {GRID_Y.map((y) => (
            <line key={`gy${y}`} y1={y} y2={y} x1={-150} x2={1300} />
          ))}
        </g>

        {/* City architectural parcels / neighborhood blocks */}
        <g fill="#152342" stroke="#25407A" strokeOpacity="0.55" strokeWidth="1.2">
          {MAP_BLOCKS.map(([x, y, w, h], idx) => (
            <rect key={idx} x={x} y={y} width={w} height={h} rx="6" />
          ))}
        </g>

        {/* River curve & banks along Balkumari corridor */}
        <path
          d="M-120 680 C 170 610, 320 520, 445 360 S 770 140, 1340 100"
          fill="none"
          stroke="#1E40AF"
          strokeOpacity="0.34"
          strokeWidth="52"
          strokeLinecap="round"
        />
        <path
          d="M-120 680 C 170 610, 320 520, 445 360 S 770 140, 1340 100"
          fill="none"
          stroke="#38BDF8"
          strokeOpacity="0.22"
          strokeWidth="22"
          strokeLinecap="round"
        />

        {/* Secondary street network */}
        <g stroke="#293E6E" strokeLinecap="round" fill="none">
          {GRID_X.map((x, i) => (
            <line
              key={`sx${x}`}
              x1={x}
              x2={x}
              y1={-150}
              y2={1350}
              strokeWidth={i % 2 === 0 ? 12 : 8}
            />
          ))}
          {GRID_Y.map((y, i) => (
            <line
              key={`sy${y}`}
              y1={y}
              y2={y}
              x1={-150}
              x2={1300}
              strokeWidth={i % 2 === 0 ? 12 : 8}
            />
          ))}
          {/* Diagonal Lalitpur / Patan connector road */}
          <line x1={1040} y1={860} x2={340} y2={160} strokeWidth="10" />
          <line x1={-80} y1={980} x2={680} y2={980} strokeWidth="14" />
        </g>

        {/* Primary Arterials (Ring Road & NH15 Gwarko–Imadol Rd) */}
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          {/* Ring Rd NH39 corridor */}
          <path d="M320 -100 L320 1300" stroke="#365392" strokeWidth="18" />
          <path
            d="M320 -100 L320 1300"
            stroke="#60A5FA"
            strokeOpacity="0.24"
            strokeWidth="2"
            strokeDasharray="10 12"
          />

          {/* Gwarko–Imadol Rd (NH15) */}
          <path
            d="M320 840 L560 840 L560 560 L710 420 L710 140"
            stroke="#365392"
            strokeWidth="16"
          />
          <path
            d="M320 840 L560 840 L560 560 L710 420 L710 140"
            stroke="#93C5FD"
            strokeOpacity="0.2"
            strokeWidth="1.5"
            strokeDasharray="8 10"
          />

          {/* Gwarko Chowk Roundabout Island */}
          <circle
            cx="320"
            cy="840"
            r="26"
            fill="#152342"
            stroke="#4B6CB7"
            strokeWidth="5"
          />
          <circle cx="320" cy="840" r="9" fill="#38BDF8" fillOpacity="0.45" />
        </g>

        {/* Geographic Landmark Markers & Crisp World Labels */}
        {MAP_LANDMARKS.map((lm) => (
          <g key={lm.label} transform={`translate(${lm.x} ${lm.y})`}>
            <circle r="4.5" fill={lm.tone} fillOpacity="0.85" />
            <circle r="10" fill={lm.tone} fillOpacity="0.16" />
            <text
              x="11"
              y="3"
              fill="#CBD5E1"
              fontSize="11"
              fontWeight="600"
              letterSpacing="0.04em"
              style={{ fontFamily: 'inherit' }}
            >
              {lm.label}
            </text>
          </g>
        ))}

        {/* Gwarko Starting Pin Ring */}
        <g transform={`translate(${GWARKO_ROUTE.start[0]} ${GWARKO_ROUTE.start[1]})`}>
          <circle r="9" fill="#0F172A" stroke="#94A3B8" strokeWidth="2.5" />
          <circle r="3.5" fill="#E2E8F0" />
        </g>
      </g>
    ),
    []
  );

  const turn = GWARKO_ROUTE.turns[hud.turn];
  const lastLeg = hud.last || !turn;
  const activeTone = isFormEngaged ? ACCENT : '#60A5FA';
  const iconKind = hud.done
    ? 'done'
    : lastLeg
      ? 'straight'
      : turn.dir;
  const iconKey = hud.done
    ? 'done'
    : lastLeg
      ? 'ahead'
      : `${hud.turn}${turn.dir}`;
  const label = hud.done
    ? 'Arrived at studio'
    : lastLeg
      ? 'Straight ahead'
      : TURN_TEXT[turn.dir];
  const big = hud.done
    ? null
    : hud.dist >= 1000
      ? [(hud.dist / 1000).toFixed(1), 'km']
      : [String(hud.dist), 'm'];
  const sub = hud.done
    ? 'Near NMB Bank · Imadol 44700'
    : lastLeg
      ? 'to Kitwosd IT Support Center'
      : `onto ${turn.street}`;
  const ring = 2 * Math.PI * 23;

  return (
    <div className="relative flex h-[195px] flex-col justify-between overflow-hidden bg-gradient-to-br from-[#EEF3FB] via-[#F6F9FE] to-white p-2.5 sm:h-[230px] sm:p-4 lg:h-full lg:px-8 lg:py-7">
      {/* Subtle architectural dot backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-50"
        style={{
          backgroundImage:
            'radial-gradient(rgba(34, 64, 154, 0.14) 1px, transparent 1px)',
          backgroundSize: '20px 20px',
          WebkitMaskImage:
            'radial-gradient(ellipse at 35% 45%, #000 18%, transparent 78%)',
          maskImage:
            'radial-gradient(ellipse at 35% 45%, #000 18%, transparent 78%)',
        }}
      />
      <motion.div
        aria-hidden="true"
        animate={
          reduce
            ? undefined
            : {
                opacity: isFormEngaged ? 0.95 : 0.6,
                scale: isFormEngaged ? 1.05 : 1,
              }
        }
        transition={{ duration: 0.6, ease: PANEL_EASE }}
        className="pointer-events-none absolute -left-20 -top-20 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(37,99,235,0.16),transparent_68%)] blur-2xl"
      />

      {/* Desktop Editorial Header */}
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.08, ease: PANEL_EASE }}
        className="relative z-10 hidden items-end justify-between gap-3 lg:flex"
      >
        <h2 className="font-service text-2xl font-semibold tracking-[-0.03em] text-[#0F172A]">
          Gwarko to <span className="text-[#22409A]">Kitwosd</span>.
        </h2>

        <span className="font-service text-[10px] font-semibold uppercase tracking-[0.16em] text-[#94A3B8]">
          Page 01 · Live Route
        </span>
      </motion.div>

      {/* EV-Inspired Live Gwarko -> Imadol Cockpit Map */}
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 14, scale: 0.975 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, delay: 0.14, ease: PANEL_EASE }}
        className={`relative z-10 min-h-0 flex-1 select-none overflow-hidden rounded-[22px] bg-[#0D172E] text-white ring-1 transition-all duration-500 lg:my-4 lg:rounded-[28px] ${
          isFormEngaged
            ? 'ring-[#38BDF8]/40 shadow-[0_28px_64px_-24px_rgba(34,64,154,0.6),inset_0_1px_0_rgba(255,255,255,0.14)]'
            : 'ring-white/10 shadow-[0_28px_64px_-26px_rgba(15,23,42,0.55),inset_0_1px_0_rgba(255,255,255,0.09)]'
        }`}
      >
        {/* Subtle ambient radial tint inside cockpit canvas */}
        <motion.div
          aria-hidden="true"
          animate={{ opacity: isFormEngaged ? 0.24 : 0.14 }}
          transition={{ duration: 0.6 }}
          className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-[#38BDF8] blur-3xl"
        />

        {/* Animated Rotating Geographic Street Map */}
        <motion.svg
          key={run}
          viewBox={`0 0 ${VW} ${VH}`}
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 h-full w-full"
          aria-hidden="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.65 }}
        >
          <defs>
            <filter id={`${uid}b`} x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="8" />
            </filter>
            <linearGradient id={`${uid}h`} x1="0" y1="1" x2="0" y2="0">
              <stop offset="0" stopColor={activeTone} stopOpacity="0.34" />
              <stop offset="1" stopColor={activeTone} stopOpacity="0" />
            </linearGradient>
            {/* Lighter edge vignette so streets, blocks, and labels stay clearly visible */}
            <radialGradient id={`${uid}v`} cx="50%" cy="56%" r="76%">
              <stop offset="0.58" stopColor="#0D172E" stopOpacity="0" />
              <stop offset="1" stopColor="#0D172E" stopOpacity="0.72" />
            </radialGradient>
          </defs>

          <g ref={worldRef}>
            {mapLayer}

            {/* Traveled trail tint */}
            <path
              d={GWARKO_ROUTE.d}
              fill="none"
              stroke="#fff"
              strokeOpacity="0.22"
              strokeWidth="7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Glowing ahead route halo + core path */}
            <path
              ref={glowRef}
              d={GWARKO_ROUTE.d}
              fill="none"
              stroke={activeTone}
              strokeOpacity="0.75"
              strokeWidth="16"
              strokeLinecap="round"
              strokeLinejoin="round"
              filter={`url(#${uid}b)`}
              style={{ transition: 'stroke .6s' }}
            />
            <path
              ref={aheadRef}
              d={GWARKO_ROUTE.d}
              fill="none"
              stroke={activeTone}
              strokeWidth="7"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ transition: 'stroke .6s' }}
            />

            {/* Destination Beacon at Kitwosd IT Support Center */}
            <g transform={`translate(${GWARKO_ROUTE.end[0]} ${GWARKO_ROUTE.end[1]})`}>
              <circle r="24" fill={ACCENT} fillOpacity="0.16" />
              <circle
                r="14"
                fill="#0D172E"
                stroke={ACCENT}
                strokeWidth="3"
              />
              <circle r="4.5" fill="#fff" />
              <text
                x="20"
                y="4"
                fill="#F8FAFC"
                fontSize="12"
                fontWeight="700"
                letterSpacing="0.04em"
              >
                KITWOSD HQ
              </text>
            </g>
          </g>

          <rect width={VW} height={VH} fill={`url(#${uid}v)`} />

          {/* Fixed Navigation Pointer & Headlight Beam */}
          <g transform={`translate(${CX} ${CY})`}>
            {moving && !reduce && (
              <motion.circle
                fill="none"
                stroke={activeTone}
                strokeWidth="2"
                initial={{ r: 14, opacity: 0.7 }}
                animate={{ r: [14, 38], opacity: [0.7, 0] }}
                transition={{ duration: 1.6, repeat: Infinity, ease: 'easeOut' }}
              />
            )}
            <motion.path
              d="M-7 -8 L-52 -132 Q0 -150 52 -132 L7 -8 Z"
              fill={`url(#${uid}h)`}
              animate={{ opacity: moving ? 1 : 0 }}
              transition={{ duration: 0.5 }}
            />
            <circle r="24" fill={ACCENT_CORE} opacity="0.22" />
            <path
              d="M0 -17 L13.5 13 Q0 5.5 -13.5 13 Z"
              fill="#fff"
              stroke="#fff"
              strokeWidth="3"
              strokeLinejoin="round"
              style={{ filter: 'drop-shadow(0 4px 10px rgba(0,0,0,.6))' }}
            />
          </g>
        </motion.svg>

        {/* Lighter header/footer scrims keeping map geometry visible across the canvas */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[108px] bg-gradient-to-b from-[#0D172E]/90 via-[#0D172E]/45 to-transparent sm:h-[128px]" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[92px] bg-gradient-to-t from-[#0D172E]/92 via-[#0D172E]/50 to-transparent sm:h-[115px]" />

        {/* Tap anywhere on map to pause/resume live drive */}
        <button
          type="button"
          onClick={() => setMoving((m) => !m)}
          aria-label={moving ? 'Pause route simulation' : 'Resume route simulation'}
          className="absolute inset-0 cursor-pointer rounded-[inherit] outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/50"
        />

        {/* HUD Foreground Overlay */}
        <div className="pointer-events-none relative flex h-full flex-col justify-between p-3.5 sm:p-5">
          {/* Top Turn Instruction + Animated Turn Glyph Box */}
          <div className="flex items-start justify-between gap-3">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={iconKey}
                initial={{ opacity: 0, y: 7 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -7 }}
                transition={{ duration: 0.22 }}
                className="min-w-0"
              >
                <p className="text-[11px] font-medium text-white/70 sm:text-[13.5px]">
                  {label}
                </p>
                {big ? (
                  <p className="mt-0.5 text-[28px] font-medium leading-none tracking-[-0.04em] tabular-nums sm:mt-1 sm:text-[40px]">
                    {big[0]}
                    <span className="ml-1 text-[14px] tracking-normal text-white/55 sm:ml-1.5 sm:text-[17px]">
                      {big[1]}
                    </span>
                  </p>
                ) : (
                  <p className="mt-1 truncate text-[22px] font-medium leading-none tracking-[-0.03em] sm:text-[28px]">
                    Kitwosd Hub
                  </p>
                )}
                <p className="mt-1.5 truncate text-[11px] text-white/55 sm:mt-2 sm:text-[12.5px]">
                  {sub}
                </p>
              </motion.div>
            </AnimatePresence>

            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/[0.1] ring-1 ring-white/15 backdrop-blur-md sm:size-12 sm:rounded-2xl">
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={iconKey}
                  initial={{ opacity: 0, scale: 0.5, rotate: -30 }}
                  animate={{ opacity: 1, scale: 1, rotate: 0 }}
                  exit={{ opacity: 0, scale: 0.5, rotate: 30 }}
                  transition={{ duration: 0.2 }}
                >
                  <TurnGlyph
                    kind={iconKind}
                    className="size-5 sm:size-6"
                    style={hud.done ? { color: ACCENT } : undefined}
                  />
                </motion.span>
              </AnimatePresence>
            </div>
          </div>

          {/* Center Paused Toast */}
          <div className="absolute inset-x-0 top-[42%] flex justify-center sm:top-[38%]" aria-live="polite">
            <AnimatePresence mode="wait">
              {!moving && !hud.done && !reduce && (
                <motion.div
                  key="paused"
                  initial={{ opacity: 0, y: 10, scale: 0.94 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.96 }}
                  transition={{ type: 'spring', stiffness: 380, damping: 28 }}
                  className="flex items-center gap-1.5 whitespace-nowrap rounded-full bg-white px-3 py-1 text-[11px] font-medium text-[#0D172E] shadow-lg sm:px-3.5 sm:py-1.5 sm:text-[12px]"
                >
                  <svg viewBox="0 0 12 12" className="h-2.5 w-2.5 fill-current" aria-hidden="true">
                    <rect x="2" y="1.5" width="3" height="9" rx="0.6" />
                    <rect x="7" y="1.5" width="3" height="9" rx="0.6" />
                  </svg>
                  Paused · tap to resume
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Bottom Telemetry Row: Arrival + Gwarko Tag + Speed Gauge */}
          <div className="flex items-end justify-between gap-2">
            <div>
              <p className="text-[11px] font-medium text-white/70 sm:text-[13px]">
                Arrival
              </p>
              <p className="mt-0.5 text-[26px] font-medium leading-none tracking-[-0.04em] tabular-nums sm:mt-1 sm:text-[34px]">
                {hud.done ? 0 : hud.eta}
                <span className="ml-1 text-[13px] tracking-normal text-white/55 sm:ml-1.5 sm:text-[15px]">
                  min
                </span>
              </p>
              <p className="mt-1 text-[10.5px] tabular-nums text-white/55 sm:mt-1.5 sm:text-[12px]">
                From Gwarko · {hud.rem.toFixed(1)} km · {hud.clock}
              </p>
            </div>

            {/* Animated Speedometer Ring Gauge */}
            <div
              className="relative flex size-[46px] shrink-0 items-center justify-center sm:size-[56px]"
              role="img"
              aria-label={`${hud.speed} kilometres per hour, limit ${SPEED_LIMIT}`}
            >
              <svg viewBox="0 0 58 58" className="absolute inset-0 -rotate-90">
                <circle
                  cx="29"
                  cy="29"
                  r="23"
                  fill="rgba(13,23,46,0.78)"
                  stroke="rgba(255,255,255,0.14)"
                  strokeWidth="3.5"
                />
                <circle
                  cx="29"
                  cy="29"
                  r="23"
                  fill="none"
                  stroke={ACCENT}
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeDasharray={ring}
                  strokeDashoffset={
                    ring * (1 - clamp(hud.speed / (SPEED_LIMIT * 1.3), 0, 1))
                  }
                  style={{ transition: 'stroke-dashoffset .35s linear, stroke .3s' }}
                />
              </svg>
              <span className="relative text-center leading-none">
                <span className="block text-[14px] font-semibold tabular-nums sm:text-[16px]">
                  {hud.speed}
                </span>
                <span className="mt-0.5 block text-[7px] font-medium uppercase tracking-wide text-white/60 sm:text-[8px]">
                  km/h
                </span>
              </span>
              <span className="absolute -right-1 -top-1 flex size-[18px] items-center justify-center rounded-full bg-white text-[8.5px] font-bold tabular-nums text-[#0D172E] ring-2 ring-[#2563EB] sm:size-[21px] sm:text-[9.5px]">
                {SPEED_LIMIT}
              </span>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Bottom Location Details Bar (desktop) */}
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.24, ease: PANEL_EASE }}
        className="relative z-10 hidden items-center justify-between gap-3 rounded-xl border border-[#CBD5E1]/90 bg-white/95 px-4 py-3 shadow-[0_12px_30px_-18px_rgba(15,23,42,0.16)] backdrop-blur-sm lg:flex"
      >
        <div className="flex min-w-0 items-center gap-3">
          <img
            src={SITE_INFO.logo}
            alt=""
            className="h-8 w-8 shrink-0 rounded-full object-contain"
          />
          <div className="min-w-0">
            <p className="font-service truncate text-[13px] font-bold text-[#0F172A]">
              Kitwosd IT Support Center
            </p>
            <p className="truncate text-[11.5px] text-[#64748B]">
              {SITE_INFO.address}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {onStartMessage && (
            <motion.button
              type="button"
              whileHover={reduce ? undefined : { x: 2 }}
              whileTap={reduce ? undefined : { scale: 0.97 }}
              onClick={onStartMessage}
              className="font-service inline-flex items-center gap-1 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-1.5 text-[11px] font-semibold text-[#0F172A] transition-colors hover:border-[#22409A] hover:text-[#22409A]"
            >
              <span>Message</span>
              <span aria-hidden="true">&rarr;</span>
            </motion.button>
          )}
          <a
            href={SITE_INFO.mapUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="font-display inline-flex items-center gap-1.5 rounded-lg bg-[#22409A] px-3.5 py-1.5 font-service text-[11px] font-semibold text-white shadow-[0_8px_18px_-8px_rgba(34,64,154,0.55)] transition-colors hover:bg-[#1B337A]"
          >
            <span>Directions</span>
            <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M4.5 11.5 11.5 4.5M6 4.5h5.5V10" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </a>
        </div>
      </motion.div>

      {/* Soft seamless fade edge along inner book spine */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[4] h-4 bg-gradient-to-b from-transparent to-white lg:hidden"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 z-[4] hidden w-14 bg-gradient-to-r from-transparent via-white/70 to-[#F1F5F9]/75 lg:block"
      />
    </div>
  );
}
