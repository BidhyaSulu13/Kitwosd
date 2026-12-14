import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ABOUT_SUMMARIES,
  MEDIA,
  SERVICES,
} from '../data/kitwosd';
import { ArrowRight } from '../components/Primitives';
import { mountLilacArbor } from '../utils/canopyArbor';
import { EASE_OUT, prefersReducedMotion } from '../utils/embers';

const CANOPY_STYLES = `
.kw-about-canopy {
  position: relative;
  isolation: isolate;
  height: min(860px, max(580px, calc(100svh - var(--header-h))));
  overflow: hidden;
  background: #f8fafc;
}
.kw-about-canopy .kw-about-stage,
.kw-about-canopy .kw-about-stage > div,
.kw-about-canopy .kw-about-petals,
.kw-about-canopy .kw-about-wash,
.kw-about-canopy .kw-about-loader,
.kw-about-canopy .kw-about-copy {
  position: absolute;
  inset: 0;
}
.kw-about-canopy .kw-about-stage { z-index: 0; }
.kw-about-canopy .kw-about-stage > div { width: 100%; height: 100%; }
.kw-about-canopy .kw-about-petals {
  z-index: 1;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
.kw-about-canopy .kw-about-wash {
  z-index: 2;
  pointer-events: none;
  background:
    radial-gradient(ellipse at center, rgba(248,250,252,.44) 0%, rgba(248,250,252,.2) 34%, rgba(248,250,252,.04) 76%),
    linear-gradient(180deg, rgba(248,250,252,.24), rgba(248,250,252,.02) 34%, rgba(248,250,252,.2));
}
.kw-about-canopy .kw-about-copy {
  z-index: 3;
  display: grid;
  place-items: center;
  padding: 88px 24px 70px;
  opacity: 0;
  pointer-events: none;
  transition: opacity 1.6s ease;
}
.kw-about-canopy .kw-about-copy.is-visible { opacity: 1; }
.kw-about-canopy .kw-about-copy > * { pointer-events: auto; }
.kw-about-canopy .kw-about-loader {
  z-index: 4;
  display: grid;
  place-items: center;
  background: #f8fafc;
  pointer-events: none;
  opacity: 1;
  transition: opacity .8s ease;
}
.kw-about-canopy .kw-about-loader.is-gone { opacity: 0; }
.kw-about-canopy .kw-about-loader span {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: #22409a;
  animation: kw-about-pulse 1.2s ease-in-out infinite;
}
.kw-about-canopy .kw-about-corner {
  position: absolute;
  z-index: 4;
  right: 32px;
  bottom: 28px;
  display: flex;
  align-items: center;
  gap: 14px;
  color: #475569;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: .14em;
  text-transform: uppercase;
}
.kw-about-canopy .kw-about-corner i {
  width: 1px;
  height: 20px;
  background: #cbd5e1;
}
.kw-about-canopy .kw-about-sound {
  display: grid;
  place-items: center;
  padding: 0;
  border: 0;
  background: transparent;
  color: #22409a;
  cursor: pointer;
}
.kw-about-canopy .kw-about-sound svg {
  width: 22px;
  height: 22px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.7;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.kw-about-canopy .kw-about-sound[aria-pressed="false"] .sound-waves { display: none; }
.kw-about-canopy .kw-about-sound[aria-pressed="true"] .sound-cross { display: none; }
@keyframes kw-about-pulse {
  0%, 100% { transform: scale(1); opacity: 1; }
  50% { transform: scale(.4); opacity: .35; }
}
@media (prefers-reduced-motion: reduce) {
  .kw-about-canopy .kw-about-loader span { animation: none; }
  .kw-about-canopy .kw-about-copy { transition: none; }
}
@media (max-width: 640px) {
  .kw-about-canopy { height: min(760px, max(540px, calc(100svh - var(--header-h)))); }
  .kw-about-canopy .kw-about-copy { padding: 82px 20px 72px; }
  .kw-about-canopy .kw-about-corner {
    left: 20px;
    right: 20px;
    bottom: 18px;
    justify-content: center;
    gap: 10px;
    font-size: 9px;
  }
  .kw-about-canopy .kw-about-corner i { height: 15px; }
  .kw-about-canopy .kw-about-sound svg { width: 18px; height: 18px; }
}
`;

const VALUES = [
  ['Innovation', 'Explore thoughtful ideas and useful technology.'],
  ['Integrity', 'Build trust through honest, clear communication.'],
  ['Collaboration', 'Work closely with clients, learners, and teams.'],
  ['Quality', 'Care about the details from planning to delivery.'],
  ['Continuous learning', 'Keep growing skills as technology evolves.'],
];

const getBusinessServices = () => ['web-development', 'app-development', 'digital-marketing', 'it-consultation']
  .map((id) => SERVICES.find((service) => service.id === id))
  .filter(Boolean);

function Reveal({ children, className = '', delay = 0 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.55, delay, ease: EASE_OUT }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

function SectionHeading({ eyebrow, title, description, light = false }) {
  return (
    <div className="max-w-[760px]">
      <p className={`font-display text-xs font-bold uppercase tracking-[0.18em] ${light ? 'text-[#BFD2FF]' : 'text-[#22409A]'}`}>
        {eyebrow}
      </p>
      <h2 className={`font-display mt-3 text-3xl font-semibold leading-tight tracking-[-0.045em] sm:text-4xl lg:text-5xl ${light ? 'text-white' : 'text-[#111827]'}`}>
        {title}
      </h2>
      {description && (
        <p className={`mt-4 max-w-[650px] text-base leading-7 sm:text-lg sm:leading-8 ${light ? 'text-white/75' : 'text-[#526078]'}`}>
          {description}
        </p>
      )}
    </div>
  );
}

function AboutPage() {
  const businessServices = getBusinessServices();
  const sceneRef = useRef(null);
  const petalsRef = useRef(null);
  const arborRef = useRef(null);
  const [loaderGone, setLoaderGone] = useState(false);
  const [introShown, setIntroShown] = useState(false);
  const [soundOn, setSoundOn] = useState(false);

  useEffect(() => {
    const query = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const onChange = () => arborRef.current?.setReduced(query.matches);
    query?.addEventListener?.('change', onChange);

    return () => query?.removeEventListener?.('change', onChange);
  }, []);

  useEffect(() => {
    if (!sceneRef.current || !petalsRef.current) return undefined;

    const arbor = mountLilacArbor({
      threeContainer: sceneRef.current,
      petalsCanvas: petalsRef.current,
      reduced: prefersReducedMotion(),
      onReady: () => setLoaderGone(true),
      onIntroShown: () => setIntroShown(true),
    });

    arborRef.current = arbor;
    if (!arbor) {
      setLoaderGone(true);
      setIntroShown(true);
    }

    return () => {
      arbor?.destroy();
      arborRef.current = null;
    };
  }, []);

  const toggleSound = () => {
    if (arborRef.current) setSoundOn(arborRef.current.toggleSound());
  };

  return (
    <main className="bg-[#F8FAFC] pt-[var(--header-h)] text-[#0F172A]">
      <section className="kw-about-canopy" aria-labelledby="about-hero-heading">
        <style>{CANOPY_STYLES}</style>
        <div className="kw-about-stage" aria-hidden="true">
          <div ref={sceneRef} className="js-canvas-container" />
        </div>
        <canvas ref={petalsRef} className="kw-about-petals" aria-hidden="true" />
        <div className="kw-about-wash" aria-hidden="true" />

        <div className={`kw-about-copy${introShown ? ' is-visible' : ''}`}>
          <div className="mx-auto flex max-w-[1060px] flex-col items-center text-center">
            <p className="font-display text-[11px] font-bold uppercase tracking-[0.2em] text-[#22409A] sm:text-xs">
              Kitwosd IT Support Center <span className="px-1 text-[#94A3B8]">+</span> Edu-kit
            </p>
            <h1
              id="about-hero-heading"
              className="font-display mt-4 text-[clamp(2.35rem,6.1vw,5.4rem)] font-semibold leading-[1.01] tracking-[-0.06em] text-[#111827]"
            >
              Technology that empowers businesses. Education that builds futures.
            </h1>
            <p className="mt-5 max-w-[700px] text-sm leading-6 text-[#475569] sm:text-base sm:leading-7 md:text-lg">
              Kitwosd brings practical technology and practical learning together—helping
              organizations move forward while preparing people to grow in a digital world.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/services"
                onPointerEnter={() => arborRef.current?.setHover(true)}
                onPointerLeave={() => arborRef.current?.setHover(false)}
                onFocus={() => arborRef.current?.setHover(true)}
                onBlur={() => arborRef.current?.setHover(false)}
                className="inline-flex items-center gap-3 rounded-full bg-[#22409A] px-6 py-3 text-sm font-semibold text-white shadow-[0_14px_30px_-12px_rgba(34,64,154,.55)] transition hover:-translate-y-0.5 hover:bg-[#1B397F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A] focus-visible:ring-offset-2"
              >
                Explore our services
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/contact"
                className="inline-flex items-center gap-3 rounded-full border border-[#CBD5E1] bg-white/80 px-6 py-3 text-sm font-semibold text-[#193879] transition hover:-translate-y-0.5 hover:border-[#22409A] hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A] focus-visible:ring-offset-2"
              >
                Get in touch
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>

        <div className={`kw-about-loader${loaderGone ? ' is-gone' : ''}`} aria-hidden="true">
          <span />
        </div>

        <div className="kw-about-corner">
          <span>Scroll to explore</span>
          <i aria-hidden="true" />
          <button
            type="button"
            className="kw-about-sound"
            aria-pressed={soundOn}
            aria-label={soundOn ? 'Mute ambient sound' : 'Enable ambient sound'}
            onClick={toggleSound}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 9.5v5h3.5L12 18V6L7.5 9.5Z" />
              <path className="sound-waves" d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />
              <path className="sound-cross" d="m16 10 4 4m0-4-4 4" />
            </svg>
          </button>
        </div>
      </section>

      <section id="about-story" className="scroll-mt-[var(--header-h)] px-5 py-16 sm:px-8 sm:py-24 lg:px-10">
        <div className="mx-auto grid max-w-[1200px] items-center gap-10 lg:grid-cols-12 lg:gap-16">
          <Reveal className="lg:col-span-6">
            <p className="font-display text-xs font-bold uppercase tracking-[0.18em] text-[#22409A]">
              Who we are
            </p>
            <h2 className="font-display mt-3 text-3xl font-semibold leading-tight tracking-[-0.045em] text-[#111827] sm:text-5xl">
              One company. Two ways to move forward.
            </h2>
            <p className="mt-5 text-base leading-7 text-[#526078] sm:text-lg sm:leading-8">
              Kitwosd connects technology services with education. Our IT Support Center works
              alongside businesses to turn needs into useful digital solutions. Through Edu-kit,
              learners build practical IT skills and get guidance for the steps ahead.
            </p>
            <p className="mt-4 text-base leading-7 text-[#526078] sm:text-lg sm:leading-8">
              We focus on solving real problems with thoughtful technology, clear collaboration,
              and learning that connects to practice. That shared purpose—helping people and
              organizations grow—is what brings our two divisions together.
            </p>
          </Reveal>
          <Reveal className="relative lg:col-span-6" delay={0.1}>
            <div className="relative ml-auto max-w-[550px]">
              <img
                src={MEDIA.tableCollab}
                alt="A team working together around a table"
                loading="lazy"
                className="aspect-[1.18] w-full object-cover"
              />
              <div className="absolute -bottom-5 left-0 max-w-[280px] border-l-2 border-[#22409A] bg-white px-5 py-4 shadow-[0_16px_40px_-24px_rgba(15,23,42,.35)] sm:-left-7 sm:max-w-[330px]">
                <p className="font-display text-sm font-semibold leading-6 text-[#193879] sm:text-base">
                  Practical technology. Learning with purpose.
                </p>
              </div>
              <span className="absolute -right-2 -top-2 -z-10 h-full w-full border border-[#BFCFEA] sm:-right-4 sm:-top-4" aria-hidden="true" />
            </div>
          </Reveal>
        </div>
      </section>

      <section className="border-y border-[#E2E8F0] bg-white px-5 py-16 sm:px-8 sm:py-20 lg:px-10">
        <div className="mx-auto max-w-[1200px]">
          <Reveal>
            <SectionHeading
              eyebrow="What guides us"
              title="Purpose, direction, and the values behind our work."
              description="We bring the same intent to a client project, a learner's first portfolio, and the support that follows."
            />
          </Reveal>
          <div className="mt-10 grid gap-8 border-t border-[#DCE4F0] pt-8 md:grid-cols-3 md:gap-10">
            <Reveal>
              <p className="font-display text-xs font-bold uppercase tracking-[0.16em] text-[#22409A]">Our mission</p>
              <h3 className="font-display mt-3 text-xl font-semibold text-[#111827]">Create meaningful opportunity.</h3>
              <p className="mt-3 text-sm leading-7 text-[#526078] sm:text-base">
                Deliver reliable technology solutions and practical education that create
                meaningful opportunities.
              </p>
            </Reveal>
            <Reveal delay={0.08}>
              <p className="font-display text-xs font-bold uppercase tracking-[0.16em] text-[#22409A]">Our vision</p>
              <h3 className="font-display mt-3 text-xl font-semibold text-[#111827]">Connect innovation with growth.</h3>
              <p className="mt-3 text-sm leading-7 text-[#526078] sm:text-base">
                Become a trusted organization connecting technological innovation with education
                and professional growth.
              </p>
            </Reveal>
            <Reveal delay={0.16}>
              <p className="font-display text-xs font-bold uppercase tracking-[0.16em] text-[#22409A]">Our core values</p>
              <h3 className="font-display mt-3 text-xl font-semibold text-[#111827]">How we work, together.</h3>
              <p className="mt-3 text-sm leading-7 text-[#526078]">
                Innovation, integrity, collaboration, quality, and continuous learning guide
                how we build, teach, and work together.
              </p>
            </Reveal>
          </div>
          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {VALUES.map(([value, detail], index) => (
              <Reveal key={value} delay={index * 0.04}>
                <div className="h-full border-t-2 border-[#DCE4F0] py-4 transition-colors hover:border-[#22409A]">
                  <h3 className="font-display text-sm font-bold text-[#111827]">{value}</h3>
                  <p className="mt-2 text-xs leading-5 text-[#64748B]">{detail}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="px-5 py-16 sm:px-8 sm:py-24 lg:px-10">
        <div className="mx-auto max-w-[1200px]">
          <Reveal>
            <SectionHeading
              eyebrow="Two complementary divisions"
              title="Technology and education, moving in the same direction."
              description="Each division has its own focus. Both are grounded in practical work, lasting support, and helping people make progress."
            />
          </Reveal>
          <div className="mt-10 space-y-8">
            <Reveal>
              <article className="grid overflow-hidden border border-[#DCE4F0] bg-white md:grid-cols-2">
                <div className="relative min-h-[260px] md:min-h-[380px]">
                  <img
                    src={MEDIA.studioWide}
                    alt="A collaborative technology workspace"
                    loading="lazy"
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                  <span className="absolute bottom-4 left-4 bg-white/95 px-3 py-2 font-display text-xs font-bold uppercase tracking-[0.12em] text-[#22409A]">
                    Digital solutions
                  </span>
                </div>
                <div className="flex flex-col justify-center p-6 sm:p-9 lg:p-12">
                  <p className="font-display text-xs font-bold uppercase tracking-[0.18em] text-[#22409A]">
                    01 / IT Support Center
                  </p>
                  <h3 className="font-display mt-3 text-2xl font-semibold tracking-[-0.035em] text-[#111827] sm:text-3xl">
                    Kitwosd IT Support Center
                  </h3>
                  <p className="mt-4 text-sm leading-7 text-[#526078] sm:text-base">
                    {ABOUT_SUMMARIES.company}
                  </p>
                  <ul className="mt-6 grid gap-2 text-sm text-[#334155] sm:grid-cols-2">
                    {businessServices.map((service) => (
                      <li key={service.id} className="flex items-center gap-2">
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#22409A]" aria-hidden="true" />
                        {service.label}
                      </li>
                    ))}
                  </ul>
                  <Link to="/services" className="font-display mt-7 inline-flex w-fit items-center gap-2 text-sm font-bold text-[#22409A] transition hover:gap-3">
                    Explore our services <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </article>
            </Reveal>
            <Reveal delay={0.08}>
              <article className="grid overflow-hidden border border-[#DCE4F0] bg-[#EEF3FB] md:grid-cols-2">
                <div className="relative min-h-[260px] md:order-2 md:min-h-[380px]">
                  <img
                    src={MEDIA.cohortLab}
                    alt="Learners working together in a training session"
                    loading="lazy"
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                  <span className="absolute bottom-4 left-4 bg-white/95 px-3 py-2 font-display text-xs font-bold uppercase tracking-[0.12em] text-[#22409A]">
                    Learning by doing
                  </span>
                </div>
                <div className="flex flex-col justify-center p-6 sm:p-9 lg:p-12">
                  <p className="font-display text-xs font-bold uppercase tracking-[0.18em] text-[#22409A]">
                    02 / The Educational Hub
                  </p>
                  <h3 className="font-display mt-3 text-2xl font-semibold tracking-[-0.035em] text-[#111827] sm:text-3xl">
                    Edu-kit
                  </h3>
                  <p className="mt-4 text-sm leading-7 text-[#526078] sm:text-base">
                    {ABOUT_SUMMARIES.edukit}
                  </p>
                  <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm text-[#334155]">
                    {['IT training', 'Practical skill development', 'Career preparation', 'Mentorship', 'Professional development', 'Job placement assistance'].map((focus) => (
                      <li key={focus} className="flex items-center gap-2">
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#22409A]" aria-hidden="true" />
                        {focus}
                      </li>
                    ))}
                  </ul>
                  <Link to="/courses" className="font-display mt-7 inline-flex w-fit items-center gap-2 text-sm font-bold text-[#22409A] transition hover:gap-3">
                    Explore courses <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </article>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="px-5 pb-16 sm:px-8 sm:pb-24 lg:px-10">
        <Reveal className="mx-auto flex max-w-[1200px] flex-col items-start justify-between gap-6 bg-[#193879] px-7 py-9 text-white sm:px-10 sm:py-11 md:flex-row md:items-center">
          <div>
            <p className="font-display text-xs font-bold uppercase tracking-[0.18em] text-[#BFD2FF]">
              Based in Lalitpur, Nepal
            </p>
            <h2 className="font-display mt-2 text-2xl font-semibold tracking-[-0.03em] sm:text-3xl">
              Let’s build something meaningful together.
            </h2>
            <p className="mt-2 max-w-[620px] text-sm leading-6 text-white/75">
              Tell us what you’re working toward, whether it’s a digital project or a new skill.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/contact"
              className="inline-flex shrink-0 items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-bold text-[#193879] transition hover:-translate-y-0.5 hover:bg-[#EAF0FC]"
            >
              Contact us <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/services"
              className="inline-flex shrink-0 items-center gap-2 rounded-full border border-white/40 px-5 py-3 text-sm font-bold text-white transition hover:-translate-y-0.5 hover:bg-white/10"
            >
              Explore services <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </Reveal>
      </section>
    </main>
  );
}

export default AboutPage;
