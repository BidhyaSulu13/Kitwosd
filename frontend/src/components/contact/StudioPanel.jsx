import { motion } from 'motion/react';
import { MEDIA, SITE_INFO } from '../../data/kitwosd';

const FLOW_EASE = [0.16, 1, 0.3, 1];

/** Dithered studio backdrop with floating partner testimonial card for /contact. */
export default function StudioPanel() {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.985 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.4, ease: FLOW_EASE }}
      className="relative min-h-[380px] overflow-hidden bg-[#0F172A] sm:min-h-[480px] lg:col-span-6 lg:min-h-[620px]"
    >
      <img
        src={MEDIA.studioWide}
        alt="Kitwosd studio collaboration"
        className="absolute inset-0 h-full w-full object-cover contrast-[1.08] saturate-[0.88]"
      />

      {/* Subtle dither / halftone dot texture + Royal Cobalt wash */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-35 mix-blend-overlay"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.85) 1px, transparent 0)',
          backgroundSize: '3px 3px',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-[#0F172A]/65 via-[#22409A]/25 to-transparent"
      />

      {/* Floating Testimonial Card */}
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.12, ease: FLOW_EASE }}
        className="relative z-10 flex h-full items-center justify-center p-6 sm:p-10"
      >
        <div className="w-full max-w-md rounded-2xl border border-white/60 bg-white/95 p-6 shadow-[0_24px_60px_-20px_rgba(15,23,42,0.45)] backdrop-blur-md sm:p-7">
          <p className="font-display text-base font-medium leading-7 text-[#0F172A] sm:text-[17px]">
            “Kitwosd helped us build our web platform and train our team with clear guidance
            and real follow-through.”
          </p>
          <div className="mt-5 flex items-center gap-3">
            <img
              src={SITE_INFO.logo}
              alt={SITE_INFO.brand}
              className="h-10 w-10 rounded-full border border-[#E2E8F0] bg-[#EFF6FF] object-contain p-1"
            />
            <div>
              <div className="font-service text-sm font-semibold text-[#0F172A]">
                {SITE_INFO.brand} Partners
              </div>
              <div className="text-xs text-[#64748B]">Lalitpur, Nepal</div>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { SITE_INFO } from '../../data/kitwosd';
import { mountLilacArbor } from '../../utils/canopyArbor';
import { prefersReducedMotion } from '../../utils/embers';

const SCOPED_CSS = `
.kw-arbor-scope {
  --ink: #0f172a;
  --muted: #475569;
  --cobalt: #22409a;
  --cobalt-hover: #2563eb;
  --canvas: #f8fafc;
  --u: min(calc(100cqw / 860), calc(100cqh / 680));
  container-type: size;
  background: var(--canvas);
  color: var(--ink);
}
.kw-arbor-scope .la-valley,
.kw-arbor-scope .la-petals,
.kw-arbor-scope .la-ui,
.kw-arbor-scope .la-loader {
  position: absolute;
  inset: 0;
}
.kw-arbor-scope .la-valley { z-index: 0; }
.kw-arbor-scope .js-canvas-container { width: 100%; height: 100%; }
.kw-arbor-scope .la-petals { z-index: 1; pointer-events: none; width: 100%; height: 100%; }
.kw-arbor-scope .la-ui {
  z-index: 2;
  pointer-events: none;
  opacity: 0;
  transition: opacity 1.4s ease;
}
.kw-arbor-scope .la-ui.on { opacity: 1; }
.kw-arbor-scope .la-ui a,
.kw-arbor-scope .la-ui button { pointer-events: auto; }

.kw-arbor-scope header {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: calc(22 * var(--u)) calc(32 * var(--u)) 0;
}
.kw-arbor-scope .logo {
  display: inline-flex;
  align-items: center;
  gap: calc(8 * var(--u));
  font-weight: 700;
  font-size: calc(18 * var(--u));
  letter-spacing: -0.02em;
  color: var(--ink);
  text-decoration: none;
  transition: opacity 0.2s ease;
}
.kw-arbor-scope .logo img {
  width: calc(24 * var(--u));
  height: calc(24 * var(--u));
  border-radius: 999px;
  object-fit: contain;
}
.kw-arbor-scope .logo:hover { opacity: 0.72; }
.kw-arbor-scope nav {
  display: flex;
  align-items: center;
  gap: calc(26 * var(--u));
  font-weight: 600;
  font-size: calc(12 * var(--u));
  letter-spacing: 0.14em;
  text-transform: uppercase;
}
.kw-arbor-scope nav a:not(.pill) {
  color: var(--muted);
  text-decoration: none;
  transition: color 0.2s ease;
}
.kw-arbor-scope nav a:not(.pill):hover { color: var(--cobalt); }
.kw-arbor-scope .pill {
  display: inline-flex;
  align-items: center;
  height: calc(38 * var(--u));
  padding: 0 calc(20 * var(--u));
  border-radius: 99px;
  background: var(--cobalt);
  color: #ffffff;
  text-decoration: none;
  white-space: nowrap;
  box-shadow: 0 10px 24px -10px rgba(34, 64, 154, 0.45);
  transition: transform 0.25s ease, background-color 0.2s ease;
}
.kw-arbor-scope .pill:hover {
  transform: translateY(-1px);
  background: var(--cobalt-hover);
}

.kw-arbor-scope .hero {
  position: absolute;
  left: 0;
  right: 0;
  top: 50%;
  transform: translateY(-46%);
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 0 calc(24 * var(--u));
}
.kw-arbor-scope h1 {
  font-weight: 700;
  font-size: calc(74 * var(--u));
  line-height: 0.96;
  letter-spacing: -0.03em;
  white-space: nowrap;
  color: var(--ink);
  margin: 0;
}
.kw-arbor-scope .cap {
  margin-top: calc(22 * var(--u));
  font-size: calc(16 * var(--u));
  line-height: 1.45;
  color: var(--muted);
}
.kw-arbor-scope .go {
  margin-top: calc(26 * var(--u));
  width: calc(52 * var(--u));
  height: calc(52 * var(--u));
  border-radius: 999px;
  border: 1.5px solid rgba(34, 64, 154, 0.35);
  background: rgba(255, 255, 255, 0.72);
  backdrop-filter: blur(8px);
  display: grid;
  place-items: center;
  color: var(--cobalt);
  text-decoration: none;
  transition: background-color 0.3s ease, border-color 0.3s ease, color 0.3s ease, transform 0.3s ease;
}
.kw-arbor-scope .go svg {
  width: calc(20 * var(--u));
  height: calc(20 * var(--u));
  fill: none;
  stroke: currentColor;
  stroke-width: 1.75;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.kw-arbor-scope .go:hover,
.kw-arbor-scope .go:focus-visible {
  background: var(--cobalt);
  border-color: var(--cobalt);
  color: #ffffff;
  transform: scale(1.04);
  outline: none;
}

.kw-arbor-scope .corner {
  position: absolute;
  right: calc(32 * var(--u));
  bottom: calc(30 * var(--u));
  display: flex;
  align-items: center;
  gap: calc(14 * var(--u));
  font-weight: 600;
  font-size: calc(11 * var(--u));
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--muted);
}
.kw-arbor-scope .corner i {
  display: block;
  width: 1px;
  height: calc(20 * var(--u));
  background: #cbd5e1;
}
.kw-arbor-scope .sound {
  background: none;
  border: none;
  padding: 0;
  color: var(--cobalt);
  cursor: pointer;
  display: grid;
  place-items: center;
}
.kw-arbor-scope .sound svg {
  width: calc(22 * var(--u));
  height: calc(22 * var(--u));
  fill: none;
  stroke: currentColor;
  stroke-width: 1.65;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.kw-arbor-scope .sound[aria-pressed="false"] .w { display: none; }
.kw-arbor-scope .sound[aria-pressed="true"] .x { display: none; }

.kw-arbor-scope .loader {
  z-index: 3;
  background: var(--canvas);
  display: grid;
  place-items: center;
  transition: opacity 0.8s ease;
  pointer-events: none;
}
.kw-arbor-scope .loader.gone { opacity: 0; }
.kw-arbor-scope .loader span {
  width: max(6px, calc(9 * var(--u)));
  height: max(6px, calc(9 * var(--u)));
  border-radius: 999px;
  background: var(--cobalt);
  animation: kwPulse 1.2s ease-in-out infinite;
}
@keyframes kwPulse {
  0%, 100% { transform: scale(1); opacity: 1; }
  50% { transform: scale(0.4); opacity: 0.35; }
}
@media (prefers-reduced-motion: reduce) {
  .kw-arbor-scope .loader span { animation: none; }
}

@media (max-width: 820px) {
  .kw-arbor-scope { --u: 1px; }
  .kw-arbor-scope header { padding: 14px 16px 0; }
  .kw-arbor-scope .logo { font-size: 14px; gap: 6px; }
  .kw-arbor-scope .logo img { width: 20px; height: 20px; }
  .kw-arbor-scope nav a:not(.pill) { display: none; }
  .kw-arbor-scope .pill { height: 30px; padding: 0 14px; font-size: 10px; }
  .kw-arbor-scope .hero { padding: 0 16px; transform: translateY(-48%); }
  .kw-arbor-scope h1 { font-size: clamp(26px, 8vw, 42px); white-space: normal; }
  .kw-arbor-scope .cap { margin-top: 6px; font-size: 11.5px; }
  .kw-arbor-scope .go { margin-top: 8px; width: 32px; height: 32px; }
  .kw-arbor-scope .go svg { width: 14px; height: 14px; }
  .kw-arbor-scope .corner {
    left: 16px;
    right: 16px;
    bottom: 8px;
    justify-content: center;
    font-size: 9.5px;
    gap: 10px;
  }
  .kw-arbor-scope .corner i { height: 13px; }
  .kw-arbor-scope .sound svg { width: 17px; height: 17px; }
}
`;

/**
 * Kitwosd-themed Hanging Canopy WebGL Hero + Falling Petals mounted on the left Contact panel.
 * Uses the website's #F8FAFC / #0F172A / #22409A palette across the canopy, petals, and UI.
 */
export default function StudioPanel() {
  const threeRef = useRef(null);
  const petalsRef = useRef(null);
  const arborRef = useRef(null);

  const [loaderGone, setLoaderGone] = useState(false);
  const [uiOn, setUiOn] = useState(false);
  const [soundOn, setSoundOn] = useState(false);

  useEffect(() => {
    const query = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const onChange = () => arborRef.current?.setReduced(query.matches);
    query?.addEventListener?.('change', onChange);
    return () => query?.removeEventListener?.('change', onChange);
  }, []);

  useEffect(() => {
    const threeContainer = threeRef.current;
    const petalsCanvas = petalsRef.current;
    if (!threeContainer || !petalsCanvas) return undefined;

    const handle = mountLilacArbor({
      threeContainer,
      petalsCanvas,
      reduced: prefersReducedMotion(),
      onReady: () => setLoaderGone(true),
      onIntroShown: () => setUiOn(true),
    });
    arborRef.current = handle;

    return () => {
      handle?.destroy();
      arborRef.current = null;
    };
  }, []);

  const focusContact = (e) => {
    e.preventDefault();
    document.getElementById('contact-name')?.focus({ preventScroll: true });
  };

  const handleToggleSound = () => {
    if (!arborRef.current) return;
    setSoundOn(arborRef.current.toggleSound());
  };

  return (
    <div className="kw-arbor-scope font-service relative h-[155px] overflow-hidden border-b border-[#E2E8F0] sm:h-[190px] lg:col-span-6 lg:h-full lg:border-b-0 lg:border-r">
      <style>{SCOPED_CSS}</style>

      <div id="valley" className="la-valley" aria-hidden="true">
        <div ref={threeRef} className="js-canvas-container" />
      </div>

      <canvas ref={petalsRef} id="petals" className="la-petals" aria-hidden="true" />

      <div className={`la-ui${uiOn ? ' on' : ''}`} id="ui">
        <header>
          <a
            className="logo font-display"
            href={SITE_INFO.mapUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={SITE_INFO.brand}
          >
            <img src={SITE_INFO.logo} alt="" />
            <span>{SITE_INFO.brand}</span>
          </a>
          <nav aria-label="Main">
            <Link to="/services">Services</Link>
            <Link to="/courses">Courses</Link>
            <a className="pill" href="#contact-name" onClick={focusContact}>
              Send Inquiry
            </a>
          </nav>
        </header>

        <section className="hero">
          <h1 className="font-display">Built with light.</h1>
          <p className="cap">
            Software engineering, growth &amp; Edu-kit
            <br />
            in Lalitpur, Nepal.
          </p>
          <a
            className="go"
            href="#contact-name"
            id="go"
            aria-label="Start your message"
            onClick={focusContact}
            onPointerEnter={() => arborRef.current?.setHover(true)}
            onPointerLeave={() => arborRef.current?.setHover(false)}
            onFocus={() => arborRef.current?.setHover(true)}
            onBlur={() => arborRef.current?.setHover(false)}
          >
            <svg viewBox="0 0 24 24">
              <path d="M4 12h16M14 6l6 6-6 6" />
            </svg>
          </a>
        </section>

        <div className="corner">
          <span>Scroll to wander</span>
          <i />
          <button
            type="button"
            className="sound"
            id="sound"
            aria-pressed={soundOn}
            aria-label="Ambient sound"
            onClick={handleToggleSound}
          >
            <svg viewBox="0 0 24 24">
              <path d="M4 9.5v5h3.5L12 18V6L7.5 9.5Z" />
              <path className="w" d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />
              <path className="x" d="m16 10 4 4m0-4-4 4" />
            </svg>
          </button>
        </div>
      </div>

      <div className={`la-loader${loaderGone ? ' gone' : ''}`} id="loader" aria-hidden="true">
        <span />
      </div>
    </div>
  );
}
