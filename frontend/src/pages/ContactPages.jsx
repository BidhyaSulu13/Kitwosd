import { motion } from 'motion/react';
import ContactForm from '../components/contact/ContactForm';
import StudioPanel from '../components/contact/StudioPanel';
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import ContactForm from '../components/contact/ContactForm';
import StudioPanel from '../components/contact/StudioPanel';
import { SITE_INFO } from '../data/kitwosd';
import {
  createBookRestState,
  poseBook,
  stepBookSprings,
} from '../utils/bookSpring';

const LEATHER_GRAIN_URI =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='140' height='140'><filter id='l'><feTurbulence type='fractalNoise' baseFrequency='1.35' numOctaves='3' seed='7' stitchTiles='stitch'/><feColorMatrix type='matrix' values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .18 0'/></filter><rect width='140' height='140' filter='url(%23l)'/></svg>\")";

const BOOK_CSS = `
.kw-leather-front {
  background:
    linear-gradient(96deg, rgba(255, 255, 255, 0.14), transparent 10%, transparent 92%, rgba(15, 23, 42, 0.25)),
    linear-gradient(155deg, #2b50b8 0%, #22409a 34%, #183075 72%, #132559 100%);
  box-shadow:
    inset 0 1px 0 rgba(219, 234, 254, 0.34),
    inset 0 0 0 1px rgba(15, 23, 42, 0.28),
    inset -2px 0 8px rgba(15, 23, 42, 0.22),
    0 34px 72px -24px rgba(15, 23, 42, 0.45);
}
.kw-leather-front::before {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background-image: ${LEATHER_GRAIN_URI};
  opacity: 0.42;
  mix-blend-mode: overlay;
  pointer-events: none;
}
.kw-leather-inner {
  background: linear-gradient(160deg, #1b347d, #162b68 65%, #112253);
  box-shadow:
    inset 0 0 0 1px rgba(15, 23, 42, 0.3),
    0 32px 68px -24px rgba(15, 23, 42, 0.36);
}
.kw-leather-back {
  background: linear-gradient(160deg, #1b347d, #142760 72%, #101f4d);
  box-shadow:
    inset 0 0 0 1px rgba(15, 23, 42, 0.28),
    0 34px 72px -24px rgba(15, 23, 42, 0.38);
}
.kw-cover-sheen {
  background:
    linear-gradient(104deg, transparent 20%, rgba(239, 246, 255, var(--kw-fl, 0)) 48%, transparent 76%),
    radial-gradient(62% 50% at var(--kw-lx, 50%) var(--kw-ly, 38%), rgba(219, 234, 254, 0.24), rgba(147, 197, 253, 0.06) 46%, transparent 70%);
}
.kw-clasp-strap {
  background: linear-gradient(180deg, #2748a8 0%, #1d3886 52%, #162a66 100%);
  box-shadow:
    inset 0 1px 0 rgba(191, 219, 254, 0.38),
    inset 0 -1px 0 rgba(15, 23, 42, 0.35),
    -4px 6px 14px -4px rgba(15, 23, 42, 0.45);
}
.kw-page-block-right {
  background-image: repeating-linear-gradient(to left, #cbd5e1 0px, #f8fafc 1px, #e2e8f0 2px, #ffffff 3px);
}
.kw-page-block-left {
  background-image: repeating-linear-gradient(to right, #cbd5e1 0px, #f8fafc 1px, #e2e8f0 2px, #ffffff 3px);
}
.kw-page-block-bottom {
  background-image: repeating-linear-gradient(to top, #cbd5e1 0px, #f8fafc 1px, #e2e8f0 2px, #ffffff 3px);
}
.kw-turn-leaf {
  background: linear-gradient(90deg, #dce5f2 0%, #ffffff 16%, #f8fafc 58%, #eef3f9 88%, #dce4ef 100%);
  box-shadow:
    inset 1px 0 0 rgba(255, 255, 255, 0.9),
    -10px 8px 28px -12px rgba(15, 23, 42, 0.24);
}
.kw-curl-highlight {
  background: linear-gradient(90deg,
    rgba(15, 23, 42, 0.14) 0%,
    rgba(255, 255, 255, 0.52) 22%,
    rgba(15, 23, 42, 0.04) 55%,
    rgba(15, 23, 42, 0.12) 100%
  );
}
.kw-spine-groove {
  background: linear-gradient(90deg,
    transparent 0%,
    rgba(15, 23, 42, 0.045) 26%,
    rgba(15, 23, 42, 0.13) 48%,
    rgba(255, 255, 255, 0.35) 50%,
    rgba(15, 23, 42, 0.12) 52%,
    rgba(15, 23, 42, 0.04) 74%,
    transparent 100%
  );
}
.kw-brass-corner {
  background: linear-gradient(135deg, #f8fafc 0%, #cbd5e1 35%, #94a3b8 65%, #e2e8f0 100%);
  box-shadow: inset 0 0 0 1px rgba(15, 23, 42, 0.16), 0 1px 2px rgba(15, 23, 42, 0.25);
}
`;

function clampLayout(width, height) {
  const padY = 12;
  const usableH = Math.max(360, height - padY);
  const pageW = Math.min(606, Math.max(410, Math.floor((width - 104) / 2)));
  const bookH = Math.min(728, usableH);
  const top = Math.max(4, Math.floor((usableH - bookH) / 2));
  return { width, height: bookH, stageH: height, pageW, top };
}

/**
 * Contact page presented as a realistic 3D Kitwosd Hardcover Leather Book:
 * - Unclasps the stitched strap, lifts & swings the two-sided cobalt leather cover 180°,
 *   then physically turns Page 01 (Google Map & Location) over around the center spine
 *   from the right stack onto the left cover while revealing Page 02 (Contact Form) underneath.
 */
export function ContactPage() {
  const reducedMotion = useReducedMotion();
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');

  const [open, setOpen] = useState(Boolean(reducedMotion));
  const [layout, setLayout] = useState(null);
  const [focusedField, setFocusedField] = useState(null);
  const [formStatus, setFormStatus] = useState('idle');
  const [bridgePulse, setBridgePulse] = useState(0);

  const stageRef = useRef(null);
  const shellRef = useRef(null);
  const coverRef = useRef(null);
  const claspRef = useRef(null);
  const trailLeafRef = useRef(null);
  const turningPageRef = useRef(null);
  const turningMapFaceRef = useRef(null);
  const curlFrontRef = useRef(null);
  const curlBackRef = useRef(null);
  const pageShadowRef = useRef(null);
  const rightPageRef = useRef(null);
  const spineRef = useRef(null);
  const clipGradRef = useRef(null);
  const lightRef = useRef(null);

  const simRef = useRef({
    layout: null,
    S: createBookRestState(Boolean(reducedMotion)),
    open: Boolean(reducedMotion),
    reduced: Boolean(reducedMotion),
    raf: 0,
    last: 0,
    mx: 0,
    my: 0,
    tx: 0,
    ty: 0,
    vx: 0,
    vy: 0,
    hover: 0,
    lift: 0,
    vl: 0,
  });

  const paint = useCallback(() => {
    const s = simRef.current;
    const lay = s.layout;
    const shell = shellRef.current;
    const cover = coverRef.current;
    if (!lay || !shell || !cover) return;

    const P = poseBook(s.S, lay, s.lift);
    const openDamp = 1 - P.angle / 180;
    const pointerRotX = -s.ty * (6 * openDamp + 0.35);
    const pointerRotY = s.tx * (6 * openDamp + 0.35);
    const totalRotX = P.cameraPitch + pointerRotX;
    const totalRotY = pointerRotY;
    const totalRotZ = P.cameraRoll;
    const isSettledOpen =
      s.open &&
      P.pageAngle >= 179.85 &&
      P.angle >= 179.85 &&
      Math.abs(totalRotX) < 0.08 &&
      Math.abs(totalRotY) < 0.08 &&
      Math.abs(totalRotZ) < 0.05 &&
      Math.abs(P.cameraScale - 1) < 0.002;

    shell.style.transformOrigin = `${(lay.width / 2 - P.bx).toFixed(1)}px ${(lay.height / 2).toFixed(1)}px`;
    shell.style.transform = isSettledOpen
      ? `translate3d(${Math.round(P.bx)}px, ${lay.top}px, 0)`
      : `translate3d(${P.bx.toFixed(2)}px, ${lay.top}px, 0) scale(${P.cameraScale.toFixed(4)}) rotateX(${totalRotX.toFixed(3)}deg) rotateY(${totalRotY.toFixed(3)}deg) rotateZ(${totalRotZ.toFixed(3)}deg)`;

    shell.style.setProperty('--kw-lx', `${(50 + s.tx * 42).toFixed(1)}%`);
    shell.style.setProperty('--kw-ly', `${(38 + s.ty * 34).toFixed(1)}%`);
    shell.style.setProperty('--kw-fl', P.glare.toFixed(3));

    // Heavy two-sided leather cover
    cover.style.transform = `rotateY(${(-P.angle).toFixed(2)}deg)`;
    cover.style.zIndex = P.frontVisible ? '18' : '3';

    // Magnetic stitched clasp strap
    if (claspRef.current) {
      claspRef.current.style.opacity = P.claspOpacity.toFixed(3);
      claspRef.current.style.transform = `translate3d(${P.claspSlideX.toFixed(2)}px, 0, 0)`;
    }

    // Trailing parchment flyleaf directly behind the hardcover
    if (trailLeafRef.current) {
      trailLeafRef.current.style.opacity = P.trailVisible ? '0.96' : '0';
      trailLeafRef.current.style.transform = `rotateY(${(-P.trailAngle).toFixed(2)}deg)`;
    }

    // REAL TURNING MAP PAGE (Page 01 flips 0° -> -180° around the center spine)
    // Snaps to flat left:-pageW at settled 180° so Google Maps stays 100% subpixel crisp.
    const turnEl = turningPageRef.current;
    const backFaceEl = turningMapFaceRef.current;
    if (turnEl && backFaceEl) {
      if (isSettledOpen) {
        turnEl.style.left = `${-lay.pageW}px`;
        turnEl.style.transform = 'none';
        turnEl.style.zIndex = '8';
        turnEl.style.pointerEvents = 'auto';
        backFaceEl.style.transform = 'none';
        backFaceEl.style.backfaceVisibility = 'visible';
      } else {
        turnEl.style.left = '0px';
        turnEl.style.transform = `rotateY(${(-P.pageAngle).toFixed(2)}deg)`;
        turnEl.style.zIndex = P.pageShowingMap ? '11' : '14';
        turnEl.style.pointerEvents = P.pageAngle > 170 && s.open ? 'auto' : 'none';
        backFaceEl.style.transform = 'rotateY(180deg)';
        backFaceEl.style.backfaceVisibility = 'hidden';
      }
    }

    // Curved cylindrical light/shadow overlay across the turning paper sheet
    if (curlFrontRef.current) {
      curlFrontRef.current.style.opacity = (P.pageCurlLight * 0.72).toFixed(3);
    }
    if (curlBackRef.current) {
      curlBackRef.current.style.opacity = (P.pageCurlLight * 0.65).toFixed(3);
    }

    // Sweeping page shadow falling onto Page 02 underneath while cover & map page lift away
    if (pageShadowRef.current) {
      pageShadowRef.current.style.opacity = Math.max(P.coverCastShadow, P.pageCastShadow).toFixed(3);
    }

    if (rightPageRef.current) {
      const hoverLiftY = -P.hoverLift * 5;
      rightPageRef.current.style.transform =
        hoverLiftY === 0 ? 'none' : `translate3d(0, ${hoverLiftY.toFixed(2)}px, 0)`;
      rightPageRef.current.style.pointerEvents = P.pageAngle > 145 && s.open ? 'auto' : 'none';
    }

    if (spineRef.current) {
      spineRef.current.style.opacity = P.spineOpacity.toFixed(3);
    }

    if (clipGradRef.current) {
      clipGradRef.current.setAttribute(
        'gradientTransform',
        `rotate(${(18 + s.tx * 52 + s.ty * 24).toFixed(1)} .5 .5)`
      );
    }
    if (lightRef.current) {
      lightRef.current.setAttribute('azimuth', (235 + s.tx * 70).toFixed(1));
    }
  }, []);

  const kick = useCallback(() => {
    const s = simRef.current;
    if (s.raf) return;
    s.last = 0;

    const tick = () => {
      const now = performance.now();
      const dt = s.last ? Math.min(80, now - s.last) : 16;
      s.last = now;

      let still = true;
      if (s.reduced) {
        s.S = createBookRestState(s.open);
        s.tx = s.ty = s.vx = s.vy = s.lift = s.vl = 0;
      } else {
        still = stepBookSprings(s.S, s.open, dt);
        let left = dt / 1000;
        while (left > 1e-6) {
          const h = Math.min(left, 0.005);
          left -= h;
          s.vx += ((s.mx - s.tx) * 60 - s.vx * 11) * h;
          s.tx += s.vx * h;
          s.vy += ((s.my - s.ty) * 60 - s.vy * 11) * h;
          s.ty += s.vy * h;
          s.vl += ((s.hover - s.lift) * 140 - s.vl * 14) * h;
          s.lift += s.vl * h;
        }
        if (
          Math.abs(s.mx - s.tx) > 0.0015 ||
          Math.abs(s.my - s.ty) > 0.0015 ||
          Math.abs(s.vx) > 0.008 ||
          Math.abs(s.vy) > 0.008 ||
          Math.abs(s.hover - s.lift) > 0.002 ||
          Math.abs(s.vl) > 0.008
        ) {
          still = false;
        }
      }

      paint();
      s.raf = still ? 0 : window.requestAnimationFrame(tick);
    };

    s.raf = window.requestAnimationFrame(tick);
  }, [paint]);

  const toggleBook = useCallback(
    (next) => {
      const s = simRef.current;
      const to = next === undefined ? !s.open : next;
      if (to === s.open) return;
      s.open = to;
      if (to) s.hover = 0;
      setOpen(to);
      kick();
    },
    [kick]
  );

  useEffect(() => {
    simRef.current.reduced = Boolean(reducedMotion);
    if (reducedMotion) {
      simRef.current.open = true;
      simRef.current.S = createBookRestState(true);
      paint();
    }
  }, [paint, reducedMotion]);

  useEffect(() => {
    const el = stageRef.current;
    const sim = simRef.current;
    if (!el) return undefined;

    const ro = new ResizeObserver((entries) => {
      const rect = entries[0].contentRect;
      if (rect.width < 100 || rect.height < 100) return;
      const nextLayout = clampLayout(rect.width, rect.height);
      sim.layout = nextLayout;
      setLayout(nextLayout);
    });
    ro.observe(el);

    const autoOpenTimer = reducedMotion
      ? null
      : window.setTimeout(() => {
          toggleBook(true);
        }, 520);

    return () => {
      ro.disconnect();
      if (autoOpenTimer) window.clearTimeout(autoOpenTimer);
      if (sim.raf) {
        window.cancelAnimationFrame(sim.raf);
        sim.raf = 0;
      }
    };
  }, [reducedMotion, toggleBook]);

  useLayoutEffect(() => {
    paint();
  }, [layout, paint]);

  const handlePointerMove = (e) => {
    const s = simRef.current;
    if (e.pointerType !== 'mouse' || s.reduced) return;
    const rect = e.currentTarget.getBoundingClientRect();
    s.mx = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width) * 2 - 1));
    s.my = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height) * 2 - 1));
    kick();
  };

  const handlePointerLeave = () => {
    const s = simRef.current;
    s.mx = s.my = 0;
    s.hover = 0;
    kick();
  };

  const setCoverHover = (e, val) => {
    const s = simRef.current;
    if (e.pointerType !== 'mouse' || s.reduced) return;
    s.hover = s.open ? 0 : val;
    kick();
  };

  const handleCoverEnter = (e) => setCoverHover(e, 1);
  const handleCoverLeave = (e) => setCoverHover(e, 0);

  const isEngaged = Boolean(focusedField) || formStatus !== 'idle';

  const triggerFormFocus = useCallback(() => {
    setBridgePulse((count) => count + 1);
    const input = document.getElementById('contact-name');
    input?.focus({ preventScroll: true });
  }, []);

  const pageW = layout ? layout.pageW : 560;
  const bookH = layout ? layout.height : 640;
  const pcH = bookH * 0.135;

  return (
    <main className="h-[100svh] overflow-hidden bg-[#ECEFF4] pt-[var(--header-h)] text-[#0F172A]">
      <style>{BOOK_CSS}</style>

      {/* Mobile / Tablet (< lg): Clean single-screen stacked card */}
      <section className="mx-auto flex h-full max-w-[740px] items-center px-4 py-3 sm:px-6 sm:py-5 lg:hidden">
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 18, scale: 0.99 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="grid h-full max-h-[760px] w-full grid-rows-[auto_1fr] overflow-hidden rounded-2xl border-2 border-[#1E3A8A]/80 bg-white shadow-[0_24px_60px_-28px_rgba(15,23,42,0.28)]"
        >
          <StudioPanel
            isFormEngaged={isEngaged}
            onStartMessage={triggerFormFocus}
          />
          <ContactForm
            onFocusFieldChange={setFocusedField}
            onStatusChange={setFormStatus}
            bridgePulse={bridgePulse}
          />
        </motion.div>
      </section>

      {/* Desktop (lg+): Realistic 3D Turning-Page Kitwosd Hardcover Leather Book */}
      <section
        ref={stageRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className="relative mx-auto hidden h-full max-w-[1440px] overflow-hidden px-6 py-4 lg:block"
        style={{ perspective: '2200px' }}
      >
        {/* Warm studio surface light */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_52%_at_50%_46%,rgba(255,255,255,0.78),rgba(34,64,154,0.05)_62%,transparent_88%)]"
        />

        <div
          className="relative h-full w-full"
          style={{
            visibility: layout ? 'visible' : 'hidden',
            perspective: '2400px',
          }}
        >
          <div
            ref={shellRef}
            onPointerEnter={handleCoverEnter}
            onPointerLeave={handleCoverLeave}
            onClick={() => {
              if (!open) toggleBook(true);
            }}
            style={{
              width: pageW,
              height: bookH,
              transformStyle: 'preserve-3d',
            }}
            className={`absolute left-0 top-0 will-change-transform ${!open ? 'cursor-pointer' : ''}`}
          >
            {/* RIGHT HARDCOVER BACK BOARD (symmetrical 7px leather rim around top/bottom/right) */}
            <div
              aria-hidden="true"
              className="kw-leather-back pointer-events-none absolute -bottom-[7px] -right-[7px] -top-[7px] left-0 z-[1] rounded-[3px_14px_14px_3px]"
            >
              <span
                className="kw-brass-corner absolute right-0 top-0 h-5 w-5 rounded-tr-[13px]"
                style={{ clipPath: 'polygon(0 0, 100% 0, 100% 100%)' }}
              />
              <span
                className="kw-brass-corner absolute bottom-0 right-0 h-5 w-5 rounded-br-[13px]"
                style={{ clipPath: 'polygon(100% 0, 100% 100%, 0 100%)' }}
              />
            </div>

            {/* Right & Bottom Stacked Book-Block Page Edges */}
            <div
              aria-hidden="true"
              className="kw-page-block-right pointer-events-none absolute -right-[4px] bottom-0 top-0 z-[2] w-[5px] rounded-r-[4px] border-l border-[#CBD5E1]"
            />
            <div
              aria-hidden="true"
              className="kw-page-block-bottom pointer-events-none absolute -bottom-[4px] left-0 right-0 z-[2] h-[5px] rounded-b-[4px] border-t border-[#CBD5E1]"
            />

            {/* RIGHT PAGE: Page 02 — Direct Inquiry & 3D WebGL2 Plane */}
            <div
              ref={rightPageRef}
              style={{
                width: pageW,
                height: bookH,
                left: 0,
                top: 0,
              }}
              className="absolute z-[5] overflow-hidden rounded-[2px_10px_10px_2px] border border-l-0 border-[#CBD5E1] bg-white"
            >
              <ContactForm
                onFocusFieldChange={setFocusedField}
                onStatusChange={setFormStatus}
                bridgePulse={bridgePulse}
              />
              {/* Soft page shadow cast onto Contact Us as cover & Map Page lift off */}
              <div
                ref={pageShadowRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-20 bg-gradient-to-r from-[#0F172A]/45 via-[#0F172A]/16 to-transparent"
              />
            </div>

            {/* REAL 3D TURNING PAGE: Front Flyleaf -> flips 180° around spine -> Page 01 (Google Map) */}
            <div
              ref={turningPageRef}
              style={{
                width: pageW,
                height: bookH,
                left: 0,
                top: 0,
                transformOrigin: '0 50%',
                transformStyle: 'preserve-3d',
              }}
              className="absolute will-change-transform"
            >
              {/* FRONT FACE OF TURNING PAGE (0° -> 90°: Crisp Ruled Flyleaf) */}
              <div
                style={{ backfaceVisibility: 'hidden' }}
                className="absolute inset-0 overflow-hidden rounded-[2px_10px_10px_2px] border border-l-0 border-[#CBD5E1] bg-[#FAFBFD]"
              >
                <div className="flex h-full flex-col justify-between p-12">
                  <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-4">
                    <div className="flex items-center gap-2.5">
                      <img src={SITE_INFO.logo} alt="" className="h-6 w-6 rounded-full object-contain" />
                      <span className="font-service text-[11px] font-bold uppercase tracking-[0.18em] text-[#22409A]">
                        Kitwosd Directory
                      </span>
                    </div>
                    <span className="font-service text-[10px] font-semibold uppercase tracking-[0.16em] text-[#94A3B8]">
                      Edition 2026
                    </span>
                  </div>

                  <div className="my-auto space-y-6">
                    <div className="space-y-2">
                      <p className="font-service text-[10px] font-bold uppercase tracking-[0.18em] text-[#64748B]">
                        01 · Lalitpur Office
                      </p>
                      <p className="font-service text-2xl font-semibold tracking-[-0.03em] text-[#0F172A]">
                        Interactive Location &amp; Directions
                      </p>
                    </div>
                    <div
                      aria-hidden="true"
                      className="h-32 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-5"
                    >
                      <div className="h-2.5 w-2/3 rounded-full bg-[#E2E8F0]" />
                      <div className="mt-3 h-2.5 w-1/2 rounded-full bg-[#E2E8F0]" />
                      <div className="mt-3 h-2.5 w-3/4 rounded-full bg-[#E2E8F0]" />
                    </div>
                  </div>

                  <p className="font-service text-[10px] uppercase tracking-[0.16em] text-[#94A3B8]">
                    {SITE_INFO.address}
                  </p>
                </div>

                {/* Moving cylindrical curl shading on front face during 0° -> 90° turn */}
                <div
                  ref={curlFrontRef}
                  aria-hidden="true"
                  className="kw-curl-highlight pointer-events-none absolute inset-0"
                />
              </div>

              {/* REVERSE FACE OF TURNING PAGE (90° -> 180°: Actual Page 01 Visit Kitwosd + Google Map!) */}
              <div
                ref={turningMapFaceRef}
                style={{
                  backfaceVisibility: 'hidden',
                  transform: 'rotateY(180deg)',
                }}
                className="absolute inset-0 overflow-hidden rounded-[10px_2px_2px_10px] border border-r-0 border-[#CBD5E1] bg-white shadow-[0_14px_34px_-16px_rgba(15,23,42,0.22)]"
              >
                <div
                  aria-hidden="true"
                  className="kw-page-block-left pointer-events-none absolute bottom-0 left-0 top-0 z-20 w-[5px] border-r border-[#CBD5E1]"
                />
                <StudioPanel
                  isFormEngaged={isEngaged}
                  onStartMessage={triggerFormFocus}
                />
                {/* Moving cylindrical curl shading easing cleanly away as the Map Page settles onto the left board */}
                <div
                  ref={curlBackRef}
                  aria-hidden="true"
                  className="kw-curl-highlight pointer-events-none absolute inset-0 z-30"
                />
              </div>
            </div>

            {/* INTERMEDIATE PARCHMENT TURN LEAF (leads just ahead of Page 01 behind the hardcover) */}
            <div
              ref={trailLeafRef}
              aria-hidden="true"
              style={{
                width: pageW - 2,
                height: bookH - 4,
                left: 0,
                top: 2,
                transformOrigin: '0 50%',
                backfaceVisibility: 'hidden',
              }}
              className="kw-turn-leaf pointer-events-none absolute z-[15] rounded-[2px_10px_10px_2px] will-change-transform"
            />

            {/* TWO-SIDED 3D COBALT HARDCOVER (width: pageW + 7 so rotated left rim is symmetric to the pixel) */}
            <div
              ref={coverRef}
              style={{
                transformOrigin: '0 50%',
                transformStyle: 'preserve-3d',
                left: 0,
                width: pageW + 7,
                top: -7,
                bottom: -7,
              }}
              className="pointer-events-none absolute will-change-transform"
            >
              {/* FRONT OUTER HARDCOVER (0° -> 90°) */}
              <div
                style={{ backfaceVisibility: 'hidden' }}
                className="kw-leather-front absolute inset-0 rounded-[3px_14px_14px_3px]"
              >
                <div
                  aria-hidden="true"
                  className="kw-cover-sheen pointer-events-none absolute inset-0 rounded-[inherit]"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-4 rounded-[8px] border border-[#93C5FD]/25"
                />
                <span
                  aria-hidden="true"
                  className="kw-brass-corner absolute right-0 top-0 h-5 w-5 rounded-tr-[13px]"
                  style={{ clipPath: 'polygon(0 0, 100% 0, 100% 100%)' }}
                />
                <span
                  aria-hidden="true"
                  className="kw-brass-corner absolute bottom-0 right-0 h-5 w-5 rounded-br-[13px]"
                  style={{ clipPath: 'polygon(100% 0, 100% 100%, 0 100%)' }}
                />

                <svg
                  className="pointer-events-none absolute left-[11%] overflow-visible drop-shadow-[0_3px_5px_rgba(15,23,42,0.5)]"
                  viewBox="0 0 24 94"
                  width={pcH * (24 / 94)}
                  height={pcH}
                  style={{ top: -pcH * 0.14 }}
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient
                      ref={clipGradRef}
                      id={`${uid}p`}
                      x1="0"
                      y1="0"
                      x2="1"
                      y2="0"
                      gradientTransform="rotate(18 .5 .5)"
                    >
                      <stop offset="0" stopColor="#cbd5e1" />
                      <stop offset=".32" stopColor="#ffffff" />
                      <stop offset=".55" stopColor="#94a3b8" />
                      <stop offset=".75" stopColor="#f1f5f9" />
                      <stop offset="1" stopColor="#64748b" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M9 26V72a4.5 4.5 0 0 0 9 0V12a8 8 0 0 0-16 0V80a10 10 0 0 0 20 0V30"
                    fill="none"
                    stroke={`url(#${uid}p)`}
                    strokeWidth="2.1"
                    strokeLinecap="round"
                  />
                </svg>

                <div className="relative z-10 flex h-full flex-col justify-between p-11 text-white">
                  <div className="mt-8 pl-4 uppercase tracking-[0.26em]">
                    <div className="flex items-center gap-3">
                      <img
                        src={SITE_INFO.logo}
                        alt=""
                        className="h-8 w-8 rounded-full border border-white/30 bg-white/15 object-contain p-0.5 shadow-sm"
                      />
                      <span className="font-display text-[11px] font-semibold text-[#DBEAFE]">
                        Dossier 01–02
                      </span>
                    </div>
                    <h2 className="mt-5 font-display text-3xl font-semibold tracking-[0.2em] text-white drop-shadow-xs">
                      Contact
                    </h2>
                    <p className="mt-2.5 text-xs tracking-[0.2em] text-white/85">
                      Kitwosd IT Support Center
                    </p>
                    <p className="mt-1.5 text-[11px] tracking-[0.22em] text-[#93C5FD]">
                      Imadol, Lalitpur · Nepal
                    </p>
                  </div>

                  <div className="flex items-end justify-between gap-4 pl-4">
                    <div>
                      <p className="font-service text-[10px] uppercase tracking-[0.24em] text-white/70">
                        Imadol · Lalitpur, Nepal
                      </p>
                      <p className="mt-1 font-service text-[9.5px] uppercase tracking-[0.22em] text-[#BFDBFE]/80">
                        Click to open dossier
                      </p>
                    </div>

                    <svg
                      className="block h-auto w-[44%] overflow-visible"
                      viewBox="0 0 300 76"
                      role="img"
                      aria-label={SITE_INFO.brand}
                    >
                      <defs>
                        <linearGradient id={`${uid}c`} x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0" stopColor="#ffffff" />
                          <stop offset=".45" stopColor="#dbeafe" />
                          <stop offset=".6" stopColor="#ffffff" />
                          <stop offset="1" stopColor="#93c5fd" />
                        </linearGradient>
                        <filter
                          id={`${uid}f`}
                          x="-8%"
                          y="-30%"
                          width="116%"
                          height="160%"
                          colorInterpolationFilters="sRGB"
                        >
                          <feGaussianBlur in="SourceGraphic" stdDeviation="0.9" result="h" />
                          <feSpecularLighting
                            in="h"
                            surfaceScale="3.2"
                            specularConstant="1.2"
                            specularExponent="18"
                            lightingColor="#ffffff"
                            result="s"
                          >
                            <feDistantLight ref={lightRef} azimuth="235" elevation="44" />
                          </feSpecularLighting>
                          <feComposite in="s" in2="SourceGraphic" operator="in" result="sp" />
                          <feComposite
                            in="SourceGraphic"
                            in2="sp"
                            operator="arithmetic"
                            k1="0"
                            k2="0.82"
                            k3="0.65"
                            k4="0"
                          />
                        </filter>
                      </defs>
                      <text
                        x="150"
                        y="54"
                        textAnchor="middle"
                        textLength="245"
                        lengthAdjust="spacingAndGlyphs"
                        fontFamily="'Arial Black','Helvetica Neue',Impact,system-ui,sans-serif"
                        fontWeight="900"
                        fontStyle="italic"
                        fontSize="50"
                        fill="none"
                        stroke={`url(#${uid}c)`}
                        strokeWidth="3.8"
                        strokeLinejoin="round"
                        filter={`url(#${uid}f)`}
                      >
                        {SITE_INFO.brand}
                      </text>
                    </svg>
                  </div>
                </div>
              </div>

              {/* REVERSE INNER COVER (90° -> 180°, cradles Page 01 symmetrically on the left side) */}
              <div
                style={{
                  backfaceVisibility: 'hidden',
                  transform: 'rotateY(180deg)',
                }}
                className="kw-leather-inner absolute inset-0 rounded-[3px_14px_14px_3px]"
              >
                <span
                  aria-hidden="true"
                  className="kw-brass-corner absolute right-0 top-0 h-5 w-5 rounded-tr-[13px]"
                  style={{ clipPath: 'polygon(0 0, 100% 0, 100% 100%)' }}
                />
                <span
                  aria-hidden="true"
                  className="kw-brass-corner absolute bottom-0 right-0 h-5 w-5 rounded-br-[13px]"
                  style={{ clipPath: 'polygon(100% 0, 100% 100%, 0 100%)' }}
                />
                {/* Cream paper flyleaf lining + bottom stacked edge peek on left */}
                <div className="kw-page-block-bottom absolute bottom-[3px] left-0 right-[6px] h-[5px] rounded-bl-[4px]" />
                <div className="absolute inset-y-[7px] left-0 right-[7px] rounded-r-[9px] bg-[#F8FAFC] shadow-inner" />
              </div>
            </div>

            {/* STITCHED COBALT LEATHER CLASP STRAP + SNAP FASTENER */}
            <div
              ref={claspRef}
              aria-hidden="true"
              className="kw-clasp-strap pointer-events-none absolute -right-[14px] top-1/2 z-[20] flex h-12 w-16 -translate-y-1/2 items-center justify-end rounded-l-full rounded-r-md border border-[#93C5FD]/30 pr-2.5 will-change-transform"
            >
              <span className="pointer-events-none absolute inset-[4px] rounded-l-full rounded-r-[4px] border border-dashed border-[#BFDBFE]/45" />
              <span className="relative h-3.5 w-3.5 rounded-full border border-[#E2E8F0] bg-gradient-to-br from-white via-[#94A3B8] to-[#334155] shadow-sm" />
            </div>

            {/* CENTER BOOK SPINE VALLEY + ENGAGED CONTINUITY RIBBON */}
            <div
              ref={spineRef}
              aria-hidden="true"
              className="kw-spine-groove pointer-events-none absolute -bottom-[7px] -top-[7px] left-0 z-[15] w-14 -translate-x-1/2"
            >
              <div className="mx-auto h-full w-px bg-gradient-to-b from-[#1E3A8A]/20 via-[#64748B]/45 to-[#1E3A8A]/20" />
              <div
                className="absolute -top-1 left-1/2 h-6 w-3.5 -translate-x-1/2 bg-gradient-to-b from-[#2563EB] to-[#1E3A8A] shadow-xs"
                style={{ clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 72%, 0 100%)' }}
              />
              {!reducedMotion && open && (
                <motion.span
                  animate={{
                    top: ['12%', '84%', '12%'],
                    opacity: [0.3, isEngaged ? 0.95 : 0.6, 0.3],
                  }}
                  transition={{
                    duration: isEngaged ? 2.2 : 4.4,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                  className="absolute left-1/2 h-14 w-[2px] -translate-x-1/2 rounded-full bg-gradient-to-b from-transparent via-[#22409A] to-transparent"
                />
              )}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
