import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, SectionHeader } from '../components/Primitives';
import { SITE_INFO } from '../data/kitwosd';
import { EASE_OUT } from '../utils/embers';

const COURSE_OPTIONS = [
  'Digital Marketing',
  'Full Stack MERN',
  'Python/Django',
  'Flutter',
  'Web Development (Frontend)',
  'Graphics Design',
  'UI/UX',
];

const SHIFT_OPTIONS = ['Morning', 'Afternoon', 'Evening'];

const MODE_OPTIONS = ['Offline (In-person, Lalitpur)', 'Online'];

const TERMS_CONDITIONS = [
  'You will get 100% paid internship after the course completion but the attendance must be above 85%.',
  'The amount given during the admission is non refundable.',
  'You must maintain the rules and regulation inside the office, if find violates you will be punished and fired accordingly.',
];

const MAX_FILE_BYTES = 10 * 1024 * 1024;

function formatFileSize(bytes) {
  if (!bytes) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function AnimatedSelect({ id, value, placeholder, options, onChange, triggerClass }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative mt-2">
      <button
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={`${triggerClass} mt-0 flex cursor-pointer items-center justify-between text-left ${
          open ? 'border-[#22409A] ring-2 ring-[#BFDBFE]' : ''
        }`}
      >
        <span className={value ? 'text-[#0F172A]' : 'text-[#94A3B8]'}>
          {value || placeholder}
        </span>
        <svg
          viewBox="0 0 20 20"
          aria-hidden="true"
          className={`h-4 w-4 shrink-0 text-[#64748B] transition-transform duration-200 ${
            open ? 'rotate-180 text-[#22409A]' : ''
          }`}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m5 7.5 5 5 5-5" />
        </svg>
      </button>

      <AnimatePresence>
        {open && (
          <motion.ul
            role="listbox"
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.18, ease: EASE_OUT }}
            className="absolute left-0 right-0 z-30 mt-1.5 rounded-xl border border-[#CBD5E1] bg-white p-1.5 shadow-[0_18px_40px_-14px_rgba(15,23,42,0.22)]"
          >
            {options.map((opt) => {
              const selected = value === opt;
              return (
                <li key={opt} role="option" aria-selected={selected}>
                  <button
                    type="button"
                    onClick={() => {
                      onChange(opt);
                      setOpen(false);
                    }}
                    className={`flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                      selected
                        ? 'bg-[#EFF6FF] font-semibold text-[#22409A]'
                        : 'text-[#334155] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
                    }`}
                  >
                    <span>{opt}</span>
                    {selected && (
                      <svg
                        viewBox="0 0 16 16"
                        className="h-4 w-4 text-[#22409A]"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M3.5 8.5 6.5 11.5 12.5 4.5" />
                      </svg>
                    )}
                  </button>
                </li>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function AdmissionPage() {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [course, setCourse] = useState('');
  const [otherCourseText, setOtherCourseText] = useState('');
  const [mode, setMode] = useState('');
  const [shift, setShift] = useState('');
  const [otherShiftText, setOtherShiftText] = useState('');
  const [agreedTerms, setAgreedTerms] = useState(false);
  const [paymentFile, setPaymentFile] = useState(null);
  const [paymentPreviewUrl, setPaymentPreviewUrl] = useState('');
  const [errors, setErrors] = useState({});
  const [submittedRecord, setSubmittedRecord] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);

  const fileInputRef = useRef(null);

  useEffect(() => {
    return () => {
      if (paymentPreviewUrl) URL.revokeObjectURL(paymentPreviewUrl);
    };
  }, [paymentPreviewUrl]);

  const handleSelectFile = (file) => {
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) {
      setErrors((prev) => ({
        ...prev,
        paymentFile: 'File size exceeds the 10 MB limit. Please upload a smaller file.',
      }));
      return;
    }

    if (paymentPreviewUrl) URL.revokeObjectURL(paymentPreviewUrl);

    const isImage = file.type.startsWith('image/');
    setPaymentFile(file);
    setPaymentPreviewUrl(isImage ? URL.createObjectURL(file) : '');
    setErrors((prev) => ({ ...prev, paymentFile: undefined }));
  };

  const removePaymentFile = () => {
    if (paymentPreviewUrl) URL.revokeObjectURL(paymentPreviewUrl);
    setPaymentFile(null);
    setPaymentPreviewUrl('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleClearForm = () => {
    setName('');
    setPhone('');
    setEmail('');
    setCourse('');
    setOtherCourseText('');
    setMode('');
    setShift('');
    setOtherShiftText('');
    setAgreedTerms(false);
    removePaymentFile();
    setErrors({});
    setSubmittedRecord(null);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const nextErrors = {};

    if (!name.trim()) {
      nextErrors.name = 'Name is required.';
    }
    if (!phone.trim()) {
      nextErrors.phone = 'Phone number is required.';
    }

    const resolvedCourse =
      course === 'Other' ? (otherCourseText.trim() ? `Other: ${otherCourseText.trim()}` : '') : course;
    const coursesList = resolvedCourse ? [resolvedCourse] : [];
    if (!resolvedCourse) {
      nextErrors.courses =
        course === 'Other' ? 'Please specify your course.' : 'Please select a course.';
    }

    if (!mode) {
      nextErrors.mode = 'Please choose online or offline.';
    }

    const resolvedShift =
      shift === 'Other'
        ? otherShiftText.trim()
          ? `Other: ${otherShiftText.trim()}`
          : ''
        : shift;
    if (!resolvedShift) {
      nextErrors.shift =
        shift === 'Other'
          ? 'Please specify your preferred shift.'
          : 'Please select your preferred shift.';
    }

    if (!agreedTerms) {
      nextErrors.terms = 'Please acknowledge the Terms & Conditions before submitting.';
    }

    if (!paymentFile) {
      nextErrors.paymentFile = 'Please upload the screenshot or receipt of the payment you made.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSubmittedRecord({
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim() || 'Not provided',
      courses: coursesList,
      shift: resolvedShift,
      mode,
      fileName: paymentFile.name,
      fileSize: formatFileSize(paymentFile.size),
    });
  };

  const buildMailtoHref = () => {
    if (!submittedRecord) return `mailto:${SITE_INFO.email}`;
    const body = [
      'Edu-kit Admission Application',
      '-----------------------------',
      `Name: ${submittedRecord.name}`,
      `Phone: ${submittedRecord.phone}`,
      `Email: ${submittedRecord.email}`,
      `Courses: ${submittedRecord.courses.join(', ')}`,
      `Preferred Shift: ${submittedRecord.shift}`,
      `Class Mode: ${submittedRecord.mode}`,
      `Payment Proof Attached Locally: ${submittedRecord.fileName} (${submittedRecord.fileSize})`,
      '',
      'Note: Please attach your payment screenshot file in your email client before sending.',
    ].join('\n');

    return `mailto:${SITE_INFO.email}?subject=${encodeURIComponent(
      `Edu-kit Admission: ${submittedRecord.name} (${submittedRecord.courses.join(', ')})`
    )}&body=${encodeURIComponent(body)}`;
  };

  const inputClass =
    'mt-2 w-full rounded-xl border border-[#CBD5E1] bg-white px-4 py-3 text-sm text-[#0F172A] outline-none transition placeholder:text-[#94A3B8] focus:border-[#22409A] focus:ring-2 focus:ring-[#BFDBFE]';

  return (
    <main className="min-h-screen bg-[#F8FAFC] pt-[var(--header-h)] text-[#0F172A]">
      <section className="relative overflow-hidden border-b border-[#E2E8F0] bg-gradient-to-b from-[#EFF6FF] via-[#F8FAFC] to-white px-6 py-12 md:px-10 md:py-16">
        <div className="mx-auto max-w-[1200px]">
          <SectionHeader
            eyebrow="Admission Open · Enroll Now"
            headingId="admission-heading"
            title="Edukit : The"
            accent="Educational Hub"
            description="Fill this form to get enroll into the course. Before this read the Terms and Condition Properly."
          />
        </div>
      </section>

      <section className="px-4 py-10 sm:px-6 md:px-10 md:py-14">
        <div className="mx-auto grid max-w-[1200px] gap-8 lg:grid-cols-[1.35fr_0.9fr] lg:items-start">
          {/* Left Column: Terms + Admission Form */}
          <div className="space-y-6">
            {/* Terms and Conditions Card */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: EASE_OUT }}
              className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-[0_14px_38px_-24px_rgba(15,23,42,0.14)]"
            >
              <div className="h-2 w-full bg-gradient-to-r from-[#22409A] via-[#2563EB] to-[#0EA5E9]" />
              <div className="p-6 sm:p-8">
                <p className="font-display text-[11px] font-bold uppercase tracking-[0.16em] text-[#22409A]">
                  Before You Enroll
                </p>
                <h2 className="font-display mt-2 text-xl font-bold text-[#0F172A] sm:text-2xl">
                  Terms and Conditions
                </h2>
                <p className="mt-2 text-sm text-[#475569]">
                  Fill this form to get enroll into the course. Before this read the Terms and
                  Condition Properly :
                </p>

                <ol className="mt-5 space-y-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 text-sm leading-relaxed text-[#1E293B]">
                  {TERMS_CONDITIONS.map((rule, index) => (
                    <li key={rule} className="flex gap-3">
                      <span className="font-display inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#22409A] text-xs font-bold text-white">
                        {index + 1}
                      </span>
                      <span className="font-medium">{rule}</span>
                    </li>
                  ))}
                </ol>

                <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-xl border border-[#E2E8F0] bg-white px-4 py-3 text-sm transition hover:border-[#22409A]/40">
                  <input
                    type="checkbox"
                    checked={agreedTerms}
                    onChange={(e) => {
                      setAgreedTerms(e.target.checked);
                      setErrors((prev) => ({ ...prev, terms: undefined }));
                    }}
                    className="mt-0.5 h-4 w-4 accent-[#22409A]"
                  />
                  <span className="font-medium text-[#0F172A]">
                    I have read and accept the Terms &amp; Conditions above{' '}
                    <span className="text-[#DC2626]">*</span>
                  </span>
                </label>
                {errors.terms && (
                  <p className="mt-2 text-xs font-medium text-[#DC2626]">{errors.terms}</p>
                )}
              </div>
            </motion.div>

            {/* Form or Submitted Confirmation */}
            {submittedRecord ? (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, ease: EASE_OUT }}
                className="rounded-2xl border border-[#22409A]/25 bg-white p-6 shadow-[0_20px_50px_-24px_rgba(34,64,154,0.25)] sm:p-8"
              >
                <div className="inline-flex items-center gap-2 rounded-full bg-[#DCFCE7] px-3 py-1 text-xs font-bold text-[#166534]">
                  Application Prepared
                </div>
                <h3 className="font-display mt-4 text-2xl font-bold text-[#0F172A]">
                  Thank you, {submittedRecord.name}!
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#475569]">
                  Your Edu-kit admission details are ready below. Send your application summary
                  with the payment screenshot ({submittedRecord.fileName}) to confirm your seat at{' '}
                  <span className="font-semibold text-[#22409A]">{SITE_INFO.email}</span>.
                </p>

                <dl className="mt-6 grid gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                      Name
                    </dt>
                    <dd className="mt-1 font-semibold text-[#0F172A]">{submittedRecord.name}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                      Phone
                    </dt>
                    <dd className="mt-1 font-semibold text-[#0F172A]">{submittedRecord.phone}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                      Email
                    </dt>
                    <dd className="mt-1 font-semibold text-[#0F172A]">{submittedRecord.email}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                      Preferred Shift
                    </dt>
                    <dd className="mt-1 font-semibold text-[#0F172A]">{submittedRecord.shift}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                      Class Mode
                    </dt>
                    <dd className="mt-1 font-semibold text-[#0F172A]">{submittedRecord.mode}</dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                      Interested Course(s)
                    </dt>
                    <dd className="mt-1.5 flex flex-wrap gap-2">
                      {submittedRecord.courses.map((course) => (
                        <span
                          key={course}
                          className="rounded-full bg-[#EFF6FF] px-3 py-1 text-xs font-semibold text-[#22409A]"
                        >
                          {course}
                        </span>
                      ))}
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                      Payment Receipt
                    </dt>
                    <dd className="mt-1 font-medium text-[#0F172A]">
                      {submittedRecord.fileName} ({submittedRecord.fileSize})
                    </dd>
                  </div>
                </dl>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <a
                    href={buildMailtoHref()}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#22409A] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#2563EB]"
                  >
                    Email Application to Edu-kit
                    <ArrowRight className="h-4 w-4" />
                  </a>
                  <button
                    type="button"
                    onClick={handleClearForm}
                    className="cursor-pointer rounded-xl border border-[#CBD5E1] bg-white px-5 py-3 text-sm font-semibold text-[#475569] transition hover:border-[#22409A] hover:text-[#22409A]"
                  >
                    Submit Another Response
                  </button>
                </div>
              </motion.div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm sm:p-7">
                  <p className="mb-4 text-xs font-semibold text-[#DC2626]">
                    * Indicates required question
                  </p>

                  <div className="space-y-5">
                    {/* Name * */}
                    <div>
                      <label
                        htmlFor="adm-name"
                        className="font-display block text-sm font-bold text-[#0F172A]"
                      >
                        Name <span className="text-[#DC2626]">*</span>
                      </label>
                      <input
                        id="adm-name"
                        type="text"
                        value={name}
                        onChange={(e) => {
                          setName(e.target.value);
                          setErrors((prev) => ({ ...prev, name: undefined }));
                        }}
                        placeholder="Your full name"
                        autoComplete="name"
                        required
                        className={inputClass}
                      />
                      {errors.name && (
                        <p className="mt-1.5 text-xs font-medium text-[#DC2626]">{errors.name}</p>
                      )}
                    </div>

                    {/* Phone * */}
                    <div>
                      <label
                        htmlFor="adm-phone"
                        className="font-display block text-sm font-bold text-[#0F172A]"
                      >
                        Phone <span className="text-[#DC2626]">*</span>
                      </label>
                      <input
                        id="adm-phone"
                        type="tel"
                        value={phone}
                        onChange={(e) => {
                          setPhone(e.target.value);
                          setErrors((prev) => ({ ...prev, phone: undefined }));
                        }}
                        placeholder="+977 98XXXXXXXX"
                        autoComplete="tel"
                        required
                        className={inputClass}
                      />
                      {errors.phone && (
                        <p className="mt-1.5 text-xs font-medium text-[#DC2626]">{errors.phone}</p>
                      )}
                    </div>

                    {/* Email (optional) */}
                    <div>
                      <label
                        htmlFor="adm-email"
                        className="font-display block text-sm font-bold text-[#0F172A]"
                      >
                        Email
                      </label>
                      <input
                        id="adm-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Your email address"
                        autoComplete="email"
                        className={inputClass}
                      />
                    </div>
                  </div>
                </div>

                {/* Course, shift and class mode dropdowns */}
                <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm sm:p-7">
                  <div className="grid gap-5 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label htmlFor="adm-course" className="font-display block text-sm font-bold text-[#0F172A]">
                        Which course you are interested for ? <span className="text-[#DC2626]">*</span>
                      </label>
                      <AnimatedSelect
                        id="adm-course"
                        value={course}
                        placeholder="Select a course"
                        options={COURSE_OPTIONS}
                        onChange={(val) => {
                          setCourse(val);
                          setErrors((prev) => ({ ...prev, courses: undefined }));
                        }}
                        triggerClass={inputClass}
                      />
                      {errors.courses && (
                        <p className="mt-1.5 text-xs font-medium text-[#DC2626]">{errors.courses}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="adm-shift" className="font-display block text-sm font-bold text-[#0F172A]">
                        Which shift you prefer ? <span className="text-[#DC2626]">*</span>
                      </label>
                      <AnimatedSelect
                        id="adm-shift"
                        value={shift}
                        placeholder="Select a shift"
                        options={SHIFT_OPTIONS}
                        onChange={(val) => {
                          setShift(val);
                          setErrors((prev) => ({ ...prev, shift: undefined }));
                        }}
                        triggerClass={inputClass}
                      />
                      {errors.shift && (
                        <p className="mt-1.5 text-xs font-medium text-[#DC2626]">{errors.shift}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="adm-mode" className="font-display block text-sm font-bold text-[#0F172A]">
                        Online or offline ? <span className="text-[#DC2626]">*</span>
                      </label>
                      <AnimatedSelect
                        id="adm-mode"
                        value={mode}
                        placeholder="Select class mode"
                        options={MODE_OPTIONS}
                        onChange={(val) => {
                          setMode(val);
                          setErrors((prev) => ({ ...prev, mode: undefined }));
                        }}
                        triggerClass={inputClass}
                      />
                      {errors.mode && (
                        <p className="mt-1.5 text-xs font-medium text-[#DC2626]">{errors.mode}</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Upload payment screenshot * */}
                <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm sm:p-7">
                  <label className="font-display block text-sm font-bold text-[#0F172A]">
                    Upload the screenshot of the payment you have made !!{' '}
                    <span className="text-[#DC2626]">*</span>
                  </label>
                  <p className="mt-1.5 text-xs text-[#64748B]">
                    Upload 1 supported file: PDF, document, or image. Max 10 MB.
                  </p>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*,.pdf,.doc,.docx"
                    onChange={(e) => handleSelectFile(e.target.files?.[0])}
                    className="sr-only"
                    id="adm-payment-file"
                  />

                  {!paymentFile ? (
                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragActive(true);
                      }}
                      onDragLeave={() => setDragActive(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setDragActive(false);
                        handleSelectFile(e.dataTransfer.files?.[0]);
                      }}
                      className={`mt-4 flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-8 text-center transition ${dragActive
                        ? 'border-[#22409A] bg-[#EFF6FF]'
                        : 'border-[#CBD5E1] bg-[#F8FAFC] hover:border-[#22409A]/50'
                        }`}
                    >
                      <svg
                        viewBox="0 0 24 24"
                        className="h-8 w-8 text-[#22409A]"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.75"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                        <polyline points="17 8 12 3 7 8" />
                        <line x1="12" y1="3" x2="12" y2="15" />
                      </svg>
                      <p className="mt-3 text-sm font-medium text-[#334155]">
                        Drag &amp; drop your payment receipt here, or
                      </p>
                      <label
                        htmlFor="adm-payment-file"
                        className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#22409A]/30 bg-white px-4 py-2 text-xs font-bold text-[#22409A] shadow-sm transition hover:bg-[#22409A] hover:text-white"
                      >
                        Add file
                      </label>
                    </div>
                  ) : (
                    <div className="mt-4 flex items-center justify-between gap-4 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-4">
                      <div className="flex min-w-0 items-center gap-3">
                        {paymentPreviewUrl ? (
                          <img
                            src={paymentPreviewUrl}
                            alt="Uploaded payment screenshot preview"
                            className="h-14 w-14 shrink-0 rounded-lg border border-[#E2E8F0] object-cover"
                          />
                        ) : (
                          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] text-xs font-bold text-[#22409A]">
                            DOC
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[#0F172A]">
                            {paymentFile.name}
                          </p>
                          <p className="text-xs text-[#64748B]">
                            {formatFileSize(paymentFile.size)}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={removePaymentFile}
                        className="shrink-0 cursor-pointer rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#DC2626] transition hover:bg-[#FEF2F2]"
                      >
                        Remove
                      </button>
                    </div>
                  )}
                  {errors.paymentFile && (
                    <p className="mt-2 text-xs font-medium text-[#DC2626]">{errors.paymentFile}</p>
                  )}
                </div>

                {/* Submit / Clear Actions */}
                <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                  <button
                    type="submit"
                    className="group inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#22409A] px-7 py-3.5 font-display text-sm font-bold text-white shadow-[0_12px_28px_-10px_rgba(34,64,154,0.45)] transition hover:bg-[#2563EB]"
                  >
                    Submit Admission Form
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </button>

                  <button
                    type="button"
                    onClick={handleClearForm}
                    className="cursor-pointer rounded-lg px-4 py-2 text-sm font-semibold text-[#64748B] transition hover:bg-[#E2E8F0]/60 hover:text-[#0F172A]"
                  >
                    Clear form
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Right Column: Fonepay QR Code Payment Card */}
          <aside className="lg:sticky lg:top-[calc(var(--header-h)+1.5rem)]">
            <div className="relative overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-[0_24px_60px_-28px_rgba(15,23,42,0.18)]">
              <div className="border-b border-[#E2E8F0] bg-[#F8FAFC] px-6 py-4">
                <p className="font-display text-[11px] font-bold uppercase tracking-[0.16em] text-[#22409A]">
                  QR Code Payment
                </p>
                <p className="mt-0.5 text-xs text-[#64748B]">
                  Scan to pay your admission fee before uploading receipt
                </p>
              </div>

              <div className="flex flex-col items-center px-6 py-7 text-center">
                <p className="text-xs font-semibold text-[#475569]">We Accept</p>
                <div className="mt-1.5 flex items-center gap-1.5">
                  <span className="rounded bg-[#D31C2B] px-2 py-0.5 text-sm font-extrabold tracking-tight text-white">
                    fone
                  </span>
                  <span className="text-base font-extrabold tracking-tight text-[#0F172A]">
                    pay
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] font-medium text-[#475569]">
                  नेपाल राष्ट्र बैंकबाट अनुमति प्राप्त
                </p>

                <div className="mt-5 rounded-2xl border border-[#E2E8F0] bg-white p-3 shadow-inner">
                  <img
                    src="/edukit-fonepay-qr.png"
                    alt="Kitwosd IT Support Centre Private Limited Fonepay QR Code"
                    className="h-56 w-56 object-contain"
                    style={{ imageRendering: 'pixelated' }}
                  />
                </div>

                <h3 className="font-display mt-5 text-sm font-extrabold uppercase tracking-wide text-[#0F172A]">
                  KITWOSD IT SUPPORT CENTRE PRIVATE LIMITED
                </h3>
                <p className="mt-1.5 text-xs font-medium text-[#475569]">
                  Terminal: <span className="font-mono text-[#0F172A]">2222410005536874</span>
                </p>
                <p className="mt-0.5 text-xs font-medium text-[#475569]">
                  Address: <span className="text-[#0F172A]">GWARKO BRANCH</span>
                </p>

                <a
                  href="/edukit-fonepay-qr.png"
                  download="kitwosd-fonepay-qr.png"
                  className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-1.5 text-xs font-semibold text-[#22409A] transition hover:border-[#22409A]"
                >
                  Download QR Code
                </a>
              </div>

              <div className="grid grid-cols-2 border-t border-[#E2E8F0] text-[11px] leading-snug">
                <div className="flex items-start gap-2 bg-[#C81E2B] px-4 py-3 text-white">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white text-[10px] font-bold text-[#C81E2B]">
                    1
                  </span>
                  <span>
                    Open your fonepay Member Mobile Banking app / Digital Wallet / UnionPay
                  </span>
                </div>
                <div className="flex items-start gap-2 bg-[#E2E8F0] px-4 py-3 text-[#7F1D1D]">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white text-[10px] font-bold text-[#C81E2B]">
                    2
                  </span>
                  <span>
                    Scan this code, confirm the payment details and make quick payments.
                  </span>
                </div>
              </div>

              {/* Curtain: covers the QR card and sweeps open smoothly from right to left on tap */}
              <motion.button
                type="button"
                aria-label="Tap to reveal QR code"
                aria-hidden={qrOpen}
                tabIndex={qrOpen ? -1 : 0}
                onClick={() => setQrOpen(true)}
                initial={false}
                animate={{
                  clipPath: qrOpen ? 'inset(0 100% 0 0)' : 'inset(0 0% 0 0)',
                }}
                transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                style={{ pointerEvents: qrOpen ? 'none' : 'auto' }}
                className="group absolute inset-0 z-10 flex cursor-pointer flex-col items-center justify-center gap-5 bg-[radial-gradient(ellipse_at_50%_38%,#2B4FB8_0%,#22409A_55%,#1B347F_100%)] px-8 text-center text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white"
              >
                <span className="relative flex h-24 w-24 items-center justify-center rounded-full bg-white shadow-[0_18px_40px_-12px_rgba(0,0,0,0.45)] ring-4 ring-white/15 transition-transform duration-300 group-hover:scale-105">
                  <span className="absolute inset-0 animate-ping rounded-full bg-white/25 [animation-duration:2.2s]" aria-hidden="true" />
                  <img src={SITE_INFO.logo} alt="" className="relative h-[86px] w-[86px] rounded-full object-contain" />
                </span>
                <span>
                  <span className="font-display block text-[11px] font-bold uppercase tracking-[0.2em] text-[#BFDBFE]">
                    QR Code Payment
                  </span>
                  <span className="font-display mt-2 block text-2xl font-bold tracking-[-0.02em]">
                    Tap to reveal
                  </span>
                  <span className="mt-2 block text-xs text-white/70">
                    Scan to pay your admission fee before uploading receipt
                  </span>
                </span>
              </motion.button>

              {qrOpen && (
                <button
                  type="button"
                  onClick={() => setQrOpen(false)}
                  aria-label="Hide QR code"
                  className="absolute right-3 top-3 z-20 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-[#E2E8F0] bg-white text-[#64748B] transition hover:border-[#22409A] hover:text-[#22409A]"
                >
                  <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                    <path d="M4 4l8 8M12 4l-8 8" />
                  </svg>
                </button>
              )}
            </div>
          </aside>
        </div>
      </section>
    </main>
  );
}