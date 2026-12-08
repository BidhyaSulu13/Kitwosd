import { useCallback, useState } from 'react';
import { motion } from 'motion/react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ArrowRight } from '../components/Primitives';
import { CourseDialogLayer } from '../components/CourseDialogs';
import { COURSE_DETAILS } from '../data/courseDetails';
import { COURSES } from '../data/kitwosd';

export default function CourseDetailPage() {
  const { courseId } = useParams();
  const course = COURSES.find((item) => item.id === courseId);
  const details = Object.hasOwn(COURSE_DETAILS, courseId)
    ? COURSE_DETAILS[courseId]
    : undefined;
  const [syllabusOpen, setSyllabusOpen] = useState(false);
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const closeSyllabus = useCallback(
    () => setSyllabusOpen(false),
    [setSyllabusOpen]
  );
  const closeInquiry = useCallback(
    () => setInquiryOpen(false),
    [setInquiryOpen]
  );

  if (!course || !details) {
    return <Navigate to="/courses" replace />;
  }

  const weekCount = Number.parseInt(course.duration, 10) * 4;

  return (
    <div className="bg-white pt-[var(--header-h)] text-[#0F172A]">
      <section className="border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-8 sm:px-6 sm:py-12 lg:px-10 lg:py-14">
        <div className="mx-auto max-w-[1340px]">
          <Link
            to="/courses"
            className="font-service text-xs font-bold uppercase tracking-[0.1em] text-[#64748B] transition-colors hover:text-[#22409A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A]"
          >
            Back to all courses
          </Link>

          <div className="mt-7 grid items-center gap-8 lg:grid-cols-[1fr_0.92fr] lg:gap-14">
            <motion.div
              key={course.id}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <p className="font-display text-xs font-bold uppercase tracking-[0.16em] text-[#22409A]">
                Edu-kit course
              </p>
              <h1 className="font-service mt-3 text-4xl font-semibold leading-[1.05] tracking-[-0.045em] text-[#0F172A] sm:text-5xl lg:text-6xl">
                {course.label}
              </h1>
              <p className="font-display mt-5 max-w-xl text-base font-medium leading-7 text-[#334155] sm:text-lg">
                {course.desc}
              </p>
              <p className="mt-4 max-w-xl text-sm leading-7 text-[#64748B]">
                {details.overview}
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2">
                <span className="font-display inline-flex items-center gap-2 text-sm font-semibold text-[#1E3A8A]">
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 rounded-full bg-[#3B82F6]"
                  />
                  Duration: {course.duration}
                </span>
                <span className="text-sm text-[#64748B]">{course.specValue}</span>
              </div>

              {details.prerequisites && (
                <div className="mt-5 border-l-2 border-[#93C5FD] pl-4">
                  <h2 className="font-display text-[11px] font-semibold uppercase tracking-[0.1em] text-[#1E3A8A]">
                    Helpful prerequisites
                  </h2>
                  <ul className="mt-2 space-y-1">
                    {details.prerequisites.map((prerequisite) => (
                      <li
                        key={prerequisite}
                        className="text-sm leading-6 text-[#475569]"
                      >
                        {prerequisite}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="mt-5 flex flex-wrap gap-2">
                {course.tags.map((tag) => (
                  <span
                    key={tag}
                    className="font-display rounded-md border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-medium text-[#475569] transition-colors duration-200 hover:border-[#BFDBFE] hover:bg-[#DBEAFE] hover:text-[#1E3A8A]"
                  >
                    {tag}
                  </span>
                ))}
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  aria-haspopup="dialog"
                  onClick={() => setInquiryOpen(true)}
                  className="group inline-flex items-center gap-2 rounded-xl bg-[#22409A] px-5 py-3 font-service text-sm font-bold text-white transition-colors hover:bg-[#2563EB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A] focus-visible:ring-offset-2"
                >
                  Ask about this course
                  <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                </button>
                <button
                  type="button"
                  aria-haspopup="dialog"
                  onClick={() => setSyllabusOpen(true)}
                  className="group inline-flex items-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-5 py-3 font-service text-sm font-bold text-[#22409A] transition-colors hover:border-[#93C5FD] hover:bg-[#EFF6FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A]"
                >
                  View course syllabus
                  <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                </button>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, delay: 0.08 }}
              whileHover={{ y: -3, transition: { duration: 0.25 } }}
              className="group overflow-hidden rounded-2xl border border-[#CBD5E1]/80 bg-[#E2E8F0] shadow-[0_28px_64px_-32px_rgba(15,23,42,0.3)]"
            >
              <img
                src={course.image}
                alt={`${course.label} course`}
                fetchPriority="high"
                decoding="async"
                className="aspect-[1.4] h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
              />
            </motion.div>
          </div>
        </div>
      </section>

      <section className="px-4 py-12 sm:px-6 sm:py-16 lg:px-10 lg:py-20">
        <div className="mx-auto max-w-[1340px]">
          <motion.section
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.1 }}
            transition={{ duration: 0.45 }}
            aria-labelledby="course-benefits-heading"
          >
            <div className="mb-7">
              <p className="font-service text-xs font-bold uppercase tracking-[0.16em] text-[#22409A]">
                What you’ll take away
              </p>
              <h2
                id="course-benefits-heading"
                className="font-service mt-2 text-3xl font-semibold tracking-[-0.04em] text-[#0F172A] sm:text-4xl"
              >
                Benefits of the course
              </h2>
            </div>
            <div className="grid gap-x-10 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
              {details.benefits.map((benefit, index) => (
                <motion.article
                  key={benefit.title}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.35, delay: (index % 3) * 0.06 }}
                  className="border-t border-[#E2E8F0] pt-4 transition-colors duration-200 hover:border-[#60A5FA]"
                >
                  <h3 className="font-service text-base font-semibold text-[#0F172A]">
                    {benefit.title}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-[#64748B]">
                    {benefit.description}
                  </p>
                </motion.article>
              ))}
            </div>
          </motion.section>

          <motion.section
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.1 }}
            transition={{ duration: 0.45 }}
            aria-labelledby="course-syllabus-heading"
            className="mt-14 sm:mt-16"
          >
            <div className="mb-7">
              <p className="font-service text-xs font-bold uppercase tracking-[0.16em] text-[#22409A]">
                What we’ll cover
              </p>
              <h2
                id="course-syllabus-heading"
                className="font-service mt-2 text-3xl font-semibold tracking-[-0.04em] text-[#0F172A] sm:text-4xl"
              >
                Week-by-week syllabus
              </h2>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-[#64748B]">
                Explore an illustrative {weekCount}-week plan based on the
                published course topics, with five study days in each week.
                Open the syllabus panel to see the day-by-day outline.
              </p>
            </div>
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={() => setSyllabusOpen(true)}
              className="group inline-flex items-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-5 py-3 font-service text-sm font-bold text-[#22409A] transition-colors hover:border-[#93C5FD] hover:bg-[#EFF6FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A]"
            >
              View course syllabus
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
            </button>
          </motion.section>

          <motion.section
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.1 }}
            transition={{ duration: 0.45 }}
            aria-labelledby="course-careers-heading"
            className="mt-14 sm:mt-16"
          >
            <div className="mb-7">
              <p className="font-service text-xs font-bold uppercase tracking-[0.16em] text-[#22409A]">
                Where your skills can lead
              </p>
              <h2
                id="course-careers-heading"
                className="font-service mt-2 text-3xl font-semibold tracking-[-0.04em] text-[#0F172A] sm:text-4xl"
              >
                Career options
              </h2>
              <p className="mt-3 max-w-3xl text-sm leading-7 text-[#64748B]">
                {details.careerIntro}
              </p>
            </div>
            <div className="grid gap-x-10 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
              {details.careerOptions.map((career, index) => (
                <motion.article
                  key={career.title}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.35, delay: (index % 3) * 0.06 }}
                  className="border-t border-[#E2E8F0] pt-4 transition-colors duration-200 hover:border-[#60A5FA]"
                >
                  <h3 className="font-service text-base font-semibold text-[#0F172A]">
                    {career.title}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-[#64748B]">
                    {career.description}
                  </p>
                </motion.article>
              ))}
            </div>
          </motion.section>

          <section className="mt-14 flex flex-col gap-5 border-t border-[#E2E8F0] pt-8 sm:mt-16 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-service text-2xl font-semibold tracking-[-0.03em] text-[#0F172A]">
                Ready to learn {course.label}?
              </h2>
              <p className="mt-2 text-sm leading-6 text-[#64748B]">
                Get in touch with Edu-kit to ask about the course and upcoming
                training.
              </p>
            </div>
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={() => setInquiryOpen(true)}
              className="group inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#22409A] px-5 py-3 font-service text-sm font-bold text-white transition-colors hover:bg-[#2563EB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A] focus-visible:ring-offset-2"
            >
              Ask about this course
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
            </button>
          </section>
        </div>
      </section>

      <CourseDialogLayer
        course={course}
        syllabus={details.syllabus}
        syllabusOpen={syllabusOpen}
        inquiryOpen={inquiryOpen}
        onCloseSyllabus={closeSyllabus}
        onCloseInquiry={closeInquiry}
      />
    </div>
  );
}
