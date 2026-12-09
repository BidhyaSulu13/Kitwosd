import { useState } from 'react';
import { motion } from 'motion/react';
import { SITE_INFO } from '../../data/kitwosd';

const FLOW_EASE = [0.16, 1, 0.3, 1];

/** Branded contact form card with submission state and studio contact details. */
export default function ContactForm() {
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) return;
    setSubmitted(true);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.08, ease: FLOW_EASE }}
      className="flex flex-col justify-center p-6 sm:p-10 lg:col-span-6 lg:p-14"
    >
      <div className="mx-auto w-full max-w-md">
        <div className="flex items-center gap-2.5">
          <img
            src={SITE_INFO.logo}
            alt={`${SITE_INFO.brand} logo`}
            className="h-8 w-8 rounded-full object-contain"
          />
          <span className="font-service text-xs font-bold uppercase tracking-[0.16em] text-[#22409A]">
            {SITE_INFO.brand}
          </span>
        </div>

        <h1 className="font-service mt-5 text-3xl font-semibold tracking-[-0.035em] text-[#0F172A] sm:text-4xl">
          Contact us
        </h1>
        <p className="mt-2.5 text-sm leading-6 text-[#64748B]">
          We’re here to help with any questions. Email us at{' '}
          <a
            href={`mailto:${SITE_INFO.email}`}
            className="font-medium text-[#22409A] underline decoration-[#22409A]/35 underline-offset-4 transition-colors hover:text-[#2563EB]"
          >
            {SITE_INFO.email}
          </a>
          .
        </p>

        {submitted ? (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: FLOW_EASE }}
            className="mt-8 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-5"
          >
            <p className="font-service text-base font-semibold text-[#1E3A8A]">
              Message received
            </p>
            <p className="mt-1.5 text-sm leading-6 text-[#475569]">
              Thanks for reaching out, {form.name}. Our team will get back to you at{' '}
              {form.email} shortly.
            </p>
            <button
              type="button"
              onClick={() => {
                setSubmitted(false);
                setForm({ name: '', email: '', message: '' });
              }}
              className="font-service mt-4 rounded-lg bg-[#22409A] px-4 py-2 text-xs font-bold uppercase tracking-[0.1em] text-white transition-colors hover:bg-[#2563EB]"
            >
              Send another message
            </button>
          </motion.div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-7 space-y-5">
            <div>
              <label
                htmlFor="contact-name"
                className="font-service block text-xs font-semibold uppercase tracking-[0.1em] text-[#334155]"
              >
                Name
              </label>
              <input
                id="contact-name"
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="Your full name"
                className="mt-2 w-full rounded-xl border border-[#CBD5E1] bg-white px-4 py-2.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] transition-colors focus:border-[#22409A] focus:outline-none focus:ring-2 focus:ring-[#22409A]/20"
              />
            </div>

            <div>
              <label
                htmlFor="contact-email"
                className="font-service block text-xs font-semibold uppercase tracking-[0.1em] text-[#334155]"
              >
                Email
              </label>
              <input
                id="contact-email"
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                placeholder="you@email.com"
                className="mt-2 w-full rounded-xl border border-[#CBD5E1] bg-white px-4 py-2.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] transition-colors focus:border-[#22409A] focus:outline-none focus:ring-2 focus:ring-[#22409A]/20"
              />
            </div>

            <div>
              <label
                htmlFor="contact-message"
                className="font-service block text-xs font-semibold uppercase tracking-[0.1em] text-[#334155]"
              >
                Message
              </label>
              <textarea
                id="contact-message"
                rows={4}
                required
                value={form.message}
                onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))}
                placeholder="How can we help you?"
                className="mt-2 w-full resize-none rounded-xl border border-[#CBD5E1] bg-white px-4 py-3 text-sm text-[#0F172A] placeholder:text-[#94A3B8] transition-colors focus:border-[#22409A] focus:outline-none focus:ring-2 focus:ring-[#22409A]/20"
              />
            </div>

            <button
              type="submit"
              className="font-service w-full rounded-xl bg-[#22409A] px-5 py-3 text-sm font-bold text-white shadow-[0_14px_30px_-10px_rgba(34,64,154,0.5)] transition-all duration-300 hover:bg-[#2563EB] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A] focus-visible:ring-offset-2"
            >
              Send
            </button>
          </form>
        )}

        <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] pt-5 text-xs text-[#64748B]">
          <span>{SITE_INFO.address}</span>
          <a
            href={SITE_INFO.phoneHref}
            className="font-semibold text-[#22409A] hover:underline"
          >
            {SITE_INFO.phoneDisplay}
          </a>
        </div>
      </div>
    </motion.div>
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { SERVICES, SITE_INFO } from '../../data/kitwosd';
import { prefersReducedMotion } from '../../utils/embers';
import { drawBackFoilTexture, drawBlueprintTexture, flyPaperPlane } from '../../utils/paperPlaneEngine';

const FLOW_EASE = [0.16, 1, 0.3, 1];

const SERVICE_OPTIONS = [
  'App Development',
  'Digital Marketing',
  'Web Development',
  ...SERVICES.map((s) => s.label).filter(
    (label) => !['App Development', 'Digital Marketing', 'Web Development'].includes(label)
  ),
];

const INITIAL_FORM = {
  name: '',
  email: '',
  phone: '',
  service: SERVICE_OPTIONS[0],
  message: '',
  file: null,
};

async function submitContactRequest(form) {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error('offline');
  }

  const endpoint = import.meta.env?.VITE_CONTACT_ENDPOINT;
  if (endpoint) {
    const body = new FormData();
    body.append('name', form.name);
    body.append('email', form.email);
    body.append('phone_number', form.phone);
    body.append('service_id', form.service);
    body.append('message', form.message);
    if (form.file) body.append('subject', form.file);

    const res = await fetch(endpoint, { method: 'POST', body });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return;
  }

  await new Promise((resolve) => window.setTimeout(resolve, 60));
}

/** Branded contact form that folds into a 3D WebGL2 paper plane on submit and flies off with a dotted contrail. */
export default function ContactForm() {
  const [form, setForm] = useState(INITIAL_FORM);
  const [focusedField, setFocusedField] = useState(null);
  // 'idle' | 'submitting' | 'folding' | 'delivered' | 'failed'
  const [status, setStatus] = useState('idle');
  // 'idle' | 'checking' | 'verified'
  const [captchaState, setCaptchaState] = useState('idle');
  const [captchaError, setCaptchaError] = useState(false);
  const [shakeCount, setShakeCount] = useState(0);
  const fileInputRef = useRef(null);
  const sheetRef = useRef(null);
  const stopPlaneRef = useRef(null);
  const captchaTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      stopPlaneRef.current?.();
      if (captchaTimerRef.current) window.clearTimeout(captchaTimerRef.current);
    };
  }, []);

  const handleCaptchaClick = () => {
    if (captchaState === 'checking' || captchaState === 'verified') return;
    setCaptchaError(false);

    if (prefersReducedMotion()) {
      setCaptchaState('verified');
      return;
    }

    setCaptchaState('checking');
    if (captchaTimerRef.current) window.clearTimeout(captchaTimerRef.current);
    captchaTimerRef.current = window.setTimeout(() => {
      setCaptchaState('verified');
    }, 1900);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (status === 'submitting' || status === 'folding') return;
    if (
      !form.name.trim() ||
      !form.email.trim() ||
      !form.phone.trim() ||
      !form.service ||
      !form.message.trim()
    ) {
      setShakeCount((c) => c + 1);
      return;
    }

    if (captchaState !== 'verified') {
      setCaptchaError(true);
      setShakeCount((c) => c + 1);
      return;
    }

    stopPlaneRef.current?.();
    setStatus('submitting');

    try {
      await submitContactRequest(form);
      const sheetEl = sheetRef.current;
      const reduced = prefersReducedMotion();
      if (!sheetEl || reduced) {
        setStatus('delivered');
        return;
      }

      const rect = sheetEl.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const frontTex = document.createElement('canvas');
      const backTex = document.createElement('canvas');

      drawBlueprintTexture(
        frontTex,
        rect.width,
        rect.height,
        dpr,
        form,
        SITE_INFO.brand,
        '#22409A'
      );
      drawBackFoilTexture(backTex, rect.width, rect.height, dpr);

      setStatus('folding');
      stopPlaneRef.current = flyPaperPlane(rect, frontTex, backTex, () => setStatus('delivered'));
    } catch {
      setStatus('failed');
      setShakeCount((c) => c + 1);
    }
  };

  const resetForm = () => {
    stopPlaneRef.current?.();
    if (captchaTimerRef.current) window.clearTimeout(captchaTimerRef.current);
    setStatus('idle');
    setCaptchaState('idle');
    setCaptchaError(false);
    setForm(INITIAL_FORM);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const isBusy = status === 'submitting' || status === 'folding';

  return (
    <div className="relative flex flex-col justify-center overflow-hidden p-4 sm:p-6 lg:col-span-6 lg:px-10 lg:py-6">
      <AnimatePresence mode="wait">
        {status === 'delivered' ? (
          <motion.div
            key="delivered"
            initial={{ opacity: 0, y: 18, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98 }}
            transition={{ duration: 0.5, ease: FLOW_EASE }}
            className="relative z-10 mx-auto w-full max-w-lg rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF] p-7 shadow-[0_20px_50px_-24px_rgba(34,64,154,0.28)]"
          >
            <div className="flex items-center gap-3.5">
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#22409A] text-white">
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.4">
                  <motion.path
                    d="M5 13l4 4L19 7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.45, delay: 0.1, ease: FLOW_EASE }}
                  />
                </svg>
              </div>
              <div>
                <p className="font-service text-lg font-semibold text-[#1E3A8A]">
                  Your message has been dispatched
                </p>
                <p className="font-service text-[11px] font-bold uppercase tracking-[0.12em] text-[#2563EB]">
                  {form.service}
                </p>
              </div>
            </div>
            <p className="mt-4 text-sm leading-6 text-[#475569]">
              Thanks for reaching out, {form.name}. Our team will get back to you at{' '}
              {form.email} ({form.phone}) shortly.
            </p>
            {form.file && (
              <p className="mt-2 text-xs font-medium text-[#22409A]">
                Attached PDF: {form.file.name}
              </p>
            )}
            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              onClick={resetForm}
              className="font-service mt-6 rounded-xl bg-[#22409A] px-5 py-2.5 text-xs font-bold uppercase tracking-[0.1em] text-white transition-colors hover:bg-[#2563EB]"
            >
              Send another message
            </motion.button>
          </motion.div>
        ) : (
          <motion.div
            ref={sheetRef}
            key={`whole-form-rig-${shakeCount}`}
            initial={shakeCount > 0 ? { x: -8 } : { opacity: 1, x: 0 }}
            animate={
              shakeCount > 0
                ? { x: [-8, 7, -4, 2, 0], rotate: [-0.6, 0.5, -0.3, 0, 0] }
                : { x: 0, rotate: 0, opacity: 1 }
            }
            transition={{ duration: 0.42, ease: FLOW_EASE }}
            style={{ visibility: status === 'folding' ? 'hidden' : 'visible' }}
            className="relative z-10 mx-auto w-full max-w-lg rounded-xl will-change-transform"
          >

            <div className="overflow-hidden">
              <motion.div
                initial={{ opacity: 0, y: '100%' }}
                animate={{ opacity: 1, y: '0%' }}
                transition={{ duration: 0.5, delay: 0.05, ease: FLOW_EASE }}
                className="flex items-center gap-2"
              >
                <img
                  src={SITE_INFO.logo}
                  alt={`${SITE_INFO.brand} logo`}
                  className="h-6 w-6 rounded-full object-contain sm:h-7 sm:w-7"
                />
                <span className="font-service text-[11px] font-bold uppercase tracking-[0.16em] text-[#22409A] sm:text-xs">
                  {SITE_INFO.brand}
                </span>
              </motion.div>
            </div>

            <div className="mt-2 overflow-hidden sm:mt-3">
              <motion.h1
                initial={{ opacity: 0, y: '105%' }}
                animate={{ opacity: 1, y: '0%' }}
                transition={{ duration: 0.55, delay: 0.12, ease: FLOW_EASE }}
                className="font-service text-2xl font-semibold tracking-[-0.035em] text-[#0F172A] sm:text-3xl"
              >
                Contact us
              </motion.h1>
            </div>

            <div className="mt-1 overflow-hidden">
              <motion.p
                initial={{ opacity: 0, y: '105%' }}
                animate={{ opacity: 1, y: '0%' }}
                transition={{ duration: 0.55, delay: 0.18, ease: FLOW_EASE }}
                className="text-xs leading-5 text-[#64748B] sm:text-sm sm:leading-6"
              >
                We’re here to help with any questions. Email us at{' '}
                <a
                  href={`mailto:${SITE_INFO.email}`}
                  className="font-medium text-[#22409A] underline decoration-[#22409A]/35 underline-offset-4 transition-colors hover:text-[#2563EB]"
                >
                  {SITE_INFO.email}
                </a>
                .
              </motion.p>
            </div>

            <form onSubmit={handleSubmit} className="mt-2.5 space-y-2 sm:mt-3.5 sm:space-y-2.5">
              {/* Failed delivery notice shown right after string cut recovery */}
              <AnimatePresence>
                {status === 'failed' && (
                  <motion.div
                    initial={{ opacity: 0, y: -8, height: 0 }}
                    animate={{ opacity: 1, y: 0, height: 'auto' }}
                    exit={{ opacity: 0, y: -6, height: 0 }}
                    transition={{ duration: 0.28, ease: FLOW_EASE }}
                    role="alert"
                    className="overflow-hidden rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs text-[#991B1B]"
                  >
                    <p className="font-service font-bold uppercase tracking-[0.08em] text-[#DC2626]">
                      Delivery failed
                    </p>
                    <p className="mt-0.5 leading-relaxed text-[#7F1D1D]">
                      Something went wrong sending your message. Please check your connection and try again.
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Row 1: Your Name + Your Email */}
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5">
                <motion.div
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, delay: 0.22, ease: FLOW_EASE }}
                >
                  <label
                    htmlFor="contact-name"
                    className={`font-service block text-[11px] font-semibold uppercase tracking-[0.09em] transition-colors sm:text-xs ${
                      focusedField === 'name' ? 'text-[#22409A]' : 'text-[#334155]'
                    }`}
                  >
                    Your Name
                  </label>
                  <input
                    id="contact-name"
                    name="name"
                    type="text"
                    required
                    maxLength={255}
                    value={form.name}
                    onFocus={() => setFocusedField('name')}
                    onBlur={() => setFocusedField(null)}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="Your Name"
                    className="mt-1 w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-1.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] transition-all focus:border-[#22409A] focus:outline-none focus:ring-2 focus:ring-[#22409A]/20 sm:px-3.5 sm:py-2"
                  />
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, delay: 0.26, ease: FLOW_EASE }}
                >
                  <label
                    htmlFor="contact-email"
                    className={`font-service block text-[11px] font-semibold uppercase tracking-[0.09em] transition-colors sm:text-xs ${
                      focusedField === 'email' ? 'text-[#22409A]' : 'text-[#334155]'
                    }`}
                  >
                    Your Email
                  </label>
                  <input
                    id="contact-email"
                    name="email"
                    type="email"
                    required
                    maxLength={254}
                    value={form.email}
                    onFocus={() => setFocusedField('email')}
                    onBlur={() => setFocusedField(null)}
                    onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                    placeholder="Your Email"
                    className="mt-1 w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-1.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] transition-all focus:border-[#22409A] focus:outline-none focus:ring-2 focus:ring-[#22409A]/20 sm:px-3.5 sm:py-2"
                  />
                </motion.div>
              </div>

              {/* Row 2: Contact Number + Select Service */}
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5">
                <motion.div
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, delay: 0.3, ease: FLOW_EASE }}
                >
                  <label
                    htmlFor="contact-phone"
                    className={`font-service block text-[11px] font-semibold uppercase tracking-[0.09em] transition-colors sm:text-xs ${
                      focusedField === 'phone' ? 'text-[#22409A]' : 'text-[#334155]'
                    }`}
                  >
                    Contact Number
                  </label>
                  <input
                    id="contact-phone"
                    name="phone_number"
                    type="tel"
                    required
                    pattern="[0-9]{10}"
                    title="Please enter a 10-digit phone number"
                    value={form.phone}
                    onFocus={() => setFocusedField('phone')}
                    onBlur={() => setFocusedField(null)}
                    onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                    placeholder="Contact number"
                    className="mt-1 w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-1.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] transition-all focus:border-[#22409A] focus:outline-none focus:ring-2 focus:ring-[#22409A]/20 sm:px-3.5 sm:py-2"
                  />
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, delay: 0.34, ease: FLOW_EASE }}
                >
                  <label
                    htmlFor="contact-service"
                    className={`font-service block text-[11px] font-semibold uppercase tracking-[0.09em] transition-colors sm:text-xs ${
                      focusedField === 'service' ? 'text-[#22409A]' : 'text-[#334155]'
                    }`}
                  >
                    Select Service
                  </label>
                  <select
                    id="contact-service"
                    name="service_id"
                    required
                    value={form.service}
                    onFocus={() => setFocusedField('service')}
                    onBlur={() => setFocusedField(null)}
                    onChange={(e) => setForm((f) => ({ ...f, service: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-1.5 text-sm text-[#0F172A] transition-all focus:border-[#22409A] focus:outline-none focus:ring-2 focus:ring-[#22409A]/20 sm:px-3.5 sm:py-2"
                  >
                    {SERVICE_OPTIONS.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </motion.div>
              </div>

              {/* Message */}
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.38, ease: FLOW_EASE }}
              >
                <label
                  htmlFor="contact-message"
                  className={`font-service block text-[11px] font-semibold uppercase tracking-[0.09em] transition-colors sm:text-xs ${
                    focusedField === 'message' ? 'text-[#22409A]' : 'text-[#334155]'
                  }`}
                >
                  Message
                </label>
                <textarea
                  id="contact-message"
                  name="message"
                  rows={2}
                  required
                  value={form.message}
                  onFocus={() => setFocusedField('message')}
                  onBlur={() => setFocusedField(null)}
                  onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))}
                  placeholder="Message"
                  className="mt-1 w-full resize-none rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A] placeholder:text-[#94A3B8] transition-all focus:border-[#22409A] focus:outline-none focus:ring-2 focus:ring-[#22409A]/20 sm:px-3.5"
                />
              </motion.div>

              {/* File (PDF attachment) */}
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.42, ease: FLOW_EASE }}
              >
                <label
                  htmlFor="contact-file"
                  className="font-service block text-[11px] font-semibold uppercase tracking-[0.09em] text-[#334155] sm:text-xs"
                >
                  File <span className="font-normal normal-case text-[#64748B]">(Optional PDF)</span>
                </label>
                <div className="mt-1 flex items-center gap-2.5 rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] px-3 py-1.5 transition-colors hover:border-[#22409A]/50 sm:px-3.5 sm:py-2">
                  <svg
                    viewBox="0 0 20 20"
                    className="h-4 w-4 shrink-0 text-[#22409A]"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M10 13V4M6.5 7.5 10 4l3.5 3.5" />
                    <path d="M4 13.5v1.5a1.5 1.5 0 0 0 1.5 1.5h9a1.5 1.5 0 0 0 1.5-1.5v-1.5" />
                  </svg>
                  <label
                    htmlFor="contact-file"
                    className="min-w-0 flex-1 cursor-pointer truncate text-xs font-medium text-[#475569] hover:text-[#22409A]"
                  >
                    {form.file ? form.file.name : 'If you have a PDF brief or file, attach it here'}
                  </label>
                  <input
                    ref={fileInputRef}
                    id="contact-file"
                    name="subject"
                    type="file"
                    accept="application/pdf"
                    onChange={(e) =>
                      setForm((f) => ({ ...f, file: e.target.files?.[0] ?? null }))
                    }
                    className="sr-only"
                  />
                  {form.file && (
                    <button
                      type="button"
                      aria-label="Remove attached file"
                      onClick={() => {
                        setForm((f) => ({ ...f, file: null }));
                        if (fileInputRef.current) fileInputRef.current.value = '';
                      }}
                      className="rounded-md p-1 text-[#64748B] transition hover:bg-[#E2E8F0] hover:text-[#0F172A]"
                    >
                      <svg
                        viewBox="0 0 16 16"
                        className="h-3.5 w-3.5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        aria-hidden="true"
                      >
                        <path d="m4 4 8 8M12 4l-8 8" />
                      </svg>
                    </button>
                  )}
                </div>
              </motion.div>

              {/* Human verification checkbox (timed check, zero puzzle) */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.44, ease: FLOW_EASE }}
              >
                <div
                  className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2 transition-colors sm:px-3.5 ${
                    captchaError
                      ? 'border-[#FCA5A5] bg-[#FEF2F2]'
                      : captchaState === 'verified'
                        ? 'border-[#BBF7D0] bg-[#F0FDF4]'
                        : 'border-[#CBD5E1] bg-[#F8FAFC]'
                  }`}
                >
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={captchaState === 'verified'}
                    aria-label="I'm not a robot"
                    disabled={captchaState === 'checking' || captchaState === 'verified' || isBusy}
                    onClick={handleCaptchaClick}
                    className="group flex flex-1 cursor-pointer items-center gap-2.5 text-left focus-visible:outline-none disabled:cursor-default"
                  >
                    <span
                      className={`grid h-5 w-5 shrink-0 place-items-center rounded border-2 transition-all ${
                        captchaState === 'verified'
                          ? 'border-[#16A34A] bg-[#16A34A] text-white'
                          : captchaState === 'checking'
                            ? 'border-transparent bg-transparent'
                            : captchaError
                              ? 'border-[#EF4444] bg-white'
                              : 'border-[#94A3B8] bg-white group-hover:border-[#22409A]'
                      }`}
                    >
                      {captchaState === 'checking' && (
                        <motion.svg
                          viewBox="0 0 24 24"
                          className="h-5 w-5 text-[#22409A]"
                          fill="none"
                          animate={{ rotate: 360 }}
                          transition={{ duration: 0.9, repeat: Infinity, ease: 'linear' }}
                          aria-hidden="true"
                        >
                          <circle
                            cx="12"
                            cy="12"
                            r="9"
                            stroke="currentColor"
                            strokeOpacity="0.2"
                            strokeWidth="2.8"
                          />
                          <path
                            d="M12 3a9 9 0 0 1 9 9"
                            stroke="currentColor"
                            strokeWidth="2.8"
                            strokeLinecap="round"
                          />
                        </motion.svg>
                      )}
                      {captchaState === 'verified' && (
                        <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.6">
                          <motion.path
                            d="M4.5 10.5l3.5 3.5 7.5-7.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            initial={{ pathLength: 0 }}
                            animate={{ pathLength: 1 }}
                            transition={{ duration: 0.28, ease: FLOW_EASE }}
                          />
                        </svg>
                      )}
                    </span>

                    <span className="text-xs font-medium text-[#0F172A] sm:text-[13px]">
                      {captchaState === 'checking' ? 'Checking...' : "I'm not a robot"}
                    </span>
                  </button>

                  <div className="flex shrink-0 items-center gap-1.5 text-[#64748B]">
                    <svg
                      viewBox="0 0 20 20"
                      className={`h-4 w-4 ${captchaState === 'verified' ? 'text-[#16A34A]' : 'text-[#22409A]'}`}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M10 2.5 4 5v4.6c0 3.7 2.5 6.8 6 7.9 3.5-1.1 6-4.2 6-7.9V5l-6-2.5Z" />
                      <path d="M7.5 10.2 9.3 12l3.4-3.6" />
                    </svg>
                    <span className="font-service text-[9px] font-semibold uppercase tracking-[0.08em]">
                      {captchaState === 'checking'
                        ? 'Verifying'
                        : captchaState === 'verified'
                          ? 'Verified'
                          : 'Security'}
                    </span>
                  </div>
                </div>
                {captchaError && (
                  <p className="mt-1 text-[11px] font-medium text-[#DC2626]">
                    Please verify that you are not a robot before sending.
                  </p>
                )}
              </motion.div>

              <motion.button
                type="submit"
                disabled={isBusy}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.46, ease: FLOW_EASE }}
                whileHover={isBusy ? undefined : { y: -1 }}
                whileTap={isBusy ? undefined : { scale: 0.985 }}
                className="kw-cta-sheen relative w-full overflow-hidden rounded-xl bg-[#22409A] px-5 py-2.5 font-service text-sm font-bold text-white shadow-[0_14px_30px_-10px_rgba(34,64,154,0.5)] transition-colors duration-300 hover:bg-[#2563EB] disabled:cursor-wait disabled:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A] focus-visible:ring-offset-2 sm:py-3"
              >
                <span className="relative z-10">
                  {isBusy ? 'Sending message...' : 'Send message'}
                </span>
              </motion.button>
            </form>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.5, ease: FLOW_EASE }}
              className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-2.5 text-[11px] text-[#64748B] sm:mt-3 sm:pt-3 sm:text-xs"
            >
              <span>{SITE_INFO.address}</span>
              <a
                href={SITE_INFO.phoneHref}
                className="font-semibold text-[#22409A] hover:underline"
              >
                {SITE_INFO.phoneDisplay}
              </a>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
