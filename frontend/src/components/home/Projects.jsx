import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { PROJECTS } from '../../data/kitwosd';
import { useEmbersReveal } from '../../utils/embers';
import { CornerBrackets, SectionHeader, UpRightArrow } from '../Primitives';

const ACTIVE_SPRING = { type: 'spring', stiffness: 420, damping: 32, mass: 0.7 };

/**
 * Daylight sky-alabaster architectural Projects gallery pairing Embers mask
 * reveals, 55-keyframe settle cards, and .9s ease-out photography hover zoom.
 */
export default function Projects({ onSelectSection }) {
  const sectionRef = useEmbersReveal();
  const [activeId, setActiveId] = useState(PROJECTS[0].id);
  const activeProject = PROJECTS.find((p) => p.id === activeId) || PROJECTS[0];

  return (
    <section
      id="projects"
      ref={sectionRef}
      aria-labelledby="projects-heading"
      className="kw-embers-section relative overflow-hidden border-b border-[#E2E8F0] bg-[#EFF6FF]/65 py-14 sm:py-20 lg:py-28"
    >
      <div className="mx-auto max-w-[1340px] px-4 sm:px-6 lg:px-10">
        <SectionHeader
          index="02"
          eyebrow="Recently completed work"
          headingId="projects-heading"
          title="Our latest"
          accent="projects."
          ruleClassName="from-[#22409A]/40 via-[#CBD5E1] to-transparent"
          action={
            <button
              type="button"
              onClick={() => onSelectSection?.('contact')}
              className="group inline-flex h-11 items-center gap-2 rounded-xl border border-[#22409A]/30 bg-white px-5 font-display text-[13px] font-bold uppercase tracking-[0.08em] text-[#22409A] transition-colors duration-200 hover:bg-[#22409A] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A]"
            >
              <span>Start a build</span>
              <UpRightArrow className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </button>
          }
        />

        {/* Interactive Split Architectural Showcase */}
        <div className="mt-10 grid gap-8 lg:grid-cols-12 lg:items-stretch">
          {/* Left 5 Cols: Selector List */}
          <div className="space-y-3 lg:col-span-5">
            {PROJECTS.map((project, idx) => {
              const isSelected = project.id === activeProject.id;
              return (
                <button
                  key={project.id}
                  type="button"
                  data-embers="settle"
                  data-lag={idx * 90}
                  data-dist="84"
                  aria-pressed={isSelected}
                  onMouseEnter={() => setActiveId(project.id)}
                  onFocus={() => setActiveId(project.id)}
                  onClick={() => setActiveId(project.id)}
                  className="relative flex w-full items-start justify-between gap-4 rounded-2xl border border-[#E2E8F0] bg-white/80 px-5 py-4 text-left transition-colors duration-200 hover:border-[#22409A]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A]"
                >
                  {isSelected && (
                    <motion.span
                      layoutId="kw-project-bg"
                      transition={ACTIVE_SPRING}
                      className="pointer-events-none absolute inset-0 rounded-2xl border border-[#22409A]/40 bg-white shadow-[0_18px_40px_-18px_rgba(34,64,154,0.2)]"
                      aria-hidden="true"
                    />
                  )}
                  {isSelected && (
                    <motion.span
                      layoutId="kw-project-rail"
                      transition={ACTIVE_SPRING}
                      className="pointer-events-none absolute bottom-4 left-1 top-4 w-[2.5px] rounded-full bg-[#22409A]"
                      aria-hidden="true"
                    />
                  )}

                  <div className="relative z-10 min-w-0 pl-1">
                    <span className="font-display text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#22409A]">
                      {project.category}
                    </span>
                    <h3 className="kw-stage-archivo mt-1 text-[16.5px] font-semibold uppercase tracking-[-0.01em] text-[#0F172A]">
                      {project.title}
                    </h3>
                  </div>

                  <span
                    className={`kw-stage-archivo relative z-10 shrink-0 text-[22px] font-light leading-none ${
                      isSelected ? 'text-[#22409A]' : 'text-[#94A3B8]'
                    }`}
                  >
                    0{idx + 1}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Right 7 Cols: Active Photography & Spec Frame */}
          <div data-embers="settle" data-lag="180" data-dist="110" className="lg:col-span-7">
            <div className="kw-stage-card relative flex h-full flex-col overflow-hidden rounded-2xl border border-[#CBD5E1] bg-white shadow-[0_28px_64px_-24px_rgba(15,23,42,0.16)]">
              <CornerBrackets className="z-20 !opacity-70" topOnly />

              <div className="relative h-48 overflow-hidden bg-[#E2E8F0] sm:h-64">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.img
                    key={activeProject.id}
                    src={activeProject.image}
                    alt={activeProject.title}
                    loading="lazy"
                    initial={{ opacity: 0, scale: 1.07 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                    className="kw-stage-card-img h-full w-full object-cover"
                  />
                </AnimatePresence>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0F172A]/60 via-transparent to-transparent"
                />
                <span className="absolute bottom-3 left-3 max-w-[calc(100%-1.5rem)] rounded-md bg-white/92 px-3 py-1 font-display text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#22409A] backdrop-blur-md sm:bottom-4 sm:left-5 sm:max-w-none sm:text-[11px] sm:tracking-[0.14em]">
                  {activeProject.outcome}
                </span>
              </div>

              <div className="flex flex-1 flex-col justify-between p-5 sm:p-8">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={activeProject.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.24, ease: [0.33, 1, 0.68, 1] }}
                  >
                    <h3 className="kw-stage-archivo text-[clamp(1.45rem,2.4vw,1.95rem)] font-semibold uppercase tracking-[-0.02em] text-[#0F172A]">
                      {activeProject.title}
                    </h3>
                    <p className="mt-3 text-[14.5px] leading-relaxed text-[#475569]">
                      {activeProject.summary}
                    </p>
                  </motion.div>
                </AnimatePresence>

                <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-[#E2E8F0] pt-5">
                  {activeProject.stack.map((tech) => (
                    <span
                      key={tech}
                      className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1 font-display text-[12px] font-bold text-[#0F172A]"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
