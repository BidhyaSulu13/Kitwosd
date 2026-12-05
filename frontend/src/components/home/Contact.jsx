import { useState } from 'react';
import { SITE_INFO } from '../../data/kitwosd';
import { useCopyFeedback } from '../../utils/hooks';
import { useEmbersReveal } from '../../utils/embers';
import { CornerBrackets, SectionHeader, UpRightArrow } from '../Primitives';

const INQUIRY_TOPICS = ['Web & App Project', 'IT Training Cohort', 'Cloud & SEO'];

/**
 * Embers-choreographed Contact & Direct Desk band anchored to #contact.
 */
export default function Contact({ siteInfo = SITE_INFO }) {
  const sectionRef = useEmbersReveal();
  const [topic, setTopic] = useState(INQUIRY_TOPICS[0]);
  const [name, setName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const [copiedEmail, copyEmail] = useCopyFeedback();
  const [copiedPhone, copyPhone] = useCopyFeedback();

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim() || !contactEmail.trim()) return;
    setSubmitted(true);
  };

  const mailtoHref = `mailto:${siteInfo.email}?subject=${encodeURIComponent(
    `[${topic}] Inquiry from ${name}`
  )}&body=${encodeURIComponent(`Reply-to: ${contactEmail}\n\n${message}`)}`;

  return (
    <section
      id="contact"
      ref={sectionRef}
      aria-labelledby="contact-heading"
      className="kw-embers-section relative overflow-hidden border-b border-[#E2E8F0] bg-[#EFF6FF]/55 py-14 sm:py-20 lg:py-28"
    >
      <div className="mx-auto max-w-[1340px] px-4 sm:px-6 lg:px-10">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left 5 Cols */}
          <div className="lg:col-span-5">
            <SectionHeader
              compact
              index="06"
              eyebrow="Get in touch"
              headingId="contact-heading"
              title="Start a project"
              accent="with us."
              description="Connect directly with our Lalitpur studio desk — whether scoping custom software or enrolling in our upcoming developer cohorts."
            />

            <div className="mt-8 space-y-3.5">
              <a
                href={siteInfo.mapUrl}
                target="_blank"
                rel="noreferrer"
                data-embers="settle"
                data-lag="60"
                data-dist="70"
                className="block rounded-xl border border-[#CBD5E1] bg-white px-4 py-3.5 transition-colors hover:border-[#22409A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A]"
              >
                <span className="block font-display text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#22409A]">
                  Lalitpur Office
                </span>
                <span className="mt-1 block text-[14px] font-semibold text-[#0F172A]">
                  {siteInfo.address}
                </span>
              </a>

              <div className="grid gap-3.5 sm:grid-cols-2">
                <button
                  type="button"
                  data-embers="settle"
                  data-lag="140"
                  data-dist="70"
                  onClick={() => copyPhone(siteInfo.phoneDisplay)}
                  aria-label={
                    copiedPhone
                      ? `${siteInfo.phoneDisplay} copied`
                      : `Copy ${siteInfo.phoneDisplay}`
                  }
                  className="rounded-xl border border-[#CBD5E1] bg-white px-4 py-3.5 text-left transition-colors hover:border-[#22409A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A]"
                >
                  <span
                    aria-live="polite"
                    className="block font-display text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#22409A]"
                  >
                    {copiedPhone ? 'Copied!' : 'Copy Phone'}
                  </span>
                  <span className="mt-1 block font-display text-[14px] font-bold tabular-nums text-[#0F172A]">
                    {siteInfo.phoneDisplay}
                  </span>
                </button>

                <button
                  type="button"
                  data-embers="settle"
                  data-lag="220"
                  data-dist="70"
                  onClick={() => copyEmail(siteInfo.email)}
                  aria-label={copiedEmail ? `${siteInfo.email} copied` : `Copy ${siteInfo.email}`}
                  className="min-w-0 rounded-xl border border-[#CBD5E1] bg-white px-4 py-3.5 text-left transition-colors hover:border-[#22409A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A]"
                >
                  <span
                    aria-live="polite"
                    className="block font-display text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#22409A]"
                  >
                    {copiedEmail ? 'Copied!' : 'Copy Email'}
                  </span>
                  <span className="mt-1 block break-all text-[13.5px] font-bold text-[#0F172A] sm:text-[14px]">
                    {siteInfo.email}
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* Right 7 Cols: Interactive Inquiry Card */}
          <div data-embers="settle" data-lag="160" data-dist="108" className="lg:col-span-7">
            <div className="relative overflow-hidden rounded-2xl border border-[#CBD5E1] bg-white p-5 shadow-[0_28px_66px_-24px_rgba(15,23,42,0.14)] sm:p-8 lg:p-9">
              <CornerBrackets />

              {submitted ? (
                <div role="status" aria-live="polite" className="py-10 text-center">
                  <span className="inline-flex rounded-md bg-[#22409A] px-3 py-1 font-display text-[11px] font-bold uppercase tracking-[0.14em] text-white">
                    Inquiry Ready
                  </span>
                  <h3 className="kw-stage-archivo mt-4 text-[22px] font-semibold uppercase text-[#0F172A]">
                    Thank you, {name}
                  </h3>
                  <p className="mx-auto mt-2 max-w-[440px] text-[14.5px] text-[#475569]">
                    Your <strong className="text-[#0F172A]">{topic}</strong> inquiry is prepared.
                    Send it directly to{' '}
                    <span className="font-semibold text-[#22409A]">{siteInfo.email}</span> or call{' '}
                    <a
                      href={siteInfo.phoneHref}
                      className="font-semibold tabular-nums text-[#0F172A] underline underline-offset-2"
                    >
                      {siteInfo.phoneDisplay}
                    </a>
                    .
                  </p>
                  <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                    <a
                      href={mailtoHref}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#22409A] px-5 py-2.5 font-display text-[13px] font-bold uppercase tracking-[0.06em] text-white transition-colors hover:bg-[#2563EB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A]"
                    >
                      <span>Open in Mail App</span>
                      <UpRightArrow className="h-3.5 w-3.5" />
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        setSubmitted(false);
                        setName('');
                        setContactEmail('');
                        setMessage('');
                      }}
                      className="rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-5 py-2.5 font-display text-[13px] font-bold uppercase tracking-[0.06em] text-[#0F172A] transition-colors hover:border-[#22409A] hover:text-[#22409A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A]"
                    >
                      Send another note
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div>
                    <span className="block font-display text-[11.5px] font-bold uppercase tracking-[0.14em] text-[#64748B]">
                      Inquiry Topic
                    </span>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {INQUIRY_TOPICS.map((item) => {
                        const isSelected = topic === item;
                        return (
                          <button
                            key={item}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => setTopic(item)}
                            className={`rounded-lg border px-3.5 py-1.5 font-display text-[12px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A] ${
                              isSelected
                                ? 'border-[#22409A] bg-[#22409A] text-white'
                                : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] hover:border-[#22409A]/50 hover:text-[#0F172A]'
                            }`}
                          >
                            {item}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block">
                      <span className="font-display text-[12px] font-bold uppercase tracking-[0.08em] text-[#0F172A]">
                        Your Name
                      </span>
                      <input
                        type="text"
                        required
                        autoComplete="name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Full name"
                        className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-[14px] text-[#0F172A] placeholder:text-[#64748B]/60 focus:border-[#22409A] focus:bg-white focus:outline-none"
                      />
                    </label>

                    <label className="block">
                      <span className="font-display text-[12px] font-bold uppercase tracking-[0.08em] text-[#0F172A]">
                        Email Address
                      </span>
                      <input
                        type="email"
                        required
                        autoComplete="email"
                        value={contactEmail}
                        onChange={(e) => setContactEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-[14px] text-[#0F172A] placeholder:text-[#64748B]/60 focus:border-[#22409A] focus:bg-white focus:outline-none"
                      />
                    </label>
                  </div>

                  <label className="block">
                    <span className="font-display text-[12px] font-bold uppercase tracking-[0.08em] text-[#0F172A]">
                      Project or Course Details
                    </span>
                    <textarea
                      rows="4"
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Tell us what you want to build or learn..."
                      className="mt-1.5 w-full resize-none rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-[14px] text-[#0F172A] placeholder:text-[#64748B]/60 focus:border-[#22409A] focus:bg-white focus:outline-none"
                    />
                  </label>

                  <button
                    type="submit"
                    className="kw-cta-sheen group relative inline-flex h-12 w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-[#22409A] px-6 font-display text-[13.5px] font-bold uppercase tracking-[0.08em] text-white shadow-[0_14px_30px_-10px_rgba(34,64,154,0.48)] transition-colors hover:bg-[#2563EB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A] sm:w-auto"
                  >
                    <span className="relative z-10">Send Message</span>
                    <UpRightArrow className="relative z-10 h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
