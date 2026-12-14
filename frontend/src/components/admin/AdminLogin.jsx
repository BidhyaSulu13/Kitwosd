import { useState } from 'react';
import { SITE_INFO } from '../../data/kitwosd';
import { adminLogin } from '../../utils/api';

export default function AdminLogin({ onSuccess }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const token = await adminLogin(email, password);
      onSuccess(token);
    } catch (err) {
      setError(err.message || 'Invalid email or password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-[440px] overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white/95 shadow-[0_28px_70px_-28px_rgba(15,23,42,0.22)] backdrop-blur-md">
      <div className="h-1.5 w-full bg-gradient-to-r from-[#22409A] via-[#2563EB] to-[#0EA5E9]" />
      <div className="p-7 sm:p-9">
        <div className="flex items-center gap-3">
          <img
            src={SITE_INFO.logo}
            alt="Kitwosd"
            className="h-10 w-10 rounded-full border border-[#E2E8F0] object-contain"
          />
          <div>
            <p className="font-display text-[10px] font-bold uppercase tracking-[0.2em] text-[#22409A]">
              Kitwosd Control Center
            </p>
            <h1 className="font-display text-xl font-bold tracking-tight text-[#0F172A]">
              Admin Sign In
            </h1>
          </div>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-[#64748B]">
          Access admissions, contact inquiries, and dynamic site content.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="admin-email" className="font-display block text-xs font-bold text-[#334155]">
              Admin Email
            </label>
            <input
              id="admin-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@gmail.com"
              required
              className="mt-1.5 w-full rounded-xl border border-[#CBD5E1] bg-white px-4 py-3 text-sm text-[#0F172A] outline-none transition focus:border-[#22409A] focus:ring-2 focus:ring-[#BFDBFE]"
            />
          </div>

          <div>
            <label htmlFor="admin-pw" className="font-display block text-xs font-bold text-[#334155]">
              Admin Password
            </label>
            <input
              id="admin-pw"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter admin password"
              required
              className="mt-1.5 w-full rounded-xl border border-[#CBD5E1] bg-white px-4 py-3 text-sm text-[#0F172A] outline-none transition focus:border-[#22409A] focus:ring-2 focus:ring-[#BFDBFE]"
            />
          </div>

          {error && (
            <p className="rounded-lg bg-[#FEF2F2] px-3 py-2 text-xs font-semibold text-[#DC2626]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full cursor-pointer rounded-xl bg-[#22409A] px-5 py-3 font-display text-sm font-bold text-white shadow-[0_12px_26px_-10px_rgba(34,64,154,0.45)] transition hover:bg-[#2563EB] disabled:opacity-60"
          >
            {loading ? 'Signing in...' : 'Sign In to Dashboard'}
          </button>
        </form>
      </div>
    </div>
  );
}
