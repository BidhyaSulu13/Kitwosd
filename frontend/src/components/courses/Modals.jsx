import { useMemo, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight } from '../Primitives';
import { SITE_INFO } from '../../data/kitwosd';
import { useDialogBehavior } from '../../utils/hooks';

function createSampleWeeklyPlan(syllabus, duration) {
  const monthCount = Number.parseInt(duration, 10);
  const weekCount = monthCount * 4;
  const lessons = syllabus.flatMap((module) =>
    module.topics.map((topic) => ({
      module: module.title,
      topic,
    }))
  );

  if (!Number.isFinite(weekCount) || weekCount < 1 || lessons.length === 0) {
    return [];
  }

  const weeks = Array.from({ length: weekCount }, () => []);
  lessons.forEach((lesson, index) => {
    const weekIndex = Math.min(
      weekCount - 1,
      Math.floor(index * weekCount / lessons.length)
    );
    weeks[weekIndex].push(lesson);
  });

  return weeks.map((weekLessons, index) => {
    const modules = weekLessons.reduce((groups, lesson) => {
      const module = groups.find((group) => group.title === lesson.module);
      if (module) {
        module.topics.push(lesson.topic);
      } else {
        groups.push({ title: lesson.module, topics: [lesson.topic] });
      }
      return groups;
    }, []);

    return {
      number: index + 1,
      focus: [...new Set(weekLessons.map((lesson) => lesson.module))].join(' · '),
      modules,
    };
  });
}

function Chevron({ className = '' }) {
  return (
    <svg
      viewBox="0 0 20 20"
      aria-hidden="true"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m5 7.5 5 5 5-5" />
    </svg>
  );
}

export function CourseSyllabusDrawer({ course, syllabus, onClose }) {
  const closeButtonRef = useRef(null);
  useDialogBehavior(true, onClose, closeButtonRef);

  const weeks = useMemo(
    () => createSampleWeeklyPlan(syllabus, course.duration),
    [course.duration, syllabus]
  );

  return (
    <motion.div
      className="fixed inset-0 z-[90] flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="course-syllabus-dialog-title"
    >
      <motion.button
        type="button"
        aria-label="Close course syllabus"
        onClick={onClose}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-[#0F172A]/45 backdrop-blur-sm"
      />
      <motion.aside
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', stiffness: 330, damping: 34 }}
        className="relative z-10 flex h-full w-full max-w-[820px] flex-col border-l border-[#E2E8F0] bg-[#F8FAFC] shadow-[-24px_0_70px_-28px_rgba(15,23,42,0.3)]"
      >
        <header className="flex items-start justify-between gap-5 border-b border-[#E2E8F0] bg-white px-5 py-5 sm:px-8 sm:py-6">
          <div className="min-w-0">
            <p className="font-display text-[11px] font-bold uppercase tracking-[0.15em] text-[#22409A]">
              Course syllabus
            </p>
            <h2
              id="course-syllabus-dialog-title"
              className="font-service mt-1.5 text-xl font-semibold leading-tight tracking-[-0.03em] text-[#0F172A] sm:text-2xl"
            >
              {course.label}
            </h2>
            <p className="mt-2 text-sm text-[#64748B]">
              {course.duration} · {weeks.length} weeks
            </p>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-lg border border-[#E2E8F0] px-3 py-2 font-display text-xs font-bold text-[#64748B] transition-colors hover:border-[#22409A] hover:text-[#22409A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A]"
          >
            Close
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-8 sm:py-7">
          <div className="mb-5 rounded-xl border-l-2 border-[#60A5FA] bg-[#EFF6FF] px-4 py-3.5">
            <p className="text-sm leading-6 text-[#334155]">
              This is an illustrative weekly outline based on the published
              course topics and duration. The exact schedule may vary; contact
              Edu-kit to confirm the current course plan.
            </p>
          </div>

          <div className="space-y-3">
            {weeks.map((week, weekIndex) => (
              <details
                key={week.number}
                open={weekIndex === 0}
                className="group rounded-xl border border-[#E2E8F0] bg-white"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-4 py-4 text-[#0F172A] transition-colors hover:text-[#22409A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#22409A] sm:px-5 [&::-webkit-details-marker]:hidden">
                  <span className="min-w-0">
                    <span className="font-service block text-sm font-semibold">
                      Week {week.number}
                    </span>
                    <span className="mt-1 block truncate text-xs leading-5 text-[#64748B]">
                      {week.focus}
                    </span>
                  </span>
                  <Chevron className="h-4 w-4 shrink-0 text-[#22409A] transition-transform duration-200 group-open:rotate-180" />
                </summary>

                <div className="divide-y divide-[#E2E8F0] border-t border-[#E2E8F0] px-4 sm:px-5">
                  <div className="space-y-4 py-4">
                    {week.modules.map((module) => (
                      <section key={module.title}>
                        <p className="font-display text-[10px] font-bold uppercase tracking-[0.12em] text-[#22409A]">
                          {module.title}
                        </p>
                        <ul className="mt-2 space-y-2">
                          {module.topics.map((topic) => (
                            <li
                              key={topic}
                              className="flex items-start gap-2.5 text-sm leading-6 text-[#64748B]"
                            >
                              <span
                                aria-hidden="true"
                                className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#60A5FA]"
                              />
                              {topic}
                            </li>
                          ))}
                        </ul>
                      </section>
                    ))}
                  </div>
                </div>
              </details>
            ))}
          </div>
        </div>

        <footer className="border-t border-[#E2E8F0] bg-white px-5 py-4 text-sm leading-6 text-[#64748B] sm:px-8">
          Need the confirmed schedule? Use “Ask about this course” on the
          course page to contact Edu-kit.
        </footer>
      </motion.aside>
    </motion.div>
  );
}

export function CourseInquiryModal({ course, onClose }) {
  const closeButtonRef = useRef(null);
  useDialogBehavior(true, onClose, closeButtonRef);

  const handleSubmit = (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const name = String(formData.get('name') || '').trim();
    const email = String(formData.get('email') || '').trim();
    const phone = String(formData.get('phone') || '').trim();
    const message = String(formData.get('message') || '').trim();
    const body = [
      `Course: ${course.label}`,
      `Name: ${name}`,
      `Email: ${email}`,
      `Phone: ${phone || 'Not provided'}`,
      '',
      message,
    ].join('\n');
    const href = `mailto:${SITE_INFO.email}?subject=${encodeURIComponent(
      `Course enquiry: ${course.label}`
    )}&body=${encodeURIComponent(body)}`;

    window.location.href = href;
  };

  const fieldClassName =
    'mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0F172A] outline-none transition-colors placeholder:text-[#94A3B8] focus:border-[#3B82F6] focus:ring-2 focus:ring-[#BFDBFE]';

  return (
    <motion.div
      className="fixed inset-0 z-[90] flex items-center justify-center px-4 py-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="course-inquiry-title"
    >
      <motion.button
        type="button"
        aria-label="Close course inquiry"
        onClick={onClose}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-[#0F172A]/45 backdrop-blur-sm"
      />
      <motion.div
        initial={{ opacity: 0, y: 12, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 8, scale: 0.97 }}
        transition={{ duration: 0.22 }}
        className="relative z-10 max-h-[92svh] w-full max-w-[560px] overflow-y-auto rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-[0_32px_80px_-20px_rgba(15,23,42,0.28)] sm:p-7"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-display text-[11px] font-bold uppercase tracking-[0.15em] text-[#22409A]">
              Edu-kit enquiry
            </p>
            <h2
              id="course-inquiry-title"
              className="font-service mt-2 text-2xl font-semibold tracking-[-0.03em] text-[#0F172A]"
            >
              Ask about {course.label}
            </h2>
            <p className="mt-2 text-sm leading-6 text-[#64748B]">
              Share a few details and we’ll prepare an email with your course
              question.
            </p>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-lg border border-[#E2E8F0] px-3 py-2 font-display text-xs font-bold text-[#64748B] transition-colors hover:border-[#22409A] hover:text-[#22409A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A]"
          >
            Close
          </button>
        </div>

        <form key={course.id} onSubmit={handleSubmit} className="mt-6 space-y-4">
          <label className="block font-display text-xs font-semibold text-[#334155]">
            Your name
            <input
              className={fieldClassName}
              name="name"
              type="text"
              autoComplete="name"
              required
            />
          </label>
          <label className="block font-display text-xs font-semibold text-[#334155]">
            Email address
            <input
              className={fieldClassName}
              name="email"
              type="email"
              autoComplete="email"
              required
            />
          </label>
          <label className="block font-display text-xs font-semibold text-[#334155]">
            Phone number <span className="font-normal text-[#94A3B8]">(optional)</span>
            <input
              className={fieldClassName}
              name="phone"
              type="tel"
              autoComplete="tel"
            />
          </label>
          <label className="block font-display text-xs font-semibold text-[#334155]">
            What would you like to know?
            <textarea
              className={`${fieldClassName} min-h-24 resize-y`}
              name="message"
              defaultValue={`I’m interested in the ${course.label} course. Please share the upcoming schedule and enrollment details.`}
              required
            />
          </label>
          <div className="border-t border-[#E2E8F0] pt-4">
            <p className="text-xs leading-5 text-[#64748B]">
              Continuing opens your email app with this inquiry addressed to{' '}
              <a
                href={`mailto:${SITE_INFO.email}`}
                className="font-medium text-[#22409A] underline decoration-[#BFDBFE] underline-offset-2"
              >
                {SITE_INFO.email}
              </a>
              .
            </p>
            <button
              type="submit"
              className="group mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#22409A] px-5 py-3 font-service text-sm font-bold text-white transition-colors hover:bg-[#2563EB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A] focus-visible:ring-offset-2"
            >
              Continue by email
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}

export function CourseDialogLayer({
  course,
  syllabus,
  syllabusOpen,
  inquiryOpen,
  onCloseSyllabus,
  onCloseInquiry,
}) {
  return (
    <AnimatePresence>
      {syllabusOpen && (
        <CourseSyllabusDrawer
          key={`syllabus-${course.id}`}
          course={course}
          syllabus={syllabus}
          onClose={onCloseSyllabus}
        />
      )}
      {inquiryOpen && (
        <CourseInquiryModal
          key={`inquiry-${course.id}`}
          course={course}
          onClose={onCloseInquiry}
        />
      )}
    </AnimatePresence>
  );
}