import { useCallback, useEffect, useMemo, useRef } from 'react';
import { clamp, lerp, prefersReducedMotion } from '../../utils/pageTransitions';

const STATE_COUNT = 6; // States 0..5
const LAST_FRAME_IDX = STATE_COUNT - 1;
const PHASE_DURATION_SEC = 1.65; // Crisp continuous visual motion across phases
const FRAME_HOLD_SEC = 1.5; // Hold on first (0) and last (5) frames

const smooth01 = (t) => {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
};

function splitHeadline(label) {
  const words = label.trim().split(/\s+/);
  if (words.length <= 1) return [label.toUpperCase(), 'COURSE'];
  if (words.length === 2) return [words[0].toUpperCase(), words[1].toUpperCase()];
  const mid = Math.ceil(words.length / 2);
  return [
    words.slice(0, mid).join(' ').toUpperCase(),
    words.slice(mid).join(' ').toUpperCase(),
  ];
}

function buildModuleItems(course) {
  const baseTags = course.tags || [];
  const defaults = ['Foundations', 'Projects', 'Workflow', 'Portfolio', 'Practice', 'Career Prep'];
  const items = [];
  for (let i = 0; i < 6; i += 1) {
    items.push(baseTags[i] || defaults[i]);
  }
  return items;
}

function buildStates(vw, vh, course, details) {
  const isPort = vw / Math.max(1, vh) < 0.9;
  const W = isPort ? 390 : 1440;
  const H = isPort ? 844 : 900;
  const u = Math.min(vw / W, vh / H);
  const ox = (vw - W * u) / 2;
  const oy = (vh - H * u) / 2;
  const BELOW = (vh - oy) / u;
  const ABOVE = -oy / u;
  const spread = isPort ? clamp((vw / u) / 390 * 0.92, 1, 1.55) : 1;
  const sx = (x) => W / 2 + (x - W / 2) * spread;

  const dunesTopFrame = isPort ? 355 : 375;
  const down = BELOW - dunesTopFrame + 50;

  // 6 item resting hero spots (tucked into layered dunes)
  const heroItems = isPort
    ? [
        { x: sx(76), y: 455, w: 96, r: -8 },
        { x: sx(304), y: 438, w: 94, r: 6 },
        { x: sx(188), y: 525, w: 96, r: -4 },
        { x: sx(316), y: 575, w: 96, r: 10 },
        { x: sx(118), y: 625, w: 98, r: -6 },
        { x: sx(244), y: 660, w: 90, r: 0 },
      ]
    : [
        { x: 300, y: 560, w: 158, r: -8 },
        { x: 1035, y: 520, w: 156, r: 6 },
        { x: 585, y: 628, w: 158, r: -4 },
        { x: 1215, y: 612, w: 160, r: 10 },
        { x: 860, y: 575, w: 162, r: -6 },
        { x: 430, y: 720, w: 148, r: 0 },
      ];

  // State 1 grid spots
  const gridItems = isPort
    ? [
        { x: sx(105), y: 235, w: 142, r: 0, ly: 170 },
        { x: sx(285), y: 235, w: 142, r: 0, ly: 170 },
        { x: sx(105), y: 430, w: 142, r: 0, ly: 365 },
        { x: sx(285), y: 430, w: 142, r: 0, ly: 365 },
        { x: sx(105), y: 625, w: 142, r: 0, ly: 560 },
        { x: sx(285), y: 625, w: 142, r: 0, ly: 560 },
      ]
    : [
        { x: 292, y: 345, w: 230, r: 0, ly: 245 },
        { x: 720, y: 345, w: 230, r: 0, ly: 245 },
        { x: 1150, y: 345, w: 230, r: 0, ly: 245 },
        { x: 292, y: 665, w: 230, r: 0, ly: 565 },
        { x: 720, y: 665, w: 230, r: 0, ly: 565 },
        { x: 1150, y: 665, w: 230, r: 0, ly: 565 },
      ];

  // State 2 gathered cluster above funnel
  const clusterCenter = isPort ? { x: 195, y: 195 } : { x: 720, y: 175 };
  const clusterOffsets = isPort
    ? [
        { dx: -72, dy: -14, w: 100, r: -10 },
        { dx: 8, dy: -36, w: 104, r: 0 },
        { dx: 76, dy: -4, w: 96, r: 12 },
        { dx: -36, dy: 34, w: 100, r: -14 },
        { dx: 48, dy: 36, w: 94, r: 8 },
        { dx: 0, dy: 14, w: 98, r: 4 },
      ]
    : [
        { dx: -128, dy: -20, w: 158, r: -10 },
        { dx: 10, dy: -55, w: 168, r: 0 },
        { dx: 132, dy: -5, w: 150, r: 12 },
        { dx: -58, dy: 55, w: 158, r: -14 },
        { dx: 78, dy: 58, w: 142, r: 8 },
        { dx: 0, dy: 24, w: 152, r: 4 },
      ];

  // State 3 inside glass funnel
  const funnelItems = isPort
    ? [
        { x: 150, y: 205, w: 94, r: -8 },
        { x: 240, y: 200, w: 98, r: 4 },
        { x: 160, y: 262, w: 92, r: -16 },
        { x: 232, y: 266, w: 90, r: 10 },
        { x: 185, y: 320, w: 84, r: 6 },
        { x: 204, y: 368, w: 76, r: 0 },
      ]
    : [
        { x: 636, y: 178, w: 148, r: -8 },
        { x: 806, y: 170, w: 154, r: 4 },
        { x: 660, y: 262, w: 144, r: -16 },
        { x: 790, y: 270, w: 140, r: 10 },
        { x: 716, y: 350, w: 128, r: 6 },
        { x: 724, y: 420, w: 112, r: 0 },
      ];

  const funW = isPort ? 320 : 480;
  const funH = funW * 1.48;
  const funTop3 = isPort ? 145 : 88;
  const shift4 = isPort ? -310 : -520;
  const shift5 = isPort ? -610 : -820;

  const blendsFs = isPort ? 76 : 210;
  const blendsY3 = isPort ? 545 : 595;
  const blendsBelow = Math.max(isPort ? 940 : 1080, BELOW + blendsFs * 0.7);

  const dropW = isPort ? 26 : 38;
  const dropH = dropW * 1.55;

  const bigTinW = isPort ? 250 : 420;
  const bigTinH = bigTinW * 0.78;
  const bigTinTop = isPort ? 470 : 480;

  const plinthX = isPort ? [sx(76), sx(195), sx(314)] : [375, 720, 1065];
  const plinthTop = isPort ? [615, 705, 615] : [595, 745, 595];
  const plinthW = isPort ? [136, 166, 136] : [320, 390, 320];
  const plinthH = isPort ? [140, 92, 140] : [270, 175, 270];
  const tinW = isPort ? [112, 132, 112] : [268, 300, 268];
  const tinH = tinW.map((w) => w * 0.76);
  const lidW = tinW.map((w) => w * 0.45);
  const lidH = lidW.map((w) => w * 0.95);

  const goneRise =
    BELOW -
    Math.min(...plinthTop) +
    Math.max(...tinW) * 1.25 +
    80;

  const headX = isPort ? 24 : 92;
  const headY = isPort ? 185 : 196;
  const headFs = isPort ? 50 : 104;

  const wordmarkY = isPort ? 148 : 138;

  const careers = details?.careerOptions?.slice(0, 3) || [];
  const outcomeTitles = [
    careers[0]?.title || 'Project Portfolio',
    `${course.duration} Mastery`,
    careers[1]?.title || careers[2]?.title || 'Career Ready',
  ];

  const states = [];
  for (let s = 0; s < STATE_COUNT; s += 1) {
    const isPast0 = s >= 1;
    const bgField = s >= 2 && s <= 4 ? 1 : 0;
    const bgProd = s >= 5 ? 1 : 0;

    const dunesShift = isPast0 ? down : 0;
    const headline = {
      x: headX,
      y: headY + (isPast0 ? down : 0),
      o: s === 0 ? 0.96 : 0,
    };

    const items = [];
    const labels = [];
    for (let i = 0; i < 6; i += 1) {
      if (s === 0) {
        items.push({ ...heroItems[i], o: 1 });
        labels.push({
          x: gridItems[i].x,
          y: gridItems[i].ly + 24,
          o: 0,
        });
      } else if (s === 1) {
        items.push({ ...gridItems[i], o: 1 });
        labels.push({
          x: gridItems[i].x,
          y: gridItems[i].ly,
          o: 1,
        });
      } else if (s === 2) {
        const c = clusterOffsets[i];
        items.push({
          x: clusterCenter.x + c.dx,
          y: clusterCenter.y + c.dy,
          w: c.w,
          r: c.r,
          o: 1,
        });
        labels.push({
          x: gridItems[i].x,
          y: gridItems[i].ly - 14,
          o: 0,
        });
      } else if (s === 3) {
        items.push({ ...funnelItems[i], o: 1 });
        labels.push({
          x: gridItems[i].x,
          y: gridItems[i].ly - 14,
          o: 0,
        });
      } else if (s === 4) {
        items.push({
          x: funnelItems[i].x,
          y: funnelItems[i].y + shift4,
          w: funnelItems[i].w,
          r: funnelItems[i].r,
          o: 0.92,
        });
        labels.push({
          x: gridItems[i].x,
          y: gridItems[i].ly - 14,
          o: 0,
        });
      } else {
        items.push({
          x: funnelItems[i].x,
          y: funnelItems[i].y + shift5 - 200,
          w: funnelItems[i].w,
          r: funnelItems[i].r,
          o: 0,
        });
        labels.push({
          x: gridItems[i].x,
          y: gridItems[i].ly - 14,
          o: 0,
        });
      }
    }

    let funnelTop = BELOW + 60;
    if (s === 2) funnelTop = isPort ? 610 : 620;
    else if (s === 3) funnelTop = funTop3;
    else if (s === 4) funnelTop = funTop3 + shift4;
    else if (s === 5) funnelTop = funTop3 + shift5 - 0.4 * funH;

    let blendsY = blendsBelow;
    let blendsO = 0;
    if (s === 3) {
      blendsY = blendsY3;
      blendsO = 0.96;
    } else if (s === 4) {
      blendsY = blendsY3 + shift4;
      blendsO = 0.88;
    } else if (s === 5) {
      blendsY = blendsY3 + shift5 - 280;
      blendsO = 0;
    }

    let drop = {
      x: W / 2,
      y: funTop3 + funH - 0.2 * dropH,
      w: dropW * 0.35,
      o: 0,
    };
    if (s === 4) {
      drop = {
        x: W / 2,
        y: funTop3 + funH + shift4 + dropH * 0.55,
        w: dropW,
        o: 1,
      };
    } else if (s === 5) {
      drop = {
        x: W / 2,
        y: plinthTop[1] - tinH[1] * 0.75,
        w: dropW * 0.75,
        o: 0,
      };
    }

    const tins = [];
    const lids = [];
    const plinths = [];
    for (let k = 0; k < 3; k += 1) {
      if (s < 4) {
        plinths.push({
          x: plinthX[k],
          top: plinthTop[k] + goneRise,
          w: plinthW[k],
          h: plinthH[k],
          o: 0,
        });
        tins.push({
          x: plinthX[k],
          top: plinthTop[k] + goneRise - tinH[k],
          w: tinW[k],
          h: tinH[k],
          o: 0,
        });
        lids.push({
          x: plinthX[k],
          top: ABOVE - lidH[k] - 60,
          w: lidW[k],
          h: lidH[k],
          o: 0,
        });
      } else if (s === 4) {
        if (k === 1) {
          plinths.push({
            x: W / 2,
            top: bigTinTop + bigTinH - 12,
            w: bigTinW * 1.15,
            h: 240,
            o: 0.9,
          });
          tins.push({
            x: W / 2,
            top: bigTinTop,
            w: bigTinW,
            h: bigTinH,
            o: 1,
          });
          lids.push({
            x: W / 2,
            top: ABOVE - bigTinW * 0.45,
            w: bigTinW * 0.45,
            h: bigTinW * 0.42,
            o: 1,
          });
        } else {
          const peekShift = isPort ? 260 : 340;
          plinths.push({
            x: plinthX[k],
            top: plinthTop[k] + peekShift,
            w: plinthW[k],
            h: plinthH[k],
            o: 0.9,
          });
          tins.push({
            x: plinthX[k],
            top: plinthTop[k] + peekShift - tinH[k] + 6,
            w: tinW[k],
            h: tinH[k],
            o: 0.9,
          });
          lids.push({
            x: plinthX[k],
            top: plinthTop[k] + peekShift - tinH[k] - lidH[k] * 0.82,
            w: lidW[k],
            h: lidH[k],
            o: 0.9,
          });
        }
      } else {
        plinths.push({
          x: plinthX[k],
          top: plinthTop[k],
          w: plinthW[k],
          h: plinthH[k],
          o: 1,
        });
        tins.push({
          x: plinthX[k],
          top: plinthTop[k] - tinH[k] + 6,
          w: tinW[k],
          h: tinH[k],
          o: 1,
        });
        lids.push({
          x: plinthX[k],
          top: plinthTop[k] - tinH[k] - lidH[k] * 0.85,
          w: lidW[k],
          h: lidH[k],
          o: 1,
        });
      }
    }

    const mark = {
      x: W / 2,
      y: s === 5 ? wordmarkY : wordmarkY - 22,
      o: s === 5 ? 1 : 0,
    };

    states.push({
      bgField,
      bgProd,
      dunesShift,
      headline,
      items,
      labels,
      funnelTop,
      blendsY,
      blendsO,
      drop,
      plinths,
      tins,
      lids,
      mark,
    });
  }

  return {
    W,
    H,
    u,
    ox,
    oy,
    isPort,
    dunesTopFrame,
    funW,
    funH,
    blendsFs,
    headFs,
    outcomeTitles,
    states,
  };
}

function interpolateStates(a, b, t) {
  return {
    bgField: lerp(a.bgField, b.bgField, t),
    bgProd: lerp(a.bgProd, b.bgProd, t),
    dunesShift: lerp(a.dunesShift, b.dunesShift, t),
    headline: {
      x: lerp(a.headline.x, b.headline.x, t),
      y: lerp(a.headline.y, b.headline.y, t),
      o: lerp(a.headline.o, b.headline.o, t),
    },
    items: a.items.map((item, i) => ({
      x: lerp(item.x, b.items[i].x, t),
      y: lerp(item.y, b.items[i].y, t),
      w: lerp(item.w, b.items[i].w, t),
      r: lerp(item.r, b.items[i].r, t),
      o: lerp(item.o, b.items[i].o, t),
    })),
    labels: a.labels.map((lbl, i) => ({
      x: lerp(lbl.x, b.labels[i].x, t),
      y: lerp(lbl.y, b.labels[i].y, t),
      o: lerp(lbl.o, b.labels[i].o, t),
    })),
    funnelTop: lerp(a.funnelTop, b.funnelTop, t),
    blendsY: lerp(a.blendsY, b.blendsY, t),
    blendsO: lerp(a.blendsO, b.blendsO, t),
    drop: {
      x: lerp(a.drop.x, b.drop.x, t),
      y: lerp(a.drop.y, b.drop.y, t),
      w: lerp(a.drop.w, b.drop.w, t),
      o: lerp(a.drop.o, b.drop.o, t),
    },
    plinths: a.plinths.map((p, i) => ({
      x: lerp(p.x, b.plinths[i].x, t),
      top: lerp(p.top, b.plinths[i].top, t),
      w: lerp(p.w, b.plinths[i].w, t),
      h: lerp(p.h, b.plinths[i].h, t),
      o: lerp(p.o, b.plinths[i].o, t),
    })),
    tins: a.tins.map((tn, i) => ({
      x: lerp(tn.x, b.tins[i].x, t),
      top: lerp(tn.top, b.tins[i].top, t),
      w: lerp(tn.w, b.tins[i].w, t),
      h: lerp(tn.h, b.tins[i].h, t),
      o: lerp(tn.o, b.tins[i].o, t),
    })),
    lids: a.lids.map((ld, i) => ({
      x: lerp(ld.x, b.lids[i].x, t),
      top: lerp(ld.top, b.lids[i].top, t),
      w: lerp(ld.w, b.lids[i].w, t),
      h: lerp(ld.h, b.lids[i].h, t),
      o: lerp(ld.o, b.lids[i].o, t),
    })),
    mark: {
      x: lerp(a.mark.x, b.mark.x, t),
      y: lerp(a.mark.y, b.mark.y, t),
      o: lerp(a.mark.o, b.mark.o, t),
    },
  };
}

export default function CourseShowcaseStage({ course, details }) {
  const stageRef = useRef(null);

  const bgFieldRef = useRef(null);
  const bgProdRef = useRef(null);
  const headlineRef = useRef(null);
  const blendsRef = useRef(null);
  const markRef = useRef(null);
  const dunesRef = useRef(null);
  const flowerLeftRef = useRef(null);
  const flowerRightRef = useRef(null);
  const funnelRef = useRef(null);
  const dropRef = useRef(null);
  const itemRefs = useRef([]);
  const labelRefs = useRef([]);
  const plinthRefs = useRef([]);
  const tinRefs = useRef([]);
  const lidRefs = useRef([]);
  const narrativeRefs = useRef([]);

  const modelRef = useRef(null);
  const flowPosRef = useRef(0);
  const holdSecRef = useRef(FRAME_HOLD_SEC);
  const lastHoldPendingRef = useRef(true);
  const lastNowRef = useRef(0);

  const modules = useMemo(() => buildModuleItems(course), [course]);
  const [line1, line2] = useMemo(() => splitHeadline(course.label), [course.label]);

  const outcomeTitles = useMemo(() => {
    const careers = details?.careerOptions?.slice(0, 3) || [];
    return [
      careers[0]?.title || 'Project Portfolio',
      `${course.duration} Mastery`,
      careers[1]?.title || careers[2]?.title || 'Career Ready',
    ];
  }, [course.duration, details]);

  const storyChapters = useMemo(
    () => [
      {
        chapter: '01 — Foundation',
        topic: 'Core Stack & Six Pillars',
        narrative: `Master the core tools, mental models, and practical modules inside ${course.label}.`,
      },
      {
        chapter: '02 — Practice',
        topic: 'Mentored Labs to Pure Craft',
        narrative: 'Live reviews, guided workflows, and real sprints filter theory into production skill.',
      },
      {
        chapter: '03 — Outcomes',
        topic: 'Built for Real Roles',
        narrative: `Graduate ready for ${outcomeTitles[0]} with portfolio-grade engineering craft.`,
      },
    ],
    [course.label, outcomeTitles]
  );

  const rebuildModel = useCallback(() => {
    const stageEl = stageRef.current;
    if (!stageEl) return;
    const vw = stageEl.clientWidth || window.innerWidth;
    const vh = stageEl.clientHeight || window.innerHeight;
    modelRef.current = buildStates(vw, vh, course, details);
  }, [course, details]);

  useEffect(() => {
    rebuildModel();
    const onResize = () => rebuildModel();
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, [rebuildModel]);

  // Single continuous requestAnimationFrame loop — pauses cleanly on first & last frame
  useEffect(() => {
    let rafId = 0;
    lastNowRef.current = performance.now();

    const renderFrame = (now) => {
      const dt = clamp((now - lastNowRef.current) / 1000, 0, 0.05);
      lastNowRef.current = now;

      const model = modelRef.current;
      if (model) {
        const reduced = prefersReducedMotion();
        let pos = flowPosRef.current;

        if (!reduced && !document.hidden) {
          if (holdSecRef.current > 0) {
            holdSecRef.current = Math.max(0, holdSecRef.current - dt);
          } else {
            const nextPos = pos + dt / PHASE_DURATION_SEC;
            if (pos <= LAST_FRAME_IDX && nextPos >= LAST_FRAME_IDX && lastHoldPendingRef.current) {
              pos = LAST_FRAME_IDX;
              flowPosRef.current = LAST_FRAME_IDX;
              lastHoldPendingRef.current = false;
              holdSecRef.current = FRAME_HOLD_SEC;
            } else if (nextPos >= STATE_COUNT) {
              pos = 0;
              flowPosRef.current = 0;
              lastHoldPendingRef.current = true;
              holdSecRef.current = FRAME_HOLD_SEC;
            } else {
              pos = nextPos;
              flowPosRef.current = pos;
            }
          }
        }

        const baseIdx = Math.floor(pos) % STATE_COUNT;
        const nextIdx = (baseIdx + 1) % STATE_COUNT;
        const rawT = pos - Math.floor(pos);
        // C1-smooth pacing: pauses at frame 0 and frame 5 (last), zero pauses between 1..4
        const flowT = reduced
          ? 0
          : baseIdx === 0
            ? 2 * rawT * rawT - rawT * rawT * rawT
            : baseIdx === LAST_FRAME_IDX - 1
              ? rawT + rawT * rawT - rawT * rawT * rawT
              : baseIdx === LAST_FRAME_IDX
                ? 3 * rawT * rawT - 2 * rawT * rawT * rawT
                : rawT;
        const f = interpolateStates(model.states[baseIdx], model.states[nextIdx], flowT);

        // 3 cohesive story acts synced to the 6-state timeline for ~3.5-4s reading windows
        const actStates = [
          // Act 0 (Foundation: spans States 0..1)
          pos >= 5.65
            ? { a: smooth01((pos - 5.65) / 0.35), y: (1 - smooth01((pos - 5.65) / 0.35)) * 12 }
            : pos <= 1.5
              ? { a: 1, y: 0 }
              : pos <= 1.85
                ? { a: 1 - smooth01((pos - 1.5) / 0.35), y: -smooth01((pos - 1.5) / 0.35) * 12 }
                : { a: 0, y: -12 },
          // Act 1 (Practice: spans States 2..4)
          pos < 1.5 || pos > 4.3
            ? { a: 0, y: pos < 1.5 ? 12 : -12 }
            : pos < 1.85
              ? { a: smooth01((pos - 1.5) / 0.35), y: (1 - smooth01((pos - 1.5) / 0.35)) * 12 }
              : pos <= 3.95
                ? { a: 1, y: 0 }
                : { a: 1 - smooth01((pos - 3.95) / 0.35), y: -smooth01((pos - 3.95) / 0.35) * 12 },
          // Act 2 (Outcomes: spans State 5)
          pos < 3.95
            ? { a: 0, y: 12 }
            : pos < 4.3
              ? { a: smooth01((pos - 3.95) / 0.35), y: (1 - smooth01((pos - 3.95) / 0.35)) * 12 }
              : pos <= 5.65
                ? { a: 1, y: 0 }
                : { a: 1 - smooth01((pos - 5.65) / 0.35), y: -smooth01((pos - 5.65) / 0.35) * 12 },
        ];

        narrativeRefs.current.forEach((el, idx) => {
          const st = actStates[idx];
          if (!el || !st) return;
          el.style.opacity = st.a.toFixed(3);
          el.style.transform =
            Math.abs(st.y) < 0.05 ? 'none' : `translate3d(0, ${st.y.toFixed(2)}px, 0)`;
        });

        const { u, ox, oy, W, dunesTopFrame, funW, funH, blendsFs, headFs, isPort } = model;
        const px = (fx) => ox + fx * u;
        const py = (fy) => oy + (isPort ? 108 * u + fy * u * 0.86 : fy * u);

        if (bgFieldRef.current) bgFieldRef.current.style.opacity = f.bgField.toFixed(3);
        if (bgProdRef.current) bgProdRef.current.style.opacity = f.bgProd.toFixed(3);

        if (headlineRef.current) {
          headlineRef.current.style.fontSize = `${(headFs * u).toFixed(1)}px`;
          headlineRef.current.style.transform = `translate3d(${px(f.headline.x).toFixed(1)}px, ${py(f.headline.y).toFixed(1)}px, 0)`;
          headlineRef.current.style.opacity = f.headline.o.toFixed(3);
        }

        if (blendsRef.current) {
          blendsRef.current.style.fontSize = `${(blendsFs * u).toFixed(1)}px`;
          blendsRef.current.style.transform = `translate3d(${px(W / 2).toFixed(1)}px, ${py(f.blendsY).toFixed(1)}px, 0) translate(-50%, -50%)`;
          blendsRef.current.style.opacity = f.blendsO.toFixed(3);
        }

        if (markRef.current) {
          const markFs = (isPort ? 26 : 54) * u;
          markRef.current.style.fontSize = `${markFs.toFixed(1)}px`;
          markRef.current.style.transform = `translate3d(${px(f.mark.x).toFixed(1)}px, ${py(f.mark.y).toFixed(1)}px, 0) translate(-50%, -50%)`;
          markRef.current.style.opacity = f.mark.o.toFixed(3);
        }

        if (dunesRef.current) {
          const dunesY = py(dunesTopFrame + f.dunesShift);
          dunesRef.current.style.transform = `translate3d(0, ${dunesY.toFixed(1)}px, 0)`;
        }

        if (flowerLeftRef.current) {
          flowerLeftRef.current.style.transform = `translate3d(0, ${(f.dunesShift * u).toFixed(1)}px, 0)`;
        }
        if (flowerRightRef.current) {
          flowerRightRef.current.style.transform = `translate3d(0, ${(f.dunesShift * u).toFixed(1)}px, 0)`;
        }

        f.items.forEach((it, i) => {
          const el = itemRefs.current[i];
          if (!el) return;
          const sc = (it.w * u) / 220;
          el.style.transform = `translate3d(${px(it.x).toFixed(1)}px, ${py(it.y).toFixed(1)}px, 0) translate(-50%, -50%) rotate(${it.r.toFixed(2)}deg) scale(${sc.toFixed(4)})`;
          el.style.opacity = it.o.toFixed(3);
        });

        f.labels.forEach((lb, i) => {
          const el = labelRefs.current[i];
          if (!el) return;
          const fs = Math.max(11, (isPort ? 13 : 18) * u);
          el.style.fontSize = `${fs.toFixed(1)}px`;
          el.style.transform = `translate3d(${px(lb.x).toFixed(1)}px, ${py(lb.y).toFixed(1)}px, 0) translate(-50%, -50%)`;
          el.style.opacity = lb.o.toFixed(3);
        });

        if (funnelRef.current) {
          const sc = (funW * u) / 480;
          funnelRef.current.style.width = '480px';
          funnelRef.current.style.height = `${Math.round(480 * (funH / funW))}px`;
          funnelRef.current.style.transformOrigin = '50% 0%';
          funnelRef.current.style.transform = `translate3d(${px(W / 2).toFixed(1)}px, ${py(f.funnelTop).toFixed(1)}px, 0) translate(-50%, 0) scale(${sc.toFixed(4)})`;
        }

        if (dropRef.current) {
          const sc = (f.drop.w * u) / 48;
          dropRef.current.style.transform = `translate3d(${px(f.drop.x).toFixed(1)}px, ${py(f.drop.y).toFixed(1)}px, 0) translate(-50%, -50%) scale(${sc.toFixed(4)})`;
          dropRef.current.style.opacity = f.drop.o.toFixed(3);
        }

        f.plinths.forEach((p, k) => {
          const el = plinthRefs.current[k];
          if (!el) return;
          el.style.width = `${(p.w * u).toFixed(1)}px`;
          el.style.height = `${(p.h * u).toFixed(1)}px`;
          el.style.transform = `translate3d(${px(p.x).toFixed(1)}px, ${py(p.top).toFixed(1)}px, 0) translate(-50%, 0)`;
          el.style.opacity = p.o.toFixed(3);
        });

        f.tins.forEach((tn, k) => {
          const el = tinRefs.current[k];
          if (!el) return;
          el.style.width = `${(tn.w * u).toFixed(1)}px`;
          el.style.height = `${(tn.h * u).toFixed(1)}px`;
          el.style.transform = `translate3d(${px(tn.x).toFixed(1)}px, ${py(tn.top).toFixed(1)}px, 0) translate(-50%, 0)`;
          el.style.opacity = tn.o.toFixed(3);
        });

        f.lids.forEach((ld, k) => {
          const el = lidRefs.current[k];
          if (!el) return;
          el.style.width = `${(ld.w * u).toFixed(1)}px`;
          el.style.height = `${(ld.h * u).toFixed(1)}px`;
          el.style.transform = `translate3d(${px(ld.x).toFixed(1)}px, ${py(ld.top).toFixed(1)}px, 0) translate(-50%, 0)`;
          el.style.opacity = ld.o.toFixed(3);
        });
      }

      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  return (
    <section
      aria-label={`${course.label} interactive curriculum showcase`}
      className="relative border-y border-[#E2E8F0] select-none"
    >
      <div
        ref={stageRef}
        className="relative h-[clamp(500px,74svh,680px)] w-full overflow-hidden"
        style={{
          fontFamily: '"Marcellus", Georgia, serif',
          background: 'linear-gradient(180deg, #F8FAFC 0%, #EFF6FF 52%, #DBEAFE 100%)',
        }}
      >
        {/* Flat theme colour fields (States 2-4 soft cobalt mist, State 5 warm editorial paper) */}
        <div
          ref={bgFieldRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background: 'linear-gradient(180deg, #DBEAFE 0%, #BFDBFE 100%)',
            opacity: 0,
            willChange: 'opacity',
          }}
        />
        <div
          ref={bgProdRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundColor: '#F3F0EA',
            opacity: 0,
            willChange: 'opacity',
          }}
        />

        {/* Layer z-3: Course Headline, Giant CRAFTED Wordmark, Outcome Wordmark */}
        <h2
          ref={headlineRef}
          className="pointer-events-none absolute left-0 top-0 z-[3] m-0 origin-top-left font-service font-semibold leading-[0.9] tracking-[-0.03em] text-[#22409A]"
          style={{ willChange: 'transform, opacity' }}
        >
          <span className="block">{line1}</span>
          <span className="block text-[#0F172A]">{line2}</span>
        </h2>

        <div
          ref={blendsRef}
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 z-[3] whitespace-nowrap font-service font-bold leading-none tracking-[0.04em] text-white"
          style={{ willChange: 'transform, opacity', opacity: 0 }}
        >
          CRAFTED
        </div>

        <div
          ref={markRef}
          className="pointer-events-none absolute left-0 top-0 z-[3] whitespace-nowrap text-center font-service font-semibold leading-none tracking-[-0.03em] text-[#0F172A]"
          style={{ willChange: 'transform, opacity', opacity: 0 }}
        >
          {course.label}
        </div>

        {/* Layer z-4: Rolling Royal Cobalt & Slate architectural hills */}
        <div
          ref={dunesRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-[4] h-[72%]"
          style={{ willChange: 'transform' }}
        >
          <svg
            viewBox="0 0 1440 540"
            preserveAspectRatio="none"
            className="h-full w-full"
          >
            <path
              d="M0,130 C240,40 420,185 710,95 C1010,5 1230,145 1440,80 L1440,540 L0,540 Z"
              fill="#93C5FD"
            />
            <path
              d="M0,195 C300,110 560,265 860,175 C1140,95 1280,220 1440,170 L1440,540 L0,540 Z"
              fill="#2563EB"
            />
            <path
              d="M0,295 C340,210 620,340 940,255 C1180,190 1320,285 1440,255 L1440,540 L0,540 Z"
              fill="#1E3A8A"
            />
          </svg>
        </div>

        {/* Layer z-5: 6 Named Course Modules & Labels */}
        {modules.map((mod, i) => (
          <div
            key={`${mod}-${i}`}
            ref={(el) => {
              itemRefs.current[i] = el;
            }}
            className="pointer-events-none absolute left-0 top-0 z-[5] flex h-[132px] w-[220px] items-center justify-center"
            style={{ willChange: 'transform, opacity' }}
          >
            <div className="flex h-full w-full flex-col items-center justify-center rounded-2xl border border-[#CBD5E1] bg-white/96 px-4 py-3 text-center shadow-[0_18px_36px_-18px_rgba(15,23,42,0.35)]">
              <span className="font-service text-[10px] font-bold uppercase tracking-[0.18em] text-[#22409A]">
                0{i + 1}
              </span>
              <span className="mt-1.5 font-service text-lg font-semibold leading-tight text-[#0F172A]">
                {mod}
              </span>
            </div>
          </div>
        ))}

        {modules.map((mod, i) => (
          <div
            key={`lbl-${mod}-${i}`}
            ref={(el) => {
              labelRefs.current[i] = el;
            }}
            className="pointer-events-none absolute left-0 top-0 z-[5] whitespace-nowrap font-service font-bold uppercase tracking-[0.08em] text-[#0F172A]"
            style={{ willChange: 'transform, opacity', opacity: 0 }}
          >
            {mod}
          </div>
        ))}

        {/* Layer z-6: Cobalt Distilled Drop */}
        <div
          ref={dropRef}
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 z-[6] h-[74px] w-[48px]"
          style={{ willChange: 'transform, opacity', opacity: 0 }}
        >
          <svg viewBox="0 0 48 74" className="h-full w-full drop-shadow-[0_10px_18px_rgba(34,64,154,0.45)]">
            <path
              d="M24 3 C24 3 44 33 44 48 C44 60 35 70 24 70 C13 70 4 60 4 48 C4 33 24 3 24 3 Z"
              fill="#22409A"
            />
            <ellipse cx="17" cy="46" rx="4" ry="9" fill="#DBEAFE" opacity="0.7" />
          </svg>
        </div>

        {/* Layer z-7: Translucent Glass Funnel */}
        <div
          ref={funnelRef}
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 z-[7]"
          style={{ willChange: 'transform' }}
        >
          <svg viewBox="0 0 480 710" className="h-full w-full">
            <defs>
              <linearGradient id="kitwosd-glass" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.72" />
                <stop offset="30%" stopColor="#EFF6FF" stopOpacity="0.24" />
                <stop offset="72%" stopColor="#DBEAFE" stopOpacity="0.32" />
                <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.68" />
              </linearGradient>
            </defs>
            <path
              d="M24,38 L456,38 L278,415 L278,682 C278,696 202,696 202,682 L202,415 Z"
              fill="url(#kitwosd-glass)"
              stroke="#FFFFFF"
              strokeWidth="4"
              strokeLinejoin="round"
            />
            <ellipse
              cx="240"
              cy="38"
              rx="216"
              ry="22"
              fill="rgba(255,255,255,0.28)"
              stroke="#FFFFFF"
              strokeWidth="4"
            />
          </svg>
        </div>

        {/* Layers z-8..11: 3 Travertine-Slate Plinths, 3 Outcome Vessels & Lids */}
        {[0, 1, 2].map((k) => {
          const zPlinth = k === 1 ? 'z-[10]' : 'z-[8]';
          const zTin = k === 1 ? 'z-[11]' : 'z-[9]';
          const tinFill = k === 0 ? '#FFFFFF' : k === 1 ? '#22409A' : '#EFF6FF';
          const tinText = k === 1 ? '#FFFFFF' : '#0F172A';

          return (
            <div key={k}>
              <div
                ref={(el) => {
                  plinthRefs.current[k] = el;
                }}
                aria-hidden="true"
                className={`pointer-events-none absolute left-0 top-0 ${zPlinth} rounded-t-md border-t-2 border-white/80 shadow-[0_-8px_30px_rgba(15,23,42,0.08)]`}
                style={{
                  background: 'linear-gradient(180deg, #E2E8F0 0%, #CBD5E1 100%)',
                  willChange: 'transform, opacity',
                  opacity: 0,
                }}
              />

              <div
                ref={(el) => {
                  tinRefs.current[k] = el;
                }}
                className={`pointer-events-none absolute left-0 top-0 ${zTin} flex flex-col items-center justify-center rounded-b-[42px] rounded-t-2xl border border-[#CBD5E1] px-3 text-center shadow-[0_24px_40px_-18px_rgba(15,23,42,0.3)]`}
                style={{
                  backgroundColor: tinFill,
                  color: tinText,
                  willChange: 'transform, opacity',
                  opacity: 0,
                }}
              >
                <span className="font-service text-xs font-semibold leading-tight sm:text-sm">
                  {outcomeTitles[k]}
                </span>
              </div>

              <div
                ref={(el) => {
                  lidRefs.current[k] = el;
                }}
                aria-hidden="true"
                className={`pointer-events-none absolute left-0 top-0 ${zTin} flex flex-col items-center justify-end`}
                style={{ willChange: 'transform, opacity', opacity: 0 }}
              >
                <span
                  className="h-[38%] w-[38%] rounded-full border border-[#CBD5E1] shadow-sm"
                  style={{ backgroundColor: tinFill }}
                />
                <span
                  className="h-[46%] w-full rounded-full border border-[#CBD5E1] shadow-md"
                  style={{ backgroundColor: tinFill }}
                />
              </div>
            </div>
          );
        })}

        {/* Layer z-12: Cobalt & Sky Geometric Botanical Corner Clusters */}
        <div
          ref={flowerLeftRef}
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-8 -left-8 z-[12] w-[140px] sm:w-[220px] lg:w-[270px]"
          style={{ willChange: 'transform' }}
        >
          <svg viewBox="0 0 260 240" className="h-auto w-full drop-shadow-lg">
            <circle cx="84" cy="156" r="56" fill="#22409A" />
            <circle cx="84" cy="156" r="38" fill="#2563EB" />
            <circle cx="152" cy="186" r="44" fill="#1E3A8A" />
            <circle cx="152" cy="186" r="28" fill="#0EA5E9" />
            <circle cx="52" cy="96" r="36" fill="#3B82F6" />
          </svg>
        </div>

        <div
          ref={flowerRightRef}
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-8 -right-8 z-[12] w-[140px] sm:w-[220px] lg:w-[270px]"
          style={{ willChange: 'transform' }}
        >
          <svg viewBox="0 0 260 240" className="h-auto w-full drop-shadow-lg">
            <circle cx="176" cy="156" r="56" fill="#22409A" />
            <circle cx="176" cy="156" r="38" fill="#2563EB" />
            <circle cx="108" cy="186" r="44" fill="#1E3A8A" />
            <circle cx="108" cy="186" r="28" fill="#0EA5E9" />
            <circle cx="208" cy="96" r="36" fill="#3B82F6" />
          </svg>
        </div>

        {/* Integrated Animated Story Narrative / Topic synced to the stage timeline */}
        <div
          aria-live="off"
          className="pointer-events-none absolute left-5 top-5 z-[4] max-w-[240px] sm:left-10 sm:top-8 sm:max-w-[330px] lg:left-12 lg:top-9"
        >
          {storyChapters.map((item, idx) => (
            <div
              key={item.chapter}
              ref={(el) => {
                narrativeRefs.current[idx] = el;
              }}
              className={idx === 0 ? 'relative' : 'absolute inset-0'}
              style={{ opacity: idx === 0 ? 1 : 0 }}
            >
              <div className="flex items-center gap-2.5">
                <span className="h-[1.5px] w-4 bg-[#22409A]/70" aria-hidden="true" />
                <span className="font-display text-[10px] font-bold uppercase tracking-[0.16em] text-[#22409A]">
                  {item.chapter}
                </span>
              </div>
              <p className="font-service mt-1 text-[17px] font-semibold leading-snug tracking-[-0.02em] text-[#0F172A] sm:text-[21px]">
                {item.topic}
              </p>
              <p className="mt-1 text-[12px] leading-relaxed text-[#475569] sm:text-[13px]">
                {item.narrative}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
