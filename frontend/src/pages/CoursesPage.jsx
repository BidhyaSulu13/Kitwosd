import { motion } from 'motion/react';
import { Link } from 'react-router-dom';
import { ArrowRight } from '../components/Primitives';
import { COURSES } from '../data/kitwosd';

export default function CoursesPage() {
  return (
    <div className="bg-white pt-[var(--header-h)] text-[#0F172A]">
      <section className="relative overflow-hidden border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-14 sm:px-6 sm:py-18 lg:px-10 lg:py-20">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-32 hidden h-96 w-96 rounded-full border border-[#22409A]/[0.07] lg:block"
        />
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55 }}
          className="relative mx-auto max-w-[1340px]"
        >
          <p className="mb-4 font-service text-xs font-bold uppercase tracking-[0.16em] text-[#22409A]">
            Edu-kit · The Educational Hub
          </p>
          <h1 className="font-service max-w-4xl text-4xl font-semibold leading-[1.05] tracking-[-0.045em] text-[#0F172A] sm:text-5xl lg:text-7xl">
            Learn skills you can
            <span className="text-[#22409A]"> put to work.</span>
          </h1>
          <p className="mt-5 max-w-2xl text-sm leading-7 text-[#64748B] sm:text-base">
            Explore practical training in design, web development, mobile apps,
            and digital marketing. Open a course to see what you’ll learn, its
            duration, and where the skills can take you.
          </p>
        </motion.div>
      </section>

      <section
        aria-label="Available courses"
        className="px-4 py-10 sm:px-6 sm:py-14 lg:px-10 lg:py-18"
      >
        <div className="mx-auto grid max-w-[1340px] gap-5 md:grid-cols-2 lg:grid-cols-3 lg:gap-6">
          {COURSES.map((course, index) => (
            <motion.article
              key={course.id}
              initial={{ opacity: 0, y: 22 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.45, delay: (index % 3) * 0.07 }}
              whileHover={{
                y: -7,
                transition: { type: 'spring', stiffness: 300, damping: 24 },
              }}
              className="group"
            >
              <Link
                to={course.href}
                className="flex h-full flex-col overflow-hidden rounded-2xl border border-[#CBD5E1]/90 bg-white shadow-[0_20px_52px_-30px_rgba(15,23,42,0.28)] transition-[border-color,box-shadow] duration-300 hover:border-[#22409A]/45 hover:shadow-[0_28px_64px_-28px_rgba(34,64,154,0.24)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A] focus-visible:ring-offset-4"
              >
                <div className="relative aspect-[1.45] overflow-hidden bg-[#F1F5F9]">
                  <img
                    src={course.image}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                  <span className="absolute left-4 top-4 rounded-full border border-white/60 bg-white/95 px-3 py-1.5 font-display text-xs font-semibold text-[#22409A] shadow-sm">
                    {course.duration}
                  </span>
                </div>

                <div className="flex flex-1 flex-col p-5 sm:p-6">
                  <p className="font-service text-[11px] font-bold uppercase tracking-[0.15em] text-[#22409A]">
                    {course.specValue}
                  </p>
                  <h2 className="font-service mt-2 text-2xl font-semibold tracking-[-0.035em] text-[#0F172A] transition-colors group-hover:text-[#22409A]">
                    {course.label}
                  </h2>
                  <p className="mt-3 flex-1 text-sm leading-6 text-[#64748B]">
                    {course.desc}
                  </p>
                  <div className="mt-5 flex flex-wrap gap-2">
                    {course.tags.slice(0, 4).map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full bg-[#F1F5F9] px-2.5 py-1 font-display text-[11px] font-medium text-[#475569] transition-colors duration-200 group-hover:bg-[#EFF6FF] group-hover:text-[#1E3A8A]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                  <span className="mt-6 flex items-center justify-between border-t border-[#E2E8F0] pt-4 font-service text-xs font-bold uppercase tracking-[0.09em] text-[#22409A]">
                    <span>View course details</span>
                    <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1.5" />
                  </span>
                </div>
              </Link>
            </motion.article>
          ))}
        </div>
      </section>
    </div>
  );
}
