export const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

export const smoothstep = (edge0, edge1, x) => {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
};

/** Settled rest state for the Kitwosd Hardcover Book spring simulation. */
export function createBookRestState(open) {
  const v = open ? 1 : 0;
  return {
    clasp: v,
    vclasp: 0,
    cover: v,
    vc: 0,
    trail: v,
    vt: 0,
    page: v,
    vp: 0,
  };
}

/**
 * Advances the physical spring kinematics by `ms` in <=5ms substeps:
 *  - Opening: clasp unlatches -> heavy cobalt hardcover swings 180° left ->
 *    trailing parchment leaf + Page 01 (Map Page) peel smoothly off the right stack
 *    and flip 180° around the spine onto the opened left board, uncovering Page 02 (Form).
 *  - Closing: Page 01 (Map Page) flips smoothly back right onto Page 02 ->
 *    trailing leaf & hardcover swing shut cleanly -> leather clasp snaps locked.
 */
export function stepBookSprings(S, open, ms) {
  let left = Math.min(ms, 80) / 1000;

  while (left > 1e-6) {
    const dt = Math.min(left, 0.005);
    left -= dt;

    // 1. Leather clasp strap + snap stud
    const claspTo = open || S.cover > 0.015 ? 1 : 0;
    S.vclasp += ((claspTo - S.clasp) * 155 - S.vclasp * 24) * dt;
    S.clasp += S.vclasp * dt;

    // 2. Heavy padded cobalt hardcover (smooth velvet swing + gentle cushion at table)
    const pagesHome = S.page < 0.36;
    const coverTo = open
      ? S.clasp > 0.38 || S.cover > 0.002
        ? 1.025
        : -0.025
      : pagesHome
        ? -0.025
        : 1.025;
    S.vc += ((coverTo - S.cover) * 16.5 - S.vc * 6.5) * dt;
    S.cover += S.vc * dt;

    if (S.cover > 1) {
      S.cover = 1;
      S.vc = S.vc > 0.14 ? -S.vc * 0.12 : 0;
    } else if (S.cover < 0) {
      S.cover = 0;
      S.vc = S.vc < -0.14 ? -S.vc * 0.12 : 0;
    }

    // 3. Intermediate turning parchment leaf between cover & map page for physical depth
    const trailTo = open ? (S.cover > 0.18 || S.trail > 0.02 ? 1.02 : -0.02) : S.page < 0.72 ? -0.02 : 1.02;
    S.vt += ((trailTo - S.trail) * 15.5 - S.vt * 6.2) * dt;
    S.trail += S.vt * dt;
    if (S.trail > 1) {
      S.trail = 1;
      S.vt = S.vt > 0.1 ? -S.vt * 0.1 : 0;
    } else if (S.trail < 0) {
      S.trail = 0;
      S.vt = S.vt < -0.1 ? -S.vt * 0.1 : 0;
    }

    // 4. Actual Page 01 (Map Page) flipping 0° -> 180° around the center spine onto Left Cover
    const pageTo = open
      ? S.cover > 0.26 || S.page > 0.015
        ? 1.018
        : -0.018
      : -0.018;
    S.vp += ((pageTo - S.page) * 14.5 - S.vp * 6.1) * dt;
    S.page += S.vp * dt;

    if (S.page > 1) {
      S.page = 1;
      S.vp = S.vp > 0.1 ? -S.vp * 0.08 : 0;
    } else if (S.page < 0) {
      S.page = 0;
      S.vp = S.vp < -0.1 ? -S.vp * 0.08 : 0;
    }
  }

  const goal = open ? 1 : 0;
  const still =
    Math.abs(S.clasp - goal) < 0.0015 &&
    Math.abs(S.vclasp) < 0.015 &&
    S.cover === goal &&
    S.vc === 0 &&
    S.trail === goal &&
    S.vt === 0 &&
    S.page === goal &&
    S.vp === 0;

  if (still) {
    S.clasp = goal;
    S.vclasp = 0;
  }

  return still;
}

/** Computes exact 3D cover & physical page-turn angles, camera settle, and shading values. */
export function poseBook(S, layout, lift = 0) {
  const { width, pageW } = layout;
  const coverP = clamp01(S.cover);
  const trailP = clamp01(S.trail);
  const pageP = clamp01(S.page);

  const angle = coverP * 180;
  const trailAngle = trailP * 180;
  const pageAngle = pageP * 180;

  const rad = (angle * Math.PI) / 180;
  const pageRad = (pageAngle * Math.PI) / 180;
  const cos = Math.cos(rad);

  // Camera glides smoothly from centering the closed book to centering the open two-page spread
  const leftReach = Math.min(0, pageW * cos);
  const bx = width / 2 - (leftReach + pageW) / 2;

  // Gentle studio camera pitch while closed eases smoothly flat onto the desk plane as cover opens
  const cameraPitch = (1 - smoothstep(0, 0.88, coverP)) * 7.5;
  const cameraRoll = (1 - smoothstep(0, 0.88, coverP)) * -1.1;
  const cameraScale = 0.945 + 0.055 * smoothstep(0, 0.9, coverP);

  // Stitched leather clasp strap unlatches smoothly rightward then tucks behind the edge
  const claspU = clamp01(S.clasp);
  const claspSlideX = claspU <= 0.42 ? (claspU / 0.42) * 14 : 14 - ((claspU - 0.42) / 0.58) * 28;
  const claspOpacity = 1 - smoothstep(0.42, 0.9, claspU);

  // Dynamic shadows cast onto inner pages as cover & map page turn overhead
  const coverCastShadow = Math.sin(rad) * (1 - smoothstep(105, 175, angle)) * 0.24;
  const pageCastShadow = Math.sin(pageRad) * (1 - smoothstep(115, 178, pageAngle)) * 0.28;

  // Paper curl crest brightness peaking through 90° mid-turn and settling softly to 0 at rest
  const pageCurlLight = Math.sin(pageRad);

  return {
    bx,
    angle,
    frontVisible: angle < 90,
    innerCoverVisible: angle >= 90,
    glare: Math.sin(rad) * 0.24,
    trailAngle,
    trailVisible: trailAngle > 1.2 && trailAngle < 177.5,
    pageAngle,
    pageShowingMap: pageAngle >= 90,
    pageCurlLight,
    coverCastShadow,
    pageCastShadow,
    cameraPitch,
    cameraRoll,
    cameraScale,
    spineOpacity: smoothstep(0.32, 0.88, coverP),
    penReveal: smoothstep(0.58, 1, pageP),
    hoverLift: lift * (1 - clamp01(coverP * 6)),
    claspSlideX,
    claspOpacity,
  };
}
