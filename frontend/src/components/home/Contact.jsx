import { useState } from 'react';
import { motion } from 'motion/react';
import { SITE_INFO } from '../../data/kitwosd';
import { useCopyFeedback, usePointerSpotlight } from '../../utils/hooks';
import { SPRING_SNAPPY, useEmbersReveal } from '../../utils/embers';
import { ArrowRight, SectionHeader } from '../Primitives';

const INQUIRY_TOPICS = ['Web Development', 'App Development', 'Digital Marketing', 'Edu-kit Course'];

/**
 * Clean, human Contact section (06) anchored to #contact.
 */
export default function Contact({ siteInfo = SITE_INFO }) {
  const sectionRef = useEmbersReveal();
  const [spotRef, onPointerMove, onPointerLeave] = usePointerSpotlight('--sx', '--sy', '--sopa');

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
    `[${topic}] Inquiry from ${name.trim()}`
  )}&body=${encodeURIComponent(`Reply-to: ${contactEmail.trim()}\n\n${message.trim()}`)}`;

  return (
    <section
      id="contact"
      ref={sectionRef}
      aria-labelledby="contact-heading"
      className="kw-embers-section relative overflow-hidden border-b border-[#E2E8F0] bg-[#EFF6FF]/60 py-16 sm:py-22 lg:py-28"
    >
      <div
        aria-hidden="true"
        className="kw-arch-grid pointer-events-none absolute inset-0 opacity-50 [mask-image:radial-gradient(ellipse_75%_65%_at_70%_40%,#000_20%,transparent_100%)]"
      />

      <div className="relative z-10 mx-auto max-w-[1340px] px-4 sm:px-6 lg:px-10">
        <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Left 5 Cols: Header + Direct Contact List */}
          <div className="lg:col-span-5">
            <SectionHeader
              compact
              index="06"
              eyebrow="Contact with us"
              headingId="contact-heading"
              title="Get in touch"
              accent="with us."
              description="Need help? Talk to an expert at Kitwosd IT Support Center near NMB Bank, Lalitpur — whether you're planning a project or joining an Edu-kit course."
            />

            <div
              data-embers="settle"
              data-lag="80"
              data-dist="76"
              className="mt-8 overflow-hidden rounded-2xl border border-[#CBD5E1] bg-white divide-y divide-[#E2E8F0] shadow-[0_22px_54px_-24px_rgba(15,23,42,0.12)]"
            >
              <a
                href={siteInfo.mapUrl}
                target="_blank"
                rel="noreferrer"
                className="group flex items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-[#EFF6FF]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#22409A]"
              >
                <div className="min-w-0">
                  <span className="block font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#22409A]">
                    Visit us
                  </span>
                  <span className="mt-1 block text-[14px] font-semibold text-[#0F172A]">
                    {siteInfo.address}
                  </span>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#64748B] transition-transform duration-300 group-hover:translate-x-1 group-hover:text-[#22409A]" />
              </a>

              <button
                type="button"
                onClick={() => copyPhone(siteInfo.phoneDisplay)}
                aria-label={
                  copiedPhone
                    ? `${siteInfo.phoneDisplay} copied`
                    : `Copy ${siteInfo.phoneDisplay}`
                }
                className="group flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-[#EFF6FF]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#22409A]"
              >
                <div>
                  <span
                    aria-live="polite"
                    className="block font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#22409A]"
                  >
                    {copiedPhone ? 'Copied!' : 'Call us'}
                  </span>
                  <span className="mt-1 block font-display text-[15px] font-bold tabular-nums text-[#0F172A]">
                    {siteInfo.phoneDisplay}
                  </span>
                </div>
                <span className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 font-display text-[10.5px] font-bold uppercase tracking-wider text-[#475569] transition-colors group-hover:border-[#22409A]/40 group-hover:text-[#22409A]">
                  {copiedPhone ? 'Copied' : 'Copy'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => copyEmail(siteInfo.email)}
                aria-label={copiedEmail ? `${siteInfo.email} copied` : `Copy ${siteInfo.email}`}
                className="group flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-[#EFF6FF]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#22409A]"
              >
                <div className="min-w-0">
                  <span
                    aria-live="polite"
                    className="block font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#22409A]"
                  >
                    {copiedEmail ? 'Copied!' : 'Email us'}
                  </span>
                  <span className="mt-1 block break-all text-[14px] font-bold text-[#0F172A]">
                    {siteInfo.email}
                  </span>
                </div>
                <span className="shrink-0 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 font-display text-[10.5px] font-bold uppercase tracking-wider text-[#475569] transition-colors group-hover:border-[#22409A]/40 group-hover:text-[#22409A]">
                  {copiedEmail ? 'Copied' : 'Copy'}
                </span>
              </button>
            </div>
          </div>

          {/* Right 7 Cols: Clean Spotlight Message Form */}
          <div data-embers="settle" data-lag="150" data-dist="104" className="lg:col-span-7">
            <div
              ref={spotRef}
              onPointerMove={onPointerMove}
              onPointerLeave={onPointerLeave}
              className="kw-surface-spot relative overflow-hidden rounded-2xl border border-[#CBD5E1] bg-white p-5 shadow-[0_32px_72px_-26px_rgba(15,23,42,0.16)] sm:p-8 lg:p-10"
            >
              <div className="relative z-10">
                {submitted ? (
                  <div role="status" aria-live="polite" className="py-10 text-center">
                    <span className="inline-flex rounded-md bg-[#22409A] px-3 py-1 font-display text-[11px] font-bold uppercase tracking-[0.14em] text-white">
                      Message ready
                    </span>
                    <h3 className="font-display mt-4 text-[24px] font-bold tracking-[-0.025em] text-[#0F172A]">
                      Thanks, {name}
                    </h3>
                    <p className="mx-auto mt-2.5 max-w-[440px] text-[14.5px] leading-relaxed text-[#475569]">
                      Your note about <strong className="text-[#0F172A]">{topic}</strong> is ready
                      to send to{' '}
                      <span className="font-semibold text-[#22409A]">{siteInfo.email}</span>. You
                      can also reach us directly at{' '}
                      <a
                        href={siteInfo.phoneHref}
                        className="font-semibold tabular-nums text-[#0F172A] underline underline-offset-2"
                      >
                        {siteInfo.phoneDisplay}
                      </a>
                      .
                    </p>
                    <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                      <a
                        href={mailtoHref}
                        className="inline-flex items-center gap-2 rounded-xl bg-[#22409A] px-5 py-2.5 font-display text-[13px] font-bold uppercase tracking-[0.06em] text-white transition-colors hover:bg-[#2563EB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A]"
                      >
                        <span>Open email app</span>
                        <ArrowRight className="h-4 w-4" />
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
                        Write another message
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-4">
                      <span className="font-display text-[15px] font-bold tracking-[-0.015em] text-[#0F172A]">
                        Send us a message
                      </span>
                      <span className="text-[12.5px] font-medium text-[#64748B]">
                        We usually reply within a day
                      </span>
                    </div>

                    <div>
                      <span className="block font-display text-[12px] font-bold text-[#0F172A]">
                        What can we help with?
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
                              className={`relative rounded-lg border px-3.5 py-2 font-display text-[12.5px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A] ${
                                isSelected
                                  ? 'border-transparent text-white'
                                  : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] hover:border-[#22409A]/50 hover:text-[#0F172A]'
                              }`}
                            >
                              {isSelected && (
                                <motion.span
                                  layoutId="kw-topic-pill"
                                  transition={SPRING_SNAPPY}
                                  className="absolute inset-0 rounded-lg bg-[#22409A]"
                                  aria-hidden="true"
                                />
                              )}
                              <span className="relative z-10">{item}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <label className="block">
                        <span className="font-display text-[12px] font-bold text-[#0F172A]">
                          Your name
                        </span>
                        <input
                          type="text"
                          required
                          autoComplete="name"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="Full name"
                          className="mt-1.5 w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2.5 text-[16px] text-[#0F172A] placeholder:text-[#64748B]/60 transition-colors focus:border-[#22409A] focus:bg-white focus:outline-none sm:text-[14px]"
                        />
                      </label>

                      <label className="block">
                        <span className="font-display text-[12px] font-bold text-[#0F172A]">
                          Email
                        </span>
                        <input
                          type="email"
                          required
                          autoComplete="email"
                          value={contactEmail}
                          onChange={(e) => setContactEmail(e.target.value)}
                          placeholder="you@example.com"
                          className="mt-1.5 w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2.5 text-[16px] text-[#0F172A] placeholder:text-[#64748B]/60 transition-colors focus:border-[#22409A] focus:bg-white focus:outline-none sm:text-[14px]"
                        />
                      </label>
                    </div>

                    <label className="block">
                      <span className="font-display text-[12px] font-bold text-[#0F172A]">
                        Message
                      </span>
                      <textarea
                        rows="4"
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Tell us a bit about your project or the course you're interested in..."
                        className="mt-1.5 w-full resize-none rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2.5 text-[16px] text-[#0F172A] placeholder:text-[#64748B]/60 transition-colors focus:border-[#22409A] focus:bg-white focus:outline-none sm:text-[14px]"
                      />
                    </label>

                    <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                      <button
                        type="submit"
                        className="kw-cta-sheen group relative inline-flex h-12 w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-[#22409A] px-7 font-display text-[13px] font-bold uppercase tracking-[0.08em] text-white shadow-[0_14px_30px_-10px_rgba(34,64,154,0.48)] transition-colors hover:bg-[#2563EB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A] sm:w-auto"
                      >
                        <span className="relative z-10">Send message</span>
                        <ArrowRight className="relative z-10 h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                      </button>

                      <span className="text-[12.5px] text-[#64748B]">
                        Or call{' '}
                        <a
                          href={siteInfo.phoneHref}
                          className="font-bold tabular-nums text-[#0F172A] hover:text-[#22409A]"
                        >
                          {siteInfo.phoneDisplay}
                        </a>
                      </span>
                    </div>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
