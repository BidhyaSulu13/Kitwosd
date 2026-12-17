import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Navigate, Link, useNavigate } from 'react-router-dom';
import { api } from '../admin/api';
import {
  loadAdminContent,
  saveArrayItem,
  saveObjectCollection,
  removeArrayItem,
  useContentSnapshot,
} from '../admin/contentStore';

const CREDENTIALS = { email: 'kitwosditcenter@gmail.com', password: 'kitwosd@12345itcenter' };

const sections = [
  { id: 'overview', label: 'Dashboard', badge: 'Overview' },
  { id: 'home', label: 'Home Page', collections: ['homeRibbon', 'media', 'about', 'clients', 'team', 'projects'] },
  { id: 'services', label: 'Services', collections: ['services'] },
  { id: 'courses', label: 'Courses Page', collections: ['courses'] },
  { id: 'blog', label: 'Blog Page', collections: ['blog'] },
  { id: 'events', label: 'Events Page', collections: ['events'] },
  { id: 'about', label: 'About Us Page', collections: ['aboutPage'] },
  { id: 'admissionPage', label: 'Admission Page', collections: ['admission'] },
  { id: 'admissions', label: 'Incoming Applicants', collections: ['admissions'] },
  { id: 'inbox', label: 'Contact Page', collections: ['inbox'] },
  { id: 'subscribers', label: 'Subscribed Users', collections: ['subscribers'] },
  { id: 'settings', label: 'Site Settings', collections: ['settings'] },
];

const collectionLabels = {
  services: 'Service catalog',
  courses: 'Courses',
  courseDetails: 'Course details & syllabi',
  blog: 'Blog articles',
  events: 'Events',
  eventPhotos: 'Event photos',
  eventGalleries: 'Event galleries',
  projects: 'Projects',
  clients: 'Clients',
  team: 'Team members',
  about: 'About us content',
  aboutPage: 'About Us page content',
  homeRibbon: 'Homepage showcase',
  media: 'Media URLs',
  inbox: 'Contact inbox',
  admissions: 'Admission applications',
  subscribers: 'Newsletter subscribers',
  admission: 'Admission form settings',
  settings: 'Site settings',
};

const getLabel = (item) => item?.label || item?.title || item?.name || item?.fullName || item?.id || item?.email || 'Untitled item';

function emptyLike(value) {
  if (Array.isArray(value)) return [];
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, entry]) => [key, key === 'id' ? '' : emptyLike(entry)])
    );
  }
  if (typeof value === 'boolean') return false;
  if (typeof value === 'number') return 0;
  return '';
}

const FIELD_LABELS = {
  id: 'Reference ID',
  title: 'Title',
  name: 'Name',
  label: 'Display Name',
  description: 'Summary',
  excerpt: 'Short Summary',
  image: 'Cover Image URL',
  cover: 'Cover Image URL',
  videoUrl: 'Video URL',
  icon: 'Icon',
  slug: 'Page Link (Slug)',
  category: 'Category',
  badge: 'Badge Text',
  price: 'Starting Price',
  duration: 'Duration',
  timeline: 'Estimated Timeline',
  features: "What's Included",
  deliverables: 'Key Deliverables',
  highlights: 'Highlights',
  fullName: 'Full Name',
  email: 'Email Address',
  phone: 'Phone Number',
  createdAt: 'Submitted On',
};

function humanize(key) {
  if (FIELD_LABELS[key]) return FIELD_LABELS[key];
  return String(key)
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .replace(/^./, (letter) => letter.toUpperCase());
}

function setAtPath(value, path, next) {
  if (!path.length) return next;
  const [head, ...tail] = path;
  const copy = Array.isArray(value) ? [...value] : { ...value };
  copy[head] = setAtPath(copy[head], tail, next);
  return copy;
}

const glassStyles = `
.kw-glass-app {
  --kw-ink: #1e2430;
  --kw-muted: #525b6c;
  --kw-line: rgb(30 36 48 / 12%);
  --kw-rim: rgb(255 255 255 / 62%);
  --kw-edge-light: rgb(255 255 255 / 85%);
  --kw-edge-shade: rgb(30 36 48 / 10%);
  --kw-gloss: rgb(255 255 255 / 48%);
  --kw-frame: rgb(255 255 255 / 42%);
  --kw-rail: rgb(248 250 255 / 62%);
  --kw-card: rgb(255 255 255 / 58%);
  --kw-card-light: rgb(255 255 255 / 45%);
  --kw-raised: rgb(255 255 255 / 88%);
  --kw-inner: rgb(255 255 255 / 52%);
  --kw-surface: #f4f7fc;
  --kw-primary: #1f2430;
  --kw-primary-ink: #ffffff;
  --kw-teal: #0b6e58;
  --kw-coral: #c2412d;
  --kw-shadow: 20 32 56;
  min-height: 100svh;
  position: relative;
  isolation: isolate;
  color: var(--kw-ink);
  background:
    radial-gradient(circle at 12% 14%, rgb(191 219 254 / 75%), transparent 42%),
    radial-gradient(circle at 86% 18%, rgb(221 214 254 / 65%), transparent 40%),
    radial-gradient(circle at 74% 84%, rgb(167 243 208 / 48%), transparent 44%),
    linear-gradient(135deg, #e8eef8 0%, #f3f6fb 52%, #e6edf7 100%);
  font-variant-numeric: tabular-nums;
}
.kw-glass-app[data-theme="dark"] {
  --kw-ink: #f8fafc;
  --kw-muted: #cbd5e1;
  --kw-line: rgb(248 250 252 / 14%);
  --kw-rim: rgb(255 255 255 / 18%);
  --kw-edge-light: rgb(255 255 255 / 24%);
  --kw-edge-shade: rgb(2 6 23 / 42%);
  --kw-gloss: rgb(255 255 255 / 8%);
  --kw-frame: rgb(15 23 42 / 58%);
  --kw-rail: rgb(15 23 42 / 68%);
  --kw-card: rgb(30 41 59 / 58%);
  --kw-card-light: rgb(51 65 85 / 32%);
  --kw-raised: rgb(30 41 59 / 86%);
  --kw-inner: rgb(15 23 42 / 48%);
  --kw-surface: #0f172a;
  --kw-primary: #e2e8f0;
  --kw-primary-ink: #0f172a;
  --kw-teal: #5eead4;
  --kw-coral: #fca5a5;
  --kw-shadow: 2 6 23;
  background:
    radial-gradient(circle at 14% 16%, rgb(30 58 138 / 55%), transparent 45%),
    radial-gradient(circle at 84% 20%, rgb(88 28 135 / 42%), transparent 42%),
    radial-gradient(circle at 75% 85%, rgb(17 94 89 / 40%), transparent 45%),
    linear-gradient(135deg, #090d16 0%, #0f172a 55%, #090d16 100%);
}
.kw-glass-pill {
  border: 1px solid var(--kw-rim);
  background: linear-gradient(165deg, var(--kw-gloss), transparent 36% 74%, var(--kw-gloss)), var(--kw-rail);
  box-shadow:
    inset 1px 1px 1px var(--kw-edge-light),
    inset -1px -1px 1px var(--kw-edge-shade),
    0 10px 28px rgb(var(--kw-shadow) / 14%);
  backdrop-filter: blur(18px) saturate(1.35);
  -webkit-backdrop-filter: blur(18px) saturate(1.35);
}
.kw-glass-stage {
  border: 1px solid var(--kw-rim);
  border-radius: 30px;
  background: linear-gradient(148deg, var(--kw-gloss), transparent 22% 78%, var(--kw-gloss)), var(--kw-frame);
  box-shadow:
    inset 1px 1px 1px var(--kw-edge-light),
    inset -1px -1px 1px var(--kw-edge-shade),
    0 24px 68px rgb(var(--kw-shadow) / 18%);
  backdrop-filter: blur(16px) saturate(1.25);
  -webkit-backdrop-filter: blur(16px) saturate(1.25);
}
.kw-glass-card {
  border: 1px solid var(--kw-rim);
  border-radius: 20px;
  background: linear-gradient(144deg, var(--kw-card-light), transparent 66%), var(--kw-card);
  box-shadow:
    inset 0 1px 1px var(--kw-edge-light),
    inset 0 -1px 1px var(--kw-edge-shade),
    0 8px 20px rgb(var(--kw-shadow) / 8%);
}
.kw-teal-hero {
  color: #ffffff;
  border-color: rgb(196 248 231 / 48%);
  background: radial-gradient(ellipse at 5% -20%, #3a9381, transparent 68%), linear-gradient(145deg, #1e7461, #08443a);
  box-shadow: inset 0 1px 2px rgb(214 252 240 / 45%), 0 10px 24px rgb(19 78 64 / 22%);
}
.kw-glass-app *, .kw-no-scroll, .kw-no-scroll * {
  scrollbar-width: none;
  -ms-overflow-style: none;
}
.kw-glass-app *::-webkit-scrollbar, .kw-no-scroll::-webkit-scrollbar, .kw-no-scroll *::-webkit-scrollbar {
  display: none;
}
`;

function IconSearch() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}

function IconBell() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
    </svg>
  );
}

function IconPanelToggle({ open }) {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path d="M9 3v18" />
      {open ? <path d="m16 15-3-3 3-3" /> : <path d="m13 9 3 3-3 3" />}
    </svg>
  );
}

function NavIcon({ id }) {
  const props = {
    viewBox: '0 0 24 24',
    className: 'h-4 w-4 shrink-0',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: '1.75',
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
  };
  switch (id) {
    case 'overview':
      return (
        <svg {...props}>
          <rect x="3" y="3" width="7" height="9" rx="1" />
          <rect x="14" y="3" width="7" height="5" rx="1" />
          <rect x="14" y="12" width="7" height="9" rx="1" />
          <rect x="3" y="16" width="7" height="5" rx="1" />
        </svg>
      );
    case 'admissionPage':
      return (
        <svg {...props}>
          <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
          <path d="M6 12v5c3 3 9 3 12 0v-5" />
        </svg>
      );
    case 'admissions':
      return (
        <svg {...props}>
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    case 'inbox':
      return (
        <svg {...props}>
          <polyline points="22 12 16 12 14 15 10 15 8 12 2 12" />
          <path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" />
        </svg>
      );
    case 'subscribers':
      return (
        <svg {...props}>
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="m4 7 8 6 8-6" />
        </svg>
      );
    case 'services':
      return (
        <svg {...props}>
          <rect x="2" y="7" width="20" height="14" rx="2" />
          <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
        </svg>
      );
    case 'courses':
      return (
        <svg {...props}>
          <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
        </svg>
      );
    case 'blog':
      return (
        <svg {...props}>
          <path d="M12 20h9" />
          <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
        </svg>
      );
    case 'events':
      return (
        <svg {...props}>
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <path d="M16 2v4M8 2v4M3 10h18" />
        </svg>
      );
    case 'projects':
      return (
        <svg {...props}>
          <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" />
        </svg>
      );
    case 'people':
      return (
        <svg {...props}>
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    case 'about':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="10" />
          <path d="M12 16v-4M12 8h.01" />
        </svg>
      );
    case 'home':
      return (
        <svg {...props}>
          <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
          <polyline points="9 22 9 12 15 12 15 22" />
        </svg>
      );
    case 'settings':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
      );
    case 'logout':
      return (
        <svg {...props}>
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <polyline points="16 17 21 12 16 7" />
          <line x1="21" y1="12" x2="9" y2="12" />
        </svg>
      );
    default:
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="4" />
        </svg>
      );
  }
}

export function AdminLoginPage() {
  const [email, setEmail] = useState(CREDENTIALS.email);
  const [password, setPassword] = useState(CREDENTIALS.password);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    api.session().then((session) => {
      if (session.authenticated) navigate('/admin', { replace: true });
    }).catch(() => {});
  }, [navigate]);

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api.login({ email, password });
      navigate('/admin', { replace: true });
    } catch (loginError) {
      setError(loginError.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="kw-glass-app flex items-center justify-center px-5 py-12" data-theme="light">
      <style>{glassStyles}</style>
      <form onSubmit={submit} className="kw-glass-stage w-full max-w-[440px] p-7 sm:p-10">
        <div className="mb-8 flex items-center gap-3">
          <img src="/logo.png" alt="Kitwosd" className="h-12 w-12 rounded-full object-cover ring-2 ring-white/80" />
          <div>
            <p className="font-display text-lg font-bold">Kitwosd Admin</p>
            <p className="text-xs opacity-75">Content & Admissions</p>
          </div>
        </div>
        <p className="text-[11px] font-bold uppercase tracking-[.18em] text-[#2449A3]">Team Sign In</p>
        <h1 className="font-display mt-2 text-3xl font-semibold tracking-tight">Welcome back</h1>
        <p className="mt-2 text-sm leading-6 opacity-75">Sign in to update your website, review admissions, and reply to messages.</p>
        <label className="mt-7 block text-sm font-semibold">
          Email address
          <input
            type="email"
            autoComplete="username"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="mt-2 w-full rounded-xl border border-[var(--kw-line)] bg-[var(--kw-raised)] px-4 py-3 outline-none focus:border-[#2449A3] focus:ring-4 focus:ring-blue-100"
          />
        </label>
        <label className="mt-4 block text-sm font-semibold">
          Password
          <input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="mt-2 w-full rounded-xl border border-[var(--kw-line)] bg-[var(--kw-raised)] px-4 py-3 outline-none focus:border-[#2449A3] focus:ring-4 focus:ring-blue-100"
          />
        </label>
        {error && (
          <p role="alert" className="mt-4 rounded-xl bg-rose-500/15 px-3 py-2 text-sm font-semibold text-rose-700">
            {error}
          </p>
        )}
        <button
          disabled={busy}
          className="mt-6 w-full rounded-full bg-[var(--kw-primary)] px-5 py-3.5 text-sm font-bold text-[var(--kw-primary-ink)] shadow-lg transition hover:-translate-y-0.5 disabled:opacity-60"
        >
          {busy ? 'Signing in...' : 'Sign in to dashboard'}
        </button>
        <Link to="/" className="mt-5 block text-center text-sm font-semibold opacity-75 hover:opacity-100">
          Back to website
        </Link>
      </form>
    </main>
  );
}

function Overview({ content, onSelect }) {
  const counts = sections
    .filter((section) => section.collections)
    .map((section) => ({
      ...section,
      count: section.collections.reduce((sum, key) => {
        const value = content[key];
        return sum + (Array.isArray(value) ? value.length : Object.keys(value || {}).length);
      }, 0),
    }));

  const totalItems = counts.reduce((sum, item) => sum + item.count, 0);
  const admissions = Array.isArray(content.admissions) ? content.admissions : [];
  const inbox = Array.isArray(content.inbox) ? content.inbox : [];
  const coursesCount = Array.isArray(content.courses) ? content.courses.length : 0;
  const servicesCount = Array.isArray(content.services) ? content.services.length : 0;
  const recentAdmissions = admissions.slice(-4).reverse();
  const recentInbox = inbox.slice(-4).reverse();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[.18em] text-[#2449A3]">Overview</p>
          <h1 className="font-display mt-1 text-3xl font-bold tracking-tight sm:text-4xl">Good to see you</h1>
          <p className="mt-1.5 text-sm opacity-75">Here is what needs your attention across admissions, messages, and pages.</p>
        </div>
        <button
          type="button"
          onClick={() => {
            const blob = new Blob([JSON.stringify(content, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `kitwosd-content-${new Date().toISOString().slice(0, 10)}.json`;
            a.click();
            URL.revokeObjectURL(url);
          }}
          className="rounded-full border border-[var(--kw-rim)] bg-[var(--kw-raised)] px-4 py-2 text-xs font-bold transition hover:scale-[1.02]"
        >
          Download backup
        </button>
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <div className="kw-glass-card kw-teal-hero flex flex-col justify-between p-4">
          <div className="flex items-center justify-between text-xs font-bold opacity-90">
            <span>Published items</span>
            <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px]">Live</span>
          </div>
          <p className="mt-3 text-3xl font-extrabold tracking-tight">{totalItems}</p>
          <p className="mt-2 text-[11px] opacity-85">Across {counts.length} website pages</p>
        </div>

        <button
          type="button"
          onClick={() => onSelect('admissions')}
          className="kw-glass-card flex flex-col justify-between p-4 text-left transition hover:-translate-y-0.5"
        >
          <div className="flex items-center justify-between text-xs font-bold opacity-75">
            <span>Admissions</span>
            <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] text-[var(--kw-teal)]">Forms</span>
          </div>
          <p className="mt-3 text-3xl font-extrabold tracking-tight">{admissions.length}</p>
          <p className="mt-2 text-[11px] opacity-70">Review student applications</p>
        </button>

        <button
          type="button"
          onClick={() => onSelect('inbox')}
          className="kw-glass-card flex flex-col justify-between p-4 text-left transition hover:-translate-y-0.5"
        >
          <div className="flex items-center justify-between text-xs font-bold opacity-75">
            <span>Inquiries</span>
            <span className="rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] text-[var(--kw-coral)]">Inbox</span>
          </div>
          <p className="mt-3 text-3xl font-extrabold tracking-tight">{inbox.length}</p>
          <p className="mt-2 text-[11px] opacity-70">Contact & course questions</p>
        </button>

        <button
          type="button"
          onClick={() => onSelect('courses')}
          className="kw-glass-card flex flex-col justify-between p-4 text-left transition hover:-translate-y-0.5"
        >
          <div className="flex items-center justify-between text-xs font-bold opacity-75">
            <span>Offerings</span>
            <span className="rounded-full bg-blue-500/15 px-2 py-0.5 text-[10px] text-[#2449A3]">Live</span>
          </div>
          <p className="mt-3 text-3xl font-extrabold tracking-tight">{coursesCount + servicesCount}</p>
          <p className="mt-2 text-[11px] opacity-70">{coursesCount} courses · {servicesCount} services</p>
        </button>
      </div>

      {/* Recent Activity */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="kw-glass-card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-bold">Recent Admissions</h2>
            <button
              type="button"
              onClick={() => onSelect('admissions')}
              className="text-xs font-bold text-[#2449A3] hover:underline"
            >
              View all →
            </button>
          </div>
          <div className="space-y-2">
            {recentAdmissions.map((item, idx) => (
              <div
                key={item.id || idx}
                className="flex items-center justify-between gap-3 rounded-xl border border-[var(--kw-line)] bg-[var(--kw-inner)] px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold">{item.fullName || item.name || 'Applicant'}</p>
                  <p className="truncate text-[11px] opacity-65">
                    {item.course || 'Course not specified'}
                    {item.shift ? ` · ${item.shift}` : ''}
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-[var(--kw-teal)]">
                  {item.mode || 'Submitted'}
                </span>
              </div>
            ))}
            {!recentAdmissions.length && (
              <p className="py-6 text-center text-xs opacity-60">No admission applications yet.</p>
            )}
          </div>
        </div>

        <div className="kw-glass-card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-bold">Recent Inquiries</h2>
            <button
              type="button"
              onClick={() => onSelect('inbox')}
              className="text-xs font-bold text-[#2449A3] hover:underline"
            >
              View all →
            </button>
          </div>
          <div className="space-y-2">
            {recentInbox.map((item, idx) => (
              <div
                key={item.id || idx}
                className="flex items-center justify-between gap-3 rounded-xl border border-[var(--kw-line)] bg-[var(--kw-inner)] px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold">{item.name || item.email || 'Visitor'}</p>
                  <p className="truncate text-[11px] opacity-65">
                    {item.subject || item.course || item.message || 'Contact inquiry'}
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-blue-500/15 px-2.5 py-0.5 text-[10px] font-bold text-[#2449A3]">
                  Inbox
                </span>
              </div>
            ))}
            {!recentInbox.length && (
              <p className="py-6 text-center text-xs opacity-60">No inquiries yet.</p>
            )}
          </div>
        </div>
      </div>

      <div>
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <p className="mb-1 text-[10px] font-extrabold uppercase tracking-[.2em] text-[#2449A3]">Workspace shortcuts</p>
            <h2 className="text-base font-extrabold tracking-tight sm:text-lg">Jump to a page</h2>
          </div>
          <span className="hidden rounded-full border border-[var(--kw-line)] bg-[var(--kw-inner)] px-3 py-1.5 text-[11px] font-semibold opacity-70 sm:inline-flex">
            {counts.length} sections
          </span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {counts.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item.id)}
              className="group relative flex min-h-[104px] items-center justify-between gap-3 overflow-hidden rounded-[22px] border border-[var(--kw-rim)] bg-[linear-gradient(145deg,var(--kw-card-light),transparent_64%),var(--kw-card)] p-4 text-left shadow-[inset_0_1px_1px_var(--kw-edge-light),inset_0_-1px_1px_var(--kw-edge-shade),0_8px_20px_rgb(var(--kw-shadow)/8%)] transition duration-200 hover:-translate-y-1 hover:border-blue-400/40 hover:shadow-[inset_0_1px_1px_var(--kw-edge-light),0_14px_28px_rgb(var(--kw-shadow)/14%)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--kw-surface)]"
            >
              <span className="pointer-events-none absolute -right-8 -top-9 h-24 w-24 rounded-full bg-blue-400/10 blur-2xl transition group-hover:bg-blue-400/20" />
              <div className="relative flex min-w-0 items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/70 bg-white/55 text-[#2449A3] shadow-sm">
                  <NavIcon id={item.id} />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-bold tracking-tight">{item.label}</span>
                  <span className="mt-1 block truncate text-[11px] font-medium opacity-60">{item.collections.join(' · ')}</span>
                </span>
              </div>
              <span className="relative flex shrink-0 flex-col items-center gap-1">
                <span className="flex min-w-9 items-center justify-center rounded-full border border-[var(--kw-line)] bg-[var(--kw-inner)] px-2.5 py-1 text-sm font-extrabold tabular-nums">{item.count}</span>
                <svg viewBox="0 0 20 20" aria-hidden="true" className="h-3.5 w-3.5 opacity-35 transition group-hover:translate-x-0.5 group-hover:opacity-80">
                  <path d="M4 10h11m-4-4 4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function getEventStatusFromDates(event) {
  if (!event?.startDate) return event?.status || 'upcoming';
  const today = new Date();
  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const endDate = event.endDate || event.startDate;
  if (todayKey < event.startDate) return 'upcoming';
  if (todayKey > endDate) return 'past';
  return 'ongoing';
}

function normalizeEventTime(value) {
  const match = String(value || '').trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return '';
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour < 1 || hour > 12 || minute > 59) return '';
  return `${String(hour).padStart(2, '0')}:${match[2]} ${match[3].toUpperCase()}`;
}

function DraftFields({ value, onChange, path = [], hiddenKeys = [] }) {
  if (Array.isArray(value)) {
    return (
      <div className="space-y-2.5">
        {value.map((item, index) => {
          const isPrimitive = item === null || typeof item !== 'object';
          if (isPrimitive) {
            return (
              <div key={index} className="flex items-center gap-2">
                <div className="min-w-0 flex-1">
                  <DraftFields
                    value={item}
                    path={[...path, index]}
                    onChange={(entry) => {
                      const next = [...value];
                      next[index] = entry;
                      onChange(next, path);
                    }}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const next = [...value];
                    next.splice(index, 1);
                    onChange(next, path);
                  }}
                  className="shrink-0 rounded-lg px-2.5 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-50"
                >
                  Remove
                </button>
              </div>
            );
          }
          if (path.at(-1) === 'syllabus' && item && typeof item === 'object') {
            const topics = Array.isArray(item.topics) ? item.topics : [];
            const updateItem = (changes) => {
              const next = [...value];
              next[index] = { ...item, ...changes };
              onChange(next, path);
            };
            return (
              <div key={index} className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm sm:p-5">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <span className="text-xs font-extrabold uppercase tracking-[.14em] text-[#2449A3]">Phase {index + 1}</span>
                  <button type="button" onClick={() => { const next = [...value]; next.splice(index, 1); onChange(next, path); }} className="text-xs font-bold text-rose-600 hover:underline">Remove phase</button>
                </div>
                <label className="block text-sm font-medium">
                  <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-600">Phase title</span>
                  <input value={item.title || ''} onChange={(event) => updateItem({ title: event.target.value })} className="w-full rounded-xl border-[1.5px] border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#2449A3] focus:ring-2 focus:ring-blue-100" />
                </label>
                <div className="mt-4 rounded-2xl bg-slate-50 p-3.5">
                  <p className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-slate-600">Topics</p>
                  <div className="space-y-2">
                    {topics.map((topic, topicIndex) => (
                      <div key={topicIndex} className="flex items-center gap-2">
                        <input value={topic || ''} onChange={(event) => { const nextTopics = [...topics]; nextTopics[topicIndex] = event.target.value; updateItem({ topics: nextTopics }); }} className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#2449A3] focus:ring-2 focus:ring-blue-100" />
                        <button type="button" onClick={() => updateItem({ topics: topics.filter((_, i) => i !== topicIndex) })} className="shrink-0 px-2 py-2 text-xs font-semibold text-rose-600 hover:underline">Remove</button>
                      </div>
                    ))}
                  </div>
                  <button type="button" onClick={() => updateItem({ topics: [...topics, ''] })} className="mt-3 rounded-xl border border-dashed border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-[#2449A3] hover:border-[#2449A3]">+ Add topic</button>
                </div>
              </div>
            );
          }
          return (
            <div key={index} className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  {path.at(-1) === 'syllabus' ? `Phase ${index + 1}` : `${humanize(path.at(-1) || 'Item')} ${index + 1}`}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const next = [...value];
                    next.splice(index, 1);
                    onChange(next, path);
                  }}
                  className="text-xs font-bold text-rose-600 hover:underline"
                >
                  Remove
                </button>
              </div>
              <DraftFields
                value={item}
                path={[...path, index]}
                onChange={(entry) => {
                  const next = [...value];
                  next[index] = entry;
                  onChange(next, path);
                }}
              />
            </div>
          );
        })}
        <button
          type="button"
          onClick={() => onChange([...value, path.at(-1) === 'syllabus' ? { title: '', topics: [''] } : value.length ? emptyLike(value[0]) : ''], path)}
          className="rounded-xl border border-dashed border-slate-300 bg-white/70 px-3.5 py-2 text-xs font-bold text-[#2449A3] transition hover:border-[#2449A3] hover:bg-blue-50/50"
        >
          + Add {path.at(-1) === 'syllabus' ? 'Phase' : humanize(path.at(-1) || 'item')}
        </button>
      </div>
    );
  }
  if (value && typeof value === 'object') {
    const isEvent = path[0] === 'events' || ('startDate' in value && 'endDate' in value && 'date' in value);
    const getEventDays = () => {
      if (!value.startDate || !value.endDate) return 1;
      const start = Date.parse(`${value.startDate}T00:00:00Z`);
      const end = Date.parse(`${value.endDate}T00:00:00Z`);
      return Number.isFinite(start) && Number.isFinite(end) && end >= start
        ? Math.floor((end - start) / 86400000) + 1
        : 1;
    };
    const endDateFromDays = (startDate, days) => {
      if (!startDate || !Number.isFinite(days) || days < 1) return '';
      const date = new Date(`${startDate}T00:00:00Z`);
      date.setUTCDate(date.getUTCDate() + Math.floor(days) - 1);
      return date.toISOString().slice(0, 10);
    };
    return (
      <div className="grid gap-4 md:grid-cols-2">
        {Object.entries(value)
          .filter(([key]) => !hiddenKeys.includes(key) && !(path[0] === 'aboutPage' && key.toLowerCase().includes('eyebrow')))
          .map(([key, entry]) => (
          <label
            key={key}
            className={`block text-sm font-medium ${
              Array.isArray(entry) || (entry && typeof entry === 'object') || (typeof entry === 'string' && entry.length > 100)
                ? 'md:col-span-2'
                : ''
            }`}
          >
            <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-700">{isEvent && key === 'date' ? 'Days' : humanize(key)}</span>
            {Array.isArray(entry) || (entry && typeof entry === 'object') ? (
              <div className="rounded-2xl bg-slate-100/80 p-3.5">
                <DraftFields
                  value={entry}
                  path={[...path, key]}
                  onChange={(next) => onChange(setAtPath(value, [key], next), path)}
                />
              </div>
            ) : /(image|img|cover|src|avatar|photo|banner|logo|thumbnail|bg)/i.test(key) ||
              (typeof entry === 'string' && /^(data:image\/|https?:\/\/.*\.(png|jpe?g|webp|gif|svg))/i.test(entry)) ? (
              <div className="flex items-center gap-2">
                {entry && (
                  <img
                    src={entry}
                    alt={key}
                    className="h-10 w-10 shrink-0 rounded-lg border border-slate-200 object-cover"
                  />
                )}
                <input
                  type="text"
                  value={entry ?? ''}
                  placeholder="https://... or upload an image"
                  onChange={(event) => onChange(setAtPath(value, [key], event.target.value), path)}
                  className="min-w-0 flex-1 rounded-xl border-[1.5px] border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#2449A3] focus:ring-2 focus:ring-blue-100"
                />
                <label className="shrink-0 cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-[#2449A3] transition hover:bg-blue-50">
                  Upload
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
                    className="hidden"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (!file) return;
                      const reader = new FileReader();
                      reader.onload = () => {
                        if (typeof reader.result === 'string') {
                          onChange(setAtPath(value, [key], reader.result), path);
                        }
                      };
                      reader.readAsDataURL(file);
                    }}
                  />
                </label>
              </div>
            ) : key === 'status' ? (
              <select
                value={isEvent ? getEventStatusFromDates(value) : entry ?? 'upcoming'}
                onChange={(event) => onChange(setAtPath(value, [key], event.target.value), path)}
                disabled={isEvent}
                className="w-full resize-none rounded-xl border-[1.5px] border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#2449A3] focus:ring-2 focus:ring-blue-100"
              >
                <option value="upcoming">Upcoming</option>
                <option value="ongoing">Ongoing</option>
                <option value="past">Past</option>
              </select>
            ) : isEvent && key === 'time' ? (
              <div className="flex gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="HH:MM"
                  aria-label="Event time"
                  value={String(entry ?? '').replace(/\s*(AM|PM)$/i, '').trim()}
                  onChange={(event) => {
                    const match = String(entry ?? '').match(/\b(AM|PM)\b/i);
                    const period = match?.[1]?.toUpperCase() || 'AM';
                    const time = event.target.value.trim();
                    onChange(setAtPath(value, [key], time ? `${time} ${period}` : (match?.[1] || '')), path);
                  }}
                  className="min-w-0 flex-1 rounded-xl border-[1.5px] border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#2449A3] focus:ring-2 focus:ring-blue-100"
                />
                <select
                  aria-label="AM or PM"
                  value={String(entry ?? '').match(/\b(AM|PM)\b/i)?.[1]?.toUpperCase() || 'AM'}
                  onChange={(event) => {
                    const time = String(entry ?? '').replace(/\s*\b(AM|PM)\b/i, '').trim();
                    onChange(setAtPath(value, [key], time ? `${time} ${event.target.value}` : event.target.value), path);
                  }}
                  className="rounded-xl border-[1.5px] border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#2449A3] focus:ring-2 focus:ring-blue-100"
                >
                  <option value="AM">AM</option>
                  <option value="PM">PM</option>
                </select>
              </div>
            ) : key === 'startDate' || key === 'endDate' ? (
              <input
                type="date"
                value={entry ?? ''}
                onChange={(event) => {
                  let next = setAtPath(value, [key], event.target.value);
                  if (isEvent && key === 'startDate') {
                    next = setAtPath(next, ['endDate'], endDateFromDays(event.target.value, getEventDays()));
                  }
                  if (isEvent) next = setAtPath(next, ['status'], getEventStatusFromDates(next));
                  onChange(next, path);
                }}
                className="w-full resize-none rounded-xl border-[1.5px] border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#2449A3] focus:ring-2 focus:ring-blue-100"
              />
            ) : isEvent && key === 'date' ? (
              <input
                type="number"
                min="1"
                step="1"
                value={getEventDays()}
                onChange={(event) => {
                  const days = Number(event.target.value);
                  onChange(setAtPath(value, ['endDate'], endDateFromDays(value.startDate, days)), path);
                }}
                className="w-full resize-none rounded-xl border-[1.5px] border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#2449A3] focus:ring-2 focus:ring-blue-100"
              />
            ) : typeof entry === 'boolean' ? (
              <select
                value={String(entry)}
                onChange={(event) => onChange(setAtPath(value, [key], event.target.value === 'true'), path)}
                className="w-full resize-none rounded-xl border-[1.5px] border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#2449A3] focus:ring-2 focus:ring-blue-100"
              >
                <option value="true">Yes</option>
                <option value="false">No</option>
              </select>
            ) : key === 'description' || key === 'excerpt' || (typeof entry === 'string' && entry.length > 90) ? (
              <textarea
                rows={3}
                value={entry ?? ''}
                onChange={(event) => onChange(setAtPath(value, [key], event.target.value), path)}
                className="w-full resize-none rounded-xl border-[1.5px] border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#2449A3] focus:ring-2 focus:ring-blue-100"
              />
            ) : (
              <input
                type={typeof entry === 'number' ? 'number' : 'text'}
                value={entry ?? ''}
                onChange={(event) =>
                  onChange(
                    setAtPath(value, [key], typeof entry === 'number' ? Number(event.target.value) : event.target.value),
                    path
                  )
                }
                className="w-full resize-none rounded-xl border-[1.5px] border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#2449A3] focus:ring-2 focus:ring-blue-100"
              />
            )}
          </label>
        ))}
      </div>
    );
  }
  const isImageField =
    path.some((p) => /(gallery|images|photos)/i.test(String(p))) ||
    /(image|img|cover|src|avatar|photo|banner|logo|thumbnail|bg)/i.test(String(path.at(-1) || '')) ||
    (typeof value === 'string' && /^(data:image\/|https?:\/\/.*\.(png|jpe?g|webp|gif|svg))/i.test(value));

  if (isImageField) {
    return (
      <div className="flex items-center gap-2">
        {value && (
          <img
            src={value}
            alt="Preview"
            className="h-10 w-10 shrink-0 rounded-lg border border-slate-200 object-cover"
          />
        )}
        <input
          type="text"
          value={value ?? ''}
          placeholder="https://... or upload an image"
          onChange={(event) => onChange(event.target.value, path)}
          className="min-w-0 flex-1 rounded-xl border-[1.5px] border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#2449A3] focus:ring-2 focus:ring-blue-100"
        />
        <label className="shrink-0 cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-[#2449A3] transition hover:bg-blue-50">
          Upload
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              const reader = new FileReader();
              reader.onload = () => {
                if (typeof reader.result === 'string') {
                  onChange(reader.result, path);
                }
              };
              reader.readAsDataURL(file);
            }}
          />
        </label>
      </div>
    );
  }

  return (
    <input
      value={value ?? ''}
      onChange={(event) => onChange(event.target.value, path)}
      className="w-full rounded-xl border-[1.5px] border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#2449A3] focus:ring-2 focus:ring-blue-100"
    />
  );
}

function EventMomentsButton({ eventItem, content, refresh }) {
  const [open, setOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Learning moments');
  const [image, setImage] = useState('');
  const [imageAlt, setImageAlt] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const photos = content?.eventPhotos || [];
  const galleries = content?.eventGalleries || {};
  const eventPhotos = (galleries[eventItem.id] || []).map((photoId) => photos.find((photo) => photo.id === photoId)).filter(Boolean);

  const saveMoment = async (formEvent) => {
    formEvent.preventDefault();
    if (!title.trim() || !image.trim()) return;
    setBusy(true);
    setError('');
    try {
      const id = `${eventItem.id}-${title.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')}-${Date.now()}`;
      const nextPhotos = [...photos, { id, title: title.trim(), category, image: image.trim(), imageAlt: imageAlt.trim() || title.trim() }];
      const nextGalleries = { ...galleries, [eventItem.id]: [...(galleries[eventItem.id] || []), id] };
      await api.replaceCollection('eventPhotos', nextPhotos);
      await api.replaceCollection('eventGalleries', nextGalleries);
      setTitle(''); setImage(''); setImageAlt(''); setCategory('Learning moments'); setAdding(false);
      await refresh();
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button type="button" onClick={() => { setOpen(true); setError(''); }} className="rounded-full border border-blue-500/25 bg-blue-500/10 px-3.5 py-1.5 text-xs font-bold text-[#2449A3] transition hover:bg-blue-500/20">Add moments</button>
      {open && createPortal(
        <div className="kw-no-scroll fixed inset-0 z-[60] grid place-items-center bg-slate-950/45 p-4 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) setOpen(false); }}>
          <div role="dialog" aria-modal="true" aria-label={`Moments for ${eventItem.title}`} className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-[#F8FAFC] text-[#1e2430] shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4"><div><p className="text-[10px] font-bold uppercase tracking-[.16em] text-[#2449A3]">Completed event moments</p><h3 className="text-lg font-bold">{eventItem.title}</h3></div><button type="button" disabled={busy} onClick={() => setOpen(false)} className="rounded-full border border-slate-200 px-3.5 py-1.5 text-xs font-bold">Close</button></div>
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
              {error && <p role="alert" className="rounded-xl bg-rose-100 px-3 py-2 text-xs font-semibold text-rose-700">{error}</p>}
              <div className="grid gap-3 sm:grid-cols-2">
                {eventPhotos.map((photo) => <div key={photo.id} className="relative aspect-[1.45] overflow-hidden rounded-2xl bg-slate-200"><img src={photo.image} alt={photo.imageAlt || photo.title} className="h-full w-full object-cover"/><div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/85 to-transparent p-3 text-white"><span className="block text-[9px] font-bold uppercase tracking-wider text-blue-100">{photo.category}</span><span className="font-semibold">{photo.title}</span></div></div>)}
                {!eventPhotos.length && <p className="py-6 text-sm text-slate-500 sm:col-span-2">No moments added for this event yet.</p>}
              </div>
              {!adding ? <button type="button" onClick={() => setAdding(true)} className="w-full rounded-xl border border-dashed border-[#2449A3]/50 bg-white py-3 text-sm font-bold text-[#2449A3] hover:bg-blue-50">+ Add another moment</button> : (
                <form onSubmit={saveMoment} className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-2">
                  <label className="text-xs font-semibold">Moment title<input required value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Learning together" className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-normal"/></label>
                  <label className="text-xs font-semibold">Moment category<select value={category} onChange={(event) => setCategory(event.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-normal"><option>Learning moments</option><option>Community moments</option><option>Workshop moments</option></select></label>
                  <label className="text-xs font-semibold sm:col-span-2">Image URL or upload<div className="mt-1.5 flex gap-2"><input required value={image} onChange={(event) => setImage(event.target.value)} placeholder="https://..." className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-normal"/><label className="cursor-pointer rounded-lg border border-slate-300 px-3 py-2.5 text-xs font-bold text-[#2449A3]">Upload<input type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/avif" className="hidden" onChange={(event) => { const file = event.target.files?.[0]; if (!file) return; const reader = new FileReader(); reader.onload = () => { if (typeof reader.result === 'string') setImage(reader.result); }; reader.readAsDataURL(file); }}/></label></div></label>
                  <label className="text-xs font-semibold sm:col-span-2">Image description<input value={imageAlt} onChange={(event) => setImageAlt(event.target.value)} placeholder="Learners sharing ideas" className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-normal"/></label>
                  <div className="flex justify-end gap-2 sm:col-span-2"><button type="button" onClick={() => setAdding(false)} className="rounded-full border border-slate-300 px-4 py-2 text-xs font-bold">Cancel</button><button disabled={busy} className="rounded-full bg-[#2449A3] px-4 py-2 text-xs font-bold text-white disabled:opacity-60">{busy ? 'Saving...' : 'Save moment'}</button></div>
                </form>
              )}
            </div>
          </div>
        </div>, document.body
      )}
    </>
  );
}

function CollectionEditor({ name, value, content, refresh }) {
  const isArray = Array.isArray(value);
  const [, refreshEventDateStatus] = useState(0);
  const [index, setIndex] = useState(null);
  const [draft, setDraft] = useState(null);
  const [viewItem, setViewItem] = useState(null);
  const [pdfItem, setPdfItem] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const isSubmission = ['inbox', 'admissions'].includes(name);

  useEffect(() => {
    if (name !== 'events') return undefined;
    const timer = window.setInterval(() => refreshEventDateStatus((tick) => tick + 1), 60_000);
    return () => window.clearInterval(timer);
  }, [name]);

  const items = useMemo(
    () => (isArray ? (value || []).map((item, idx) => ({ item, idx })) : []),
    [isArray, value]
  );

  const edit = (i = null) => {
    const sample =
      value?.[0] || { id: '', title: '', description: '', image: '' };
    const next = i === null ? emptyLike(sample) : structuredClone(value[i]);
    if (name === 'events' && next && typeof next === 'object') {
      next.startDate ??= '';
      next.endDate ??= next.startDate;
      next.date ??= '';
      next.time ??= '';
    }
    if (name === 'homeRibbon' && next && typeof next === 'object') delete next.portrait;
    if (i === null && next.id !== undefined) next.id = `${name}-${Date.now()}`;
    if (name === 'courses') {
      const courseId = next.id;
      const rawDetails = content?.courseDetails;
      const found = Array.isArray(rawDetails)
        ? rawDetails.find((d) => d?.id === courseId)
        : courseId && rawDetails?.[courseId];
      const existingDetails = found || {
        syllabus: [{ title: '', topics: [''] }],
      };
      next.syllabus = structuredClone(existingDetails);
    }
    setIndex(i);
    setDraft(next);
    setError('');
  };

  const save = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      let payload = draft ?? value;
      if (isArray && name === 'events' && payload && typeof payload === 'object') {
        payload = {
          ...payload,
          status: getEventStatusFromDates(payload),
          time: normalizeEventTime(payload.time),
          date: String(payload.date || '').replace(/\s*[·•]\s*\d{1,2}:\d{2}(?:\s*(?:AM|PM))?/i, '').trim(),
        };
      }
      if (isArray && name === 'services' && draft && typeof draft === 'object') {
        const slugSource = draft.slug || draft.href || draft.id || draft.label || draft.title || `service-${Date.now()}`;
        const cleanSlug = String(slugSource)
          .replace(/^\/?services\//i, '')
          .replace(/^\/+/, '')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '') || `service-${Date.now()}`;
        payload = {
          ...draft,
          id: draft.id || cleanSlug,
          ...(draft.href !== undefined ? { href: `/services/${cleanSlug}` } : {}),
          ...(draft.to !== undefined ? { to: `/services/${cleanSlug}` } : {}),
        };
      }
      if (isArray && name === 'courses' && payload && typeof payload === 'object') {
        const { syllabus, ...courseOnly } = payload;
        payload = courseOnly;
        if (syllabus !== undefined && courseOnly.id) {
          const rawDetails = content?.courseDetails;
          if (Array.isArray(rawDetails)) {
            const idx = rawDetails.findIndex((d) => d?.id === courseOnly.id);
            const entry = { id: courseOnly.id, ...syllabus };
            const nextList = [...rawDetails];
            if (idx >= 0) nextList[idx] = entry;
            else nextList.push(entry);
            await api.replaceCollection('courseDetails', nextList);
          } else {
            const nextDetails = { ...(rawDetails || {}), [courseOnly.id]: syllabus };
            await saveObjectCollection('courseDetails', nextDetails);
          }
        }
      }
      if (isArray) {
        if (index !== null && !value?.[index]?.id) {
          const nextList = [...(value || [])];
          nextList[index] = payload;
          await api.replaceCollection(name, nextList);
        } else {
          await saveArrayItem(name, index, payload);
        }
      } else await saveObjectCollection(name, payload);
      setDraft(null);
      setIndex(null);
      await refresh();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      if (!value?.[deleteTarget.idx]?.id) {
        const nextList = [...(value || [])];
        nextList.splice(deleteTarget.idx, 1);
        await api.replaceCollection(name, nextList);
      } else {
        await removeArrayItem(name, deleteTarget.idx);
      }
      setDeleteTarget(null);
      await refresh();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="kw-glass-card mb-6 p-5 sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">{collectionLabels[name] || humanize(name)}</h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isArray && !['inbox', 'admissions', 'subscribers'].includes(name) && (
            <button
              onClick={() => edit()}
              className="rounded-full bg-[var(--kw-primary)] px-4 py-2 text-xs font-bold text-[var(--kw-primary-ink)] transition hover:opacity-90"
            >
              + Add item
            </button>
          )}
        </div>
      </div>

      {error && (
        <p role="alert" className="mb-3 rounded-xl bg-rose-500/15 px-3 py-2 text-xs font-semibold text-[var(--kw-coral)]">
          {error}
        </p>
      )}

      {isArray ? (
        <div className="space-y-2.5">
          {items.map(({ item, idx }) => (
            <div
              key={item.id || idx}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--kw-line)] bg-[var(--kw-inner)] px-4 py-3"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-bold">{name === 'subscribers' ? item.email : getLabel(item)}</p>
                <p className="truncate text-xs opacity-65">{name === 'subscribers' ? `Subscribed ${item.subscribedAt ? new Date(item.subscribedAt).toLocaleDateString() : ''} · ${item.active ? 'Active' : 'Unsubscribed'}` : item.id || item.email || item.course || `Record ${idx + 1}`}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {isSubmission && (
                  <>
                    <button
                      type="button"
                      onClick={() => setViewItem(item)}
                      className="rounded-full border border-[var(--kw-line)] bg-[var(--kw-raised)] px-3.5 py-1.5 text-xs font-bold transition hover:scale-[1.02]"
                    >
                      View
                    </button>
                    <button
                      type="button"
                      onClick={() => setPdfItem(item)}
                      className="rounded-full border border-blue-500/25 bg-blue-500/10 px-3.5 py-1.5 text-xs font-bold text-[#2449A3] transition hover:bg-blue-500/20"
                    >
                      View PDF
                    </button>
                  </>
                )}
                {name === 'events' && ['past', 'completed'].includes(getEventStatusFromDates(item)) && (
                  <EventMomentsButton eventItem={item} content={content} refresh={refresh} />
                )}
                <button
                  onClick={() => edit(idx)}
                  className="rounded-full border border-[var(--kw-line)] bg-[var(--kw-raised)] px-3.5 py-1.5 text-xs font-bold transition hover:scale-[1.02]"
                >
                  Edit
                </button>
                <button
                  onClick={() => setDeleteTarget({ idx, label: getLabel(item) })}
                  disabled={busy}
                  className="rounded-full border border-rose-500/25 bg-rose-500/10 px-3.5 py-1.5 text-xs font-bold text-[var(--kw-coral)] transition hover:bg-rose-500/20"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
          {!items.length && <p className="py-8 text-center text-sm opacity-65">Nothing found here yet.</p>}
        </div>
      ) : (
        <form onSubmit={save}>
          <DraftFields value={draft || value || {}} path={[name]} onChange={(next) => setDraft(next)} />
          <button
            disabled={busy}
            className="mt-5 rounded-full bg-[var(--kw-primary)] px-5 py-2.5 text-xs font-bold text-[var(--kw-primary-ink)]"
          >
            {busy ? 'Saving...' : 'Save changes'}
          </button>
        </form>
      )}

      {deleteTarget && createPortal(
        <div className="kw-no-scroll fixed inset-0 z-50 grid place-items-center bg-slate-900/35 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-slate-200/90 bg-[#F8FAFC] p-6 text-center text-[#1e2430] shadow-2xl">
            <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-full bg-rose-100 text-rose-600">
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
              </svg>
            </div>
            <h3 className="font-display text-lg font-bold">Delete this item?</h3>
            <p className="mt-1.5 text-sm text-slate-600">
              <span className="font-semibold text-slate-900">{deleteTarget.label}</span> will be permanently removed from your website.
            </p>
            <div className="mt-6 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={busy}
                className="rounded-full border border-slate-300 bg-white px-5 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                disabled={busy}
                className="rounded-full bg-rose-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-rose-700 disabled:opacity-60"
              >
                {busy ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {viewItem && createPortal(
        <div className="kw-no-scroll fixed inset-0 z-50 grid place-items-center bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-white/60 bg-white/95 text-[#1e2430] shadow-2xl backdrop-blur-xl">
            <div className="flex shrink-0 items-center justify-between border-b border-slate-200/80 px-6 py-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[.16em] text-[#2449A3]">
                  {collectionLabels[name] || humanize(name)}
                </p>
                <h3 className="text-lg font-bold">{getLabel(viewItem)}</h3>
              </div>
              <button
                type="button"
                onClick={() => setViewItem(null)}
                className="rounded-full border border-slate-200 px-3.5 py-1.5 text-xs font-bold hover:bg-slate-100"
              >
                Close
              </button>
            </div>
            <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-6 py-5">
              {Object.entries(viewItem).map(([key, val]) => {
                if (val === undefined || val === null || val === '') return null;
                const isImage = typeof val === 'string' && val.startsWith('data:image/');
                return (
                  <div key={key} className="rounded-2xl border border-slate-200/80 bg-slate-50/70 px-4 py-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">{humanize(key)}</p>
                    {isImage ? (
                      <img src={val} alt={key} className="mt-2 max-h-64 rounded-xl border border-slate-200 object-contain" />
                    ) : (
                      <p className="mt-1 whitespace-pre-wrap break-words text-sm font-medium text-slate-900">
                        {typeof val === 'object' ? JSON.stringify(val, null, 2) : String(val)}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>,
        document.body
      )}

      {pdfItem && createPortal(
        <div className="kw-no-scroll fixed inset-0 z-50 grid place-items-center bg-slate-950/55 p-4 backdrop-blur-sm">
          <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-white/60 bg-white text-[#1e2430] shadow-2xl">
            <div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-6 py-4">
              <h3 className="text-base font-bold">
                {name === 'admissions' ? 'Admission Form PDF' : 'Contact Inquiry PDF'}
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="rounded-full bg-[#2449A3] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#1b3d8e]"
                >
                  Print / Save PDF
                </button>
                <button
                  type="button"
                  onClick={() => setPdfItem(null)}
                  className="rounded-full border border-slate-200 px-3.5 py-1.5 text-xs font-bold hover:bg-slate-100"
                >
                  Close
                </button>
              </div>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto bg-slate-100 p-6">
              <div className="mx-auto max-w-2xl rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
                <div className="flex items-center justify-between border-b-2 border-[#2449A3] pb-4">
                  <div className="flex items-center gap-3">
                    <img src="/logo.png" alt="Kitwosd" className="h-12 w-12 rounded-full object-cover" />
                    <div>
                      <h4 className="font-display text-lg font-extrabold text-[#1e2430]">KITWOSD</h4>
                      <p className="text-xs text-slate-500">IT Support Center & Edu-Kit Hub, Lalitpur</p>
                    </div>
                  </div>
                  <span className="rounded-full bg-blue-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#2449A3]">
                    {name === 'admissions' ? 'Admission Record' : 'Contact Inquiry'}
                  </span>
                </div>
                <table className="mt-6 w-full border-collapse text-sm">
                  <tbody>
                    {Object.entries(pdfItem).map(([key, val]) => {
                      if (val === undefined || val === null || val === '') return null;
                      const isImage = typeof val === 'string' && val.startsWith('data:image/');
                      return (
                        <tr key={key} className="border-b border-slate-200">
                          <th className="w-44 py-2.5 pr-4 text-left align-top text-xs font-bold uppercase tracking-wider text-slate-500">
                            {humanize(key)}
                          </th>
                          <td className="py-2.5 text-slate-900">
                            {isImage ? (
                              <img src={val} alt={key} className="max-h-56 rounded-lg border border-slate-200 object-contain" />
                            ) : (
                              <span className="whitespace-pre-wrap break-words">
                                {typeof val === 'object' ? JSON.stringify(val, null, 2) : String(val)}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {isArray && draft !== null && createPortal(
        <div className="kw-no-scroll fixed inset-0 z-50 grid place-items-center bg-slate-900/35 p-4 backdrop-blur-sm">
          <form
            onSubmit={save}
            className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-slate-200/90 bg-[#F8FAFC] text-[#1e2430] shadow-2xl"
          >
            <div className="flex shrink-0 items-center justify-between border-b border-slate-200/80 bg-white/80 px-6 py-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[.16em] text-[#2449A3]">
                  {index === null ? 'Create New' : 'Update'}
                </p>
                <h3 className="text-lg font-bold">
                  {index === null ? 'Add' : 'Edit'} {collectionLabels[name] || humanize(name)}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDraft(null)}
                className="rounded-full border border-slate-200 px-3.5 py-1.5 text-xs font-bold hover:bg-slate-100"
              >
                Close
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
              <DraftFields
                value={draft}
                onChange={(next) => setDraft(next)}
                hiddenKeys={name === 'services' ? ['href', 'to'] : name === 'events' ? ['id', 'href', 'imageAlt', 'action'] : name === 'subscribers' ? ['id'] : []}
              />
            </div>
            <div className="flex shrink-0 items-center justify-end gap-4 border-t border-slate-200/80 bg-slate-50/70 px-6 py-4">
              {error ? (
                <p role="alert" className="text-xs font-semibold text-rose-600">
                  {error}
                </p>
              ) : null}
              <button
                disabled={busy}
                className="shrink-0 rounded-full bg-[#2449A3] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#1b3d8e] disabled:opacity-60"
              >
                {busy ? 'Saving...' : 'Save changes'}
              </button>
            </div>
          </form>
        </div>,
        document.body
      )}
    </section>
  );
}

function ContentEditor({ section, content, onRefresh }) {
  return (
    <div>
      {section.collections.map((name) => (
        <CollectionEditor key={name} name={name} value={content[name]} content={content} refresh={onRefresh} />
      ))}
    </div>
  );
}

export function AdminDashboard() {
  const content = useContentSnapshot();
  const [active, setActive] = useState('overview');
  const [authenticated, setAuthenticated] = useState(null);
  const [apiError, setApiError] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifTab, setNotifTab] = useState('all');
  const [readNotifs, setReadNotifs] = useState(() => {
    try {
      const saved = localStorage.getItem('kitwosd_admin_read_notifs');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('kitwosd_admin_read_notifs', JSON.stringify(readNotifs));
    } catch {
      // ignore storage quota errors
    }
  }, [readNotifs]);
  const navigate = useNavigate();

  const section = useMemo(() => sections.find((item) => item.id === active) || sections[0], [active]);

  const notifications = useMemo(() => {
    const adm = (Array.isArray(content.admissions) ? content.admissions : []).map((item, idx) => ({
      id: `adm-${item.id || idx}`,
      target: 'admissions',
      name: item.fullName || item.name || item.email || 'New applicant',
      text: `submitted an admission form${item.course ? ` for ${item.course}` : ''}.`,
      meta: item.createdAt ? new Date(item.createdAt).toLocaleDateString() : 'Admission',
      type: 'admission',
    }));
    const msg = (Array.isArray(content.inbox) ? content.inbox : []).map((item, idx) => ({
      id: `msg-${item.id || idx}`,
      target: 'inbox',
      name: item.name || item.email || 'Visitor',
      text: item.subject ? `sent a message: "${item.subject}"` : 'sent a contact inquiry.',
      meta: item.createdAt ? new Date(item.createdAt).toLocaleDateString() : 'Contact',
      type: 'inbox',
    }));
    return [...adm, ...msg];
  }, [content.admissions, content.inbox]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !readNotifs[n.id]).length,
    [notifications, readNotifs]
  );

  const visibleNotifications = useMemo(
    () => (notifTab === 'unread' ? notifications.filter((n) => !readNotifs[n.id]) : notifications),
    [notifications, notifTab, readNotifs]
  );

  const navGroups = useMemo(
    () => [
      {
        items: [{ id: 'overview', label: 'Dashboard' }],
      },
      {
        heading: 'Website Pages',
        items: [
          { id: 'home', label: 'Home Page' },
          { id: 'services', label: 'Services' },
          { id: 'courses', label: 'Courses Page' },
          { id: 'blog', label: 'Blog Page' },
          { id: 'events', label: 'Events Page' },
          { id: 'about', label: 'About Us Page' },
          { id: 'admissionPage', label: 'Admission Page' },
          { id: 'admissions', label: 'Incoming Applicants' },
          { id: 'inbox', label: 'Contact Page' },
          { id: 'subscribers', label: 'Subscribed Users' },
        ],
      },
    ],
    []
  );

  const filteredSections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return sections;
    return sections.filter(
      (s) => s.label.toLowerCase().includes(q) || s.id.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const results = [];
    sections.forEach((sec) => {
      if (!sec.collections) return;
      sec.collections.forEach((col) => {
        const val = content[col];
        if (!Array.isArray(val)) return;
        val.forEach((item, idx) => {
          const text = JSON.stringify(item).toLowerCase();
          if (text.includes(q)) {
            results.push({
              key: `${col}-${item.id || idx}`,
              label: getLabel(item),
              sectionId: sec.id,
              sectionLabel: sec.label,
              collectionLabel: collectionLabels[col] || humanize(col),
            });
          }
        });
      });
    });
    return results.slice(0, 15);
  }, [searchQuery, content]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
        setNotifOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    api
      .session()
      .then(async () => {
        setAuthenticated(true);
        try {
          await loadAdminContent();
        } catch (error) {
          setApiError(error.message);
        }
      })
      .catch(() => {
        setAuthenticated(false);
        navigate('/admin/login', { replace: true });
      });
  }, [navigate]);

  const logout = async () => {
    try {
      await api.logout();
    } finally {
      navigate('/', { replace: true });
    }
  };

  if (authenticated === null) {
    return (
      <div className="kw-glass-app grid place-items-center text-sm font-semibold" data-theme="light">
        <style>{glassStyles}</style>
        Checking your session...
      </div>
    );
  }
  if (!authenticated) return <Navigate to="/admin/login" replace />;

  return (
    <div className="kw-glass-app px-3 py-4 sm:px-6 lg:px-10" data-theme="light">
      <style>{glassStyles}</style>

      {/* Floating Pill Top Bar */}
      <header className="kw-glass-pill sticky top-0 z-30 mx-auto mb-4 flex max-w-[1440px] items-center justify-between gap-3 rounded-full bg-[var(--kw-surface)] px-4 py-2">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setSidebarOpen((open) => !open)}
            aria-label={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
            className="hidden h-9 w-9 place-items-center rounded-full border border-[var(--kw-line)] bg-[var(--kw-inner)] transition hover:bg-[var(--kw-raised)] lg:grid"
          >
            <IconPanelToggle open={sidebarOpen} />
          </button>
          <img src="/logo.png" alt="Kitwosd" className="h-9 w-9 rounded-full object-cover ring-1 ring-white/70" />
          <div className="hidden items-center gap-2 text-xs sm:flex">
            <span className="font-display font-extrabold uppercase tracking-[.14em]">Kitwosd</span>
            <span className="opacity-40">/</span>
            <span className="font-semibold opacity-80">{section.label}</span>
          </div>
        </div>

        <div className="relative flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Find a page"
            className="flex items-center gap-2.5 rounded-full border border-[var(--kw-line)] bg-[var(--kw-inner)] px-3 py-2 text-xs font-semibold opacity-85 transition hover:bg-[var(--kw-raised)] hover:opacity-100 md:px-4"
          >
            <IconSearch />
            <span className="hidden md:inline">Find a page...</span>
          </button>
          <button
            type="button"
            onClick={() => setNotifOpen((o) => !o)}
            aria-label="Open notifications"
            className={`relative grid h-9 w-9 place-items-center rounded-full border border-[var(--kw-line)] transition ${
              notifOpen ? 'bg-blue-500/15 text-[#2449A3]' : 'bg-[var(--kw-inner)] hover:bg-[var(--kw-raised)]'
            }`}
          >
            <IconBell />
            {unreadCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-3.5 min-w-[14px] items-center justify-center rounded-full bg-[#ff3040] px-1 text-[9px] font-bold leading-none text-white ring-2 ring-white">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setNotifOpen(false)} />
              <div className="absolute right-0 top-12 z-50 w-[340px] max-w-[90vw] overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-3 text-[#1e2430] shadow-2xl">
                <div className="flex items-center justify-between px-1 pb-2">
                  <h3 className="text-lg font-extrabold tracking-tight">Notifications</h3>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setReadNotifs(Object.fromEntries(notifications.map((n) => [n.id, true])))
                      }
                      className="text-xs font-semibold text-[#2449A3] hover:underline"
                    >
                      Mark all read
                    </button>
                  )}
                </div>

                <div className="mb-2 flex gap-1.5 px-1">
                  {['all', 'unread'].map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setNotifTab(tab)}
                      className={`rounded-full px-3 py-1 text-xs font-bold capitalize transition ${
                        notifTab === tab
                          ? 'bg-blue-500/15 text-[#2449A3]'
                          : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {tab}
                    </button>
                  ))}
                </div>

                <div className="max-h-80 space-y-1 overflow-y-auto pr-0.5 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                  {visibleNotifications.map((n) => {
                    const isRead = !!readNotifs[n.id];
                    return (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          setReadNotifs((prev) => ({ ...prev, [n.id]: true }));
                          setActive(n.target);
                          setNotifOpen(false);
                        }}
                        className="flex w-full items-center gap-3 rounded-xl p-2 text-left transition hover:bg-slate-100/90"
                      >
                        <div className="relative grid h-10 w-10 shrink-0 place-items-center rounded-full bg-slate-200 text-xs font-bold text-slate-700">
                          {n.name.charAt(0).toUpperCase()}
                          <span
                            className={`absolute -bottom-0.5 -right-0.5 grid h-4 w-4 place-items-center rounded-full text-[9px] text-white ring-2 ring-white ${
                              n.type === 'admission' ? 'bg-[#2449A3]' : 'bg-emerald-600'
                            }`}
                          >
                            {n.type === 'admission' ? 'A' : 'M'}
                          </span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="line-clamp-2 text-xs leading-snug">
                            <span className="font-bold">{n.name}</span> {n.text}
                          </p>
                          <p className={`mt-0.5 text-[11px] font-semibold ${isRead ? 'text-slate-400' : 'text-[#2449A3]'}`}>
                            {n.meta}
                          </p>
                        </div>
                        {!isRead && <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#2449A3]" />}
                      </button>
                    );
                  })}
                  {!visibleNotifications.length && (
                    <p className="py-8 text-center text-xs text-slate-500">
                      {notifTab === 'unread' ? 'You are all caught up.' : 'No notifications yet.'}
                    </p>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </header>

      {/* Main Spatial Workspace */}
      <div className="mx-auto flex max-w-[1440px] gap-4">
        {/* Collapsible Frosted Sidebar */}
        <aside
          className={`kw-glass-pill fixed inset-y-4 left-3 z-40 rounded-3xl transition-all duration-300 lg:sticky lg:top-[84px] lg:z-10 lg:h-[calc(100svh-104px)] ${
            mobileOpen ? 'w-[260px] translate-x-0 p-3' : '-translate-x-[120%] lg:translate-x-0'
          } ${sidebarOpen ? 'lg:w-[260px] lg:p-3 lg:opacity-100' : 'lg:w-0 lg:overflow-hidden lg:border-0 lg:p-0 lg:opacity-0'}`}
        >
          <div className="flex h-full w-[234px] flex-col">
            {/* Grouped Navigation */}
            <nav className="min-h-0 flex-1 space-y-4 overflow-y-auto pr-1 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
              {navGroups.map((group, gIdx) => (
                <div key={gIdx} className="space-y-0.5">
                  {group.heading && (
                    <p className="px-2.5 pb-1 text-[10px] font-extrabold uppercase tracking-[.16em] opacity-50">
                      {group.heading}
                    </p>
                  )}
                  {group.items.map((item) => {
                    const isActive = section.id === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setActive(item.id);
                          setMobileOpen(false);
                        }}
                        className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-[13px] transition ${
                          isActive
                            ? 'bg-[var(--kw-primary)] font-semibold text-[var(--kw-primary-ink)] shadow-sm'
                            : 'font-medium opacity-80 hover:bg-[var(--kw-inner)] hover:opacity-100'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 truncate">
                          <NavIcon id={item.id} />
                          <span className="truncate">{item.label}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              ))}
            </nav>

            {/* Bottom Utility Items */}
            <div className="mt-3 space-y-1 border-t border-[var(--kw-line)] pt-3">
              <button
                type="button"
                onClick={() => {
                  setActive('settings');
                  setMobileOpen(false);
                }}
                className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[13px] transition ${
                  section.id === 'settings'
                    ? 'bg-[var(--kw-primary)] font-semibold text-[var(--kw-primary-ink)]'
                    : 'font-medium opacity-80 hover:bg-[var(--kw-inner)] hover:opacity-100'
                }`}
              >
                <NavIcon id="settings" />
                <span>Site settings</span>
              </button>
              <button
                type="button"
                onClick={logout}
                className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[13px] font-medium text-[var(--kw-coral)] transition hover:bg-rose-500/10"
              >
                <NavIcon id="logout" />
                <span>Log out</span>
              </button>
            </div>
          </div>
        </aside>

        {mobileOpen && (
          <button
            aria-label="Close admin menu"
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 z-30 bg-slate-950/35 backdrop-blur-xs lg:hidden"
          />
        )}

        {/* Frosted Glass Stage */}
        <main className="kw-glass-stage min-w-0 flex-1 p-5 sm:p-8">
          <button
            onClick={() => setMobileOpen((open) => !open)}
            className="mb-4 rounded-full border border-[var(--kw-line)] bg-[var(--kw-raised)] px-4 py-2 text-xs font-bold lg:hidden"
          >
            Menu
          </button>

          {apiError && (
            <p role="alert" className="mb-5 rounded-2xl bg-rose-500/15 p-4 text-xs font-semibold text-[var(--kw-coral)]">
              {apiError}
            </p>
          )}

          {section.id === 'overview' ? (
            <Overview content={content} onSelect={setActive} />
          ) : (
            <ContentEditor key={section.id} section={section} content={content} onRefresh={loadAdminContent} />
          )}
        </main>
      </div>

      {/* Command Search Modal */}
      {searchOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/40 px-4 pt-[14vh] backdrop-blur-sm">
          <div className="absolute inset-0" onClick={() => setSearchOpen(false)} />
          <div className="kw-glass-stage relative w-full max-w-lg overflow-hidden rounded-2xl shadow-2xl">
            <div className="flex items-center gap-3 border-b border-[var(--kw-line)] px-4 py-3">
              <IconSearch />
              <input
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Jump to section..."
                className="flex-1 bg-transparent text-sm outline-none"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="rounded-md border border-[var(--kw-line)] px-2 py-0.5 font-mono text-[10px] opacity-75 hover:opacity-100"
              >
                ESC
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto p-2 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
              {filteredSections.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActive(item.id);
                    setSearchOpen(false);
                    setSearchQuery('');
                  }}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition hover:bg-[var(--kw-inner)]"
                >
                  <span>{item.label}</span>
                  <span className="text-[10px] opacity-60">{item.collections ? item.collections.join(', ') : 'Overview'}</span>
                </button>
              ))}
              {filteredRecords.length > 0 && (
                <>
                  <p className="px-3 pb-1 pt-2 text-[10px] font-extrabold uppercase tracking-[.14em] opacity-50">
                    Matching Items
                  </p>
                  {filteredRecords.map((rec) => (
                    <button
                      key={rec.key}
                      type="button"
                      onClick={() => {
                        setActive(rec.sectionId);
                        setSearchOpen(false);
                        setSearchQuery('');
                      }}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs transition hover:bg-[var(--kw-inner)]"
                    >
                      <span className="truncate font-semibold">{rec.label}</span>
                      <span className="ml-2 shrink-0 text-[10px] opacity-60">
                        {rec.sectionLabel} · {rec.collectionLabel}
                      </span>
                    </button>
                  ))}
                </>
              )}
              {!filteredSections.length && !filteredRecords.length && (
                <p className="py-6 text-center text-xs opacity-65">No matching pages or items.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
