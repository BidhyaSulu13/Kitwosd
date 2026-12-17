import { useState } from 'react';
import { useEmbersReveal } from '../../utils/embers';
import { ArrowRight } from '../Primitives';

export default function Newsletter() {
  const sectionRef = useEmbersReveal();
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState('idle'); // idle | submitting | success | error
  const [feedback, setFeedback] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setStatus('error');
      setFeedback('Please enter a valid email address.');
      return;
    }

    setStatus('submitting');
    setFeedback('');

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Newsletter Subscriber',
          email: trimmed,
          subject: 'Newsletter Subscription',
          message: `Newsletter signup from homepage: ${trimmed}`,
        }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || 'Could not subscribe right now.');
      }

      setStatus('success');
      setFeedback('Thanks for subscribing! We will keep you updated.');
      setEmail('');
    } catch (err) {
      setStatus('error');
      setFeedback(err.message || 'Something went wrong. Please try again.');
    }
  };

  return (
    <section
      id="newsletter"
      ref={sectionRef}
      aria-labelledby="newsletter-heading"
      className="kw-embers-section relative overflow-hidden border-t border-[#E2E8F0] bg-[#F8FAFC] py-10 sm:py-12 lg:py-14"
    >
      <div className="mx-auto max-w-[1340px] px-4 sm:px-6 lg:px-10">
        <div className="relative overflow-hidden rounded-3xl bg-[#22409A] px-6 py-10 text-white shadow-[0_24px_60px_-24px_rgba(34,64,154,0.45)] sm:px-10 sm:py-12 lg:flex lg:items-center lg:justify-between lg:gap-12 lg:px-14">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-[#38BDF8]/20 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-white/10 blur-3xl"
          />

          <div className="relative max-w-xl">
            <div className="flex items-center gap-2.5">
              <span className="h-[1.5px] w-6 bg-[#38BDF8]" aria-hidden="true" />
              <span className="font-display text-[11px] font-bold uppercase tracking-[0.18em] text-[#BAE6FD]">
                Newsletter · Stay Updated
              </span>
            </div>
            <h2
              id="newsletter-heading"
              className="font-display mt-3 text-2xl font-bold tracking-[-0.025em] text-white sm:text-3xl lg:text-[34px] lg:leading-[1.15]"
            >
              Get the latest IT updates &amp;{' '}
              <span className="text-[#7DD3FC]">course alerts.</span>
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-blue-100/90 sm:text-[15px]">
              Subscribe to receive upcoming Edu-kit cohort dates, practical tech articles, and workshop invites directly in your inbox.
            </p>
          </div>

          <div className="relative mt-7 w-full max-w-md lg:mt-0">
            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3 sm:flex-row">
              <label htmlFor="newsletter-email" className="sr-only">
                Email address
              </label>
              <input
                id="newsletter-email"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (status !== 'idle') {
                    setStatus('idle');
                    setFeedback('');
                  }
                }}
                placeholder="Enter your email address"
                autoComplete="email"
                disabled={status === 'submitting'}
                className="w-full flex-1 rounded-xl border border-white/25 bg-white/12 px-4 py-3 text-sm text-white placeholder:text-blue-100/70 backdrop-blur-sm transition focus:border-white focus:bg-white/18 focus:outline-none disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={status === 'submitting'}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 font-display text-sm font-bold text-[#22409A] shadow-sm transition hover:bg-blue-50 disabled:opacity-60"
              >
                <span>{status === 'submitting' ? 'Subscribing...' : 'Subscribe'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            {feedback && (
              <p
                role={status === 'error' ? 'alert' : 'status'}
                className={`mt-2.5 text-xs font-medium ${
                  status === 'error' ? 'text-amber-200' : 'text-emerald-200'
                }`}
              >
                {feedback}
              </p>
            )}
            <p className="mt-2.5 text-[11.5px] text-blue-100/70">
              No spam. Unsubscribe anytime.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
