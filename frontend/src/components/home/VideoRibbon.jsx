import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { prefersReducedMotion } from '../../utils/embers';

const RIBBON_CARDS = [
  { name: 'Aashish Kumar Jha', badge: 'Executive Director', src: '/ribbon/aashish.jpg', portrait: true },
  { name: 'Nepal Recycle', badge: 'Client · Web & Mobile', src: '/ribbon/nepal-recycle.jpg', portrait: false },
  { name: 'Nita Jha', badge: 'Managing Director', src: '/ribbon/nita.jpg', portrait: true },
  { name: 'Bibek Dhimal', badge: 'Project Manager', src: '/ribbon/bibek.webp', portrait: true },
  { name: 'Web Development', badge: 'Kitwosd · Core Service', src: '/ribbon/web-dev.jpg', portrait: false },
  { name: 'Sachin Maharjan', badge: 'Django Developer', src: '/ribbon/sachin.webp', portrait: true },
  { name: 'Biplav Sitaula', badge: 'MERN Developer', src: '/ribbon/biplav.webp', portrait: true },
  { name: 'Dev Subedi', badge: 'Flutter Developer', src: '/ribbon/dev.webp', portrait: true },
];

const FOV = 35;
const SAMPLES = 1200;
const PH0 = -1.5;
const PH1 = Math.PI * 2 + 1.35;
const CARD_W = 2.1;
const CARD_H = 1.32;
const GAP = 0.03;
const STEP = CARD_W + GAP;
const NX = 28;
const NY = 3;
const GZ = 8;
const RIB_A = 0.14;
const RIB_B = 0.63;

const TEX_W = 840;
const TEX_H = 528;

const VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  uniform sampler2D map;
  uniform float aspect, ready, radius;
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
    float edge = smoothstep(-0.012 - px, -0.012, d);
    gl_FragColor = vec4(mix(c, vec3(0.859, 0.918, 0.996), edge * 0.22), a);
  }
`;

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const span = (p, a, b) => clamp((p - a) / (b - a));
const out = (t) => 1 - (1 - t) ** 3;

function buildRail() {
  const pts = [];
  for (let i = 0; i <= 160; i++) {
    const t = i / 160;
    const ph = mix(PH0, PH1, t);
    const cs = Math.cos(ph);
    const u = 2 * t - 1;
    const depth = cs > 0 ? 7.6 + 16.4 * cs ** 0.9 : 7.6 + 2.2 * cs;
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
  const dy = (TEX_H - dh) * (item.portrait ? 0.18 : 0.5);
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
export default function VideoRibbon({ targetRef }) {
  const canvasRef = useRef(null);
  const [hoverInfo, setHoverInfo] = useState(null);

  useEffect(() => {
    const canvas = canvasRef.current;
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
          radius: { value: 0.018 },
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
      rows = asp < 0.9 ? 3 : 2;
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const grid = (i) => {
      const vh = 2 * GZ * tanH;
      const vw = vh * asp;
      const isWide = cols === 3;
      const gw = vw * (isWide ? 0.58 : 0.86);
      const gap = gw * 0.02;
      const cw = (gw - gap * (cols - 1)) / cols;
      const ch = cw / (CARD_W / CARD_H);
      const gh = ch * rows + gap * 1.6 * (rows - 1);
      const c = i % cols;
      const r = Math.floor(i / cols);
      // Offset right on wide desktop to clear the left State 2 copy stack; lower on portrait
      const offsetX = isWide ? vw * 0.145 : 0;
      const offsetY = isWide ? 0 : -vh * 0.11;
      return {
        x: offsetX - gw / 2 + cw / 2 + c * (cw + gap),
        y: offsetY + gh / 2 - ch / 2 - r * (ch + gap * 1.6),
        w: cw,
        h: ch,
        vw,
        vh,
        c,
        r,
      };
    };

    const op = new THREE.Vector3();
    const ot = new THREE.Vector3();
    const up = new THREE.Vector3();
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
          at(centre + lu * CARD_W, op, ot);
          up.copy(worldY).addScaledVector(ot, -worldY.dot(ot)).normalize();
          vp.copy(op).addScaledVector(up, lv * CARD_H);
          pos.setXYZ(k, vp.x, vp.y, vp.z);
        }
      }
      pos.needsUpdate = true;
    };

    const poseGrid = (c, q) => {
      const g = grid(c.i);
      const pos = c.geo.attributes.position;
      const dx = (g.c - (cols - 1) / 2) * 1.2;
      const dy = g.r < rows / 2 ? 1 : -1;
      const ox = dx * g.vw * 0.62 * (1 - q);
      const oy = dy * g.vh * (g.c === 1 ? 0.95 : 0.34) * (1 - q);
      const tilt = (1 - q) * 0.22 * (g.c - 1 || 0.5) * dy;
      const cs = Math.cos(tilt);
      const sn = Math.sin(tilt);

      for (let iy = 0; iy <= NY; iy++) {
        for (let ix = 0; ix <= NX; ix++) {
          const k = iy * (NX + 1) + ix;
          const x = (ix / NX - 0.5) * g.w;
          const y = (0.5 - iy / NY) * g.h;
          pos.setXYZ(
            k,
            g.x + ox + x * cs - y * sn,
            g.y + oy + x * sn + y * cs,
            -GZ - (1 - q) * 0.6 * Math.sin((ix / NX) * Math.PI)
          );
        }
      }
      pos.needsUpdate = true;
      c.rect = g;
    };

    let p = clamp(targetRef?.current ?? 0);
    let rafId = null;

    const renderFrame = (pp) => {
      const pr = span(pp, RIB_A, RIB_B);
      const head = mix(0, pathLen + cards.length * STEP, pr);

      for (const c of cards) {
        const s = head - c.i * STEP;
        const end = pathLen - CARD_W;
        if (s < end) {
          c.mesh.visible = s > CARD_W;
          c.rect = null;
          if (c.mesh.visible) poseRibbon(c, head);
        } else if (c.i < cols * rows) {
          const st = mix(RIB_A, RIB_B, (end + c.i * STEP) / (pathLen + cards.length * STEP));
          const q = out(span(pp, st, st + 0.13));
          c.mesh.visible = q > 0.001;
          if (c.mesh.visible) poseGrid(c, q);
        } else {
          c.mesh.visible = false;
          c.rect = null;
        }
      }

      renderer.render(scene, camera);
    };

    const loop = () => {
      const target = clamp(targetRef?.current ?? 0);
      if (prefersReducedMotion()) {
        p = target;
      } else {
        p += (target - p) * 0.09;
        if (Math.abs(target - p) < 0.00005) p = target;
      }

      renderFrame(p);
      rafId = requestAnimationFrame(loop);
    };

    renderFrame(p);
    rafId = requestAnimationFrame(loop);

    const onPointerMove = (e) => {
      if (p <= 0.86) {
        setHoverInfo(null);
        return;
      }
      const rect = canvas.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
      const ny = 0.5 - (e.clientY - rect.top) / Math.max(1, rect.height);
      let hit = null;
      for (const c of cards) {
        const g = c.rect;
        if (!g) continue;
        const x = nx * g.vw;
        const y = ny * g.vh;
        if (Math.abs(x - g.x) < g.w / 2 && Math.abs(y - g.y) < g.h / 2) {
          hit = {
            title: `${c.item.name} — ${c.item.badge}`,
            x: e.clientX,
            y: e.clientY,
          };
          break;
        }
      }
      setHoverInfo(hit);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });

    return () => {
      alive = false;
      window.removeEventListener('pointermove', onPointerMove);
      if (rafId !== null) cancelAnimationFrame(rafId);
      ro.disconnect();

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
    <>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 block h-full w-full"
      />
      {hoverInfo && (
        <div
          aria-hidden="true"
          className="font-display pointer-events-none fixed left-0 top-0 z-40 rounded-full bg-[#22409A] px-3 py-1.5 text-[11.5px] font-bold tracking-[0.03em] text-white shadow-lg whitespace-nowrap"
          style={{ transform: `translate3d(${hoverInfo.x + 14}px, ${hoverInfo.y + 16}px, 0)` }}
        >
          {hoverInfo.title}
        </div>
      )}
    </>
  );
}
