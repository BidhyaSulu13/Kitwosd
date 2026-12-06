import { useEffect, useRef } from 'react';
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
const RIBBON_SPEED = 1.25;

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
 * Three.js 3D curved ribbon of official Kitwosd team members and client projects
 * for Hero State 1. Glides smoothly while `active` and visible; pauses in State 2.
 */
export default function VideoRibbon({ active = true }) {
  const canvasRef = useRef(null);
  const activeRef = useRef(active);
  const controlsRef = useRef({ syncPlayback: null });

  useEffect(() => {
    activeRef.current = active;
    controlsRef.current.syncPlayback?.();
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

    const sampleAt = (s, op, ot) => {
      const f = clamp(s / pathLen) * SAMPLES;
      const i = Math.min(SAMPLES - 1, Math.floor(f));
      const k = f - i;
      op.lerpVectors(pathP[i], pathP[i + 1], k);
      ot.lerpVectors(pathT[i], pathT[i + 1], k).normalize();
    };

    let alive = true;
    const slotCount = Math.max(RIBBON_CARDS.length, Math.ceil(pathLen / STEP) + 2);
    const loopLen = slotCount * STEP;

    const feeds = RIBBON_CARDS.map((item) => {
      const cardCanvas = document.createElement('canvas');
      cardCanvas.width = TEX_W;
      cardCanvas.height = TEX_H;

      const tex = new THREE.CanvasTexture(cardCanvas);
      tex.colorSpace = THREE.NoColorSpace;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = false;

      return { item, cardCanvas, tex, isReady: false, img: null, slots: [] };
    });

    const slots = Array.from({ length: slotCount }, (_, i) => {
      const feed = feeds[i % feeds.length];
      const geo = new THREE.PlaneGeometry(1, 1, NX, NY);
      const mat = new THREE.ShaderMaterial({
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        transparent: true,
        side: THREE.DoubleSide,
        uniforms: {
          map: { value: feed.tex },
          aspect: { value: CARD_W / CARD_H },
          ready: { value: 0 },
          radius: { value: 0.018 },
        },
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.frustumCulled = false;
      scene.add(mesh);
      const slot = { i, geo, mat, mesh };
      feed.slots.push(slot);
      return slot;
    });

    feeds.forEach((feed) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        if (!alive) return;
        paintCardCanvas(feed.cardCanvas, img, feed.item);
        feed.tex.needsUpdate = true;
        feed.isReady = true;
        for (const slot of feed.slots) {
          slot.mat.uniforms.ready.value = 1;
        }
      };
      img.src = feed.item.src;
      feed.img = img;
    });

    const resize = () => {
      const w = canvas.clientWidth || window.innerWidth;
      const h = canvas.clientHeight || window.innerHeight;
      const asp = w / Math.max(1, h);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h, false);
      camera.aspect = asp;
      camera.fov = asp < 16 / 9 ? (Math.atan(0.561 / asp) * 360) / Math.PI : FOV;
      camera.updateProjectionMatrix();
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    let inView = true;
    const io = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true;
        controls.syncPlayback?.();
      },
      { threshold: 0.05 }
    );
    io.observe(canvas);

    const op = new THREE.Vector3();
    const ot = new THREE.Vector3();
    const up = new THREE.Vector3();
    const worldY = new THREE.Vector3(0, 1, 0);
    const vp = new THREE.Vector3();

    const poseSlot = (slot, centre) => {
      const pos = slot.geo.attributes.position;
      for (let iy = 0; iy <= NY; iy++) {
        for (let ix = 0; ix <= NX; ix++) {
          const k = iy * (NX + 1) + ix;
          const lu = ix / NX - 0.5;
          const lv = 0.5 - iy / NY;
          sampleAt(centre + lu * CARD_W, op, ot);
          up.copy(worldY).addScaledVector(ot, -worldY.dot(ot)).normalize();
          vp.copy(op).addScaledVector(up, lv * CARD_H);
          pos.setXYZ(k, vp.x, vp.y, vp.z);
        }
      }
      pos.needsUpdate = true;
    };

    let head = pathLen * 0.56;
    let lastTime = performance.now();
    let rafId = null;

    const renderRibbon = (dtSec) => {
      head = (head + dtSec * RIBBON_SPEED) % loopLen;

      for (const slot of slots) {
        const s = ((head - slot.i * STEP) % loopLen + loopLen) % loopLen;
        const visible = s > CARD_W && s < pathLen - CARD_W;
        slot.mesh.visible = visible;
        if (visible) poseSlot(slot, s);
      }

      renderer.render(scene, camera);
    };

    const tick = (now) => {
      rafId = null;
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;
      renderRibbon(dt);

      if (activeRef.current && inView && !document.hidden && !prefersReducedMotion()) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const syncPlayback = () => {
      const shouldRun =
        activeRef.current && inView && !document.hidden && !prefersReducedMotion();
      if (shouldRun) {
        if (rafId === null) {
          lastTime = performance.now();
          rafId = requestAnimationFrame(tick);
        }
      } else if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    controls.syncPlayback = syncPlayback;
    renderRibbon(0);
    syncPlayback();

    const onVisChange = () => syncPlayback();
    document.addEventListener('visibilitychange', onVisChange);

    return () => {
      alive = false;
      controls.syncPlayback = null;
      document.removeEventListener('visibilitychange', onVisChange);
      if (rafId !== null) cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();

      for (const slot of slots) {
        slot.geo.dispose();
        slot.mat.dispose();
      }
      for (const feed of feeds) {
        feed.img.onload = null;
        feed.tex.dispose();
      }
      renderer.dispose();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 block h-full w-full"
    />
  );
}

