import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { prefersReducedMotion } from '../../utils/embers';

const RIBBON_CARDS = [
  { name: 'Custom Web Systems', badge: 'Kitwosd · Web Studio', src: '/ribbon/kitwosd-web.jpg', portrait: false },
  { name: 'Mobile App Craft', badge: 'iOS & Android Builds', src: '/ribbon/kitwosd-mobile.jpg', portrait: false },
  { name: 'Edu-kit Academy', badge: 'Hands-On Mentorship', src: '/ribbon/kitwosd-edukit.jpg', portrait: false },
  { name: 'Digital Marketing', badge: 'SEO & Growth Campaigns', src: '/ribbon/kitwosd-cloud.jpg', portrait: false },
  { name: 'Graphics & UI Design', badge: 'Photoshop · Illustrator · Figma', src: '/ribbon/kitwosd-design.jpg', portrait: false },
  { name: 'Lalitpur Studio', badge: 'Near NMB Bank · Lalitpur 44700', src: '/ribbon/kitwosd-studio.jpg', portrait: false },
  { name: 'Full-Stack Lab', badge: 'React · Django · Node', src: '/ribbon/kitwosd-web.jpg', portrait: false },
  { name: 'Career Cohorts', badge: 'Kitwosd · Edu-kit Hub', src: '/ribbon/kitwosd-edukit.jpg', portrait: false },
];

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
const RIB_B = 0.56;

const TEX_W = 960;
const TEX_H = 572;

const VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  uniform sampler2D map;
  uniform float aspect, ready, radius, shine;
  varying vec2 vUv;
  void main() {
    vec2 q = (abs(vUv - 0.5) - 0.5) * vec2(aspect, 1.0) + radius;
    float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius;
    float px = fwidth(d);
    float a = 1.0 - smoothstep(-px, px, d);
    if (a < 0.01) discard;
    vec2 uv = vUv;
    if (!gl_FrontFacing) uv.x = 1.0 - uv.x;
    vec3 c = mix(vec3(0.133, 0.251, 0.604), texture2D(map, uv).rgb, ready);
    float sheenBand = smoothstep(0.28, 0.0, abs((uv.x * 0.7 + uv.y * 0.3) - shine));
    c += vec3(0.95, 0.98, 1.0) * sheenBand * 0.14 * ready;
    float rim = smoothstep(-0.018 - px, -0.014, d);
    vec3 rimCol = vec3(0.95, 0.98, 1.0);
    gl_FragColor = vec4(mix(c, rimCol, rim * 0.65), a);
  }
`;

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const span = (p, a, b) => clamp((p - a) / (b - a));
const out = (t) => 1 - (1 - t) ** 4;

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

/** Paint a crisp cover-cropped Kitwosd member or client card onto a 2D canvas. */
function paintCardCanvas(canvas, img, item) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#22409A';
  ctx.fillRect(0, 0, TEX_W, TEX_H);

  const iw = img.naturalWidth || TEX_W;
  const ih = img.naturalHeight || TEX_H;
  const scale = Math.max(TEX_W / iw, TEX_H / ih);
  const dw = iw * scale;
  const dh = ih * scale;
  const dx = (TEX_W - dw) * 0.5;
  const dy = (TEX_H - dh) * (item.focusY ?? (item.portrait ? 0.18 : 0.5));
  ctx.drawImage(img, dx, dy, dw, dh);

  const grad = ctx.createLinearGradient(0, TEX_H * 0.42, 0, TEX_H);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0)');
  grad.addColorStop(0.65, 'rgba(15, 23, 42, 0.55)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0.88)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, TEX_H * 0.42, TEX_W, TEX_H * 0.58);

  ctx.font = '700 20px "Plus Jakarta Sans", Inter, sans-serif';
  const badgeText = item.badge.toUpperCase();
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

  ctx.font = '800 38px "Plus Jakarta Sans", Inter, sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(item.name, 34, TEX_H - 32);
}

/**
 * Scroll-driven Three.js 3D Video Ribbon (Vante-faithful):
 * - Driven strictly by scroll progress `p` (0..1), smoothed via `p += (target - p) * 0.09`
 * - No endless automatic loop: 8 Kitwosd cards enter along the bottom, sweep the near arc,
 *   wrap left, exit top-right, and the first 6 fly one-by-one into a calm 3x2 grid.
 * - Scrolling back reverses the entire flight cleanly.
 */
export default function VideoRibbon({ targetRef, active = true }) {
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
    const cards = RIBBON_CARDS.map((item, i) => {
      const cardCanvas = document.createElement('canvas');
      cardCanvas.width = TEX_W;
      cardCanvas.height = TEX_H;

      const tex = new THREE.CanvasTexture(cardCanvas);
      tex.colorSpace = THREE.NoColorSpace;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = false;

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
        },
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.frustumCulled = false;
      scene.add(mesh);

      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        if (!alive) return;
        paintCardCanvas(cardCanvas, img, item);
        tex.needsUpdate = true;
        mat.uniforms.ready.value = 1;
      };
      img.src = item.src;

      return { i, item, tex, geo, mat, mesh, img, rect: null };
    });

    let W = 1;
    let H = 1;
    let asp = 1;
    let tanH = 0.3153;
    let cols = 3;
    let rows = 2;

    const resize = () => {
      W = canvas.clientWidth || window.innerWidth;
      H = canvas.clientHeight || window.innerHeight;
      asp = W / Math.max(1, H);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(W, H, false);
      camera.aspect = asp;
      camera.fov = asp < 16 / 9 ? (Math.atan(0.561 / asp) * 360) / Math.PI : FOV;
      camera.updateProjectionMatrix();
      tanH = Math.tan((camera.fov * Math.PI) / 360);
      cols = asp < 0.9 ? 2 : 3;
      rows = 3;
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const GRID_COUNT = 6;
    const FILL_ORDER = [0, 2, 5, 1, 4, 3]; // strictly left-to-right across the 3-2-1 arrow
    const ARROW_POS = [
      { r: 0, colInRow: 0, rowCount: 3, c: 0 },
      { r: 0, colInRow: 1, rowCount: 3, c: 1 },
      { r: 0, colInRow: 2, rowCount: 3, c: 2 },
      { r: 1, colInRow: 0, rowCount: 2, c: 0.5 },
      { r: 1, colInRow: 1, rowCount: 2, c: 1.5 },
      { r: 2, colInRow: 0, rowCount: 1, c: 1 },
    ];

    const grid = (i) => {
      const vh = 2 * GZ * tanH;
      const vw = vh * asp;
      const isWide = asp >= 0.9;
      if (!isWide) {
        const gw = vw * 0.88;
        const gap = gw * 0.024;
        const cw = (gw - gap) / 2;
        const ch = cw / (CARD_W / CARD_H);
        const gh = ch * 3 + gap * 2;
        const c = i % 2;
        const r = Math.floor(i / 2);
        const offsetY = vh * 0.16;
        return {
          x: -gw / 2 + cw / 2 + c * (cw + gap),
          y: offsetY + gh / 2 - ch / 2 - r * (ch + gap),
          w: cw,
          h: ch,
          vw,
          vh,
          c,
          r,
        };
      }
      const gw = Math.min(vw * 0.66, vh * 1.04);
      const gap = gw * 0.008;
      const cw = (gw - gap * (cols - 1)) / cols;
      const ch = cw / (CARD_W / CARD_H);
      const gh = ch * rows + gap * (rows - 1);
      const slot = ARROW_POS[i] || ARROW_POS[0];
      const rowW = slot.rowCount * cw + (slot.rowCount - 1) * gap;
      // 3-2-1 downward arrow formation sized to fill the stage while clearing navbar & seal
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
          // Graceful banking roll as the ribbon sweeps through the 3D arc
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

    const poseGrid = (c, q, elapsed) => {
      const g = grid(c.i);
      const pos = c.geo.attributes.position;
      const ox = -g.w * 0.55 * (1 - q);
      const oy = g.h * 0.08 * (1 - q);
      const tilt = (1 - q) * -0.08;
      const cs = Math.cos(tilt);
      const sn = Math.sin(tilt);
      const sc = mix(0.84, 1, q);
      // Whisper-subtle living float once settled into the 3-2-1 arrow
      const floatY = q * q * Math.sin(elapsed * 1.2 + c.i * 0.9) * 0.012;
      const floatZ = q * q * Math.cos(elapsed * 1.05 + c.i * 1.1) * 0.025;

      for (let iy = 0; iy <= NY; iy++) {
        for (let ix = 0; ix <= NX; ix++) {
          const k = iy * (NX + 1) + ix;
          const u = ix / NX;
          const x = (u - 0.5) * g.w * sc;
          const y = (0.5 - iy / NY) * g.h * sc;
          const flutter = (1 - q) * 0.45 * Math.sin(u * Math.PI + (1 - q) * 2.2);
          pos.setXYZ(
            k,
            g.x + ox + x * cs - y * sn,
            g.y + oy + floatY + x * sn + y * cs,
            -GZ + floatZ - flutter
          );
        }
      }
      pos.needsUpdate = true;
      c.mat.uniforms.shine.value = mix(-0.4, 1.4, q);
      c.rect = g;
    };

    let p = clamp(targetRef?.current ?? 0);
    let rafId = null;
    let inView = true;
    const startTime = performance.now();

    const io = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true;
        controls.sync?.();
      },
      { threshold: 0.05 }
    );
    io.observe(canvas);

    const renderFrame = (pp, elapsed = 0) => {
      const pr = span(pp, RIB_A, RIB_B);
      const head = mix(0, pathLen + cards.length * STEP, pr);

      for (const c of cards) {
        const s = head - c.i * STEP;
        const end = pathLen - CARD_W;
        if (s < end) {
          c.mesh.visible = s > CARD_W;
          c.rect = null;
          if (c.mesh.visible) poseRibbon(c, head);
        } else if (c.i < GRID_COUNT) {
          // Sequential left-to-right fill across the 3-2-1 arrow after the ribbon sweeps (0.56 -> 1.00)
          const st = RIB_B + (FILL_ORDER[c.i] ?? c.i) * 0.062;
          const q = out(span(pp, st, st + 0.13));
          c.mesh.visible = q > 0.001;
          if (c.mesh.visible) poseGrid(c, q, elapsed);
        } else {
          c.mesh.visible = false;
          c.rect = null;
        }
      }

      renderer.render(scene, camera);
    };

    const loop = (now = performance.now()) => {
      rafId = null;
      const target = clamp(targetRef?.current ?? 0);
      if (prefersReducedMotion()) {
        p = target;
      } else {
        p += (target - p) * 0.18;
        if (Math.abs(target - p) < 0.00005) p = target;
      }

      const elapsed = prefersReducedMotion() ? 0 : (now - startTime) * 0.001;
      renderFrame(p, elapsed);
      if (activeRef.current && inView && !document.hidden) {
        rafId = requestAnimationFrame(loop);
      }
    };

    const sync = () => {
      if (activeRef.current && inView && !document.hidden) {
        if (rafId === null) rafId = requestAnimationFrame(loop);
      } else if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    controls.sync = sync;
    renderFrame(p);
    sync();

    const onVisChange = () => sync();
    document.addEventListener('visibilitychange', onVisChange);

    return () => {
      alive = false;
      controls.sync = null;
      document.removeEventListener('visibilitychange', onVisChange);
      if (rafId !== null) cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();

      for (const c of cards) {
        c.img.onload = null;
        c.geo.dispose();
        c.mat.dispose();
        c.tex.dispose();
      }
      renderer.dispose();
    };
  }, [targetRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 block h-full w-full"
    />
  );
}
