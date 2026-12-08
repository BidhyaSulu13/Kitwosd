import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { SITE_INFO } from '../data/kitwosd';
import { EASE_OUT } from '../utils/embers';
import { useDialogBehavior } from '../utils/hooks';

/**
 * Modal dialogs for CourseDetailPage:
 * 1) Week-by-week syllabus viewer
 * 2) Direct course inquiry dialog
 */
export function CourseDialogLayer({
  course,
  syllabus = [],
  syllabusOpen,
  inquiryOpen,
  onCloseSyllabus,
  onCloseInquiry,
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

  useDialogBehavior({ open: syllabusOpen, onClose: onCloseSyllabus });
  useDialogBehavior({ open: inquiryOpen, onClose: onCloseInquiry });

  const handleInquirySubmit = (e) => {
    e.preventDefault();
    const subject = encodeURIComponent(`Course Inquiry: ${course.label}`);
    const body = encodeURIComponent(
      `Name: ${name}\nEmail: ${email}\nCourse: ${course.label}\n\n${message}`
    );
    window.location.href = `mailto:${SITE_INFO.email}?subject=${subject}&body=${body}`;
    setSent(true);
  };

  return (
    <>
      <AnimatePresence>
        {syllabusOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="syllabus-modal-title"
            className="fixed inset-0 z-[90] flex items-center justify-center px-4"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onCloseSyllabus}
              className="absolute inset-0 bg-[#0F172A]/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              transition={{ duration: 0.25, ease: EASE_OUT }}
              className="relative z-10 max-h-[88svh] w-full max-w-[680px] overflow-y-auto rounded-2xl border border-[#CBD5E1] bg-white p-6 shadow-2xl sm:p-8"
            >
              <div className="flex items-start justify-between gap-4 border-b border-[#E2E8F0] pb-4">
                <div>
                  <p className="font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#22409A]">
                    Edu-kit Syllabus
                  </p>
                  <h3
                    id="syllabus-modal-title"
                    className="font-display mt-1 text-2xl font-bold text-[#0F172A]"
                  >
                    {course.label}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={onCloseSyllabus}
                  className="rounded-lg border border-[#E2E8F0] px-3 py-1.5 font-display text-xs font-bold text-[#64748B] hover:border-[#22409A] hover:text-[#22409A]"
                >
                  Close
                </button>
              </div>

              <div className="mt-5 space-y-4">
                {syllabus.map((week, idx) => (
                  <div
                    key={week.title || idx}
                    className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4"
                  >
                    <p className="font-display text-xs font-bold uppercase tracking-[0.12em] text-[#22409A]">
                      Week {idx + 1}
                    </p>
                    <h4 className="font-display mt-1 text-base font-bold text-[#0F172A]">
                      {week.title}
                    </h4>
                    <ul className="mt-2 space-y-1 text-sm text-[#475569]">
                      {week.topics.map((topic) => (
                        <li key={topic} className="flex items-start gap-2">
                          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#22409A]/70" />
                          <span>{topic}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {inquiryOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="inquiry-modal-title"
            className="fixed inset-0 z-[90] flex items-center justify-center px-4"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onCloseInquiry}
              className="absolute inset-0 bg-[#0F172A]/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              transition={{ duration: 0.25, ease: EASE_OUT }}
              className="relative z-10 w-full max-w-[500px] rounded-2xl border border-[#CBD5E1] bg-white p-6 shadow-2xl sm:p-7"
            >
              <div className="flex items-start justify-between gap-4 border-b border-[#E2E8F0] pb-4">
                <div>
                  <p className="font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#22409A]">
                    Course Inquiry
                  </p>
                  <h3
                    id="inquiry-modal-title"
                    className="font-display mt-1 text-xl font-bold text-[#0F172A]"
                  >
                    Ask about {course.label}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={onCloseInquiry}
                  className="rounded-lg border border-[#E2E8F0] px-3 py-1.5 font-display text-xs font-bold text-[#64748B] hover:border-[#22409A] hover:text-[#22409A]"
                >
                  Close
                </button>
              </div>

              <form onSubmit={handleInquirySubmit} className="mt-5 space-y-4">
                <div>
                  <label className="block font-display text-xs font-bold text-[#334155]">
                    Your name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full name"
                    className="mt-1 w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-sm focus:border-[#22409A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-display text-xs font-bold text-[#334155]">
                    Email
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1 w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-sm focus:border-[#22409A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-display text-xs font-bold text-[#334155]">
                    Message
                  </label>
                  <textarea
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Preferred batch timing or questions..."
                    className="mt-1 w-full rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-sm focus:border-[#22409A] focus:outline-none"
                  />
                </div>
                <div className="flex items-center justify-between gap-3 pt-1">
                  <span className="text-xs text-[#64748B]">
                    Or call {SITE_INFO.phoneDisplay}
                  </span>
                  <button
                    type="submit"
                    className="rounded-xl bg-[#22409A] px-5 py-2.5 font-display text-xs font-bold uppercase tracking-wider text-white hover:bg-[#2563EB]"
                  >
                    {sent ? 'Mail Client Opened' : 'Send Inquiry'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
