import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ABOUT_PAGE_CONTENT,
  ABOUT_SUMMARIES,
  MEDIA,
  SERVICES,
} from '../../data/kitwosd';
import { useContentSnapshot } from '../../admin/contentStore';
import { ArrowRight } from '../../components/Primitives';
import { mountLilacArbor } from '../../utils/canopyArbor';
import { EASE_OUT, prefersReducedMotion } from '../../utils/embers';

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

function SectionHeading({ title, description }) {
  return (
    <div className="max-w-[760px]">
      <h2 className="font-display text-3xl font-semibold leading-tight tracking-[-0.045em] text-[#111827] sm:text-4xl lg:text-5xl">
        {title}
      </h2>
      {description && (
        <p className="mt-4 max-w-[650px] text-base leading-7 text-[#526078] sm:text-lg sm:leading-8">
          {description}
        </p>
      )}
    </div>
  );
}

function AboutPage() {
  const content = useContentSnapshot();
  const page = content.aboutPage || content.about?.page || ABOUT_PAGE_CONTENT;
  const { hero, story, purpose, divisions, contact } = page;
  const summaries = content.about?.summaries || ABOUT_SUMMARIES;
  const businessServices = getBusinessServices();
  const sceneRef = useRef(null);
  const petalsRef = useRef(null);
  const arborRef = useRef(null);
  const [loaderGone, setLoaderGone] = useState(false);
  const [introShown, setIntroShown] = useState(false);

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
            <h1
              id="about-hero-heading"
              className="font-display mt-4 text-[clamp(2.35rem,6.1vw,5.4rem)] font-semibold leading-[1.01] tracking-[-0.06em] text-[#111827]"
            >
              {hero.title}
            </h1>
            <p className="mt-5 max-w-[700px] text-sm leading-6 text-[#475569] sm:text-base sm:leading-7 md:text-lg">
              {hero.description}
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
      </section>

      <section id="about-story" className="scroll-mt-[var(--header-h)] px-5 py-16 sm:px-8 sm:py-24 lg:px-10">
        <div className="mx-auto grid max-w-[1200px] items-center gap-10 lg:grid-cols-12 lg:gap-16">
          <Reveal className="lg:col-span-6">
            <h2 className="font-display text-3xl font-semibold leading-tight tracking-[-0.045em] text-[#111827] sm:text-5xl">
              {story.title}
            </h2>
            <p className="mt-5 text-base leading-7 text-[#526078] sm:text-lg sm:leading-8">
              {story.firstParagraph}
            </p>
            <p className="mt-4 text-base leading-7 text-[#526078] sm:text-lg sm:leading-8">
              {story.secondParagraph}
            </p>
          </Reveal>
          <Reveal className="relative lg:col-span-6" delay={0.1}>
            <div className="relative ml-auto max-w-[550px]">
              <img
                src={story.image || MEDIA.tableCollab}
                alt={story.imageAlt}
                loading="lazy"
                className="aspect-[1.18] w-full object-cover"
              />
              <div className="absolute -bottom-5 left-0 max-w-[280px] border-l-2 border-[#22409A] bg-white px-5 py-4 shadow-[0_16px_40px_-24px_rgba(15,23,42,.35)] sm:-left-7 sm:max-w-[330px]">
                <p className="font-display text-sm font-semibold leading-6 text-[#193879] sm:text-base">
                  {story.callout}
                </p>
              </div>
              <span className="absolute -right-2 -top-2 -z-10 h-full w-full border border-[#BFCFEA] sm:-right-4 sm:-top-4" aria-hidden="true" />
            </div>
          </Reveal>
        </div>
      </section>

      <section className="border-y border-[#E2E8F0] bg-[linear-gradient(180deg,#FFFFFF_0%,#F7F9FD_100%)] px-5 py-16 sm:px-8 sm:py-20 lg:px-10">
        <div className="mx-auto max-w-[1200px]">
          <Reveal>
            <SectionHeading
              title={purpose.title}
              description={purpose.description}
            />
          </Reveal>
          <div className="mt-10 grid items-stretch gap-4 lg:grid-cols-3">
            {[
              { number: '01', label: purpose.missionLabel, title: purpose.missionTitle, description: purpose.missionDescription },
              { number: '02', label: purpose.visionLabel, title: purpose.visionTitle, description: purpose.visionDescription },
              { number: '03', label: purpose.valuesLabel, title: purpose.valuesTitle, description: purpose.valuesDescription },
            ].map((item, index) => (
              <Reveal key={item.number} delay={index * 0.07} className="h-full">
                <article className="group relative flex h-full min-h-[220px] flex-col overflow-hidden rounded-[22px] border border-[#DCE4F0] bg-white p-6 shadow-[0_14px_38px_-30px_rgba(15,23,42,.35)] transition duration-300 hover:-translate-y-1 hover:border-[#B8C9EA] hover:shadow-[0_22px_46px_-30px_rgba(34,64,154,.28)] sm:p-7">
                  <span className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#22409A] via-[#7897DC] to-transparent" aria-hidden="true" />
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-display text-[11px] font-extrabold uppercase tracking-[.17em] text-[#2449A3]">{item.label}</p>
                    <span className="grid h-8 w-8 place-items-center rounded-full bg-[#EEF3FC] text-[10px] font-extrabold text-[#2449A3]">{item.number}</span>
                  </div>
                  <h3 className="font-display mt-5 text-xl font-semibold leading-snug tracking-[-0.025em] text-[#111827]">{item.title}</h3>
                  <p className="mt-3 text-left text-sm leading-7 text-[#526078] sm:text-[15px]">{item.description}</p>
                </article>
              </Reveal>
            ))}
          </div>
          <div className="mt-10">
            <div className="mb-4 flex items-end justify-between gap-4 border-b border-[#DCE4F0] pb-3">
              <div>
                <p className="font-display text-[11px] font-extrabold uppercase tracking-[.17em] text-[#2449A3]">The principles we share</p>
                <h3 className="font-display mt-1 text-xl font-semibold tracking-[-0.03em] text-[#111827] sm:text-2xl">Our values in practice</h3>
              </div>
              <span className="hidden rounded-full border border-[#DCE4F0] bg-white px-3 py-1.5 text-xs font-bold text-[#526078] sm:inline-flex">{purpose.values.length} values</span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {purpose.values.map((value, index) => (
              <Reveal key={value.title} delay={index * 0.035} className="h-full">
                <article className="flex h-full min-h-[142px] flex-col rounded-2xl border border-[#DCE4F0] bg-white p-4 text-left shadow-[0_8px_24px_-22px_rgba(15,23,42,.45)] transition duration-200 hover:-translate-y-0.5 hover:border-[#B8C9EA] hover:shadow-[0_16px_28px_-22px_rgba(34,64,154,.3)]">
                  <span className="mb-3 h-1 w-9 rounded-full bg-[#2449A3]" aria-hidden="true" />
                  <h4 className="font-display text-sm font-bold leading-snug text-[#111827]">{value.title}</h4>
                  <p className="mt-2 text-xs leading-5 text-[#64748B] sm:text-[13px]">{value.description}</p>
                </article>
              </Reveal>
            ))}
            </div>
          </div>
        </div>
      </section>

      <section className="px-5 py-16 sm:px-8 sm:py-24 lg:px-10">
        <div className="mx-auto max-w-[1200px]">
          <Reveal>
            <SectionHeading
              title={divisions.title}
              description={divisions.description}
            />
          </Reveal>
          <div className="mt-10 space-y-8">
            <Reveal>
              <article className="grid overflow-hidden border border-[#DCE4F0] bg-white md:grid-cols-2">
                <div className="relative min-h-[260px] md:min-h-[380px]">
                  <img
                    src={divisions.companyImage || MEDIA.studioWide}
                    alt={divisions.companyImageAlt}
                    loading="lazy"
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                  <span className="absolute bottom-4 left-4 bg-white/95 px-3 py-2 font-display text-xs font-bold uppercase tracking-[0.12em] text-[#22409A]">
                    {divisions.companyTag}
                  </span>
                </div>
                <div className="flex flex-col justify-center p-6 sm:p-9 lg:p-12">
                  <h3 className="font-display text-2xl font-semibold tracking-[-0.035em] text-[#111827] sm:text-3xl">
                    {divisions.companyTitle}
                  </h3>
                  <p className="mt-4 text-sm leading-7 text-[#526078] sm:text-base">
                    {summaries.company}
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
                    {divisions.companyLink} <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </article>
            </Reveal>
            <Reveal delay={0.08}>
              <article className="grid overflow-hidden border border-[#DCE4F0] bg-[#EEF3FB] md:grid-cols-2">
                <div className="relative min-h-[260px] md:order-2 md:min-h-[380px]">
                  <img
                    src={divisions.edukitImage || MEDIA.cohortLab}
                    alt={divisions.edukitImageAlt}
                    loading="lazy"
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                  <span className="absolute bottom-4 left-4 bg-white/95 px-3 py-2 font-display text-xs font-bold uppercase tracking-[0.12em] text-[#22409A]">
                    {divisions.edukitTag}
                  </span>
                </div>
                <div className="flex flex-col justify-center p-6 sm:p-9 lg:p-12">
                  <h3 className="font-display text-2xl font-semibold tracking-[-0.035em] text-[#111827] sm:text-3xl">
                    {divisions.edukitTitle}
                  </h3>
                  <p className="mt-4 text-sm leading-7 text-[#526078] sm:text-base">
                    {summaries.edukit}
                  </p>
                  <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm text-[#334155]">
                    {divisions.edukitFocus.map((focus) => (
                      <li key={focus} className="flex items-center gap-2">
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#22409A]" aria-hidden="true" />
                        {focus}
                      </li>
                    ))}
                  </ul>
                  <Link to="/courses" className="font-display mt-7 inline-flex w-fit items-center gap-2 text-sm font-bold text-[#22409A] transition hover:gap-3">
                    {divisions.edukitLink} <ArrowRight className="h-4 w-4" />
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
            <h2 className="font-display mt-2 text-2xl font-semibold tracking-[-0.03em] sm:text-3xl">
              {contact.title}
            </h2>
            <p className="mt-2 max-w-[620px] text-sm leading-6 text-white/75">
              {contact.description}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/contact"
              className="inline-flex shrink-0 items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-bold text-[#193879] transition hover:-translate-y-0.5 hover:bg-[#EAF0FC]"
            >
              {contact.contactLink} <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/services"
              className="inline-flex shrink-0 items-center gap-2 rounded-full border border-white/40 px-5 py-3 text-sm font-bold text-white transition hover:-translate-y-0.5 hover:bg-white/10"
            >
              {contact.servicesLink} <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </Reveal>
      </section>
    </main>
  );
}

export default AboutPage;
