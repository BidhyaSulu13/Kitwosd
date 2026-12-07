import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Link } from 'react-router-dom';
import { ABOUT_SUMMARIES, COURSES, SITE_INFO } from '../../data/kitwosd';
import { EASE_OUT, EASE_SMOOTH, SPRING_SNAPPY, useEmbersReveal } from '../../utils/embers';
import { ArrowRight, SectionHeader, VNotchDivider } from '../Primitives';

/**
 * Edu-kit Courses section (04) featuring all 6 official Kitwosd training tracks
 * and each course's real image from kitwosd.com/course.
 */
export default function Courses({ onSelectSection }) {
  const sectionRef = useEmbersReveal();
  const [selectedId, setSelectedId] = useState(COURSES[0]?.id || 'mern-stack');

  const activeCourse = COURSES.find((c) => c.id === selectedId) || COURSES[0];

  return (
    <section
      id="courses"
      ref={sectionRef}
      aria-labelledby="courses-heading"
      className="kw-embers-section relative overflow-hidden border-b border-[#E2E8F0] bg-[#EFF6FF]/60 py-16 sm:py-22 lg:py-28"
    >
      <div className="mx-auto max-w-[1340px] px-4 sm:px-6 lg:px-10">
        <div className="grid items-start gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Left 5 Cols: Edu-kit Header + All 6 Official Courses */}
          <div className="lg:col-span-5">
            <SectionHeader
              compact
              index="04"
              eyebrow="Edu-kit · The Educational Hub"
              headingId="courses-heading"
              title="Courses we provide"
              accent="to our students."
              description={ABOUT_SUMMARIES.edukit}
            />

            <div className="mt-7 overflow-hidden rounded-2xl border border-[#CBD5E1]/90 bg-white/90 divide-y divide-[#E2E8F0] shadow-[0_20px_50px_-24px_rgba(15,23,42,0.1)] sm:mt-8">
              {COURSES.map((course, idx) => {
                const isSelected = course.id === activeCourse?.id;
                return (
                  <button
                    key={course.id}
                    type="button"
                    data-embers="settle"
                    data-lag={idx * 55}
                    data-dist="64"
                    aria-pressed={isSelected}
                    onClick={() => setSelectedId(course.id)}
                    onMouseEnter={() => setSelectedId(course.id)}
                    onFocus={() => setSelectedId(course.id)}
                    className={`relative flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#22409A] sm:px-5 sm:py-3.5 ${
                      isSelected ? 'bg-[#EFF6FF]/75' : 'bg-transparent hover:bg-[#F8FAFC]'
                    }`}
                  >
                    {isSelected && (
                      <motion.span
                        layoutId="kw-course-rail"
                        transition={SPRING_SNAPPY}
                        className="pointer-events-none absolute bottom-2.5 left-0 top-2.5 w-[3px] rounded-r-full bg-[#22409A]"
                        aria-hidden="true"
                      />
                    )}

                    <span
                      className={`font-display text-[14px] font-bold tracking-[-0.015em] transition-colors sm:text-[15px] ${
                        isSelected ? 'text-[#22409A]' : 'text-[#0F172A]'
                      }`}
                    >
                      {course.label}
                    </span>

                    <span
                      className={`font-display shrink-0 text-[15px] font-bold tabular-nums leading-none ${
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

          {/* Right 7 Cols: Live Course Banner & Syllabus Card */}
          <div data-embers="settle" data-lag="140" data-dist="104" className="lg:col-span-7">
            {activeCourse && (
              <div className="kw-stage-card relative overflow-hidden rounded-2xl border border-[#CBD5E1] bg-white shadow-[0_32px_72px_-24px_rgba(15,23,42,0.16)]">
                <div className="relative h-52 overflow-hidden bg-[#DBEAFE] sm:h-60">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.img
                      key={activeCourse.id}
                      src={activeCourse.image}
                      alt={activeCourse.label}
                      loading="lazy"
                      decoding="async"
                      initial={{ opacity: 0, scale: 1.06 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.4, ease: EASE_OUT }}
                      className="kw-stage-card-img h-full w-full object-cover object-center"
                    />
                  </AnimatePresence>
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0F172A]/40 via-transparent to-transparent"
                  />

                  <VNotchDivider fill="#FFFFFF" />
                </div>

                <div className="p-5 sm:p-8 lg:p-9">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={activeCourse.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.24, ease: EASE_SMOOTH }}
                    >
                      <span className="font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#22409A]">
                        {activeCourse.specValue}
                      </span>

                      <h3 className="font-display mt-2 text-[clamp(1.45rem,2.4vw,2.05rem)] font-bold tracking-[-0.028em] text-[#0F172A]">
                        {activeCourse.label}
                      </h3>

                      <p className="mt-3 text-[14.5px] leading-[1.68] text-[#475569]">
                        {activeCourse.desc} {activeCourse.note}
                      </p>

                      <div className="mt-6">
                        <span className="block font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#64748B]">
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
                                ease: EASE_OUT,
                              }}
                              className="rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2 font-display text-[12.5px] font-bold text-[#0F172A]"
                            >
                              {tag}
                            </motion.span>
                          ))}
                        </div>
                      </div>
                    </motion.div>
                  </AnimatePresence>

                  <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#E2E8F0] pt-6">
                    <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
                      <button
                        type="button"
                        onClick={() => onSelectSection?.('contact')}
                        className="kw-cta-sheen group relative inline-flex h-11 w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-[#22409A] px-6 font-display text-[13px] font-bold text-white shadow-[0_14px_28px_-10px_rgba(34,64,154,0.48)] transition-colors hover:bg-[#2563EB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A] sm:w-auto"
                      >
                        <span className="relative z-10">Ask about syllabus</span>
                        <ArrowRight className="relative z-10 h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                      </button>

                      <Link
                        to={activeCourse.href}
                        className="group inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-5 font-display text-[13px] font-bold text-[#22409A] transition-colors hover:border-[#93C5FD] hover:bg-[#EFF6FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A] sm:w-auto"
                      >
                        View course details
                        <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                      </Link>
                    </div>
                    <span className="text-[12.5px] font-medium text-[#64748B]">
                      {SITE_INFO.address}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
