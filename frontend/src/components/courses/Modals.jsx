import { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight } from '../SharedUI';
import { useDialogBehavior } from '../../utils/hooks';
import { API_BASE } from '../../admin/api';

async function downloadSyllabusPdf(course, weeks) {
  const clean = (value) => String(value)
    .replace(/[–—]/g, '-')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .normalize('NFKD')
    .replace(/[^\x20-\x7E]/g, '')
    .replace(/[\\()]/g, '\\$&');
  const entries = [];
  const addWrapped = (text, kind = 'topic') => {
    const limit = kind === 'topic' ? 86 : 78;
    const words = clean(text).split(/\s+/);
    let line = '';
    words.forEach((word) => {
      if (line && `${line} ${word}`.length > limit) {
        entries.push({ text: line, kind });
        line = word;
      } else {
        line = line ? `${line} ${word}` : word;
      }
    });
    if (line) entries.push({ text: line, kind });
  };
  weeks.forEach((week) => {
    if ((week.number - 1) % 2 === 0) {
      addWrapped(`PHASE ${Math.ceil(week.number / 2)}  |  WEEKS ${week.number}-${Math.min(week.number + 1, weeks.length)}`, 'phase');
    }
    addWrapped(`WEEK ${week.number}  |  ${week.focus}`, 'week');
    week.modules.forEach((module) => {
      addWrapped(module.title, 'module');
      module.topics.forEach((topic) => addWrapped(`• ${topic}`, 'topic'));
    });
    entries.push({ text: '', kind: 'spacer' });
  });

  const pageCapacity = 38;
  const pages = [];
  for (let offset = 0; offset < entries.length; offset += pageCapacity) {
    pages.push(entries.slice(offset, offset + pageCapacity));
  }
  if (!pages.length) pages.push([]);

  const escapePdf = (value) => clean(value);
  const text = (x, y, size, value, color = '0.08 0.16 0.29', bold = false) =>
    `BT /F${bold ? 2 : 1} ${size} Tf ${color} rg 1 0 0 1 ${x} ${y} Tm (${escapePdf(value)}) Tj ET`;
  const objects = [''];
  const addObject = (body) => { objects.push(body); return objects.length - 1; };
  const regularFontId = addObject('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
  const boldFontId = addObject('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>');
  const logoResponse = await fetch('/kitwosd-letterhead-logo.jpg');
  if (!logoResponse.ok) throw new Error('Unable to load the Kitwosd letterhead logo.');
  const logoBytes = new Uint8Array(await logoResponse.arrayBuffer());
  let logoHex = '';
  logoBytes.forEach((byte) => { logoHex += byte.toString(16).padStart(2, '0'); });
  const logoId = addObject(`<< /Type /XObject /Subtype /Image /Width 593 /Height 593 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter [/ASCIIHexDecode /DCTDecode] /Length ${logoHex.length + 1} >>\nstream\n${logoHex}>\nendstream`);
  const pageIds = [];
  pages.forEach((pageEntries, pageIndex) => {
    const commands = [
      '1 1 1 rg 0 0 612 842 re f',
      '0 0.56 0.95 rg 0 820 612 22 re f',
      '0.13 0.28 0.53 rg 98 820 m 121 842 l 174 842 l 151 820 h f',
      '0.73 0.87 0.98 rg 120 820 m 143 842 l 163 842 l 140 820 h f',
      'q 72 0 0 72 42 738 cm /Logo Do Q',
      text(128, 789, 13, 'KITWOSD IT SUPPORT', '0.15 0.23 0.50', true),
      text(128, 771, 13, 'CENTER PVT. LTD.', '0.15 0.23 0.50', true),
      text(425, 795, 8, 'PAN : 609969946', '0.15 0.23 0.50', true),
      text(425, 780, 8, 'Gwarko, Lalitpur, Nepal', '0.15 0.23 0.50'),
      text(425, 767, 8, 'www.kitwosd.com', '0.15 0.23 0.50'),
      text(425, 754, 8, 'info@kitwosd.com', '0.15 0.23 0.50'),
      text(425, 741, 8, '+977-9801095004', '0.15 0.23 0.50'),
      '0.15 0.23 0.50 RG 42 724 m 570 724 l S',
      text(46, 707, 8, `Course syllabus  |  Course ID: ${course.id.toUpperCase()}`, '0.15 0.23 0.50', true),
      text(458, 707, 8, course.duration, '0.15 0.23 0.50', true),
    ];
    let y = 674;
    if (pageIndex === 0) {
      commands.push(text(42, y, 20, course.label, '0.15 0.23 0.50', true));
      y -= 27;
      commands.push(text(42, y, 10, `${course.duration}  |  ${weeks.length} week-by-week learning plan`, '0.35 0.42 0.52'));
      y -= 24;
      commands.push('0.96 0.51 0.08 rg 42 ' + y + ' 52 4 re f');
      y -= 20;
    } else {
      commands.push(text(42, y, 13, `${course.label} - Course Syllabus`, '0.15 0.23 0.50', true));
      y -= 35;
    }

    pageEntries.forEach((entry) => {
      if (entry.kind === 'spacer') {
        y -= 7;
        return;
      }
      if (entry.kind === 'phase') {
        commands.push('0.94 0.96 0.98 rg 42 ' + (y - 5) + ' 528 22 re f');
        commands.push(text(50, y + 2, 9, entry.text, '0.67 0.29 0.02', true));
        y -= 29;
      } else if (entry.kind === 'week') {
        commands.push(text(48, y, 10, entry.text, '0.08 0.16 0.29', true));
        y -= 17;
      } else if (entry.kind === 'module') {
        commands.push(text(58, y, 8, entry.text, '0.14 0.28 0.52', true));
        y -= 13;
      } else {
        commands.push(text(68, y, 8, entry.text, '0.25 0.31 0.40'));
        y -= 12;
      }
    });

    commands.push('0 0.56 0.95 rg 0 0 612 12 re f');
    commands.push('0.73 0.87 0.98 rg 330 12 m 352 0 l 414 0 l 392 12 h f');
    commands.push('0.13 0.28 0.53 rg 405 12 m 383 0 l 455 0 l 477 12 h f');
    commands.push(text(42, 29, 8, 'KITWOSD IT SUPPORT CENTER PVT. LTD.', '0.15 0.23 0.50', true));
    commands.push(text(510, 29, 8, `PAGE ${pageIndex + 1} / ${pages.length}`, '0.15 0.23 0.50'));
    const content = commands.join('\n');
    const streamId = addObject(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
    pageIds.push(addObject(`<< /Type /Page /Parent PAGES_ID /MediaBox [0 0 612 842] /Resources << /Font << /F1 ${regularFontId} 0 R /F2 ${boldFontId} 0 R >> /XObject << /Logo ${logoId} 0 R >> >> /Contents ${streamId} 0 R >>`));
  });
  const pagesId = addObject(`<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`);
  pageIds.forEach((id) => { objects[id] = objects[id].replace('PAGES_ID', pagesId); });
  const catalogId = addObject(`<< /Type /Catalog /Pages ${pagesId} 0 R >>`);
  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (let id = 1; id < objects.length; id += 1) {
    offsets[id] = pdf.length;
    pdf += `${id} 0 obj\n${objects[id]}\nendobj\n`;
  }
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length}\n0000000000 65535 f \n`;
  for (let id = 1; id < objects.length; id += 1) pdf += `${String(offsets[id]).padStart(10, '0')} 00000 n \n`;
  pdf += `trailer\n<< /Size ${objects.length} /Root ${catalogId} 0 R >>\nstartxref\n${xref}\n%%EOF`;
  const url = URL.createObjectURL(new Blob([pdf], { type: 'application/pdf' }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${course.id}-syllabus.pdf`;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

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

        <div className="flex justify-end border-b border-[#E2E8F0] bg-white px-5 py-3 sm:px-8">
          <button
            type="button"
            onClick={() => downloadSyllabusPdf(course, weeks)}
            className="inline-flex items-center gap-2 rounded-lg border border-[#CBD5E1] px-4 py-2 text-sm font-semibold text-[#22409A] transition-colors hover:border-[#93C5FD] hover:bg-[#EFF6FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A]"
          >
            <span aria-hidden="true">↓</span> Download syllabus
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-8 sm:py-7">
          <div className="mb-5 rounded-xl border-l-2 border-[#60A5FA] bg-[#EFF6FF] px-4 py-3.5">
            <p className="text-sm leading-6 text-[#334155]">
              This is an illustrative weekly outline based on the published
              course topics and duration. The exact schedule may vary; contact
              Edu-kit to confirm the current course plan.
            </p>
          </div>

          <div className="space-y-3">
            {Array.from({ length: Math.ceil(weeks.length / 2) }, (_, phaseIndex) => {
              const phaseWeeks = weeks.slice(phaseIndex * 2, phaseIndex * 2 + 2);
              return (
                <details key={phaseIndex} open={phaseIndex === 0} className="group border-b border-[#CBD5E1] bg-white">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-4 py-5 text-[#0F172A] transition-colors hover:text-[#22409A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#22409A] sm:px-5 [&::-webkit-details-marker]:hidden">
                    <span className="flex min-w-0 items-start gap-5">
                      <span className="font-display text-3xl font-light leading-none text-[#C45A00]">{phaseIndex + 1}</span>
                      <span>
                        <span className="font-service block text-base font-semibold">Phase {phaseIndex + 1}</span>
                        <span className="mt-1 block text-xs leading-5 text-[#64748B]">Weeks {phaseWeeks[0]?.number}{phaseWeeks.length > 1 ? `–${phaseWeeks.at(-1).number}` : ''}</span>
                      </span>
                    </span>
                    <Chevron className="h-4 w-4 shrink-0 text-[#22409A] transition-transform duration-200 group-open:rotate-180" />
                  </summary>
                  <div className="space-y-5 border-t border-[#E2E8F0] px-4 py-5 sm:px-6">
                    {phaseWeeks.map((week) => (
                      <section key={week.number}>
                        <h3 className="font-service text-sm font-semibold text-[#C45A00]">Week {week.number} <span className="ml-3 text-[#0F172A]">{week.focus}</span></h3>
                        <div className="mt-3 space-y-4 pl-7">
                          {week.modules.map((module) => (
                            <div key={module.title}>
                              <p className="font-display text-[10px] font-bold uppercase tracking-[0.12em] text-[#22409A]">{module.title}</p>
                              <ul className="mt-2 space-y-2">
                                {module.topics.map((topic) => <li key={topic} className="border-l-2 border-[#93C5FD] pl-3 text-sm leading-6 text-[#64748B]">{topic}</li>)}
                              </ul>
                            </div>
                          ))}
                        </div>
                      </section>
                    ))}
                  </div>
                </details>
              );
            })}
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

    const phoneDigits = phone.replace(/\D/g, '');
    const nepalLocalDigits =
      (phone.startsWith('+977') || (phoneDigits.startsWith('977') && phoneDigits.length === 13))
        ? phoneDigits.slice(3)
        : phoneDigits;
    if (!/^\+?[\d\s\-()]+$/.test(phone) || !/^(98[012456]|97[0456])\d{7}$/.test(nepalLocalDigits)) {
      setBusy(false);
      setError('Please enter a valid NTC or Ncell WhatsApp number (e.g. +977 98XXXXXXXX).');
      return;
    }
    if (message.length < 10) {
      setBusy(false);
      setError('Please enter at least 10 characters in your message.');
      return;
    }

    const formattedPhone = phone.startsWith('+977') ? phone : `+977 ${phone.replace(/^977/, '')}`;

    try {
      const response = await fetch(`${API_BASE}/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          phone: formattedPhone,
          service: `Course enquiry: ${course.label}`,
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
      const msg = /failed to fetch|network/i.test(err?.message || '')
        ? 'Could not reach the server. Please check your internet connection and try again.'
        : err?.message || 'Could not send your enquiry. Please try again.';
      setError(msg);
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
            WhatsApp Number
            <div className="relative mt-1.5 flex items-center">
              <span className="pointer-events-none absolute left-3 inline-flex items-center gap-1.5 border-r border-slate-200 pr-2 text-sm font-semibold text-[#0F172A]">
                <svg viewBox="0 0 32 32" className="h-4 w-4 text-[#25D366]" fill="currentColor" aria-hidden="true">
                  <path d="M16.02 3.2A12.72 12.72 0 0 0 5.1 22.44L3.4 28.7l6.42-1.68A12.73 12.73 0 1 0 16.02 3.2Zm0 23.15c-1.97 0-3.9-.53-5.58-1.55l-.4-.24-3.81 1 1.02-3.72-.26-.41a10.39 10.39 0 1 1 9.03 4.92Zm5.7-7.78c-.31-.16-1.85-.91-2.13-1.02-.29-.1-.5-.16-.71.16-.21.31-.81 1.02-.99 1.23-.18.21-.36.24-.67.08-.31-.16-1.31-.48-2.49-1.53-.92-.82-1.54-1.83-1.72-2.14-.18-.31-.02-.48.14-.64.14-.14.31-.36.47-.54.16-.18.21-.31.31-.52.1-.21.05-.39-.03-.55-.08-.16-.71-1.71-.97-2.34-.25-.61-.51-.52-.71-.53h-.6c-.21 0-.55.08-.83.39-.29.31-1.09 1.06-1.09 2.59s1.12 3 1.28 3.21c.16.21 2.2 3.36 5.33 4.71.74.32 1.32.51 1.77.65.74.24 1.41.2 1.94.12.59-.09 1.85-.76 2.11-1.5.26-.73.26-1.36.18-1.49-.08-.13-.29-.21-.6-.37Z" />
                </svg>
                <span>+977</span>
              </span>
              <input
                className={`${fieldClassName} mt-0 pl-[5.5rem]`}
                name="phone"
                type="tel"
                required
                maxLength={14}
                placeholder="98XXXXXXXX"
                autoComplete="tel-national"
              />
            </div>
          </label>
          <label className="block font-display text-xs font-semibold text-[#334155]">
            What would you like to know?
            <textarea
              className={`${fieldClassName} min-h-24 resize-y`}
              name="message"
              minLength={10}
              maxLength={1500}
              placeholder={`I’m interested in the ${course.label} course. Please share the upcoming schedule and enrollment details.`}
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
