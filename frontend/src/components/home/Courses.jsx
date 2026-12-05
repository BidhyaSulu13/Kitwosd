import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { NAV_ITEMS, SITE_INFO } from '../../data/kitwosd';
import { useEmbersReveal } from '../../utils/embers';
import { CornerBrackets, SectionHeader, UpRightArrow } from '../Primitives';

const PILL_SPRING = { type: 'spring', stiffness: 440, damping: 32, mass: 0.68 };

/**
 * Embers-choreographed IT Academy Courses band anchored to #courses.
 */
export default function Courses({ onSelectSection }) {
  const sectionRef = useEmbersReveal();
  const courses = NAV_ITEMS.find((item) => item.id === 'courses')?.panel?.items || [];
  const [selectedId, setSelectedId] = useState(courses[0]?.id || 'mern');
  const activeCourse = courses.find((c) => c.id === selectedId) || courses[0];

  return (
    <section
      id="courses"
      ref={sectionRef}
      aria-labelledby="courses-heading"
      className="kw-embers-section relative overflow-hidden border-b border-[#E2E8F0] bg-[#EFF6FF]/55 py-14 sm:py-20 lg:py-28"
    >
      <div className="mx-auto max-w-[1340px] px-4 sm:px-6 lg:px-10">
        <div className="grid items-start gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left 5 Cols */}
          <div className="lg:col-span-5">
            <SectionHeader
              compact
              index="04"
              eyebrow="Professional IT Training"
              headingId="courses-heading"
              title="Learn with active"
              accent="developers."
              description="Project-driven cohorts held at our center near Nabil Bank, Lalitpur — focused on production stacks, code reviews, and portfolio shipping."
            />

            <div className="mt-8 space-y-2">
              {courses.map((course, idx) => {
                const isSelected = course.id === activeCourse?.id;
                return (
                  <button
                    key={course.id}
                    type="button"
                    data-embers="settle"
                    data-lag={idx * 70}
                    data-dist="72"
                    aria-pressed={isSelected}
                    onClick={() => setSelectedId(course.id)}
                    onMouseEnter={() => setSelectedId(course.id)}
                    onFocus={() => setSelectedId(course.id)}
                    className="relative flex w-full items-center justify-between rounded-xl px-4 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A]"
                  >
                    {isSelected && (
                      <motion.span
                        layoutId="kw-course-pill"
                        transition={PILL_SPRING}
                        className="pointer-events-none absolute inset-0 rounded-xl border border-[#22409A]/30 bg-white shadow-[0_12px_28px_-14px_rgba(34,64,154,0.18)]"
                        aria-hidden="true"
                      />
                    )}
                    {isSelected && (
                      <motion.span
                        layoutId="kw-course-rail"
                        transition={PILL_SPRING}
                        className="pointer-events-none absolute bottom-2.5 left-1 top-2.5 w-[2.5px] rounded-full bg-[#22409A]"
                        aria-hidden="true"
                      />
                    )}

                    <span
                      className={`kw-stage-archivo relative z-10 pl-1 text-[13.5px] font-semibold uppercase tracking-[-0.01em] transition-colors sm:text-[15px] ${
                        isSelected ? 'text-[#22409A]' : 'text-[#0F172A]'
                      }`}
                    >
                      {course.label}
                    </span>
                    <span
                      className={`kw-stage-archivo relative z-10 text-[18px] font-light leading-none ${
                        isSelected ? 'text-[#22409A]' : 'text-[#94A3B8]'
                      }`}
                    >
                      0{idx + 1}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right 7 Cols: Curriculum Card */}
          <div data-embers="settle" data-lag="160" data-dist="108" className="lg:col-span-7">
            {activeCourse && (
              <div className="relative overflow-hidden rounded-2xl border border-[#CBD5E1] bg-white p-5 shadow-[0_28px_66px_-24px_rgba(15,23,42,0.15)] sm:p-8 lg:p-10">
                <CornerBrackets />

                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={activeCourse.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.24, ease: [0.33, 1, 0.68, 1] }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-4">
                      <span className="rounded-md bg-[#22409A]/10 px-3 py-1 font-display text-[11px] font-bold uppercase tracking-[0.15em] text-[#22409A]">
                        {activeCourse.specValue}
                      </span>
                      <span className="text-[12.5px] font-semibold text-[#64748B]">
                        Lalitpur Studio Cohort
                      </span>
                    </div>

                    <h3 className="kw-stage-archivo mt-6 text-[clamp(1.6rem,2.6vw,2.2rem)] font-semibold uppercase tracking-[-0.02em] text-[#0F172A]">
                      {activeCourse.label}
                    </h3>

                    <p className="mt-3 text-[15px] leading-relaxed text-[#475569]">
                      {activeCourse.desc} {activeCourse.note}
                    </p>

                    <div className="mt-7">
                      <span className="block font-display text-[11px] font-bold uppercase tracking-[0.16em] text-[#64748B]">
                        {activeCourse.specLabel}
                      </span>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {activeCourse.tags.map((tag, idx) => (
                          <motion.span
                            key={tag}
                            initial={{ opacity: 0, scale: 0.94 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{
                              delay: idx * 0.03,
                              duration: 0.18,
                              ease: [0.16, 1, 0.3, 1],
                            }}
                            className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 font-display text-[13px] font-bold text-[#0F172A]"
                          >
                            {tag}
                          </motion.span>
                        ))}
                      </div>
                    </div>

                    <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#E2E8F0] pt-6">
                      <button
                        type="button"
                        onClick={() => onSelectSection?.('contact')}
                        className="kw-cta-sheen group relative inline-flex h-11 w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-[#22409A] px-6 font-display text-[13.5px] font-bold uppercase tracking-[0.06em] text-white shadow-[0_12px_26px_-10px_rgba(34,64,154,0.48)] transition-colors hover:bg-[#2563EB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A] sm:w-auto"
                      >
                        <span className="relative z-10">Inquire for Syllabus</span>
                        <UpRightArrow className="relative z-10 h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                      </button>

                      <span className="text-[12.5px] font-medium text-[#64748B]">
                        {SITE_INFO.location}
                      </span>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
