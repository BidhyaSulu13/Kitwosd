import { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight } from '../Primitives';
import { useDialogBehavior } from '../../utils/hooks';

function createSampleWeeklyPlan(syllabus, duration) {
  const monthCount = Number.parseInt(duration, 10);
  const weekCount = monthCount * 4;
  const sessionCount = weekCount * 5;
  const lessons = syllabus.flatMap((module) =>
    module.topics.map((topic) => ({
      module: module.title,
      topic,
    }))
  );

  if (!Number.isFinite(weekCount) || weekCount < 1 || lessons.length === 0) {
    return [];
  }

  const sessions = Array.from({ length: sessionCount }, () => []);
  lessons.forEach((lesson, index) => {
    const sessionIndex = lessons.length === 1
      ? 0
      : Math.round(index * (sessionCount - 1) / (lessons.length - 1));
    sessions[sessionIndex].push(lesson);
  });

  return Array.from({ length: weekCount }, (_, weekIndex) => {
    const days = Array.from({ length: 5 }, (_, dayIndex) => {
      const sessionIndex = weekIndex * 5 + dayIndex;
      const dayLessons = sessions[sessionIndex];
      const practiceLesson =
        lessons[Math.min(
          lessons.length - 1,
          Math.floor(sessionIndex * lessons.length / sessionCount)
        )];
      const lessonList = dayLessons.length
        ? dayLessons
        : [practiceLesson];
      const modules = [...new Set(lessonList.map((lesson) => lesson.module))];

      return {
        number: dayIndex + 1,
        focus: dayLessons.length
          ? modules.join(' · ')
          : 'Guided practice and review',
        isPractice: dayLessons.length === 0,
        topics: dayLessons.length
          ? dayLessons.map((lesson) => lesson.topic)
          : [`Practice and review: ${practiceLesson.topic}`],
        modules,
      };
    });
    const weekModules = [...new Set(days.flatMap((day) => day.modules))];

    return {
      number: weekIndex + 1,
      focus: weekModules.length > 2
        ? `${weekModules[0]} and related topics`
        : weekModules.join(' · '),
      days,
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
              {course.duration} · {weeks.length} weeks · 5 study days per week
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
              This is an illustrative 5-day learning plan arranged from the
              published course topics and duration. Session order and timing
              may vary; contact Edu-kit to confirm the current schedule.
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
                  {week.days.map((day, dayIndex) => (
                    <details
                      key={day.number}
                      open={weekIndex === 0 && dayIndex === 0}
                      className="group/day py-3"
                    >
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-sm py-1 text-sm text-[#334155] transition-colors hover:text-[#22409A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A] [&::-webkit-details-marker]:hidden">
                        <span className="font-display font-semibold">
                          Day {day.number}
                        </span>
                        <span className="flex min-w-0 items-center gap-3">
                          <span className="truncate text-right text-xs text-[#64748B]">
                            {day.focus}
                          </span>
                          <Chevron className="h-3.5 w-3.5 shrink-0 text-[#22409A] transition-transform duration-200 group-open/day:rotate-180" />
                        </span>
                      </summary>
                      <div className="mt-3 border-l-2 border-[#BFDBFE] pl-4">
                        <p className="font-display text-[10px] font-bold uppercase tracking-[0.12em] text-[#22409A]">
                          {day.isPractice ? 'Practice and review' : 'Topics'}
                        </p>
                        <ul className="mt-2 space-y-2">
                          {day.topics.map((topic) => (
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
                      </div>
                    </details>
                  ))}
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
  const [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    const formData = new FormData(event.currentTarget);
    const name = String(formData.get('name') || '').trim();
    const email = String(formData.get('email') || '').trim();
    const phone = String(formData.get('phone') || '').trim();
    const message = String(formData.get('message') || '').trim();

    try {
      const response = await fetch('/api/content/inbox', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: `enquiry-${Date.now()}`,
          name,
          email,
          phone,
          subject: `Course enquiry: ${course.label}`,
          course: course.label,
          message,
          createdAt: new Date().toISOString(),
        }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || 'Could not send enquiry. Please try again.');
      }
      setSubmitted(true);
    } catch (err) {
      setError(err.message || 'Could not send enquiry.');
    } finally {
      setBusy(false);
    }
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
            {error && (
              <p role="alert" className="mb-3 rounded-lg bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                {error}
              </p>
            )}
            {submitted ? (
              <div className="rounded-xl bg-emerald-50 p-4 text-center">
                <p className="font-display text-sm font-bold text-emerald-900">Enquiry sent</p>
                <p className="mt-1 text-xs text-emerald-700">
                  We have received your question about {course.label} and will reply shortly.
                </p>
              </div>
            ) : (
              <button
                type="submit"
                disabled={busy}
                className="group mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#22409A] px-5 py-3 font-service text-sm font-bold text-white transition-colors hover:bg-[#2563EB] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A] focus-visible:ring-offset-2"
              >
                {busy ? 'Sending...' : 'Send enquiry'}
                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
              </button>
            )}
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
