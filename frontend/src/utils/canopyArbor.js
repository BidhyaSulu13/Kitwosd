import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';

/** Deterministic hash in [0, 1) keyed by integer seed. */
function hash01(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

function hexZero(hex) {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r},${g},${b},0)`;
}

/**
 * 100x129 RGB terrain zone map assigning organic pools along the arbor:
 * pool 0 = rgb(216,176,88), pool 1 = rgb(210,190,201) (largest),
 * pool 2 = rgb(152,190,190), remainder = foliage/floor.
 */
function buildTerrainMap(w = 100, h = 129) {
  const data = new Uint8Array(w * h * 3);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const v = y / h;
      const waveA = Math.sin(u * Math.PI * 3.0 + Math.cos(v * Math.PI * 4.0) * 1.1);
      const waveB = Math.cos(u * Math.PI * 5.0 - v * Math.PI * 3.2);
      const idx = (y * w + x) * 3;

      if (waveA > 0.25) {
        // Pool 1: dominant lilac wisteria rgb(210, 190, 201)
        data[idx] = 210;
        data[idx + 1] = 190;
        data[idx + 2] = 201;
      } else if (waveB > 0.35) {
        // Pool 0: peach grapes & rose blossoms rgb(216, 176, 88)
        data[idx] = 216;
        data[idx + 1] = 176;
        data[idx + 2] = 88;
      } else if (waveA + waveB > -0.25) {
        // Pool 2: mixed pink/violet wisteria rgb(152, 190, 190)
        data[idx] = 152;
        data[idx + 1] = 190;
        data[idx + 2] = 190;
      } else {
        // Leaves / ceiling fallback
        data[idx] = 78;
        data[idx + 1] = 40;
        data[idx + 2] = 96;
      }
    }
  }
  return { w, h, data };
}

/**
 * Create paired 8x7 sprite atlases (1280x1120) matching the Lilac Arbor brief:
 * - Row 0: peach grapes & pink blossoms
 * - Row 1: pink & rose blossoms
 * - Row 2: lilac wisteria (dominant)
 * - Row 3: pink blossoms & violet wisteria
 * - Row 4: mixed sprays (wisteria + white blossoms + grapes)
 * - Row 5: 7 dim wine/bronze/plum vine foliage cells (zero green) + 1 #FFC48C sparkle
 * - Row 6: alternating pink blossoms & lilac wisteria ceiling sprites
 * Clusters are drawn upside-down inside each cell so scaleY(-1) hangs downward.
 */
function createCanopyAtlases() {
  const cols = 8;
  const rows = 7;
  const cell = 160;
  const W = cols * cell;
  const H = rows * cell;

  const cvA = document.createElement('canvas');
  cvA.width = W;
  cvA.height = H;
  const ctxA = cvA.getContext('2d');
  if (!ctxA) return null;

  const drawGlowBlob = (ctx, x, y, r, color, alpha = 1) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(0.55, color);
    g.addColorStop(1, hexZero(color));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  };

  // Upside-down hanging wisteria raceme: narrow tip at top of cell (y~0.1), wide base at bottom (y~0.88)
  const drawRaceme = (ctx, ox, oy, seed, cTip, cMid, cBase, accentTip = null) => {
    const count = 26;
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const spread = 5 + t * 44;
      const px = ox + cell * 0.5 + (hash01(seed + i * 3.1) - 0.5) * spread * 1.45;
      const py = oy + cell * (0.1 + t * 0.78) + (hash01(seed + i * 5.7) - 0.5) * 10;
      const rad = 6.5 + t * 14.5 + hash01(seed + i * 2.3) * 5;
      const col = t < 0.34 ? cTip : t < 0.7 ? cMid : cBase;
      drawGlowBlob(ctx, px, py, rad, col, 0.88);
      if (accentTip && hash01(seed + i * 11.3) > 0.55) {
        drawGlowBlob(ctx, px - rad * 0.16, py + rad * 0.14, rad * 0.38, accentTip, 0.75);
      }
    }
  };

  // Upside-down peach grape cluster (stems at bottom of cell so scaleY(-1) hangs stems up)
  const drawGrapeBunch = (ctx, ox, oy, seed, cLight, cBase) => {
    drawGlowBlob(ctx, ox + cell * 0.5, oy + cell * 0.86, 6, '#703E28', 0.85);
    for (let i = 0; i < 18; i++) {
      const t = i / 17;
      const px = ox + cell * 0.5 + (hash01(seed + i * 3.7) - 0.5) * (8 + t * 48);
      const py = oy + cell * (0.14 + t * 0.7);
      const r = 9 + hash01(seed + i * 9.1) * 7;
      drawGlowBlob(ctx, px, py, r, i % 2 === 0 ? cLight : cBase, 0.9);
      drawGlowBlob(ctx, px - r * 0.25, py + r * 0.25, r * 0.28, '#FFF4E6', 0.65);
    }
  };

  // Pink/rose blossom spray
  const drawBlossomSpray = (ctx, ox, oy, seed, cCore, cOuter) => {
    for (let b = 0; b < 8; b++) {
      const t = b / 7;
      const bx = ox + cell * (0.2 + hash01(seed + b * 4.3) * 0.6);
      const by = oy + cell * (0.14 + t * 0.72);
      const r = 12 + hash01(seed + b * 7.1) * 13;
      for (let p = 0; p < 5; p++) {
        const ang = (p / 5) * Math.PI * 2 + hash01(seed + b) * 1.4;
        drawGlowBlob(ctx, bx + Math.cos(ang) * r * 0.46, by + Math.sin(ang) * r * 0.46, r * 0.68, cOuter, 0.74);
      }
      drawGlowBlob(ctx, bx, by, r * 0.42, cCore, 0.94);
    }
  };

  // Foliage leaves in dim wine, bronze & plum (no green)
  const drawVineLeaves = (ctx, ox, oy, seed, cFill) => {
    for (let i = 0; i < 7; i++) {
      const lx = ox + cell * (0.22 + hash01(seed + i * 2.9) * 0.56);
      const ly = oy + cell * (0.18 + hash01(seed + i * 6.3) * 0.64);
      const rot = hash01(seed + i * 4.1) * Math.PI * 2;
      const rw = 18 + hash01(seed + i * 8.1) * 14;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(rot);
      ctx.fillStyle = cFill;
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      ctx.ellipse(0, 0, rw, rw * 0.48, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  };

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const ox = col * cell;
      const oy = row * cell;
      const seed = row * 97 + col * 31 + 11;

      if (row === 0) {
        if (col % 2 === 0) {
          drawGrapeBunch(ctxA, ox, oy, seed, '#BAE6FD', '#0EA5E9');
        } else {
          drawBlossomSpray(ctxA, ox, oy, seed, '#E0F2FE', '#38BDF8');
        }
      } else if (row === 1) {
        drawBlossomSpray(ctxA, ox, oy, seed, '#BAE6FD', col % 2 === 0 ? '#2563EB' : '#38BDF8');
      } else if (row === 2) {
        // Dominant Kitwosd royal-cobalt & ice-blue wisteria racemes (#22409A -> #BAE6FD)
        drawRaceme(ctxA, ox, oy, seed, '#BAE6FD', '#38BDF8', '#22409A', '#E0F2FE');
      } else if (row === 3) {
        if (col % 2 === 0) {
          drawBlossomSpray(ctxA, ox, oy, seed, '#E0F2FE', '#2563EB');
        } else {
          drawRaceme(ctxA, ox, oy, seed, '#93C5FD', '#2563EB', '#1E3A8A', '#BAE6FD');
        }
      } else if (row === 4) {
        drawRaceme(ctxA, ox, oy, seed, '#FFFFFF', '#7DD3FC', '#22409A', '#0EA5E9');
      } else if (row === 5) {
        if (col === 7) {
          // Crisp sky-blue & white sparkle sprite
          drawGlowBlob(ctxA, ox + cell * 0.5, oy + cell * 0.5, cell * 0.32, '#38BDF8', 0.35);
          drawGlowBlob(ctxA, ox + cell * 0.5, oy + cell * 0.5, cell * 0.1, '#0EA5E9', 0.95);
        } else {
          // Cool slate & navy botanical leaves matching Kitwosd palette (no green)
          const tones = ['#0F172A', '#1E3A8A', '#334155'];
          drawVineLeaves(ctxA, ox, oy, seed, tones[col % tones.length]);
        }
      } else {
        if (col % 2 === 0) {
          drawBlossomSpray(ctxA, ox, oy, seed, '#BAE6FD', '#0EA5E9');
        } else {
          drawRaceme(ctxA, ox, oy, seed, '#BAE6FD', '#38BDF8', '#22409A');
        }
      }
    }
  }

  // Sheet B: mirrored sprite atlas
  const cvB = document.createElement('canvas');
  cvB.width = W;
  cvB.height = H;
  const ctxB = cvB.getContext('2d');
  if (ctxB) {
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const ox = col * cell;
        const oy = row * cell;
        ctxB.save();
        ctxB.translate(ox + cell, oy);
        ctxB.scale(-1, 1);
        ctxB.drawImage(cvA, ox, oy, cell, cell, 0, 0, cell, cell);
        ctxB.restore();
      }
    }
  }

  const texA = new THREE.CanvasTexture(cvA);
  texA.minFilter = THREE.LinearFilter;
  texA.magFilter = THREE.LinearFilter;
  texA.generateMipmaps = false;

  const texB = new THREE.CanvasTexture(cvB);
  texB.minFilter = THREE.LinearFilter;
  texB.magFilter = THREE.LinearFilter;
  texB.generateMipmaps = false;

  return { texA, texB };
}

function createSoftCircleTexture(colorInner, colorOuter) {
  const cv = document.createElement('canvas');
  cv.width = 128;
  cv.height = 128;
  const c = cv.getContext('2d');
  if (c) {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, colorInner);
    g.addColorStop(0.55, colorOuter);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  }
  return new THREE.CanvasTexture(cv);
}

const CANOPY_VS = `
  attribute float aSeed;
  attribute float aPool;
  attribute float aNoise;
  attribute vec3 aDisperse;

  uniform float uTime;
  uniform float uDisperse;
  uniform float uIntro;
  uniform vec2 uMouse;
  uniform float uRepulse;
  uniform float uOffset;
  uniform float uFlowerBaseScale;
  uniform float uLeavesBaseScale;
  uniform float uFlowerBloomDist;
  uniform float uLeafGrowDist;
  uniform float uPixelRatio;

  varying float vSeed;
  varying float vPool;
  varying float vNoise;
  varying float vHover;
  varying float vFog;
  varying float vDisperse;
  varying float vGrowAnim;
  varying float vWorldY;

  void main() {
    vSeed = aSeed;
    vPool = aPool;
    vNoise = aNoise;
    vDisperse = uDisperse;

    float d = uDisperse * uDisperse * (3.0 - 2.0 * uDisperse);
    vec3 pos = position;

    // Gentle living canopy sway
    pos.x += sin(uTime * (0.55 + aSeed * 0.5) + aSeed * 19.0) * 0.14 * (1.0 - d);
    pos.y += cos(uTime * (0.45 + aSeed * 0.4) + aSeed * 13.0) * 0.08 * (1.0 - d);

    // Arrow hover dispersal outward into floating bokeh orb starfield
    pos = mix(pos, position + aDisperse * 1.334, d);

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    vec4 clipPos = projectionMatrix * mvPos;

    // Cursor repulsion & glow in screen space
    vec2 ndc = clipPos.xy / max(0.001, clipPos.w);
    vec2 mNdc = uMouse * 2.0 - 1.0;
    float dist = length((ndc - mNdc) * vec2(1.15, 1.0));
    float hover = smoothstep(0.42, 0.0, dist) * (1.0 - d);
    vHover = hover;

    if (hover > 0.001) {
      vec2 pushDir = normalize(ndc - mNdc + vec2(0.0001));
      mvPos.xy += pushDir * hover * uRepulse * 2.4;
      mvPos.z += hover * uOffset;
      clipPos = projectionMatrix * mvPos;
    }

    float depth = max(1.0, -mvPos.z);
    vFog = smoothstep(77.0, 10.0, depth);
    vWorldY = pos.y;

    float isLeaf = step(2.5, aPool) * (1.0 - step(3.5, aPool));
    float growDist = mix(uFlowerBloomDist, uLeafGrowDist, isLeaf);
    float grow = clamp(1.0 - (depth - 4.0) / growDist, 0.18, 1.0) * uIntro;
    vGrowAnim = grow;

    float baseScale = mix(uFlowerBaseScale, uLeavesBaseScale, isLeaf);
    float bokehScale = mix(1.0, 0.24 + aSeed * 0.28, d);

    gl_Position = clipPos;
    gl_PointSize = clamp((baseScale / depth) * grow * bokehScale * uPixelRatio, 2.0, 170.0);
  }
`;

const CANOPY_FS = `
  uniform sampler2D uAtlasA;
  uniform sampler2D uAtlasB;
  uniform float uTime;
  uniform float uBright;

  varying float vSeed;
  varying float vPool;
  varying float vNoise;
  varying float vHover;
  varying float vFog;
  varying float vDisperse;
  varying float vGrowAnim;
  varying float vWorldY;

  void main() {
    float isLeaf = step(2.5, vPool) * (1.0 - step(3.5, vPool));
    float isFloor = step(3.5, vPool);

    // Only leaves & ceiling sprites take a random spin angle; flowers hang upright and sway gently
    float angle = (vSeed * 12.56637 - 6.28318) * max(isLeaf, isFloor);
    float theta = (angle * vGrowAnim + sin(vSeed * 8.0 + uTime * max(0.35, vSeed)) * 0.3) * (1.0 - vDisperse);

    vec2 centered = gl_PointCoord - 0.5;
    float c = cos(theta);
    float s = sin(theta);
    vec2 rotUv = vec2(centered.x * c - centered.y * s, centered.x * s + centered.y * c) + 0.5;

    // Pool -> Atlas Row
    float row = 2.0;
    if (vPool < 0.5) {
      row = vSeed > 0.5 ? 0.0 : 1.0;
    } else if (vPool < 1.5) {
      row = 2.0;
    } else if (vPool < 2.5) {
      row = vSeed > 0.5 ? 3.0 : 4.0;
    } else if (vPool < 3.5) {
      row = 5.0;
    } else {
      row = 6.0;
    }

    float colPick = mix(vNoise, vSeed, isLeaf);
    float col = clamp(ceil(colPick * 8.0) - 1.0, 0.0, 7.0);

    vec2 uvA = vec2((col + clamp(rotUv.x, 0.02, 0.98)) / 8.0, 1.0 - (row + clamp(rotUv.y, 0.02, 0.98)) / 7.0);
    vec4 sampA = texture2D(uAtlasA, uvA);
    vec4 sampB = texture2D(uAtlasB, uvA);
    float mixAB = 1.0 / (1.0 + exp(-15.0 * (vSeed - 0.5)));
    vec4 texCol = mix(sampA, sampB, mixAB);

    // Kitwosd foliage height sheen + electric azure cursor highlight over light #F8FAFC canvas
    vec3 leafSheen = mix(vec3(1.0), vec3(0.76, 0.88, 1.02), clamp(vWorldY, 0.0, 2.0) * 0.5);
    vec3 tinted = texCol.rgb * mix(vec3(1.0), leafSheen, isLeaf);
    vec3 hoverTint = mix(tinted, vec3(0.055, 0.647, 0.914), (1.0 - isLeaf) * vHover * 0.55);
    vec3 litRgb = hoverTint * (1.0 + (1.0 - isLeaf) * uBright * vHover * 0.65);

    // Rich royal-cobalt, azure & sky-cyan bokeh orbs visible over crisp light canvas
    float rDist = length(gl_PointCoord - 0.5) * 2.0;
    float orb = smoothstep(1.0, 0.06, rDist);
    vec3 orbCobalt = vec3(0.133, 0.251, 0.604);
    vec3 orbAzure = vec3(0.145, 0.388, 0.922);
    vec3 orbSky = vec3(0.055, 0.647, 0.914);
    vec3 orbColor = vSeed < 0.34 ? orbCobalt : (vSeed < 0.68 ? orbAzure : orbSky);

    float leafFade = mix(1.0, 1.0 - isLeaf * 0.92, vDisperse);
    vec3 finalRgb = mix(litRgb, orbColor, vDisperse);
    float finalAlpha = mix(texCol.a * 0.95, orb * 0.85, vDisperse) * vFog * leafFade;

    if (finalAlpha < 0.025) discard;
    gl_FragColor = vec4(finalRgb, finalAlpha);
  }
`;

// Combined Split + Velocity Vignette + Subtle Film Grain pass
const FINAL_POST_SHADER = {
  uniforms: {
    tDiffuse: { value: null },
    uSplit: { value: 0.7 },
    uVignetteShrink: { value: 0.0 },
    uTime: { value: 0.0 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uSplit;
    uniform float uVignetteShrink;
    uniform float uTime;
    varying vec2 vUv;

    float rand(vec2 co) {
      return fract(sin(dot(co, vec2(12.9898, 78.233))) * 43758.5453);
    }

    void main() {
      vec2 dir = vUv - 0.5;
      float len = length(dir);
      vec2 off = dir * (0.0024 * uSplit * len);

      float r = texture2D(tDiffuse, vUv + off).r;
      float g = texture2D(tDiffuse, vUv).g;
      float b = texture2D(tDiffuse, vUv - off).b;
      vec3 col = vec3(r, g, b);

      // Soft Kitwosd ice-sky (#EFF6FF -> #F8FAFC) edge vignette reacting to scroll velocity
      float vig = smoothstep(0.98 - uVignetteShrink * 0.4, 0.32, len);
      col = mix(vec3(0.935, 0.96, 0.995), col, mix(0.7, 1.0, vig));

      // Subtle paper-crisp 0.014 grain
      col += (rand(vUv * 900.0 + uTime * 37.0) - 0.5) * 0.014;

      gl_FragColor = vec4(col, 1.0);
    }
  `,
};

/** In-memory night-garden ambient synth (no network request) supporting mute + hover muffle. */
function createAmbientAudio() {
  let ctx = null;
  let master = null;
  let filter = null;
  let started = false;
  let muted = true;

  const ensureStart = () => {
    if (started) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    ctx = new AudioCtx();
    filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 880;

    master = ctx.createGain();
    master.gain.value = 0;

    filter.connect(master);
    master.connect(ctx.destination);

    // Warm night-garden triad oscillators (F3, C4, G4, A4)
    [174.61, 261.63, 392.0, 440.0].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.value = freq;
      g.gain.value = idx === 0 ? 0.09 : 0.035;
      osc.connect(g);
      g.connect(filter);
      osc.start();
    });

    started = true;
  };

  return {
    toggleMute() {
      muted = !muted;
      if (!muted) {
        ensureStart();
        ctx?.resume?.().catch(() => {});
      }
      if (master && ctx) {
        master.gain.setTargetAtTime(muted ? 0 : 0.28, ctx.currentTime, 0.25);
      }
      return !muted;
    },
    setMuffled(muffled) {
      if (!ctx || !filter || muted) return;
      filter.frequency.setTargetAtTime(muffled ? 240 : 880, ctx.currentTime, 0.2);
      master?.gain.setTargetAtTime(muffled ? 0.14 : 0.28, ctx.currentTime, 0.2);
    },
    destroy() {
      try {
        ctx?.close?.();
      } catch {
        // Ignore already-closed audio context
      }
    },
  };
}

/**
 * Mount the Lilac Arbor Hanging Wisteria Canopy (Three.js EffectComposer + 2D Petals + Web Audio).
 * Invokes `onReady` when textures & first frame decode, and `onIntroShown` when camera eases in.
 */
export function mountLilacArbor({
  threeContainer,
  petalsCanvas,
  reduced = false,
  onReady,
  onIntroShown,
}) {
  if (!threeContainer || !petalsCanvas) return null;

  let W = threeContainer.clientWidth || 640;
  let H = threeContainer.clientHeight || 540;
  let dpr = Math.min(2, window.devicePixelRatio || 1);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(dpr);
  renderer.setSize(W, H);
  renderer.setClearColor(0xf8fafc, 1);
  // Mirror Y so upright valley grows downward as a hanging canopy
  renderer.domElement.style.cssText = 'display:block;width:100%;height:100%;transform:scaleY(-1);';
  threeContainer.innerHTML = '';
  threeContainer.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const baseFov = 27 * 1.2;
  const camera = new THREE.PerspectiveCamera(baseFov, Math.max(0.5, W / Math.max(1, H)), 1, 77);

  // Breath container starts tilted on intro angle and eases cleanly in
  const breath = new THREE.Group();
  breath.rotation.x = reduced ? 0 : 0.24;
  breath.add(camera);
  scene.add(breath);

  const path = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(0, 0.2, 0),
      new THREE.Vector3(1.1, 0.4, -18),
      new THREE.Vector3(-0.8, 0.1, -36),
      new THREE.Vector3(0.7, 0.45, -54),
      new THREE.Vector3(0, 0.2, -72),
    ],
    true
  );

  const atlases = createCanopyAtlases();
  if (!atlases) {
    renderer.dispose();
    return null;
  }

  const terrain = buildTerrainMap(100, 129);
  const count = W >= 768 ? 2600 : 950;
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count);
  const pools = new Float32Array(count);
  const noises = new Float32Array(count);
  const disperse = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    const u = (i / count + hash01(i * 1.7) * 0.04) % 1;
    const splinePt = path.getPointAt(u);

    const archSide = hash01(i * 3.3);
    let ang;
    if (archSide < 0.44) {
      ang = (hash01(i * 5.9) - 0.5) * Math.PI * 0.72;
    } else if (archSide < 0.72) {
      ang = -Math.PI * (0.28 + hash01(i * 7.1) * 0.36);
    } else {
      ang = Math.PI * (0.28 + hash01(i * 8.3) * 0.36);
    }

    const radius = 3.1 + hash01(i * 9.7) * 5.4;
    const rx = Math.sin(ang) * radius * 1.18;
    const ry = -Math.cos(ang) * radius * 0.74 + (hash01(i * 11.1) - 0.35) * 1.75;
    const rz = (hash01(i * 13.3) - 0.5) * 2.4;

    positions[i * 3] = splinePt.x + rx;
    positions[i * 3 + 1] = splinePt.y + ry;
    positions[i * 3 + 2] = splinePt.z + rz;

    seeds[i] = hash01(i * 17.3);
    noises[i] = hash01(i * 23.7);

    // Sample RGB terrain zone map with offset (1, 0.33)
    const tx = Math.floor((((ang / Math.PI + 0.5) + 1) % 1) * terrain.w);
    const ty = Math.floor(((u + 0.33) % 1) * terrain.h);
    const tIdx = (ty * terrain.w + tx) * 3;
    const r = terrain.data[tIdx];
    const g = terrain.data[tIdx + 1];
    const b = terrain.data[tIdx + 2];

    if (r === 216 && g === 176 && b === 88) pools[i] = 0;
    else if (r === 210 && g === 190 && b === 201) pools[i] = 1;
    else if (r === 152 && g === 190 && b === 190) pools[i] = 2;
    else pools[i] = hash01(i * 29.1) < 0.8 ? 3 : 4; // leaf (mostly) or floor ceiling

    disperse[i * 3] = (hash01(i * 31.1) - 0.5) * 42;
    disperse[i * 3 + 1] = (hash01(i * 37.3) - 0.5) * 28;
    disperse[i * 3 + 2] = (hash01(i * 41.7) - 0.5) * 22;
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geom.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
  geom.setAttribute('aPool', new THREE.BufferAttribute(pools, 1));
  geom.setAttribute('aNoise', new THREE.BufferAttribute(noises, 1));
  geom.setAttribute('aDisperse', new THREE.BufferAttribute(disperse, 3));

  const uniforms = {
    uAtlasA: { value: atlases.texA },
    uAtlasB: { value: atlases.texB },
    uTime: { value: 0 },
    uDisperse: { value: 0 },
    uIntro: { value: reduced ? 1 : 0.05 },
    uMouse: { value: new THREE.Vector2(0.5, 0.5) },
    uRepulse: { value: 0.5 },
    uOffset: { value: 0.32 },
    uFlowerBaseScale: { value: W >= 768 ? 165 : 108 },
    uLeavesBaseScale: { value: W >= 768 ? 128 : 84 },
    uFlowerBloomDist: { value: 24 },
    uLeafGrowDist: { value: 55 },
    uPixelRatio: { value: dpr },
    uBright: { value: 0.5 },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: CANOPY_VS,
    fragmentShader: CANOPY_FS,
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
  });

  const points = new THREE.Points(geom, mat);
  scene.add(points);

  // Subtle floating glowing dust particles inside corridor (max alpha 0.05)
  const dustCount = 90;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    const pt = path.getPointAt(hash01(i * 5.3));
    dustPos[i * 3] = pt.x + (hash01(i * 7.1) - 0.5) * 8;
    dustPos[i * 3 + 1] = pt.y + (hash01(i * 11.3) - 0.5) * 5;
    dustPos[i * 3 + 2] = pt.z + (hash01(i * 13.7) - 0.5) * 3;
  }
  const dustGeom = new THREE.BufferGeometry();
  dustGeom.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  // Gentle sunlit cobalt dust + sky rays (non-overpowering on light background)
  const dustTex = createSoftCircleTexture('rgba(34,64,154,0.35)', 'rgba(14,165,233,0.06)');
  const dustMat = new THREE.PointsMaterial({
    size: 0.38,
    map: dustTex,
    transparent: true,
    opacity: 0.05,
    depthWrite: false,
    blending: THREE.NormalBlending,
  });
  const dustPoints = new THREE.Points(dustGeom, dustMat);
  scene.add(dustPoints);

  const rayTex = createSoftCircleTexture('rgba(186,230,253,0.35)', 'rgba(239,246,255,0)');
  const godRays = [-18, -38, -58].map((zOff, idx) => {
    const sm = new THREE.SpriteMaterial({
      map: rayTex,
      transparent: true,
      opacity: 0.22,
      blending: THREE.NormalBlending,
      depthWrite: false,
    });
    const sp = new THREE.Sprite(sm);
    sp.position.set(idx === 1 ? -1.5 : 1.5, -2.8, zOff);
    sp.scale.set(9, 14, 1);
    scene.add(sp);
    return sp;
  });

  // Post-processing composer (high threshold so #F8FAFC light background stays crisp & clear)
  const composer = new EffectComposer(renderer);
  composer.setPixelRatio(dpr);
  composer.setSize(W, H);
  const renderPass = new RenderPass(scene, camera);
  const bloomPass = new UnrealBloomPass(new THREE.Vector2(W, H), 0.14, 0.2, 0.98);
  const postPass = new ShaderPass(FINAL_POST_SHADER);
  composer.addPass(renderPass);
  composer.addPass(bloomPass);
  composer.addPass(postPass);

  // Falling 2D petals canvas setup (Kitwosd royal-cobalt, azure, sky-cyan, & ice-blue gradients)
  const pCtx = petalsCanvas.getContext('2d');
  const petalColors = [
    ['#1e3a8a', '#93c5fd'],
    ['#22409a', '#bae6fd'],
    ['#0284c7', '#e0f2fe'],
    ['#2563eb', '#afddff'],
    ['#0ea5e9', '#ffffff'],
  ];

  const makePetalSprite = (deep, light, blurPx) => {
    const s = 64;
    const pad = 20;
    const cv = document.createElement('canvas');
    cv.width = s + pad * 2;
    cv.height = s + pad * 2;
    const c = cv.getContext('2d');
    if (!c) return cv;
    c.translate(cv.width / 2, cv.height / 2);
    if (blurPx > 0) c.filter = `blur(${blurPx}px)`;

    const grad = c.createLinearGradient(0, -s * 0.46, 0, s * 0.46);
    grad.addColorStop(0, light);
    grad.addColorStop(1, deep);
    c.fillStyle = grad;

    c.beginPath();
    c.moveTo(0, s * 0.45);
    c.bezierCurveTo(s * 0.36, s * 0.14, s * 0.3, -s * 0.36, s * 0.04, -s * 0.44);
    c.lineTo(0, -s * 0.38);
    c.lineTo(-s * 0.04, -s * 0.44);
    c.bezierCurveTo(-s * 0.3, -s * 0.36, -s * 0.36, s * 0.14, 0, s * 0.45);
    c.closePath();
    c.fill();
    return cv;
  };

  const petalSheets = petalColors.map(([deep, light]) => ({
    b0: makePetalSprite(deep, light, 0),
    b15: makePetalSprite(deep, light, 1.5),
    b4: makePetalSprite(deep, light, 4),
    b8: makePetalSprite(deep, light, 8),
  }));

  const petalCount = Math.max(30, Math.min(80, Math.round((W * H) / 14000)));
  const petals = new Array(petalCount).fill(null).map((_, i) => {
    const z = hash01(i * 4.7);
    return {
      x: hash01(i * 7.3) * W,
      y: hash01(i * 11.9) * H,
      vx: 0,
      vy: 0,
      z,
      size: 9 + z * z * 44,
      speed: 18 + z * 46 + hash01(i * 5.3) * 10,
      swayAmp: 14 + hash01(i * 13.7) * 30,
      swayFreq: 0.5 + hash01(i * 17.1) * 0.9,
      spin: hash01(i * 19.3) * Math.PI * 2,
      spinV: (hash01(i * 23.1) - 0.5) * 1.6,
      flip: hash01(i * 29.7) * Math.PI * 2,
      flipV: 1.2 + hash01(i * 31.3) * 2.2,
      sheet: petalSheets[i % petalSheets.length],
    };
  });

  const audio = createAmbientAudio();

  // State
  let isReduced = reduced;
  let hoverTarget = 0;
  let hoverProg = 0;
  let scrollU = 0;
  let camProg = 0;
  let prevCamProg = 0;
  let autoFlag = 1;
  let mouseTargetX = 0.5;
  let mouseTargetY = 0.5;
  let mouseAnimX = 0.5;
  let mouseAnimY = 0.5;
  let introProg = reduced ? 1 : 0;
  let readyFired = false;
  let introFired = false;
  let petalAlpha = reduced ? 1 : 0;
  let gust = 0;
  let rafId = 0;
  let lastT = performance.now();

  const resize = () => {
    W = threeContainer.clientWidth || 640;
    H = threeContainer.clientHeight || 540;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    renderer.setPixelRatio(dpr);
    renderer.setSize(W, H);
    composer.setPixelRatio(dpr);
    composer.setSize(W, H);
    bloomPass.setSize(W, H);
    camera.aspect = Math.max(0.5, W / Math.max(1, H));
    camera.updateProjectionMatrix();

    uniforms.uPixelRatio.value = dpr;
    uniforms.uFlowerBaseScale.value = W >= 768 ? 165 : 108;
    uniforms.uLeavesBaseScale.value = W >= 768 ? 128 : 84;
    postPass.uniforms.uSplit.value = Math.max(
      0.4,
      Math.min(1.0, 1 - (1 - (window.innerWidth - 768) / 672) * 0.6)
    );

    petalsCanvas.width = Math.round(W * dpr);
    petalsCanvas.height = Math.round(H * dpr);
    pCtx?.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();

  const ro = new ResizeObserver(resize);
  ro.observe(threeContainer);

  const onPointerMove = (e) => {
    const rect = threeContainer.getBoundingClientRect();
    mouseTargetX = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
    mouseTargetY = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)));
  };

  const onWheel = (e) => {
    scrollU += e.deltaY;
  };

  const parentEl = threeContainer.parentElement;
  parentEl?.addEventListener('pointermove', onPointerMove, { passive: true });
  parentEl?.addEventListener('wheel', onWheel, { passive: true });

  const tick = (now) => {
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;

    if (!readyFired) {
      readyFired = true;
      onReady?.();
    }

    if (!isReduced) {
      uniforms.uTime.value += dt;
      postPass.uniforms.uTime.value = uniforms.uTime.value;

      // Intro ease
      if (introProg < 1) {
        introProg = Math.min(1, introProg + dt * 0.72);
        const eased = 1 - Math.pow(1 - introProg, 3);
        uniforms.uIntro.value = eased;
        breath.rotation.x = 0.24 * (1 - eased);
        if (introProg >= 0.48 && !introFired) {
          introFired = true;
          onIntroShown?.();
        }
      } else {
        breath.rotation.x = Math.sin(uniforms.uTime.value * 0.42) * 0.032;
        if (!introFired) {
          introFired = true;
          onIntroShown?.();
        }
      }

      // Dust alpha pulse
      dustMat.opacity = 0.025 + Math.abs(Math.sin(uniforms.uTime.value * 1.3)) * 0.025;

      // Hover dispersal (pause drift while hovered)
      const hRate = hoverTarget > hoverProg ? 2.5 : 3.0;
      hoverProg += (hoverTarget - hoverProg) * Math.min(1, dt * hRate);
      uniforms.uDisperse.value = hoverProg;

      autoFlag += ((hoverTarget ? 0 : 1) - autoFlag) * 0.25;
      const range = Math.min(15 * Math.max(W, H), 20000);
      scrollU += 5 * autoFlag * Math.min(dt / 0.01667, 10);

      const targetProg = scrollU / Math.max(1, range);
      camProg += (targetProg - camProg) * 0.15;
      const velocity = Math.abs(camProg - prevCamProg) / Math.max(0.001, dt);
      prevCamProg = camProg;
      postPass.uniforms.uVignetteShrink.value = Math.min(0.5, (velocity * 10) / 10);

      mouseAnimX += (mouseTargetX - mouseAnimX) * Math.min(1, dt * 6);
      mouseAnimY += (mouseTargetY - mouseAnimY) * Math.min(1, dt * 6);
      uniforms.uMouse.value.set(mouseAnimX, mouseAnimY);

      const tLoop = ((camProg % 1) + 1) % 1;
      const ahead = ((camProg + 0.03) % 1 + 1) % 1;
      camera.fov = baseFov * (1 + hoverProg * 1.2);
      camera.updateProjectionMatrix();
      breath.position.copy(path.getPointAt(tLoop));
      camera.lookAt(path.getPointAt(ahead));
    } else {
      if (!introFired) {
        introFired = true;
        onIntroShown?.();
      }
      breath.position.copy(path.getPointAt(0));
      camera.lookAt(path.getPointAt(0.03));
    }

    composer.render();

    // 2D Falling Petals layer
    if (pCtx) {
      pCtx.clearRect(0, 0, W, H);
      if (introFired) petalAlpha = Math.min(1, petalAlpha + dt * 1.2);
      gust += (hoverTarget - gust) * Math.min(1, dt * 2.5);

      for (let i = 0; i < petals.length; i++) {
        const pt = petals[i];
        if (!isReduced) {
          pt.y += pt.speed * (1 + gust * 0.6) * dt;
          pt.spin += pt.spinV * dt;
          pt.flip += pt.flipV * dt;

          if (gust > 0.02) {
            const dx = pt.x - W * 0.5;
            const dy = pt.y - H * 0.5;
            const dLen = Math.hypot(dx, dy) || 1;
            pt.vx += (dx / dLen) * 260 * (0.25 + pt.z) * gust * dt;
            pt.vy += (dy / dLen) * 160 * gust * dt;
          }
          pt.vx *= 0.94;
          pt.vy *= 0.94;
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;

          if (pt.y > H + 60 || pt.x < -80 || pt.x > W + 80) {
            pt.x = hash01(i * 7.3 + now * 0.001) * W;
            pt.y = -60 - hash01(i * 11.9) * 270;
            pt.vx = 0;
            pt.vy = 0;
          }
        }

        const parallaxX = -(mouseAnimX - 0.5) * 60 * (0.2 + pt.z);
        const parallaxY = -(mouseAnimY - 0.5) * 34 * (0.2 + pt.z);
        const swayX = Math.sin(uniforms.uTime.value * pt.swayFreq + i) * pt.swayAmp;

        const drawX = pt.x + swayX + parallaxX;
        const drawY = pt.y + parallaxY;
        const flipScale = 0.25 + 0.75 * Math.abs(Math.cos(pt.flip));
        const alpha = (0.6 + pt.z * 0.4) * (0.55 + 0.45 * Math.abs(Math.cos(pt.flip))) * petalAlpha;

        const sprite =
          pt.z > 0.88
            ? pt.sheet.b8
            : pt.z > 0.72
              ? pt.sheet.b4
              : pt.z < 0.12
                ? pt.sheet.b15
                : pt.sheet.b0;

        pCtx.save();
        pCtx.globalAlpha = alpha;
        pCtx.translate(drawX, drawY);
        pCtx.rotate(pt.spin);
        pCtx.scale(flipScale, 1);
        pCtx.drawImage(sprite, -pt.size / 2, -pt.size / 2, pt.size, pt.size);
        pCtx.restore();
      }
    }

    if (!isReduced) {
      rafId = requestAnimationFrame(tick);
    }
  };

  rafId = requestAnimationFrame(tick);

  return {
    setHover(hovered) {
      hoverTarget = hovered ? 1 : 0;
      audio.setMuffled(hovered);
    },
    toggleSound() {
      return audio.toggleMute();
    },
    setReduced(flag) {
      isReduced = flag;
      if (!flag && !rafId) {
        lastT = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    },
    destroy() {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      parentEl?.removeEventListener('pointermove', onPointerMove);
      parentEl?.removeEventListener('wheel', onWheel);
      audio.destroy();
      geom.dispose();
      mat.dispose();
      dustGeom.dispose();
      dustMat.dispose();
      dustTex.dispose();
      rayTex.dispose();
      godRays.forEach((sp) => sp.material.dispose());
      atlases.texA.dispose();
      atlases.texB.dispose();
      bloomPass.dispose();
      composer.dispose();
      renderer.dispose();
    },
  };
}
