// 3D WebGL2 origami blueprint-hull folding and contrail flight engine for Kitwosd.

function rotAbout(p, a, u, th) {
  const vx = p[0] - a[0];
  const vy = p[1] - a[1];
  const vz = p[2] - a[2];
  const c = Math.cos(th);
  const s = Math.sin(th);
  const cx = u[1] * vz - u[2] * vy;
  const cy = u[2] * vx - u[0] * vz;
  const cz = u[0] * vy - u[1] * vx;
  const d = (u[0] * vx + u[1] * vy + u[2] * vz) * (1 - c);
  return [
    a[0] + vx * c + cx * s + u[0] * d,
    a[1] + vy * c + cy * s + u[1] * d,
    a[2] + vz * c + cz * s + u[2] * d,
  ];
}

function m4() {
  const m = new Float32Array(16);
  m[0] = m[5] = m[10] = m[15] = 1;
  return m;
}

function mul(a, b) {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      let s = 0;
      for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
      o[c * 4 + r] = s;
    }
  }
  return o;
}

function tr(x, y, z) {
  const m = m4();
  m[12] = x;
  m[13] = y;
  m[14] = z;
  return m;
}

function rx(t) {
  const m = m4();
  const c = Math.cos(t);
  const s = Math.sin(t);
  m[5] = c;
  m[6] = s;
  m[9] = -s;
  m[10] = c;
  return m;
}

function ry(t) {
  const m = m4();
  const c = Math.cos(t);
  const s = Math.sin(t);
  m[0] = c;
  m[2] = -s;
  m[8] = s;
  m[10] = c;
  return m;
}

function rz(t) {
  const m = m4();
  const c = Math.cos(t);
  const s = Math.sin(t);
  m[0] = c;
  m[1] = s;
  m[4] = -s;
  m[5] = c;
  return m;
}

function sc(k) {
  const m = m4();
  m[0] = m[5] = m[10] = k;
  return m;
}

function persp(fov, asp, n, f) {
  const m = new Float32Array(16);
  const t = 1 / Math.tan(fov / 2);
  m[0] = t / asp;
  m[5] = t;
  m[10] = (f + n) / (n - f);
  m[11] = -1;
  m[14] = (2 * f * n) / (n - f);
  return m;
}

function xf(m, p) {
  const x = p[0];
  const y = p[1];
  const z = p[2];
  const w = m[3] * x + m[7] * y + m[11] * z + m[15];
  return [
    (m[0] * x + m[4] * y + m[8] * z + m[12]) / w,
    (m[1] * x + m[5] * y + m[9] * z + m[13]) / w,
    (m[2] * x + m[6] * y + m[10] * z + m[14]) / w,
  ];
}

function buildPlane(W, H) {
  const hw = W / 2;
  const hh = H / 2;
  const verts = [];
  let tris = [];
  const GX = 4;
  const GY = 5;

  for (let j = 0; j <= GY; j++) {
    for (let i = 0; i <= GX; i++) {
      const x = -hw + (W * i) / GX;
      const y = -hh + (H * j) / GY;
      verts.push({ u: i / GX, v: j / GY, st: [[x, y, 0]] });
    }
  }

  for (let j = 0; j < GY; j++) {
    for (let i = 0; i < GX; i++) {
      const a = j * (GX + 1) + i;
      const b = a + 1;
      const c = a + GX + 2;
      const d = a + GX + 1;
      tris.push([a, b, c], [a, c, d]);
    }
  }

  let edgeCache = {};

  const split = (ls, a, d) => {
    edgeCache = {};
    const sd = (i) => {
      const p = verts[i].st[ls];
      return d[0] * (p[1] - a[1]) - d[1] * (p[0] - a[0]);
    };
    const mid = (i, j) => {
      const key = i < j ? `${i}-${j}` : `${j}-${i}`;
      const hit = edgeCache[key];
      if (hit !== undefined) return hit;
      const si = sd(i);
      const sj = sd(j);
      const t = si / (si - sj);
      const A = verts[i];
      const B = verts[j];
      const st = A.st.map((p, k) => [
        p[0] + (B.st[k][0] - p[0]) * t,
        p[1] + (B.st[k][1] - p[1]) * t,
        p[2] + (B.st[k][2] - p[2]) * t,
      ]);
      verts.push({ u: A.u + (B.u - A.u) * t, v: A.v + (B.v - A.v) * t, st });
      edgeCache[key] = verts.length - 1;
      return verts.length - 1;
    };

    const out = [];
    const eps = 0.01;
    for (const t of tris) {
      const s = t.map(sd);
      if (s.every((x) => x >= -eps) || s.every((x) => x <= eps)) {
        out.push(t);
        continue;
      }
      const pos = [];
      const neg = [];
      for (let k = 0; k < 3; k++) {
        const i = t[k];
        const j = t[(k + 1) % 3];
        const si = s[k];
        const sj = s[(k + 1) % 3];
        if (si >= -eps) pos.push(i);
        if (si <= eps) neg.push(i);
        if ((si > eps && sj < -eps) || (si < -eps && sj > eps)) {
          const m = mid(i, j);
          pos.push(m);
          neg.push(m);
        }
      }
      for (const poly of [pos, neg]) {
        for (let k = 1; k < poly.length - 1; k++) out.push([poly[0], poly[k], poly[k + 1]]);
      }
    }
    tris = out;
  };

  const sideFn = (ls, a, d, probe) => {
    const sgn = Math.sign(d[0] * (probe[1] - a[1]) - d[1] * (probe[0] - a[0]));
    return {
      side: (p) => sgn * (d[0] * (p[1] - a[1]) - d[1] * (p[0] - a[0])) > 0.01,
      dist: (p) => Math.abs(d[0] * (p[1] - a[1]) - d[1] * (p[0] - a[0])),
      ls,
    };
  };

  const norm = (x, y) => {
    const l = Math.hypot(x, y);
    return [x / l, y / l];
  };

  const stages = [];
  const sideStage = [];

  const signFor = (a, u, probe, wantUp) => {
    const r = rotAbout(probe, a, u, Math.PI / 2);
    return (r[2] > probe[2]) === wantUp ? 1 : -1;
  };

  const addStage = (defs) => {
    const k = stages.length;
    for (const df of defs) split(df.ls, df.a, df.d);
    const rots = [];
    const lsList = [];
    for (const df of defs) {
      const sf = sideFn(df.ls, df.a, df.d, df.probe);
      const ax = df.axis ? df.axis(k) : { A: [df.a[0], df.a[1], 0], U: [df.d[0], df.d[1], 0] };
      const probe3 = [df.probe[0], df.probe[1], 0];
      const sgn = signFor(
        ax.A,
        ax.U,
        df.axis ? rotAbout(probe3, [0, 0, 0], [0, 1, 0], 0) : probe3,
        df.up
      );
      rots.push({
        side: sf.side,
        dist: sf.dist,
        axisA: ax.A,
        axisU: ax.U,
        th: df.th * sgn,
        lift: df.lift,
      });
      lsList.push(df.ls);
    }
    stages.push({ rots });
    sideStage.push(lsList);

    for (const vt of verts) {
      const prev = vt.st[k];
      let next = prev;
      for (let r = 0; r < rots.length; r++) {
        const R = rots[r];
        const sp = vt.st[lsList[r]];
        if (R.side(sp)) {
          next = rotAbout(prev, R.axisA, R.axisU, R.th);
          if (R.lift) {
            next = [next[0], next[1], next[2] + R.lift * Math.min(1, R.dist(sp) / 18)];
          }
          break;
        }
      }
      vt.st[k + 1] = next;
    }
  };

  // Stage 1: top corners fold to center spine
  const L1 = norm(-hw, -hw);
  const R1 = norm(hw, -hw);
  addStage([
    { ls: 0, a: [0, hh], d: L1, probe: [-hw, hh], th: Math.PI, lift: 1.4, up: true },
    { ls: 0, a: [0, hh], d: R1, probe: [hw, hh], th: Math.PI, lift: 1.4, up: true },
  ]);

  // Stage 2: outer edges fold inward along delta chord
  const b = Math.tan(Math.PI / 8);
  addStage([
    { ls: 1, a: [0, hh], d: norm(-b, -1), probe: [-hw, -hh * 0.2], th: Math.PI, lift: 3.2, up: true },
    { ls: 1, a: [0, hh], d: norm(b, -1), probe: [hw, -hh * 0.2], th: Math.PI, lift: 3.2, up: true },
  ]);

  // Stage 3: fold hull in half along central keel
  const keel = (80 * Math.PI) / 180;
  addStage([
    { ls: 2, a: [0, 0], d: [0, 1], probe: [-hw, 0], th: keel, lift: 0, up: true },
    { ls: 2, a: [0, 0], d: [0, -1], probe: [hw, 0], th: keel, lift: 0, up: true },
  ]);

  // Stage 4: deploy wings horizontally
  const dk = Math.max(14, W * 0.1);
  const s3 = stages[2];
  const hingeL = rotAbout([-dk, 0, 0], s3.rots[0].axisA, s3.rots[0].axisU, s3.rots[0].th);
  const hingeR = rotAbout([dk, 0, 0], s3.rots[1].axisA, s3.rots[1].axisU, s3.rots[1].th);
  const wingTh = keel;
  addStage([
    { ls: 2, a: [-dk, 0], d: [0, 1], probe: [-hw, 0], th: wingTh, lift: 0, axis: () => ({ A: hingeL, U: [0, 1, 0] }), up: false },
    { ls: 2, a: [dk, 0], d: [0, -1], probe: [hw, 0], th: wingTh, lift: 0, axis: () => ({ A: hingeR, U: [0, 1, 0] }), up: false },
  ]);

  for (let r = 0; r < 2; r++) {
    const R = stages[3].rots[r];
    const tip = rotAbout(r === 0 ? [-hw, 0, 0] : [hw, 0, 0], s3.rots[r].axisA, s3.rots[r].axisU, s3.rots[r].th);
    const a1 = rotAbout(tip, R.axisA, R.axisU, R.th);
    const a2 = rotAbout(tip, R.axisA, R.axisU, -R.th);
    if (Math.abs(a2[2] - R.axisA[2]) < Math.abs(a1[2] - R.axisA[2])) {
      R.th = -R.th;
    }
  }

  for (const vt of verts) {
    const prev = vt.st[3];
    let next = prev;
    for (let r = 0; r < 2; r++) {
      const R = stages[3].rots[r];
      if (R.side(vt.st[2])) {
        next = rotAbout(prev, R.axisA, R.axisU, R.th);
        break;
      }
    }
    vt.st[4] = next;
  }

  const idx = new Uint16Array(tris.flat());
  const uv = new Float32Array(verts.length * 2);
  verts.forEach((v, i) => {
    uv[i * 2] = v.u;
    uv[i * 2 + 1] = v.v;
  });

  const pose = (s, t, out) => {
    for (let i = 0; i < verts.length; i++) {
      const vt = verts[i];
      let p = vt.st[s];
      if (s < 4 && t > 0) {
        const st = stages[s];
        const ls = sideStage[s];
        for (let r = 0; r < st.rots.length; r++) {
          const R = st.rots[r];
          const sp = vt.st[ls[r]];
          if (R.side(sp)) {
            p = rotAbout(p, R.axisA, R.axisU, R.th * t);
            if (R.lift) p = [p[0], p[1], p[2] + R.lift * t * Math.min(1, R.dist(sp) / 18)];
            break;
          }
        }
      }
      out[i * 3] = p[0];
      out[i * 3 + 1] = p[1];
      out[i * 3 + 2] = p[2];
    }
    return out;
  };

  return { count: verts.length, idx, uv, pose };
}

function wrapLines(c, text, maxW) {
  const out = [];
  for (const para of String(text || '').split('\n')) {
    let line = '';
    for (const w of para.split(/\s+/)) {
      const test = line ? `${line} ${w}` : w;
      if (c.measureText(test).width > maxW && line) {
        out.push(line);
        line = w;
      } else {
        line = test;
      }
    }
    out.push(line);
  }
  return out;
}

function drawRoundedRect(c, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + rad, y);
  c.lineTo(x + w - rad, y);
  c.quadraticCurveTo(x + w, y, x + w, y + rad);
  c.lineTo(x + w, y + h - rad);
  c.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  c.lineTo(x + rad, y + h);
  c.quadraticCurveTo(x, y + h, x, y + h - rad);
  c.lineTo(x, y + rad);
  c.quadraticCurveTo(x, y, x + rad, y);
  c.closePath();
}

/** Render a clean front texture matching the actual Kitwosd Contact Form UI theme. */
export function drawBlueprintTexture(cv, W, H, dpr, data, to = 'Kitwosd', accent = '#22409A') {
  cv.width = Math.round(W * dpr);
  cv.height = Math.round(H * dpr);
  const c = cv.getContext('2d');
  if (!c) return;

  c.setTransform(dpr, 0, 0, dpr, 0, 0);

  // Clean white card background matching ContactForm
  c.fillStyle = '#FFFFFF';
  c.fillRect(0, 0, W, H);
  c.strokeStyle = '#E2E8F0';
  c.lineWidth = 1.5;
  c.strokeRect(1, 1, W - 2, H - 2);

  const pad = Math.max(18, W * 0.065);
  const innerW = W - pad * 2;

  // Brand pill + heading matching ContactForm header
  c.fillStyle = accent;
  c.beginPath();
  c.arc(pad + 10, pad + 10, 10, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#FFFFFF';
  c.font = '700 8px ui-monospace, SFMono-Regular, monospace';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('kw', pad + 10, pad + 10.5);

  c.textAlign = 'left';
  c.textBaseline = 'alphabetic';
  c.fillStyle = accent;
  c.font = `700 ${Math.max(10, W * 0.024)}px "Plus Jakarta Sans", Inter, sans-serif`;
  c.fillText(to.toUpperCase(), pad + 26, pad + 14);

  c.fillStyle = '#0F172A';
  c.font = `700 ${Math.max(20, W * 0.056)}px "Plus Jakarta Sans", Inter, sans-serif`;
  c.fillText('Contact us', pad, pad + 44);

  c.fillStyle = '#64748B';
  c.font = `400 ${Math.max(11, W * 0.026)}px Inter, ui-sans-serif, sans-serif`;
  c.fillText(`Message for ${to} · ${data.service || 'General'}`, pad, pad + 64);

  // Two compact Contact Form-style field rows
  const gap = 10;
  const colW = (innerW - gap) / 2;
  const boxH = 38;
  const yRow1 = pad + 82;
  const yRow2 = yRow1 + boxH + 14;

  const drawFieldBox = (x, y, w, h, label, value) => {
    c.fillStyle = '#334155';
    c.font = '600 9.5px "Plus Jakarta Sans", Inter, sans-serif';
    c.fillText(label, x, y - 5);

    c.fillStyle = '#FFFFFF';
    c.strokeStyle = '#CBD5E1';
    c.lineWidth = 1;
    drawRoundedRect(c, x, y, w, h, 8);
    c.fill();
    c.stroke();

    c.fillStyle = '#0F172A';
    c.font = '500 11.5px Inter, ui-sans-serif, sans-serif';
    const clipped = String(value || '').slice(0, 26);
    c.fillText(clipped, x + 10, y + 23);
  };

  drawFieldBox(pad, yRow1 + 10, colW, boxH, 'YOUR NAME', data.name);
  drawFieldBox(pad + colW + gap, yRow1 + 10, colW, boxH, 'YOUR EMAIL', data.email);
  drawFieldBox(pad, yRow2 + 18, colW, boxH, 'CONTACT NUMBER', data.phone);
  drawFieldBox(pad + colW + gap, yRow2 + 18, colW, boxH, 'SELECT SERVICE', data.service);

  // Clean Message card matching ContactForm textarea
  const yMsg = yRow2 + boxH + 38;
  const msgH = Math.max(66, H - yMsg - pad - 60);
  c.fillStyle = '#334155';
  c.font = '600 9.5px "Plus Jakarta Sans", Inter, sans-serif';
  c.fillText('MESSAGE', pad, yMsg - 5);

  c.fillStyle = '#FFFFFF';
  c.strokeStyle = '#CBD5E1';
  drawRoundedRect(c, pad, yMsg, innerW, msgH, 8);
  c.fill();
  c.stroke();

  c.fillStyle = '#0F172A';
  c.font = '400 12px Inter, ui-sans-serif, sans-serif';
  const lines = wrapLines(c, data.message || '', innerW - 22);
  lines.slice(0, 3).forEach((line, idx) => {
    c.fillText(line, pad + 11, yMsg + 21 + idx * 18);
  });

  // Royal blue bottom CTA matching "Send message" button
  const btnY = H - pad - 38;
  c.fillStyle = accent;
  drawRoundedRect(c, pad, btnY, innerW, 38, 10);
  c.fill();

  c.fillStyle = '#FFFFFF';
  c.font = '700 12.5px "Plus Jakarta Sans", Inter, sans-serif';
  c.textAlign = 'center';
  c.fillText('Send message', W / 2, btnY + 23);
}

/** Draw clean light-blue Kitwosd tint for the back faces revealed during folding. */
export function drawBackFoilTexture(cv, W, H, dpr) {
  cv.width = Math.round(W * dpr);
  cv.height = Math.round(H * dpr);
  const c = cv.getContext('2d');
  if (!c) return;

  c.setTransform(dpr, 0, 0, dpr, 0, 0);

  const grad = c.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, '#F8FAFC');
  grad.addColorStop(0.55, '#EFF6FF');
  grad.addColorStop(1, '#DBEAFE');
  c.fillStyle = grad;
  c.fillRect(0, 0, W, H);

  c.strokeStyle = 'rgba(34, 64, 154, 0.14)';
  c.lineWidth = 1.2;
  c.strokeRect(8, 8, W - 16, H - 16);
}

const VS = `#version 300 es
in vec3 p; in vec2 uv; uniform mat4 mv; uniform mat4 pr; out vec2 vUv; out vec3 vP;
void main(){ vUv = uv; vec4 w = mv * vec4(p,1.); vP = w.xyz; gl_Position = pr * w; }`;

const FS = `#version 300 es
precision highp float; in vec2 vUv; in vec3 vP; uniform sampler2D tx; uniform sampler2D txBack; uniform float fade; out vec4 o;
void main(){
  vec3 n = normalize(cross(dFdx(vP), dFdy(vP)));
  vec3 L = normalize(vec3(-.55,.35,.76));
  float d = abs(dot(n, L));
  float sh = .68 + .38 * d + .10 * pow(d, 24.);
  vec3 c = gl_FrontFacing ? texture(tx, vUv).rgb : texture(txBack, vUv).rgb;
  o = vec4(c * sh, fade);
}`;

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clamp01 = (t) => Math.max(0, Math.min(1, t));

/** Launch the WebGL2 3D blueprint-glider fold & telemetry contrail flight over the viewport. */
export function flyPaperPlane(rect, frontTex, backTex, onDone) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const dpr = Math.min(2, window.devicePixelRatio || 1);

  const wrapEl = document.createElement('div');
  wrapEl.style.cssText = 'position:fixed;inset:0;z-index:2147483000;pointer-events:none';

  const cv = document.createElement('canvas');
  cv.width = Math.round(vw * dpr);
  cv.height = Math.round(vh * dpr);
  cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';

  const trail = document.createElement('canvas');
  trail.width = cv.width;
  trail.height = cv.height;
  trail.style.cssText = cv.style.cssText;

  wrapEl.appendChild(trail);
  wrapEl.appendChild(cv);
  document.body.appendChild(wrapEl);

  const gl = cv.getContext('webgl2', { antialias: true, premultipliedAlpha: false, alpha: true });
  if (!gl) {
    wrapEl.remove();
    onDone();
    return () => {};
  }

  const compile = (type, src) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    return shader;
  };

  const pg = gl.createProgram();
  gl.attachShader(pg, compile(gl.VERTEX_SHADER, VS));
  gl.attachShader(pg, compile(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(pg);
  if (!gl.getProgramParameter(pg, gl.LINK_STATUS)) {
    wrapEl.remove();
    onDone();
    return () => {};
  }
  gl.useProgram(pg);

  const W = Math.min(rect.width, rect.height * 1.12);
  const H = rect.height;
  const P = buildPlane(W, H);
  const pos = new Float32Array(P.count * 3);

  const pb = gl.createBuffer();
  const ub = gl.createBuffer();
  const ib = gl.createBuffer();

  gl.bindBuffer(gl.ARRAY_BUFFER, ub);
  gl.bufferData(gl.ARRAY_BUFFER, P.uv, gl.STATIC_DRAW);
  const aUv = gl.getAttribLocation(pg, 'uv');
  gl.enableVertexAttribArray(aUv);
  gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, 0, 0);

  gl.bindBuffer(gl.ARRAY_BUFFER, pb);
  gl.bufferData(gl.ARRAY_BUFFER, pos, gl.DYNAMIC_DRAW);
  const aP = gl.getAttribLocation(pg, 'p');
  gl.enableVertexAttribArray(aP);
  gl.vertexAttribPointer(aP, 3, gl.FLOAT, false, 0, 0);

  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, P.idx, gl.STATIC_DRAW);

  const uploadTex = (unit, sourceCanvas, uniformName) => {
    const texObj = gl.createTexture();
    gl.activeTexture(unit);
    gl.bindTexture(gl.TEXTURE_2D, texObj);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sourceCanvas);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.uniform1i(gl.getUniformLocation(pg, uniformName), unit === gl.TEXTURE0 ? 0 : 1);
  };

  uploadTex(gl.TEXTURE0, frontTex, 'tx');
  uploadTex(gl.TEXTURE1, backTex, 'txBack');

  const fov = (30 * Math.PI) / 180;
  const D = vh / 2 / Math.tan(fov / 2);
  const pr = persp(fov, vw / vh, 20, D * 6);
  const view = tr(0, 0, -D);

  const uMv = gl.getUniformLocation(pg, 'mv');
  const uPr = gl.getUniformLocation(pg, 'pr');
  const uFade = gl.getUniformLocation(pg, 'fade');
  gl.uniformMatrix4fv(uPr, false, pr);
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  gl.viewport(0, 0, cv.width, cv.height);

  const cx0 = rect.left + rect.width / 2 - vw / 2;
  const cy0 = vh / 2 - (rect.top + rect.height / 2);
  const tc = trail.getContext('2d');
  const pts = [];

  const T = {
    f1: [0.02, 0.34],
    f2: [0.36, 0.66],
    f3: [0.68, 0.96],
    f4: [0.98, 1.22],
    tilt: [0.58, 1.18],
    launch: [1.26, 1.92],
  };
  const span = (r, s) => clamp01((s - r[0]) / (r[1] - r[0]));
  const t0 = performance.now();
  let raf = 0;
  let done = false;

  const frame = (now) => {
    const s = (now - t0) / 1000;
    let stage;
    let prog;
    if (s >= T.f4[0]) {
      stage = 3;
      prog = ease(span(T.f4, s));
    } else if (s >= T.f3[0]) {
      stage = 2;
      prog = ease(span(T.f3, s));
    } else if (s >= T.f2[0]) {
      stage = 1;
      prog = ease(span(T.f2, s));
    } else {
      stage = 0;
      prog = ease(span(T.f1, s));
    }

    if (prog >= 1 && stage < 3) {
      stage++;
      prog = 0;
    }
    if (stage === 3 && prog >= 1) {
      stage = 4;
      prog = 0;
    }

    P.pose(stage, prog, pos);
    gl.bindBuffer(gl.ARRAY_BUFFER, pb);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, pos);

    const tl = ease(span(T.tilt, s));
    const ln = span(T.launch, s);
    const pitch = ((-58 * Math.PI) / 180) * tl;
    const yaw = ((-38 * Math.PI) / 180) * tl;
    const roll = Math.sin(s * 7) * 0.16 * ln * (1 - ln) * 4 - ((6 * Math.PI) / 180) * tl;
    const k = 1 - 0.12 * tl;
    const lift = -H * 0.22 * tl;
    const dist =
      ln < 0.14
        ? -50 * Math.sin((ln / 0.14) * Math.PI * 0.5)
        : -50 + Math.pow((ln - 0.14) / 0.86, 2.2) * Math.max(vw, vh) * 2.4;

    const rot = mul(rz(yaw), mul(rx(pitch), ry(roll)));
    const dir = xf(rot, [0, 1, 0]);
    const base = tr(cx0 + dir[0] * dist, cy0 + dir[1] * dist, dir[2] * dist);
    const model = mul(base, mul(rot, mul(sc(k), tr(0, lift / k, 0))));
    const mv = mul(view, model);

    gl.uniformMatrix4fv(uMv, false, mv);
    gl.uniform1f(uFade, 1 - clamp01((ln - 0.85) / 0.15));
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.drawElements(gl.TRIANGLES, P.idx.length, gl.UNSIGNED_SHORT, 0);

    if (tc) {
      if (ln > 0.12) {
        const tail = xf(mul(pr, mv), [0, -H * 0.35, 0]);
        pts.push([(tail[0] * 0.5 + 0.5) * trail.width, (0.5 - tail[1] * 0.5) * trail.height]);
      }

      tc.clearRect(0, 0, trail.width, trail.height);

      // Soft ambient shadow beneath the lifting hull
      const c = xf(mul(pr, mv), [0, H * 0.05, 0]);
      const px = (c[0] * 0.5 + 0.5) * trail.width;
      const py = (0.5 - c[1] * 0.5) * trail.height;
      const up = tl * 0.6 + ln * 2;
      const r = (W * 0.34 * (1 - 0.35 * tl) + up * 40) * dpr;
      const a = 0.24 * (1 - clamp01(ln * 1.6)) * clamp01(s / 0.3);
      if (a > 0.003) {
        const ox = (18 + up * 60) * dpr;
        const oy = (26 + up * 80) * dpr;
        const g = tc.createRadialGradient(px + ox, py + oy, 0, px + ox, py + oy, r);
        g.addColorStop(0, `rgba(15, 23, 42, ${a.toFixed(3)})`);
        g.addColorStop(1, 'rgba(15, 23, 42, 0)');
        tc.fillStyle = g;
        tc.beginPath();
        tc.ellipse(px + ox, py + oy, r, r * 0.62, -0.5, 0, Math.PI * 2);
        tc.fill();
      }

      // Dual-layer luminous sky-cyan + royal-cobalt telemetry contrail
      if (pts.length > 1) {
        const fadeTrail = 1 - clamp01((s - T.launch[1] + 0.05) / 0.45);
        tc.lineCap = 'round';

        tc.lineWidth = 5.5 * dpr;
        tc.setLineDash([]);
        tc.strokeStyle = `rgba(14, 165, 233, ${(0.22 * fadeTrail).toFixed(3)})`;
        tc.beginPath();
        tc.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < pts.length; i++) tc.lineTo(pts[i][0], pts[i][1]);
        tc.stroke();

        tc.lineWidth = 2.2 * dpr;
        tc.setLineDash([4 * dpr, 8 * dpr]);
        tc.strokeStyle = `rgba(37, 99, 235, ${(0.78 * fadeTrail).toFixed(3)})`;
        tc.beginPath();
        tc.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < pts.length; i++) tc.lineTo(pts[i][0], pts[i][1]);
        tc.stroke();
      }
    }

    if (s > T.launch[0] + 0.46 && !done) {
      done = true;
      onDone();
    }
    if (s < T.launch[1] + 0.48) {
      raf = requestAnimationFrame(frame);
    } else {
      wrapEl.remove();
    }
  };

  raf = requestAnimationFrame(frame);

  return () => {
    cancelAnimationFrame(raf);
    wrapEl.remove();
  };
}
