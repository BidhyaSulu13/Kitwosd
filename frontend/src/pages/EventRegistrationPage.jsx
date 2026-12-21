import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'motion/react';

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
    if (!/^(97|98)\d{8}$/.test(form.phone)) {
      setError('Enter a 10-digit Nepal mobile number starting with 97 or 98.');
      return;
    }
    setBusy(true);
    try {
      const response = await fetch('/api/event-participants', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, phone: `+977${form.phone}`, eventId: event.id }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'Unable to send your request.');
      setSubmitted(true);
    } catch (err) {
      setError(err.message);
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
        <label className="block text-xs font-semibold text-[#334155]">Phone number
          <div className="relative mt-1.5 flex items-center"><span className="absolute left-3 border-r border-slate-200 pr-2 text-sm font-semibold text-[#0F172A]">+977</span><input className={`${fieldClass} mt-0 pl-16`} name="phone" type="tel" inputMode="numeric" autoComplete="tel-national" required minLength={10} maxLength={10} pattern="(97|98)[0-9]{8}" placeholder="98XXXXXXXX" value={form.phone} onChange={(e) => setForm((current) => ({ ...current, phone: e.target.value.replace(/\D/g, '').slice(0, 10) }))} /></div>
          <span className="mt-1 block font-normal text-slate-500">Enter 10 digits starting with 97 or 98.</span>
        </label>
        <label className="block text-xs font-semibold text-[#334155]">Message (optional)<textarea className={`${fieldClass} min-h-24 resize-y`} name="message" maxLength={3000} value={form.message} onChange={update('message')} placeholder="Anything we should know about your participation?" /></label>
        {error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">{error}</p>}
        <button type="submit" disabled={busy} className="inline-flex w-full items-center justify-center rounded-xl bg-[#22409A] px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-[#2563EB] disabled:opacity-60">{busy ? 'Sending…' : 'Submit participation request'}</button>
      </form>}
    </motion.div>
  </motion.div>, document.body);
}
