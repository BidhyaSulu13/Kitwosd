import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RIBBON_CARDS } from '../../data/homepage';
import { prefersReducedMotion } from '../../utils/embers';
import { useContentSnapshot } from '../../admin/contentStore';



const FOV = 35;
const SAMPLES = 1200;
const PH0 = -1.5;
const PH1 = Math.PI * 2 + 1.35;
const CARD_W = 2.42;
const CARD_H = 1.44;
const GAP = 0.03;
const STEP = CARD_W + GAP;
const NX = 28;
const NY = 3;
const GZ = 8;
const RIB_A = 0.12;
const RIB_B = 0.50;

const TEX_W = 1280;
const TEX_H = 762;

const VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  uniform sampler2D map;
  uniform float aspect, ready, radius, shine, hover, alpha;
  varying vec2 vUv;
  void main() {
    vec2 q = (abs(vUv - 0.5) - 0.5) * vec2(aspect, 1.0) + radius;
    float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius;
    float px = fwidth(d);
    float a = (1.0 - smoothstep(-px, px, d)) * alpha;
    if (a < 0.01) discard;
    vec2 uv = vUv;
    if (!gl_FrontFacing) uv.x = 1.0 - uv.x;
    vec3 c = mix(vec3(0.133, 0.251, 0.604), texture2D(map, uv).rgb, ready);
    c *= 1.0 + hover * 0.07;
    float sheenBand = smoothstep(0.28, 0.0, abs((uv.x * 0.7 + uv.y * 0.3) - shine));
    c += vec3(0.95, 0.98, 1.0) * sheenBand * (0.14 + hover * 0.16) * ready;
    float rim = smoothstep(-0.018 - px, -0.014, d);
    vec3 rimCol = mix(vec3(0.95, 0.98, 1.0), vec3(0.56, 0.78, 1.0), hover * 0.6);
    gl_FragColor = vec4(mix(c, rimCol, rim * (0.65 + hover * 0.3)), a);
  }
`;

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const span = (p, a, b) => clamp((p - a) / (b - a));
const out = (t) => 1 - (1 - t) ** 5;

function buildRail() {
  const pts = [];
  for (let i = 0; i <= 160; i++) {
    const t = i / 160;
    const ph = mix(PH0, PH1, t);
    const cs = Math.cos(ph);
    const u = 2 * t - 1;
    const depth = cs > 0 ? 7.0 + 16.0 * cs ** 0.9 : 6.8 + 2.0 * cs;
    const edge = 0.84 + 0.5 * span(0.14 - t, 0, 0.14) + 0.8 * span(t, 0.84, 1);
    pts.push(
      new THREE.Vector3(
        edge * Math.sin(ph) * depth * 0.561,
        0.5 * Math.sign(u) * Math.abs(u) ** 1.4 * depth * 0.63,
        -depth
      )
    );
  }

  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  curve.arcLengthDivisions = 1500;
  const length = curve.getLength();
  const pathP = [];
  const pathT = [];
  for (let i = 0; i <= SAMPLES; i++) {
    const u = i / SAMPLES;
    pathP.push(curve.getPointAt(u));
    pathT.push(curve.getTangentAt(u));
  }
  return { length, pathP, pathT };
}

// Detect transparent logos and their average luminance so we pick a contrasting backdrop + contain framing.
function analyzeCardImage(img) {
  try {
    const s = 32;
    const probe = document.createElement('canvas');
    probe.width = s;
    probe.height = s;
    const pctx = probe.getContext('2d');
    if (!pctx) return { hasAlpha: false, isDarkContent: false };
    pctx.drawImage(img, 0, 0, s, s);
    const { data } = pctx.getImageData(0, 0, s, s);
    let transparent = 0;
    let opaque = 0;
    let lumSum = 0;
    for (let i = 0; i < data.length; i += 4) {
      const a = data[i + 3];
      if (a < 230) {
        transparent += 1;
      } else {
        opaque += 1;
        lumSum += (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255;
      }
    }
    const hasAlpha = transparent / (s * s) > 0.08;
    const avgLum = opaque ? lumSum / opaque : 0.5;
    return { hasAlpha, isDarkContent: avgLum < 0.78 };
  } catch {
    return { hasAlpha: false, isDarkContent: false };
  }
}

// Draw a card image (auto-fitting transparent logos on a contrasting backdrop, cover-cropping photos) with badge and label.
function paintCardCanvas(canvas, img, item) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const { hasAlpha, isDarkContent } = analyzeCardImage(img);
  const iw = img.naturalWidth || TEX_W;
  const ih = img.naturalHeight || TEX_H;

  if (hasAlpha) {
    // Crisp contrasting backdrop for transparent PNG/WebP logos
    const bgGrad = ctx.createRadialGradient(TEX_W * 0.5, TEX_H * 0.42, 40, TEX_W * 0.5, TEX_H * 0.5, TEX_W * 0.72);
    if (isDarkContent) {
      bgGrad.addColorStop(0, '#FFFFFF');
      bgGrad.addColorStop(1, '#E8EEF9');
    } else {
      bgGrad.addColorStop(0, '#2747A6');
      bgGrad.addColorStop(1, '#122254');
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, TEX_W, TEX_H);

    // Contain with generous padding so transparent logos never clip
    const padX = TEX_W * 0.12;
    const padTop = TEX_H * 0.12;
    const padBottom = TEX_H * 0.22;
    const availW = TEX_W - padX * 2;
    const availH = TEX_H - padTop - padBottom;
    const scale = Math.min(availW / iw, availH / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    const dx = (TEX_W - dw) * 0.5;
    const dy = padTop + (availH - dh) * 0.5;
    ctx.drawImage(img, dx, dy, dw, dh);
  } else {
    ctx.fillStyle = '#22409A';
    ctx.fillRect(0, 0, TEX_W, TEX_H);

    const scale = Math.max(TEX_W / iw, TEX_H / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    const dx = (TEX_W - dw) * 0.5;
    const dy = (TEX_H - dh) * (item.focusY ?? 0.5);
    ctx.drawImage(img, dx, dy, dw, dh);
  }

  const grad = ctx.createLinearGradient(0, TEX_H * 0.42, 0, TEX_H);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0)');
  grad.addColorStop(0.65, 'rgba(15, 23, 42, 0.55)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0.88)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, TEX_H * 0.42, TEX_W, TEX_H * 0.58);

  const badgeText = String(item.badge || '').trim().toUpperCase();
  if (badgeText) {
    ctx.font = '700 20px "Plus Jakarta Sans", Inter, sans-serif';
    const badgeW = Math.ceil(ctx.measureText(badgeText).width) + 28;
    const badgeX = 34;
    const badgeY = TEX_H - 108;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
    ctx.beginPath();
    ctx.roundRect(badgeX, badgeY, badgeW, 34, 8);
    ctx.fill();
    ctx.fillStyle = '#22409A';
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeText, badgeX + 14, badgeY + 18);
  }

  const titleText = String(item.name || item.title || '').trim();
  if (titleText) {
    ctx.font = '800 38px "Plus Jakarta Sans", Inter, sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(titleText, 34, TEX_H - 32);
  }
}

// Three.js 3D card ribbon that sweeps cards along a curved path and settles them into a grid based on targetRef (0..1) and exitRef (0..1).
export default function VideoRibbon({ targetRef, exitRef, active = true }) {
  const { homeRibbon, settings } = useContentSnapshot();
  const rawLimit = Number(settings?.heroRibbonLimit);
  const heroLimit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(12, Math.floor(rawLimit)) : 12;
  const canvasRef = useRef(null);
  const activeRef = useRef(active);
  const controlsRef = useRef({ sync: null });

  useEffect(() => {
    activeRef.current = active;
    controlsRef.current.sync?.();
  }, [active]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const controls = controlsRef.current;
    if (!canvas) return undefined;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    } catch {
      return undefined;
    }

    renderer.setClearColor(0, 0);
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
    const { length: pathLen, pathP, pathT } = buildRail();

    const at = (s, op, ot) => {
      const f = clamp(s / pathLen) * SAMPLES;
      const i = Math.min(SAMPLES - 1, Math.floor(f));
      const k = f - i;
      op.lerpVectors(pathP[i], pathP[i + 1], k);
      ot.lerpVectors(pathT[i], pathT[i + 1], k).normalize();
    };

    let alive = true;
    const sourceCards = (Array.isArray(homeRibbon) && homeRibbon.length ? homeRibbon : RIBBON_CARDS).slice(0, heroLimit);
    const cards = sourceCards.map((item, i) => {
      const cardCanvas = document.createElement('canvas');
      cardCanvas.width = TEX_W;
      cardCanvas.height = TEX_H;

      const tex = new THREE.CanvasTexture(cardCanvas);
      tex.colorSpace = THREE.NoColorSpace;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      tex.generateMipmaps = true;

      const geo = new THREE.PlaneGeometry(1, 1, NX, NY);
      const mat = new THREE.ShaderMaterial({
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        transparent: true,
        side: THREE.DoubleSide,
        uniforms: {
          map: { value: tex },
          aspect: { value: CARD_W / CARD_H },
          ready: { value: 0 },
          radius: { value: 0.075 },
          shine: { value: -0.5 },
          hover: { value: 0 },
          alpha: { value: 1 },
        },
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.frustumCulled = false;
      scene.add(mesh);

      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.decoding = 'async';
      img.onload = () => {
        if (!alive) return;
        paintCardCanvas(cardCanvas, img, item);
        tex.needsUpdate = true;
        mat.uniforms.ready.value = 1;
        controls.sync?.();
      };
      img.onerror = () => {
        if (item.fallbackSrc && img.src !== item.fallbackSrc) {
          img.src = item.fallbackSrc;
        }
      };
      const imageUrl = item.src || item.image || '';
      if (imageUrl) img.src = imageUrl;

      return { i, item, tex, geo, mat, mesh, img, rect: null, hover: 0, tiltX: 0, tiltY: 0 };
    });

    let W = 1;
    let H = 1;
    let asp = 1;
    let tanH = 0.3153;

    const resize = () => {
      W = canvas.clientWidth || window.innerWidth;
      H = canvas.clientHeight || window.innerHeight;
      asp = W / Math.max(1, H);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 3));
      renderer.setSize(W, H, false);
      camera.aspect = asp;
      camera.fov = asp < 16 / 9 ? (Math.atan(0.561 / asp) * 360) / Math.PI : FOV;
      camera.updateProjectionMatrix();
      tanH = Math.tan((camera.fov * Math.PI) / 360);
      controls.sync?.();
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const GRID_COUNT = cards.length;
    const buildSlots = (count) => {
      if (count === 6) {
        return {
          maxCols: 3,
          totalRows: 3,
          slots: [
            { r: 0, colInRow: 0, rowCount: 3, c: 0 },
            { r: 0, colInRow: 1, rowCount: 3, c: 1 },
            { r: 0, colInRow: 2, rowCount: 3, c: 2 },
            { r: 1, colInRow: 0, rowCount: 2, c: 0.5 },
            { r: 1, colInRow: 1, rowCount: 2, c: 1.5 },
            { r: 2, colInRow: 0, rowCount: 1, c: 1 },
          ],
        };
      }
      const maxCols = count <= 3 ? Math.max(1, count) : count <= 6 ? 3 : count <= 12 ? 4 : 5;
      const totalRows = Math.max(1, Math.ceil(count / maxCols));
      const slots = [];
      let idx = 0;
      for (let r = 0; r < totalRows; r++) {
        const remaining = count - idx;
        const rowCount = Math.min(maxCols, remaining);
        const startC = (maxCols - rowCount) / 2;
        for (let colInRow = 0; colInRow < rowCount; colInRow++) {
          slots.push({ r, colInRow, rowCount, c: startC + colInRow });
          idx++;
        }
      }
      return { maxCols, totalRows, slots };
    };

    const { maxCols: wideCols, totalRows: wideRows, slots: ARROW_POS } = buildSlots(GRID_COUNT);
    const FILL_ORDER = Array.from({ length: GRID_COUNT }, (_, i) => i)
      .sort((a, b) => (ARROW_POS[a].c - ARROW_POS[b].c) || (ARROW_POS[a].r - ARROW_POS[b].r))
      .reduce((acc, cardIdx, order) => {
        acc[cardIdx] = order;
        return acc;
      }, []);

    const grid = (i) => {
      const vh = 2 * GZ * tanH;
      const vw = vh * asp;
      const isWide = asp >= 0.9;
      if (!isWide) {
        const mobileCols = 2;
        const mobileRows = Math.max(1, Math.ceil(GRID_COUNT / mobileCols));
        const gw = vw * 0.88;
        const gap = gw * 0.024;
        let cw = (gw - gap) / mobileCols;
        let ch = cw / (CARD_W / CARD_H);
        const maxGh = vh * 0.54;
        if (ch * mobileRows + gap * (mobileRows - 1) > maxGh) {
          ch = (maxGh - gap * (mobileRows - 1)) / mobileRows;
          cw = ch * (CARD_W / CARD_H);
        }
        const gh = ch * mobileRows + gap * (mobileRows - 1);
        const r = Math.floor(i / mobileCols);
        const rowCount = Math.min(mobileCols, GRID_COUNT - r * mobileCols);
        const colInRow = i % mobileCols;
        const rowW = rowCount * cw + (rowCount - 1) * gap;
        const offsetY = vh * 0.16;
        return {
          x: -rowW / 2 + cw / 2 + colInRow * (cw + gap),
          y: offsetY + gh / 2 - ch / 2 - r * (ch + gap),
          w: cw,
          h: ch,
          vw,
          vh,
          c: colInRow,
          r,
        };
      }
      const gw = Math.min(vw * 0.72, vh * 1.14);
      const gap = gw * 0.01;
      let cw = (gw - gap * (wideCols - 1)) / wideCols;
      let ch = cw / (CARD_W / CARD_H);
      const maxGh = vh * 0.52;
      if (ch * wideRows + gap * (wideRows - 1) > maxGh) {
        ch = (maxGh - gap * (wideRows - 1)) / wideRows;
        cw = ch * (CARD_W / CARD_H);
      }
      const gh = ch * wideRows + gap * (wideRows - 1);
      const slot = ARROW_POS[i] || ARROW_POS[0];
      const rowW = slot.rowCount * cw + (slot.rowCount - 1) * gap;
      const offsetX = 0;
      const offsetY = vh * 0.14;
      return {
        x: offsetX - rowW / 2 + cw / 2 + slot.colInRow * (cw + gap),
        y: offsetY + gh / 2 - ch / 2 - slot.r * (ch + gap),
        w: cw,
        h: ch,
        vw,
        vh,
        c: slot.c,
        r: slot.r,
      };
    };

    const op = new THREE.Vector3();
    const ot = new THREE.Vector3();
    const up = new THREE.Vector3();
    const side = new THREE.Vector3();
    const worldY = new THREE.Vector3(0, 1, 0);
    const vp = new THREE.Vector3();

    const poseRibbon = (c, head) => {
      const pos = c.geo.attributes.position;
      const centre = head - c.i * STEP;
      for (let iy = 0; iy <= NY; iy++) {
        for (let ix = 0; ix <= NX; ix++) {
          const k = iy * (NX + 1) + ix;
          const lu = ix / NX - 0.5;
          const lv = 0.5 - iy / NY;
          const s = centre + lu * CARD_W;
          at(s, op, ot);
          up.copy(worldY).addScaledVector(ot, -worldY.dot(ot)).normalize();
          side.crossVectors(ot, up).normalize();
          // Slight banking roll along the curve
          const bank = Math.sin(s * 0.24) * 0.22;
          vp.copy(op)
            .addScaledVector(up, lv * CARD_H * Math.cos(bank))
            .addScaledVector(side, lv * CARD_H * Math.sin(bank));
          pos.setXYZ(k, vp.x, vp.y, vp.z);
        }
      }
      pos.needsUpdate = true;
      c.mat.uniforms.shine.value = 0.5 + 0.75 * Math.sin(centre * 0.22);
    };

    const pointer = { active: false, nx: 0, ny: 0 };

    const poseGrid = (c, q, dt, exitP) => {
      const g = grid(c.i);
      const pos = c.geo.attributes.position;
      const ox = -g.w * 0.52 * (1 - q);
      const oy = g.h * 0.09 * (1 - q);
      const tilt = (1 - q) * -0.075;
      const cs = Math.cos(tilt);
      const sn = Math.sin(tilt);

      // Fade cards in when settling into the grid, then sweep them out left-to-right
      const entryT = clamp(q / 0.28);
      const entryAlpha = entryT * entryT * (3 - 2 * entryT);
      // Order strictly left-to-right by column (c: 0 -> 2, with small row tie-breaker)
      const lrNorm = (g.c * 0.85 + g.r * 0.12) / 1.94;
      const exitStart = lrNorm * 0.36;
      const exitT = span(exitP, exitStart, exitStart + 0.64);
      const sweepEase = exitT * exitT * (3 - 2 * exitT);
      const fadeT = span(exitT, 0.22, 0.96);
      const fadeEase = fadeT * fadeT * (3 - 2 * fadeT);
      const cardAlpha = entryAlpha * (1 - fadeEase);

      // Apply 3D tilt on hover once cards are settled in the grid
      let targetHover = 0;
      let targetTiltX = 0;
      let targetTiltY = 0;
      if (q > 0.97 && exitP < 0.02 && pointer.active) {
        const px = pointer.nx * g.vw;
        const py = pointer.ny * g.vh;
        const dx = px - g.x;
        const dy = py - g.y;
        if (Math.abs(dx) < g.w * 0.52 && Math.abs(dy) < g.h * 0.52) {
          targetHover = 1;
          targetTiltY = clamp(dx / (g.w * 0.5), -1, 1) * 0.18;
          targetTiltX = clamp(-dy / (g.h * 0.5), -1, 1) * 0.14;
        }
      }
      const lerpAmt = 1 - Math.exp(-10 * dt);
      c.hover += (targetHover - c.hover) * lerpAmt;
      c.tiltX += (targetTiltX - c.tiltX) * lerpAmt;
      c.tiltY += (targetTiltY - c.tiltY) * lerpAmt;
      if (Math.abs(c.hover) < 0.0005 && targetHover === 0) c.hover = 0;
      if (Math.abs(c.tiltX) < 0.0005 && targetTiltX === 0) c.tiltX = 0;
      if (Math.abs(c.tiltY) < 0.0005 && targetTiltY === 0) c.tiltY = 0;

      const posX = g.x + sweepEase * g.vw * 0.52;
      const posY = g.y + Math.sin(sweepEase * Math.PI) * g.h * 0.06;
      const exitBankY = -sweepEase * 0.42;
      const exitBankX = (1 - g.r) * sweepEase * 0.12;
      const exitArcZ = -sweepEase * 0.55;

      const sc = mix(0.86, 1, q) * mix(1, 0.92, sweepEase) * (1 + c.hover * 0.065);
      const depthZ = -GZ - (1 - q) * 0.85 + exitArcZ;
      const popZ = c.hover * 0.36;

      for (let iy = 0; iy <= NY; iy++) {
        for (let ix = 0; ix <= NX; ix++) {
          const k = iy * (NX + 1) + ix;
          const u = ix / NX;
          const x = (u - 0.5) * g.w * sc;
          const y = (0.5 - iy / NY) * g.h * sc;
          const flutter = (1 - q) * 0.34 * Math.sin(u * Math.PI + (1 - q) * 2.0);
          const tiltZ = x * (c.tiltY + exitBankY) + y * (c.tiltX + exitBankX);
          pos.setXYZ(
            k,
            posX + ox + x * cs - y * sn,
            posY + oy + x * sn + y * cs,
            depthZ + popZ - flutter + tiltZ
          );
        }
      }
      pos.needsUpdate = true;
      const exitFlash = Math.sin(exitT * Math.PI) * 0.45;
      c.mat.uniforms.alpha.value = cardAlpha;
      c.mat.uniforms.hover.value = Math.min(1, c.hover + exitFlash);
      c.mat.uniforms.shine.value =
        exitT > 0.01
          ? mix(-0.4, 1.45, exitT)
          : c.hover > 0.02
            ? 0.5 + c.tiltY * 2.4
            : mix(-0.4, 1.4, q);
      c.rect = g;
    };

    let p = clamp(targetRef?.current ?? 0);
    let ep = clamp(exitRef?.current ?? 0);
    let rafId = null;
    let inView = true;
    let lastNow = performance.now();

    const io = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true;
        controls.sync?.();
      },
      { threshold: 0.05 }
    );
    io.observe(canvas);

    const renderFrame = (pp, exitP = 0, dt = 0.016) => {
      const pr = span(pp, RIB_A, RIB_B);
      const head = mix(0, pathLen + cards.length * STEP, pr);

      for (const c of cards) {
        const s = head - c.i * STEP;
        const end = pathLen - CARD_W;
        if (s < end) {
          c.mesh.visible = s > CARD_W;
          c.rect = null;
          c.hover = 0;
          c.mat.uniforms.hover.value = 0;
          c.mat.uniforms.alpha.value = 1;
          if (c.mesh.visible) poseRibbon(c, head);
        } else if (c.i < GRID_COUNT) {
          // Stagger cards into their grid slots during the second half of the progress (0.50 -> 1.00)
          const staggerStep = GRID_COUNT > 1 ? 0.34 / (GRID_COUNT - 1) : 0;
          const st = RIB_B + (FILL_ORDER[c.i] ?? c.i) * staggerStep;
          const q = out(span(pp, st, st + 0.16));
          const g = grid(c.i);
          const maxColNorm = Math.max(1, (wideCols - 1) * 0.85 + (wideRows - 1) * 0.12);
          const lrNorm = (g.c * 0.85 + g.r * 0.12) / maxColNorm;
          const exitT = span(exitP, lrNorm * 0.36, lrNorm * 0.36 + 0.64);
          const fadeT = span(exitT, 0.22, 0.96);
          c.mesh.visible = q > 0.001 && fadeT < 0.995;
          if (c.mesh.visible) poseGrid(c, q, dt, exitP);
        } else {
          c.mesh.visible = false;
          c.rect = null;
        }
      }

      renderer.render(scene, camera);
    };

    const loop = (now = performance.now()) => {
      rafId = null;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      const target = clamp(targetRef?.current ?? 0);
      const exitTarget = clamp(exitRef?.current ?? 0);
      if (prefersReducedMotion()) {
        p = target;
        ep = exitTarget;
      } else {
        const easeAmt = 1 - Math.exp(-8.5 * dt);
        const exitEaseAmt = 1 - Math.exp(-11 * dt);
        p += (target - p) * easeAmt;
        ep += (exitTarget - ep) * exitEaseAmt;
        if (Math.abs(target - p) < 0.00005) p = target;
        if (Math.abs(exitTarget - ep) < 0.00005) ep = exitTarget;
      }

      renderFrame(p, ep, dt);
      const hasActiveHover =
        ep < 0.99 &&
        (pointer.active || cards.some((c) => c.hover > 0 || c.tiltX !== 0 || c.tiltY !== 0));
      const introActive = p < 1 || ep < 1;
      if (
        activeRef.current &&
        inView &&
        !document.hidden &&
        (introActive || p !== target || ep !== exitTarget || hasActiveHover)
      ) {
        rafId = requestAnimationFrame(loop);
      }
    };

    const sync = () => {
      if (activeRef.current && inView && !document.hidden) {
        if (rafId === null) {
          lastNow = performance.now();
          rafId = requestAnimationFrame(loop);
        }
      } else if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const onPointerMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      if (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      ) {
        pointer.active = false;
        return;
      }
      pointer.active = true;
      pointer.nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
      pointer.ny = 0.5 - (e.clientY - rect.top) / Math.max(1, rect.height);
      sync();
    };

    const onPointerLeave = () => {
      pointer.active = false;
      sync();
    };

    controls.sync = sync;
    renderFrame(p, ep, 0.016);
    sync();

    const onVisChange = () => sync();
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave);
    document.addEventListener('visibilitychange', onVisChange);

    return () => {
      alive = false;
      controls.sync = null;
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
      document.removeEventListener('visibilitychange', onVisChange);
      if (rafId !== null) cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();

      for (const c of cards) {
        c.img.onload = null;
        c.img.onerror = null;
        c.geo.dispose();
        c.mat.dispose();
        c.tex.dispose();
      }
      renderer.dispose();
    };
  }, [targetRef, exitRef, homeRibbon, heroLimit]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 block h-full w-full"
    />
  );
}
