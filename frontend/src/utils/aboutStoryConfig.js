import { MEDIA, TEAM_MEMBERS } from '../data/kitwosd.js';

/** 12 authentic Kitwosd people, studio, and Edu-kit training cards for the About Us story */
export const STORY_CARDS = [
  {
    src: '/ribbon/kitwosd-studio.jpg',
    fallback: MEDIA.studioWide,
    label: 'Lalitpur Studio',
  },
  {
    src: TEAM_MEMBERS[0]?.image ?? MEDIA.tableCollab,
    fallback: MEDIA.tableCollab,
    label: 'Aashish Kumar Jha · Executive Director',
  },
  {
    src: '/ribbon/kitwosd-edukit.jpg',
    fallback: MEDIA.cohortLab,
    label: 'Edu-kit Mentorship',
  },
  {
    src: TEAM_MEMBERS[1]?.image ?? MEDIA.cohortLab,
    fallback: MEDIA.cohortLab,
    label: 'Nita Jha · Managing Director',
  },
  {
    src: '/ribbon/kitwosd-web.jpg',
    fallback: MEDIA.dualLaptops,
    label: 'Engineering Center',
  },
  {
    src: TEAM_MEMBERS[2]?.image ?? MEDIA.tableCollab,
    fallback: MEDIA.tableCollab,
    label: 'Bibek Dhimal · Project Manager',
  },
  {
    src: MEDIA.tableCollab,
    fallback: '/ribbon/kitwosd-studio.jpg',
    label: 'Client Collaboration',
  },
  {
    src: TEAM_MEMBERS[3]?.image ?? MEDIA.dualLaptops,
    fallback: MEDIA.dualLaptops,
    label: 'Sachin Maharjan · Backend Lead',
  },
  {
    src: MEDIA.cohortLab,
    fallback: '/ribbon/kitwosd-edukit.jpg',
    label: 'Hands-On Cohorts',
  },
  {
    src: TEAM_MEMBERS[4]?.image ?? MEDIA.studioWide,
    fallback: MEDIA.studioWide,
    label: 'Biplav Sitaula · Full-Stack Dev',
  },
  {
    src: '/ribbon/kitwosd-mobile.jpg',
    fallback: MEDIA.dualLaptops,
    label: 'Product Delivery',
  },
  {
    src: TEAM_MEMBERS[5]?.image ?? MEDIA.tableCollab,
    fallback: MEDIA.tableCollab,
    label: 'Dev Subedi · Mobile Lead',
  },
];

/** 9x9 crisp pixel icons for the hero icon-to-letter morph (k=#0F172A, b=#38BDF8, w=#FFFFFF, p=#22409A) */
export const PIXEL_ICONS = [
  // 0: Paper Plane
  [
    '........k',
    '......kkb',
    '....kkwkb',
    '..kkwwkb.',
    'kkwwwkpp.',
    '..kkkpp..',
    '....kb...',
    '....k....',
    '.........',
  ],
  // 1: Code Tag </>
  [
    '.........',
    '..k...k..',
    '.kb..kpk.',
    'kb..kpb.k',
    'kb.kpb.kb',
    '.k.kb..k.',
    '..k...k..',
    '.........',
    '.........',
  ],
  // 2: Laptop / Terminal
  [
    '.kkkkkkk.',
    '.kbbbbbk.',
    '.kbwwbwk.',
    '.kbbppbk.',
    '.kbbbbbk.',
    'kkkkkkkkk',
    'kpppppppk',
    'kkkkkkkkk',
    '.........',
  ],
  // 3: Mobile Device
  [
    '..kkkkk..',
    '.kbbbbbk.',
    '.kbwwwbk.',
    '.kbpppbk.',
    '.kbbbbbk.',
    '.kbbwbpk.',
    '.kpppppk.',
    '..kkkkk..',
    '.........',
  ],
  // 4: Network Globe
  [
    '..kkkkk..',
    '.kbwbwbk.',
    'kbppwppbk',
    'kwbbwbbwk',
    'kbppwppbk',
    '.kbwbwbk.',
    '..kkkkk..',
    '.........',
    '.........',
  ],
  // 5: Stack Cube
  [
    '....k....',
    '..kkwkk..',
    'kkbbwbbkk',
    'kppbwbbpk',
    'kpppppppk',
    'kppbwbbpk',
    '.kkbbbkk.',
    '...kkk...',
    '.........',
  ],
  // 6: Idea Spark
  [
    '....b....',
    '.b..k..b.',
    '..kkwkk..',
    '.kbbwbbk.',
    'bwppwppwb',
    '.kppwppk.',
    '..kpppk..',
    '...kkk...',
    '....k....',
  ],
];

export const PIXEL_COLORS = {
  k: '#0F172A',
  b: '#38BDF8',
  w: '#FFFFFF',
  p: '#22409A',
};

/** Catmull-Rom flight path from bottom-left into icon slot #0 */
export const PLANE_WAYPOINTS = [
  [0.33, -3, 73],
  [0.45, 4, 71],
  [0.60, 13, 65],
  [0.70, 22, 55],
  [0.80, 31, 44],
  [0.87, 32.5, 47.5],
  [0.93, 26, 48],
  [1.00, 21.5, 45],
  [1.07, 22.5, 51.5],
  [1.15, 27, 52],
];

export const HERO_TITLE = 'Inside Kitwosd';

export const VALUES_LIST = [
  ['Innovation', 'Explore thoughtful ideas and useful technology.'],
  ['Integrity', 'Build trust through honest, clear communication.'],
  ['Collaboration', 'Work closely with clients, learners, and teams.'],
  ['Quality', 'Care about the details from planning to delivery.'],
  ['Continuous learning', 'Keep growing skills as technology evolves.'],
];

export const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothWindow = (v, a, b) => clamp((v - a) / (b - a), 0, 1);

export const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
export const easeInOutCubic = (t) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

export const easeOutBack = (t, overshoot = 1.15) => {
  const s = overshoot * 1.45;
  const u = t - 1;
  return 1 + (s + 1) * u * u * u + s * u * u;
};

/** Evaluate cubic-bezier(0.25, 0.75, 0.2, 1) cleanly */
export const easeGlide = (t) => {
  const u = 1 - t;
  return 3 * u * u * t * 0.75 + 3 * u * t * t * 1.0 + t * t * t;
};

export function sampleCatmullRom(waypoints, tSec, endX, endY) {
  const pts = [...waypoints, [1.27, endX, endY]];
  if (tSec <= pts[0][0]) {
    return { x: pts[0][1], y: pts[0][2], deg: -22 };
  }
  const last = pts[pts.length - 1];
  if (tSec >= last[0]) {
    return { x: last[1], y: last[2], deg: 0 };
  }

  let idx = 0;
  while (idx < pts.length - 2 && tSec > pts[idx + 1][0]) idx++;

  const p0 = pts[Math.max(0, idx - 1)];
  const p1 = pts[idx];
  const p2 = pts[idx + 1];
  const p3 = pts[Math.min(pts.length - 1, idx + 2)];
  const u = clamp((tSec - p1[0]) / (p2[0] - p1[0] || 0.01), 0, 1);
  const u2 = u * u;
  const u3 = u2 * u;

  const evalCoord = (k) =>
    0.5 *
    (2 * p1[k] +
      (-p0[k] + p2[k]) * u +
      (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u2 +
      (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * u3);

  const evalDeriv = (k) =>
    0.5 *
    ((-p0[k] + p2[k]) +
      2 * (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u +
      3 * (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * u2);

  const x = evalCoord(1);
  const y = evalCoord(2);
  const dx = evalDeriv(1);
  const dy = evalDeriv(2);
  const deg = (Math.atan2(dy, dx) * 180) / Math.PI + 18;
  return { x, y, deg };
}

/** Compute responsive layout scales mirroring the Tidewell viewport scale table */
export function computeAboutMetrics(W, H, headerH) {
  const mobile = W < 820 && W < H * 1.1;
  const usableH = Math.max(420, H - headerH);
  const u = Math.min(W / 1440, usableH / 800);
  const n = mobile
    ? Math.min(1, W / 560)
    : Math.min(1.25, Math.max(0.62, W / 1440));
  const hfs = mobile
    ? Math.min(W * 0.105, usableH * 0.085)
    : Math.min(W * 0.068, usableH * 0.13);
  const ic = hfs * 0.6;
  const pfs = mobile
    ? Math.min(W * 0.082, 38)
    : Math.min(W * 0.0335, usableH * 0.062);
  const sfs = mobile
    ? Math.min(W * 0.085, 42)
    : Math.min(W * 0.041, usableH * 0.078);
  const mfs = mobile
    ? Math.min(W * 0.105, usableH * 0.072)
    : Math.min(W * 0.048, usableH * 0.095);
  const camw = mobile
    ? Math.min(W * 0.54, usableH * 0.34)
    : Math.min(W * 0.19, usableH * 0.36);
  const cw = mobile
    ? Math.min(W * 0.28, usableH * 0.19)
    : Math.min(W / 1440, usableH / 780) * 204;

  return {
    W,
    H,
    usableH,
    headerH,
    mobile,
    u,
    n,
    hfs,
    ic,
    pfs,
    sfs,
    mfs,
    camw,
    cw,
  };
}

/** Chord-matched angular spacing so neighbor cards keep a clean ~5% gap */
export const angularStep = (cw, R) =>
  2 * Math.asin(Math.min(0.95, (1.05 * cw) / (2 * R)));

const SCATTER_DESKTOP = [
  [0.08, 0.48, -20],
  [0.2, 0.85, -12],
  [0.8, 0.83, 14],
  [0.37, 1.03, -8],
  [0.92, 0.44, 16],
  [0.63, 1.03, 9],
];

const SCATTER_MOBILE = [
  [0.08, 0.62, -20],
  [0.45, 0.68, 12],
  [0.92, 0.62, 16],
  [0.22, 0.92, -14],
  [0.72, 0.94, 9],
  [0.5, 1.32, 0],
];

export function getCardPose(i, p, m) {
  const { W, usableH: H, mobile, cw } = m;
  const fanR = mobile ? W * 1.35 : (1250 * W) / 1440;
  const fanStep = angularStep(cw, fanR);
  const fanCx = mobile ? W * 0.5 : W * 0.55;
  const fanCy = H * 0.88 + fanR;

  let fanPose;
  if (i < 6) {
    const thetaRad = (i - 2.5) * fanStep;
    const fx = fanCx + fanR * Math.sin(thetaRad) - (mobile ? 0 : W * 0.02);
    const fy = fanCy - fanR * Math.cos(thetaRad) + (mobile ? cw * 0.2 : 0);
    fanPose = [fx, fy, (thetaRad * 180) / Math.PI, 1, 1];
  } else {
    fanPose = [W * 0.5, H * 1.42, 0, 0.92, 0];
  }

  let scatterPose;
  if (i < 6) {
    const pts = mobile ? SCATTER_MOBILE : SCATTER_DESKTOP;
    const [sxF, syF, rot] = pts[i];
    const liftedY = H < 500 && syF < 0.1 ? syF + 0.08 : syF;
    scatterPose = [W * sxF, H * liftedY, rot, 0.96, 1];
  } else {
    scatterPose = [W * 0.5, H * 1.4, 0, 0.9, 0];
  }

  const pileX = W * 0.5 + ((i % 3) - 1) * cw * 0.08;
  const pileY = H * 0.64 + (((i * 7) % 5) - 2) * cw * 0.04;
  const pileRot = (i % 2 === 0 ? 1 : -1) * (4 + i * 1.3);
  const pilePose = [pileX, pileY, pileRot, 0.94, 1];

  const wheelProgress = easeInOutCubic(smoothWindow(p, 0.41, 0.57));
  const rot = -3 * wheelProgress;
  const slot = (((i + rot) % 12) + 12) % 12 - 5.5;
  const wheelR = mobile ? W * 1.2 : (900 * W) / 1440;
  const wheelStepDeg = (angularStep(cw, wheelR) * 180) / Math.PI;
  const angleDeg = slot * wheelStepDeg;
  const angleRad = (angleDeg * Math.PI) / 180;
  const wheelCx = W * 0.5;
  const wheelCy = H * (mobile ? 0.78 : 0.83) + wheelR;
  const wheelVis = Math.abs(angleDeg) < 62 ? 1 : 0;
  const wheelPose = [
    wheelCx + wheelR * Math.sin(angleRad),
    wheelCy - wheelR * Math.cos(angleRad),
    angleDeg,
    1,
    wheelVis,
  ];

  const blendPose = (a, b, t) => [
    lerp(a[0], b[0], t),
    lerp(a[1], b[1], t),
    lerp(a[2], b[2], t),
    lerp(a[3], b[3], t),
    lerp(a[4], b[4], t),
  ];

  if (p <= 0.004) return fanPose;
  if (p < 0.085) {
    return blendPose(fanPose, scatterPose, easeInOutCubic(smoothWindow(p, 0.004, 0.085)));
  }
  if (p < 0.21) return scatterPose;
  if (p < 0.31) {
    return blendPose(scatterPose, pilePose, easeInOutCubic(smoothWindow(p, 0.21, 0.31)));
  }
  if (p < 0.41) {
    return blendPose(pilePose, wheelPose, easeGlide(smoothWindow(p, 0.31, 0.41)));
  }
  return wheelPose;
}
