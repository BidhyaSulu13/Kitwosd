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
const CY = 178;
const M_PER_PX = 1.06; // Exact zoom-17 Web Mercator scale at 27.66° N (~1.06 m/unit)
const ACCENT = '#38BDF8';
const DRAW_DURATION_SEC = 14.0;
const HOLD_DURATION_SEC = 4.5;

// Web Mercator Zoom-17 base + 81 Zoom-18 HD Esri World Imagery sub-tiles along Gwarko Flyover -> Kitwosd HQ
const SAT_Z = 17;
const SAT_TS = 256;
const SAT_OX = 96602;
const SAT_OY = 55046;
const SAT_TX_RANGE = [96602, 96603, 96604, 96605, 96606, 96607, 96608, 96609, 96610, 96611, 96612];
const SAT_TY_RANGE = [55045, 55046, 55047, 55048, 55049, 55050, 55051, 55052];

const SAT18_Z = 18;
const SAT18_TS = SAT_TS / 2;
const SAT18_CORRIDOR_TILES = [
  [193207, 110092], [193207, 110093], [193207, 110094],
  [193208, 110092], [193208, 110093], [193208, 110094], [193208, 110095],
  [193209, 110092], [193209, 110093], [193209, 110094], [193209, 110095],
  [193210, 110092], [193210, 110093], [193210, 110094], [193210, 110095], [193210, 110096],
  [193211, 110093], [193211, 110094], [193211, 110095], [193211, 110096],
  [193212, 110093], [193212, 110094], [193212, 110095], [193212, 110096], [193212, 110097],
  [193213, 110094], [193213, 110095], [193213, 110096], [193213, 110097],
  [193214, 110095], [193214, 110096], [193214, 110097], [193214, 110098],
  [193215, 110095], [193215, 110096], [193215, 110097], [193215, 110098], [193215, 110099],
  [193216, 110096], [193216, 110097], [193216, 110098], [193216, 110099], [193216, 110100],
  [193217, 110096], [193217, 110097], [193217, 110098], [193217, 110099], [193217, 110100], [193217, 110101],
  [193218, 110097], [193218, 110098], [193218, 110099], [193218, 110100], [193218, 110101], [193218, 110102],
  [193219, 110099], [193219, 110100], [193219, 110101], [193219, 110102], [193219, 110103],
  [193220, 110099], [193220, 110100], [193220, 110101], [193220, 110102], [193220, 110103], [193220, 110104],
  [193221, 110100], [193221, 110101], [193221, 110102], [193221, 110103], [193221, 110104],
  [193222, 110101], [193222, 110102], [193222, 110103], [193222, 110104],
  [193223, 110102], [193223, 110103], [193223, 110104],
  [193224, 110102], [193224, 110103], [193224, 110104],
];

/**
 * Verbatim 63-node OSRM polyline along the main highway NH15 (Gwarko–Lamatar Rd),
 * starting directly at Gwarko Flyover (27.666696° N, 85.332039° E) and tracing every curve
 * on the asphalt road straight to 27.657597336666804° N, 85.3473251202386° E (Kitwosd HQ).
 */
const NH15_ROUTE_PTS = [
  [626.5, 235.5], [645.7, 248.9], [650.6, 252.3], [657.6, 257.1],
  [680.5, 273.6], [694.8, 282.4], [721.1, 295.2], [755.0, 311.6],
  [767.2, 317.1], [786.2, 325.8], [792.2, 328.4], [842.6, 349.3],
  [853.7, 353.9], [871.8, 359.3], [890.3, 362.6], [903.0, 364.0],
  [922.2, 367.0], [923.5, 367.4], [943.9, 373.6], [983.1, 389.8],
  [1005.3, 397.1], [1015.4, 401.5], [1023.7, 406.5], [1035.7, 415.4],
  [1050.5, 429.6], [1084.9, 454.3], [1128.2, 482.3], [1172.2, 507.7],
  [1208.3, 526.8], [1218.7, 533.4], [1295.7, 584.5], [1339.6, 611.4],
  [1347.8, 616.1], [1358.5, 623.3], [1414.8, 661.9], [1519.4, 727.5],
  [1551.0, 747.4], [1573.1, 755.1], [1606.3, 760.5], [1627.3, 769.9],
  [1631.4, 771.9], [1639.5, 779.0], [1645.3, 788.3], [1664.0, 819.0],
  [1676.3, 843.0], [1690.1, 890.5], [1701.5, 918.0], [1726.3, 970.8],
  [1741.5, 991.4], [1755.7, 1004.3], [1775.5, 1015.5], [1820.6, 1040.4],
  [1839.3, 1049.0], [1894.5, 1069.5], [1959.1, 1092.6], [1988.1, 1104.0],
  [1999.9, 1109.0], [2018.3, 1122.1], [2027.8, 1133.9], [2038.2, 1148.8],
  [2041.7, 1154.6], [2060.0, 1181.2], [2051.3, 1193.0],
];

// NH15 continuation south-east beyond Kitwosd HQ toward Imadol Tempo Park
const NH15_CONTINUATION_PTS = [
  [2060.0, 1181.2],
  [2081.5, 1199.5],
  [2147.6, 1284.1],
  [2212.6, 1356.8],
  [2243.5, 1403.0],
  [2269.8, 1462.7],
  [2468.0, 1436.9],
];

// Verbatim OSRM Ring Road (NH39) polyline passing over Gwarko Flyover
const RING_ROAD_PTS = [
  [197.4, 824.2], [333.3, 637.0], [358.8, 601.9], [420.6, 519.4],
  [446.0, 484.4], [463.4, 460.2], [485.9, 428.4], [510.1, 395.6],
  [531.1, 366.7], [565.6, 319.6], [585.0, 292.3], [606.3, 263.8],
  [626.5, 235.5], [633.2, 226.7], [645.0, 211.3], [672.9, 179.3],
  [706.3, 148.8], [758.3, 112.8], [797.4, 90.0], [889.5, 33.9],
  [1057.9, -67.9], [1192.5, -148.1],
];

// Verified OSM / Nominatim Lalitpur landmarks
const MAP_LANDMARKS = [
  { x: 626.5, y: 235.5, label: 'Gwarko Flyover', tone: '#93C5FD' },
  { x: 375.2, y: 402.0, label: 'B & B Hospital', tone: '#F472B6' },
  { x: 796.6, y: 431.9, label: 'KIST Medical College', tone: '#F472B6' },
  { x: 1296.6, y: 606.9, label: 'Rata Makai Chowk', tone: '#FBBF24' },
  { x: 1621.0, y: 751.9, label: 'Krishna Mandir', tone: '#FBBF24' },
  { x: 1321.8, y: 1158.8, label: 'Imadol Swimming Pool', tone: '#38BDF8' },
  { x: 2058.9, y: 1147.9, label: 'Nabil Bank · Bocha', tone: '#38BDF8' },
  { x: 2468.0, y: 1436.9, label: 'Imadol Tempo Park', tone: '#34D399' },
];

// Checkpoints along NH15 starting at Gwarko Flyover
const ROUTE_WAYPOINTS = [
  { id: 'gwarko', label: 'Gwarko Flyover', pct: 0 },
  { id: 'ratamakai', label: 'Rata Makai', pct: 0.43 },
  { id: 'krishna', label: 'Krishna Mandir', pct: 0.61 },
  { id: 'hq', label: 'Kitwosd HQ', pct: 1 },
];

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const easeInOutSine = (t) => 0.5 - 0.5 * Math.cos(Math.PI * t);
const easeSteadyDraw = (t) => t * 0.65 + easeInOutSine(t) * 0.35;

function buildExactPolyline(pts) {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) {
    cum.push(
      cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])
    );
  }
  return {
    d: 'M' + pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('L'),
    pts,
    cum,
    total: cum[cum.length - 1],
    start: pts[0],
    end: pts[pts.length - 1],
  };
}

function samplePolyline(poly, d) {
  const { pts, cum } = poly;
  let i = 1;
  while (i < cum.length - 1 && cum[i] < d) i++;
  const span = cum[i] - cum[i - 1] || 1;
  const t = clamp((d - cum[i - 1]) / span, 0, 1);
  return {
    x: pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t,
    y: pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t,
  };
}

const ROUTE_POLY = buildExactPolyline(NH15_ROUTE_PTS);
const RING_SVG_PATH =
  'M' + RING_ROAD_PTS.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('L');
const NH15_CONT_SVG_PATH =
  'M' +
  NH15_CONTINUATION_PTS.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('L');

/**
 * Left Contact Panel: North-Up HD Satellite Map starting at Gwarko Flyover
 * and smoothly drawing the main NH15 route path directly onto Kitwosd HQ
 * (27.657597336666804° N, 85.3473251202386° E).
 */
export default function StudioPanel({
  isFormEngaged = false,
  onStartMessage,
}) {
  const uid = useId().replace(/:/g, '');
  const reduce = useReducedMotion();

  const worldRef = useRef(null);
  const drawGlowRef = useRef(null);
  const drawLineRef = useRef(null);
  const progressBarRef = useRef(null);
  const badgeRefs = useRef([]);

  const [playing, setPlaying] = useState(true);
  const [hud, setHud] = useState(() => ({
    km: '0.0',
    stepIdx: 0,
    done: Boolean(reduce),
    phase: reduce ? 'Route ready · NH15' : 'Starting at Gwarko Flyover',
  }));

  const simRef = useRef({
    t: reduce ? DRAW_DURATION_SEC : 0,
    camX: ROUTE_POLY.start[0] + 75,
    camY: ROUTE_POLY.start[1] + 45,
    camScale: 0.92,
    key: '',
  });

  const liveRef = useRef(playing);
  useEffect(() => {
    liveRef.current = playing;
  }, [playing]);

  useAnimationFrame((_, delta) => {
    const s = simRef.current;
    const isPlaying = liveRef.current;
    const dt = Math.min(delta, 60) / 1000;

    if (reduce) {
      s.t = DRAW_DURATION_SEC;
    } else if (isPlaying) {
      s.t += dt;
      if (s.t >= DRAW_DURATION_SEC + HOLD_DURATION_SEC) {
        s.t = 0;
      }
    }

    const rawProgress = clamp(s.t / DRAW_DURATION_SEC, 0, 1);
    const easedProgress = easeSteadyDraw(rawProgress);
    const drawnLen = ROUTE_POLY.total * easedProgress;
    const tip = samplePolyline(ROUTE_POLY, drawnLen);
    const done = rawProgress >= 0.995;

    // Camera starts zoomed closely on Gwarko Flyover and calmly pans along the drawing line at crisp street zoom (0.92 -> 0.64)
    const startFocusX = ROUTE_POLY.start[0] + 75;
    const startFocusY = ROUTE_POLY.start[1] + 45;
    const endFocusX = ROUTE_POLY.end[0] - 35;
    const endFocusY = ROUTE_POLY.end[1] - 20;

    const startBlend = easeInOutSine(clamp((rawProgress - 0.04) / 0.16, 0, 1));
    const endBlend = easeInOutSine(clamp((rawProgress - 0.82) / 0.18, 0, 1));
    const zoomGlide = easeInOutSine(clamp((rawProgress - 0.08) / 0.85, 0, 1));
    const followX = startFocusX + (tip.x - startFocusX) * startBlend;
    const followY = startFocusY + (tip.y - startFocusY) * startBlend;
    const wantX = followX + (endFocusX - followX) * endBlend;
    const wantY = followY + (endFocusY - followY) * endBlend;
    const wantScale = 0.92 - (0.92 - 0.64) * zoomGlide;

    const camEase = Math.min(1, dt * 4.2);
    s.camX += (wantX - s.camX) * camEase;
    s.camY += (wantY - s.camY) * camEase;
    s.camScale += (wantScale - s.camScale) * camEase;

    worldRef.current?.setAttribute(
      'transform',
      `translate(${CX} ${CY}) scale(${s.camScale.toFixed(4)}) translate(${(-s.camX).toFixed(1)} ${(-s.camY).toFixed(1)})`
    );

    const invLabelScale = clamp(1 / Math.sqrt(Math.max(0.18, s.camScale)), 1, 1.9);
    const badgeScaleStr = `scale(${invLabelScale.toFixed(3)})`;
    for (const el of badgeRefs.current) {
      el?.setAttribute('transform', badgeScaleStr);
    }

    // Draw line progressively from Gwarko Flyover strictly following NH15 vertices
    const dashPattern = `${ROUTE_POLY.total.toFixed(1)} ${ROUTE_POLY.total.toFixed(1)}`;
    const dashOffset = (ROUTE_POLY.total - drawnLen).toFixed(1);
    for (const el of [drawGlowRef.current, drawLineRef.current]) {
      if (el) {
        el.setAttribute('stroke-dasharray', dashPattern);
        el.setAttribute('stroke-dashoffset', dashOffset);
      }
    }

    if (progressBarRef.current) {
      progressBarRef.current.style.transform = `scaleX(${easedProgress.toFixed(4)})`;
    }

    const kmDrawn = ((drawnLen * M_PER_PX) / 1000).toFixed(1);
    const stepIdx = ROUTE_WAYPOINTS.reduce(
      (acc, wp, idx) => (easedProgress >= wp.pct - 0.03 ? idx : acc),
      0
    );
    const phase = done
      ? 'Kitwosd HQ · NH15 Bocha'
      : easedProgress < 0.22
        ? 'Starting at Gwarko Flyover'
        : easedProgress < 0.65
          ? 'Drawing along NH15 · Main Road'
          : 'Approaching Nabil Bank & Kitwosd';

    const key = `${kmDrawn}|${stepIdx}|${done}|${phase}`;
    if (key !== s.key) {
      s.key = key;
      setHud({ km: kmDrawn, stepIdx, done, phase });
    }
  });

  // North-Up Real Esri Satellite Tiles + Exact NH15 & Ring Rd Vectors
  const mapLayer = useMemo(
    () => (
      <g>
        <rect x="-400" y="-400" width="3400" height="2400" fill="#0B152C" />

        {/* Live Zoom-17 base tiles + 81 Zoom-18 HD corridor Esri World Imagery aerial tiles */}
        <g style={{ filter: 'saturate(1.08) brightness(0.84) contrast(1.14)' }}>
          {SAT_TY_RANGE.flatMap((ty) =>
            SAT_TX_RANGE.map((tx) => (
              <image
                key={`z17-${tx}-${ty}`}
                href={`https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${SAT_Z}/${ty}/${tx}`}
                x={(tx - SAT_OX) * SAT_TS}
                y={(ty - SAT_OY) * SAT_TS}
                width={SAT_TS}
                height={SAT_TS}
                preserveAspectRatio="none"
              />
            ))
          )}
          {SAT18_CORRIDOR_TILES.map(([tx18, ty18]) => (
            <image
              key={`z18-${tx18}-${ty18}`}
              href={`https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${SAT18_Z}/${ty18}/${tx18}`}
              x={(tx18 - SAT_OX * 2) * SAT18_TS}
              y={(ty18 - SAT_OY * 2) * SAT18_TS}
              width={SAT18_TS}
              height={SAT18_TS}
              preserveAspectRatio="none"
            />
          ))}
        </g>

        {/* Subtle slate contrast veil for glowing route & UI contrast */}
        <rect
          x="-400"
          y="-400"
          width="3400"
          height="2400"
          fill="#091530"
          fillOpacity="0.14"
          pointerEvents="none"
        />

        {/* Ring Road NH39 & NH15 Continuation Baseline */}
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d={RING_SVG_PATH} stroke="#1E3A8A" strokeOpacity="0.34" strokeWidth="14" />
          <path
            d={RING_SVG_PATH}
            stroke="#FBBF24"
            strokeOpacity="0.4"
            strokeWidth="1.4"
            strokeDasharray="10 12"
          />

          <path d={ROUTE_POLY.d} stroke="#0F172A" strokeOpacity="0.45" strokeWidth="13" />
          <path d={NH15_CONT_SVG_PATH} stroke="#1E3A8A" strokeOpacity="0.3" strokeWidth="11" />
          <path
            d={NH15_CONT_SVG_PATH}
            stroke="#93C5FD"
            strokeOpacity="0.32"
            strokeWidth="1.4"
            strokeDasharray="8 10"
          />
        </g>

        {/* Highway Route Shields (NH39 & NH15) */}
        <g transform="translate(510.1 395.6)">
          <g ref={(el) => { badgeRefs.current[MAP_LANDMARKS.length] = el; }}>
            <rect x="-17" y="-8.5" width="34" height="17" rx="4" fill="#0F172A" fillOpacity="0.92" stroke="#FBBF24" strokeOpacity="0.8" strokeWidth="1.1" />
            <text x="0" y="3" textAnchor="middle" fill="#FDE68A" fontSize="8.5" fontWeight="800" letterSpacing="0.06em">
              NH39
            </text>
          </g>
        </g>
        <g transform="translate(1050.5 429.6)">
          <g ref={(el) => { badgeRefs.current[MAP_LANDMARKS.length + 1] = el; }}>
            <rect x="-17" y="-8.5" width="34" height="17" rx="4" fill="#0F172A" fillOpacity="0.92" stroke="#38BDF8" strokeOpacity="0.8" strokeWidth="1.1" />
            <text x="0" y="3" textAnchor="middle" fill="#BAE6FD" fontSize="8.5" fontWeight="800" letterSpacing="0.06em">
              NH15
            </text>
          </g>
        </g>

        {/* Verified Lalitpur Landmarks (Dot-free crisp labels) */}
        {MAP_LANDMARKS.map((lm, i) => (
          <g key={lm.label} transform={`translate(${lm.x} ${lm.y})`}>
            <g ref={(el) => { badgeRefs.current[i] = el; }}>
              <rect
                x="0"
                y="-10"
                width={lm.label.length * 6.05 + 16}
                height="18"
                rx="5"
                fill="#071024"
                fillOpacity="0.88"
                stroke={lm.tone}
                strokeOpacity="0.48"
                strokeWidth="0.9"
              />
              <text
                x="8"
                y="2"
                fill="#F8FAFC"
                fontSize="9.2"
                fontWeight="600"
                letterSpacing="0.025em"
              >
                {lm.label}
              </text>
            </g>
          </g>
        ))}
      </g>
    ),
    []
  );

  const activeTone = isFormEngaged ? ACCENT : '#60A5FA';

  const focusContact = () => {
    if (onStartMessage) {
      onStartMessage();
    } else {
      document.getElementById('contact-name')?.focus({ preventScroll: true });
    }
  };

  return (
    <div className="relative flex h-[160px] flex-col justify-between overflow-hidden bg-gradient-to-br from-[#EEF3FB] via-[#F6F9FE] to-white p-2.5 sm:h-[196px] sm:p-4 lg:col-span-6 lg:h-full lg:px-6 lg:py-5">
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
          Gwarko Flyover to <span className="text-[#22409A]">Kitwosd</span>.
        </h2>
      </motion.div>

      {/* North-Up Satellite Route Map (Starts at Gwarko Flyover & draws cleanly along NH15) */}
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 14, scale: 0.975 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, delay: 0.14, ease: PANEL_EASE }}
        className={`relative z-10 min-h-0 flex-1 select-none overflow-hidden rounded-[18px] bg-[#0D172E] text-white ring-1 transition-all duration-500 sm:rounded-[22px] lg:my-3 lg:rounded-[24px] ${
          isFormEngaged
            ? 'ring-[#38BDF8]/40 shadow-[0_28px_64px_-24px_rgba(34,64,154,0.6),inset_0_1px_0_rgba(255,255,255,0.14)]'
            : 'ring-white/10 shadow-[0_28px_64px_-26px_rgba(15,23,42,0.55),inset_0_1px_0_rgba(255,255,255,0.09)]'
        }`}
      >
        {/* Satellite SVG Stage (Fixed North-Up) */}
        <motion.svg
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
            <radialGradient id={`${uid}v`} cx="50%" cy="54%" r="76%">
              <stop offset="0.64" stopColor="#0D172E" stopOpacity="0" />
              <stop offset="1" stopColor="#0D172E" stopOpacity="0.62" />
            </radialGradient>
          </defs>

          <g ref={worldRef}>
            {mapLayer}

            {/* Progressively Drawn Main Road NH15 Path (Halo + Core Route Line) */}
            <path
              ref={drawGlowRef}
              d={ROUTE_POLY.d}
              fill="none"
              stroke={activeTone}
              strokeOpacity="0.72"
              strokeWidth="16"
              strokeLinecap="round"
              strokeLinejoin="round"
              filter={`url(#${uid}b)`}
              style={{ transition: 'stroke .6s' }}
            />
            <path
              ref={drawLineRef}
              d={ROUTE_POLY.d}
              fill="none"
              stroke={activeTone}
              strokeWidth="6.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ transition: 'stroke .6s' }}
            />

            {/* Destination Pin & Badge at Exact Kitwosd Location (27.6575973, 85.3473251) */}
            <g transform={`translate(${ROUTE_POLY.end[0]} ${ROUTE_POLY.end[1]})`}>
              <g ref={(el) => { badgeRefs.current[MAP_LANDMARKS.length + 2] = el; }}>
                <polygon
                  points="-5,-4 5,-4 0,2"
                  fill="#22409A"
                  stroke="#93C5FD"
                  strokeOpacity="0.7"
                  strokeWidth="0.9"
                />
                <rect
                  x="-46"
                  y="-24"
                  width="92"
                  height="20"
                  rx="6"
                  fill="#22409A"
                  stroke="#93C5FD"
                  strokeOpacity="0.7"
                  strokeWidth="1"
                />
                <text
                  x="0"
                  y="-10.5"
                  textAnchor="middle"
                  fill="#FFFFFF"
                  fontSize="10.2"
                  fontWeight="700"
                  letterSpacing="0.05em"
                >
                  KITWOSD HQ
                </text>
              </g>
            </g>
          </g>

          <rect width={VW} height={VH} fill={`url(#${uid}v)`} />
        </motion.svg>

        {/* Subtle gradient scrims */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[82px] bg-gradient-to-b from-[#0D172E]/88 via-[#0D172E]/40 to-transparent sm:h-[110px]" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[84px] bg-gradient-to-t from-[#0D172E]/92 via-[#0D172E]/50 to-transparent sm:h-[115px]" />

        {/* Tap anywhere on map to pause/resume route draw */}
        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          aria-label={playing ? 'Pause route draw animation' : 'Resume route draw animation'}
          className="absolute inset-0 cursor-pointer rounded-[inherit] outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/50"
        />

        {/* Clean Satellite Route HUD Overlay */}
        <div className="pointer-events-none relative flex h-full flex-col justify-between p-3 sm:p-5">
          {/* Top Bar: Active Phase + North-Up Indicator */}
          <div className="flex items-start justify-between gap-2.5 sm:gap-3">
            <div className="min-w-0">
              <p className="text-[10.5px] font-medium text-[#93C5FD] sm:text-[13px]">
                {hud.phase}
              </p>
              <p className="mt-0.5 text-[21px] font-medium leading-none tracking-[-0.03em] tabular-nums sm:mt-1 sm:text-[34px]">
                {hud.km}
                <span className="ml-1 text-[12px] tracking-normal text-white/60 sm:ml-1.5 sm:text-[16px]">
                  / 1.9 km
                </span>
              </p>
              <p className="mt-1 truncate text-[10px] text-white/60 sm:mt-1.5 sm:text-[12px]">
                Via Gwarko–Lamatar Rd (NH15)
              </p>
            </div>

            <span
              title="North-Up map orientation"
              className="hidden size-7 shrink-0 items-center justify-center rounded-lg bg-white/[0.08] text-[10px] font-bold text-[#38BDF8] ring-1 ring-white/15 backdrop-blur-md sm:inline-flex"
            >
              N↑
            </span>
          </div>

          {/* Center Paused Toast */}
          <div className="absolute inset-x-0 top-[44%] flex justify-center sm:top-[40%]" aria-live="polite">
            <AnimatePresence mode="wait">
              {!playing && !reduce && (
                <motion.div
                  key="paused"
                  initial={{ opacity: 0, y: 10, scale: 0.94 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.96 }}
                  transition={{ type: 'spring', stiffness: 380, damping: 28 }}
                  className="flex items-center gap-1.5 whitespace-nowrap rounded-full bg-white px-3 py-1 text-[10.5px] font-medium text-[#0D172E] shadow-lg sm:px-3.5 sm:py-1.5 sm:text-[12px]"
                >
                  Paused · tap to resume
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Bottom Milestone Strip */}
          <div className="space-y-2 sm:space-y-2.5">
            <div>
              <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-white/55 sm:text-[11px]">
                Destination
              </p>
              <p className="mt-0.5 text-[14px] font-semibold tracking-[-0.02em] text-white sm:text-[17px]">
                Kitwosd IT Support Center
              </p>
              <p className="mt-0.5 text-[10px] tabular-nums text-white/60 sm:text-[11.5px]">
                Gwarko Flyover → NH15 · Near NMB Bank
              </p>
            </div>

            <div className="hidden sm:block">
              <div className="relative h-1 w-full overflow-hidden rounded-full bg-white/15">
                <div
                  ref={progressBarRef}
                  className="h-full w-full origin-left rounded-full bg-gradient-to-r from-[#38BDF8] via-[#60A5FA] to-white"
                  style={{ transform: 'scaleX(0)' }}
                />
              </div>
              <div className="mt-1.5 flex items-center justify-between text-[9.5px] font-medium tracking-[0.04em]">
                {ROUTE_WAYPOINTS.map((wp, idx) => {
                  const passed = idx <= hud.stepIdx;
                  const current = idx === hud.stepIdx;
                  return (
                    <span
                      key={wp.id}
                      className={`transition-colors duration-300 ${
                        current
                          ? 'text-[#38BDF8]'
                          : passed
                            ? 'text-white/85'
                            : 'text-white/40'
                      }`}
                    >
                      {wp.label}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Bottom Location Details Bar (desktop) */}
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.24, ease: PANEL_EASE }}
        className="relative z-10 hidden items-center justify-between gap-3 rounded-2xl border border-[#CBD5E1]/85 bg-white/95 px-4 py-3 shadow-[0_14px_34px_-18px_rgba(15,23,42,0.18)] backdrop-blur-sm lg:flex"
      >
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#EEF3FB] p-1 ring-1 ring-[#22409A]/15">
            <img
              src={SITE_INFO.logo}
              alt=""
              className="h-full w-full rounded-full object-contain"
            />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <p className="font-service truncate text-[13px] font-bold text-[#0F172A]">
                {SITE_INFO.brand} IT Support
              </p>
              <span className="shrink-0 rounded-md bg-[#EEF3FB] px-1.5 py-0.5 font-service text-[9.5px] font-semibold uppercase tracking-[0.08em] text-[#22409A]">
                Imadol 44700
              </span>
            </div>
            <p className="mt-0.5 truncate text-[11.5px] text-[#64748B]">
              Near NMB Bank · Bocha, Lalitpur
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <motion.button
            type="button"
            whileHover={reduce ? undefined : { x: 2 }}
            whileTap={reduce ? undefined : { scale: 0.97 }}
            onClick={focusContact}
            className="font-service inline-flex items-center gap-1.5 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-1.5 text-[11px] font-semibold text-[#0F172A] transition-colors hover:border-[#22409A] hover:bg-white hover:text-[#22409A]"
          >
            <span>Message</span>
            <span aria-hidden="true">&rarr;</span>
          </motion.button>
          <a
            href="https://www.google.com/maps?q=27.657597336666804,85.3473251202386"
            target="_blank"
            rel="noopener noreferrer"
            className="font-service inline-flex items-center gap-1.5 rounded-xl bg-[#22409A] px-3.5 py-1.5 text-[11px] font-semibold text-white shadow-[0_10px_20px_-10px_rgba(34,64,154,0.65)] transition-all hover:-translate-y-0.5 hover:bg-[#1B337A]"
          >
            <span>Directions</span>
            <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="1.9">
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
        className="pointer-events-none absolute inset-y-0 right-0 z-[4] hidden w-12 bg-gradient-to-r from-transparent via-white/70 to-white lg:block"
      />

    </div>
  );
}
