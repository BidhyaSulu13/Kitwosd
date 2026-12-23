import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'motion/react';
import { API_BASE } from '../admin/api';

export default function EventRegistrationModal({ event, onClose }) {
  const closeRef = useRef(null);
  const [form, setForm] = useState({ name: '', email: '', phone: '', message: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const update = (key) => (e) => setForm((current) => ({ ...current, [key]: e.target.value }));

  useEffect(() => {
    closeRef.current?.focus();
    const onKeyDown = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKeyDown);
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = oldOverflow;
    };
  }, [onClose]);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!/^(98[012456]|97[0456])\d{7}$/.test(form.phone)) {
      setError('Enter a valid 10-digit NTC or Ncell WhatsApp number.');
      return;
    }
    setBusy(true);
    try {
      const response = await fetch(`${API_BASE}/event-participants`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, phone: `+977${form.phone}`, eventId: event.id }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'Unable to send your request.');
      setSubmitted(true);
    } catch (err) {
      const msg = /failed to fetch|network/i.test(err?.message || '')
        ? 'Could not reach the server. Please check your internet connection and try again.'
        : err?.message || 'Unable to send your request. Please try again.';
      setError(msg);
    } finally {
      setBusy(false);
    }
  };

  const fieldClass = 'mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0F172A] outline-none transition-colors placeholder:text-[#94A3B8] focus:border-[#3B82F6] focus:ring-2 focus:ring-[#BFDBFE]';
  return createPortal(<motion.div className="fixed inset-0 z-[90] flex items-center justify-center px-4 py-5" role="dialog" aria-modal="true" aria-labelledby="event-registration-title">
    <motion.button type="button" aria-label="Close event registration" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-[#0F172A]/55 backdrop-blur-sm" />
    <motion.div initial={{ opacity: 0, y: 12, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} className="relative z-10 max-h-[92svh] w-full max-w-[560px] overflow-y-auto rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-[0_32px_80px_-20px_rgba(15,23,42,0.28)] sm:p-7">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.15em] text-[#22409A]">Event participation</p>
          <h2 id="event-registration-title" className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-[#0F172A]">Register interest</h2>
          <p className="mt-2 text-sm leading-6 text-[#64748B]">Tell us who would like to attend. Our team will review your request and email you.</p>
        </div>
        <button ref={closeRef} type="button" onClick={onClose} className="shrink-0 rounded-lg border border-[#E2E8F0] px-3 py-2 text-xs font-bold text-[#64748B] hover:border-[#22409A] hover:text-[#22409A]">Close</button>
      </div>
      <div className="mt-5 rounded-xl bg-[#F1F5FB] px-4 py-3">
        <p className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">Selected event</p>
        <p className="mt-1 text-sm font-bold text-[#172B5A]">{event.title}</p>
        <p className="mt-1 text-xs text-[#64748B]">{[event.date || event.startDate, event.time, event.location].filter(Boolean).join(' · ')}</p>
      </div>
      {submitted ? <div role="status" className="mt-5 rounded-xl bg-emerald-50 p-4 text-center"><p className="text-sm font-bold text-emerald-900">Request submitted</p><p className="mt-1 text-xs text-emerald-700">We’ll email you after the team reviews your request.</p></div> : <form onSubmit={submit} className="mt-5 space-y-4">
        <label className="block text-xs font-semibold text-[#334155]">Your name<input className={fieldClass} name="name" required maxLength={160} autoComplete="name" value={form.name} onChange={update('name')} /></label>
        <label className="block text-xs font-semibold text-[#334155]">Email address<input className={fieldClass} name="email" type="email" required autoComplete="email" value={form.email} onChange={update('email')} /></label>
        <label className="block text-xs font-semibold text-[#334155]">WhatsApp number
          <div className="relative mt-1.5 flex items-center">
            <span className="pointer-events-none absolute left-3 inline-flex items-center gap-1.5 border-r border-slate-200 pr-2.5 text-sm font-semibold text-[#0F172A]">
              <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-[#25D366]" fill="currentColor" aria-hidden="true">
                <path d="M12.03 2C6.5 2 2 6.49 2 12.02c0 1.77.46 3.5 1.34 5.02L2 22l5.1-1.34a9.98 9.98 0 0 0 4.93 1.29h.01c5.52 0 10.02-4.49 10.02-10.02C22.06 6.49 17.56 2 12.03 2Zm5.82 14.17c-.24.68-1.42 1.3-1.97 1.38-.51.08-1.15.11-1.86-.12-.43-.14-.98-.32-1.69-.63-2.97-1.28-4.91-4.27-5.06-4.47-.15-.2-1.21-1.61-1.21-3.07 0-1.46.77-2.18 1.04-2.48.27-.3.59-.37.79-.37h.57c.18 0 .43-.07.67.51.24.59.84 2.04.91 2.19.07.15.12.32.02.52-.1.2-.15.32-.3.5-.15.17-.31.39-.45.52-.15.15-.3.31-.13.61.17.3.77 1.27 1.65 2.05 1.13 1.01 2.09 1.32 2.39 1.47.3.15.47.12.64-.07.17-.2.74-.86.94-1.16.2-.3.4-.25.67-.15.27.1 1.73.82 2.03.97.3.15.49.22.57.35.07.12.07.72-.17 1.4Z" />
              </svg>
              +977
            </span>
            <input className={`${fieldClass} mt-0 pl-[5.5rem]`} name="phone" type="tel" inputMode="numeric" autoComplete="tel-national" required minLength={10} maxLength={10} pattern="(98[012456]|97[0456])[0-9]{7}" placeholder="98XXXXXXXX" value={form.phone} onChange={(e) => setForm((current) => ({ ...current, phone: e.target.value.replace(/\D/g, '').slice(0, 10) }))} />
          </div>
          <span className="mt-1 block font-normal text-slate-500">Enter a 10-digit NTC or Ncell WhatsApp number.</span>
        </label>
        <label className="block text-xs font-semibold text-[#334155]">Message (optional)<textarea className={`${fieldClass} min-h-24 resize-y`} name="message" maxLength={3000} value={form.message} onChange={update('message')} placeholder="Anything we should know about your participation?" /></label>
        {error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">{error}</p>}
        <button type="submit" disabled={busy} className="inline-flex w-full items-center justify-center rounded-xl bg-[#22409A] px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-[#2563EB] disabled:opacity-60">{busy ? 'Sending…' : 'Submit participation request'}</button>
      </form>}
    </motion.div>
  </motion.div>, document.body);
}
