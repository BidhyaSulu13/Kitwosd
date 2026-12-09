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
  );
}
