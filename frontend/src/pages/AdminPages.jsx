import { useEffect, useMemo, useState } from 'react';
import { Navigate, Link, useNavigate } from 'react-router-dom';
import { api } from '../admin/api';
import { loadAdminContent, saveArrayItem, saveObjectCollection, removeArrayItem, useContentSnapshot } from '../admin/contentStore';

const CREDENTIALS = { email: 'kitwosditcenter@gmail.com', password: 'kitwosd@12345itcenter' };
const sections = [
  { id: 'overview', label: 'Dashboard' },
  { id: 'services', label: 'Services', collections: ['services'] },
  { id: 'courses', label: 'Courses', collections: ['courses', 'courseDetails'] },
  { id: 'blog', label: 'Blog articles', collections: ['blog'] },
  { id: 'events', label: 'Events', collections: ['events', 'eventPhotos', 'eventGalleries'] },
  { id: 'reels', label: 'Reels', collections: ['reels'] },
  { id: 'projects', label: 'Projects', collections: ['projects'] },
  { id: 'people', label: 'Clients & team', collections: ['clients', 'team'] },
  { id: 'about', label: 'About us', collections: ['about'] },
  { id: 'home', label: 'Home', collections: ['homeRibbon', 'media'] },
  { id: 'inbox', label: 'Contact inbox', collections: ['inbox'] },
  { id: 'admissions', label: 'Admissions', collections: ['admissions', 'admission'] },
  { id: 'settings', label: 'Site settings', collections: ['settings'] },
];
const collectionLabels = { services: 'Services', courses: 'Courses', courseDetails: 'Course details & syllabi', blog: 'Blog articles', events: 'Events', eventPhotos: 'Event photos', eventGalleries: 'Event galleries', reels: 'Reels', projects: 'Projects', clients: 'Clients', team: 'Team members', about: 'About us content', homeRibbon: 'Homepage showcase', media: 'Media URLs', inbox: 'Contact inbox', admissions: 'Admission applications', admission: 'Admission form settings', settings: 'Site settings' };
const getValue = (value, path) => path.reduce((current, key) => current?.[key], value);
const getLabel = (item) => item?.label || item?.title || item?.name || item?.id || item?.email || 'Untitled item';
function emptyLike(value) {
  if (Array.isArray(value)) return [];
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, key === 'id' ? '' : emptyLike(entry)]));
  if (typeof value === 'boolean') return false;
  if (typeof value === 'number') return 0;
  return '';
}

function AdminHeader({ onLogout }) {
  return (
    <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between border-b border-slate-200 bg-white/95 px-5 backdrop-blur sm:px-8">
      <div className="flex items-center gap-3"><img src="/logo.png" alt="Kitwosd" className="h-10 w-10 rounded-full object-cover"/><div><p className="font-display text-sm font-bold text-slate-900">Kitwosd CMS</p><p className="text-[11px] text-slate-500">Website administration</p></div></div>
      <div className="flex items-center gap-4"><Link to="/" className="hidden text-sm font-semibold text-slate-500 hover:text-[#2449A3] sm:block">View website ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â€</Link><button onClick={onLogout} className="rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700">Log out</button></div>
    </header>
  );
}

export function AdminLoginPage() {
  const [email, setEmail] = useState(CREDENTIALS.email);
  const [password, setPassword] = useState(CREDENTIALS.password);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    api.session().then((session) => { if (session.authenticated) navigate('/admin', { replace: true }); }).catch(() => {});
  }, [navigate]);

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true); setError('');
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
    <main className="flex min-h-screen items-center justify-center bg-[radial-gradient(ellipse_at_80%_10%,#dbeafe_0,transparent_38%),#f5f7fb] px-5 py-12">
      <form onSubmit={submit} className="w-full max-w-[440px] rounded-[26px] border border-slate-200 bg-white p-7 shadow-[0_30px_90px_-45px_rgba(20,38,74,.32)] sm:p-10">
        <div className="mb-8 flex items-center gap-3"><img src="/logo.png" alt="Kitwosd" className="h-12 w-12 rounded-full object-cover"/><div><p className="font-display text-lg font-bold text-slate-900">Kitwosd Admin</p><p className="text-xs text-slate-500">Administrator sign in</p></div></div>
        <p className="text-[11px] font-bold uppercase tracking-[.18em] text-[#2449A3]">Secure access</p><h1 className="font-display mt-2 text-3xl font-semibold tracking-tight text-slate-900">Welcome back</h1><p className="mt-2 text-sm leading-6 text-slate-500">Sign in to manage website content.</p>
        <label className="mt-7 block text-sm font-semibold text-slate-700">Email address<input type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-[#2449A3] focus:ring-4 focus:ring-blue-100"/></label>
        <label className="mt-4 block text-sm font-semibold text-slate-700">Password<input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-[#2449A3] focus:ring-4 focus:ring-blue-100"/></label>
        {error && <p role="alert" className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-700">{error}</p>}
        <button disabled={busy} className="mt-6 w-full rounded-xl bg-[#2449A3] px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-900/15 transition hover:-translate-y-0.5 hover:bg-[#1b3d8e] disabled:opacity-60">{busy ? 'Signing inÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¦' : 'Sign in to dashboard'}</button>
        <Link to="/" className="mt-5 block text-center text-sm font-semibold text-slate-500 hover:text-[#2449A3]">ÃƒÂ¢Ã¢â‚¬Â Ã‚Â Back to website</Link>
      </form>
    </main>
  );
}

function Overview({ content, onSelect }) {
  const counts = sections.filter((section) => section.collections).map((section) => ({ ...section, count: section.collections.reduce((sum, key) => { const value = content[key]; return sum + (Array.isArray(value) ? value.length : Object.keys(value || {}).length); }, 0) }));
  return <><div className="mb-8"><p className="text-[11px] font-bold uppercase tracking-[.18em] text-[#2449A3]">Administration</p><h1 className="font-display mt-2 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">Website overview</h1><p className="mt-2 text-sm text-slate-500">Manage published content and contact requests.</p></div><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{counts.map((item) => <button key={item.id} onClick={() => onSelect(item.id)} className="rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md"><span className="mt-5 block text-2xl font-bold text-slate-900">{item.count}</span><span className="mt-1 block text-sm font-semibold text-slate-500">{item.label}</span></button>)}</div><div className="mt-8 rounded-2xl border border-blue-100 bg-blue-50/70 p-5 text-sm leading-6 text-blue-950"><strong>Server-backed content.</strong> Updates are saved by the backend and appear on public pages. Contact requests are stored in the inbox.</div></>;
}

function humanize(key) { return String(key).replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/[_-]+/g, ' ').replace(/^./, (letter) => letter.toUpperCase()); }
function setAtPath(value, path, next) {
  if (!path.length) return next;
  const [head, ...tail] = path;
  const copy = Array.isArray(value) ? [...value] : { ...value };
  copy[head] = setAtPath(copy[head], tail, next);
  return copy;
}
function DraftFields({ value, onChange, path = [] }) {
  if (Array.isArray(value)) return <div className="space-y-3">{value.map((item, index) => <div key={index} className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"><div className="mb-3 flex items-center justify-between"><span className="text-sm font-semibold text-slate-700">{humanize(path.at(-1) || 'Item')} {index + 1}</span><button type="button" onClick={() => { const next = [...value]; next.splice(index, 1); onChange(next, path); }} className="text-sm font-semibold text-rose-700">Remove</button></div><DraftFields value={item} path={[...path, index]} onChange={(entry) => { const next = [...value]; next[index] = entry; onChange(next, path); }}/></div>)}<button type="button" onClick={() => onChange([...value, value.length ? emptyLike(value[0]) : ''], path)} className="rounded-lg border border-dashed border-slate-300 px-3 py-2 text-sm font-semibold text-[#2449A3]">Add {humanize(path.at(-1) || 'item')}</button></div>;
  if (value && typeof value === 'object') return <div className="grid gap-4 md:grid-cols-2">{Object.entries(value).map(([key, entry]) => <label key={key} className={`block text-sm font-medium text-slate-700 ${Array.isArray(entry) || (entry && typeof entry === 'object') || (typeof entry === 'string' && entry.length > 100) ? 'md:col-span-2' : ''}`}><span className="mb-1.5 block">{humanize(key)}</span>{Array.isArray(entry) || (entry && typeof entry === 'object') ? <div className="rounded-xl border border-slate-200 p-4"><DraftFields value={entry} path={[...path, key]} onChange={(next) => onChange(setAtPath(value, [key], next), path)}/></div> : typeof entry === 'boolean' ? <select value={String(entry)} onChange={(event) => onChange(setAtPath(value, [key], event.target.value === 'true'), path)} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5"><option value="true">Yes</option><option value="false">No</option></select> : typeof entry === 'string' && entry.length > 100 ? <textarea rows={4} value={entry ?? ''} onChange={(event) => onChange(setAtPath(value, [key], event.target.value), path)} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 outline-none focus:border-[#2449A3] focus:ring-2 focus:ring-blue-100"/> : <input type={typeof entry === 'number' ? 'number' : 'text'} value={entry ?? ''} onChange={(event) => onChange(setAtPath(value, [key], typeof entry === 'number' ? Number(event.target.value) : event.target.value), path)} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 outline-none focus:border-[#2449A3] focus:ring-2 focus:ring-blue-100"/>}</label>)}</div>;
  return <input value={value ?? ''} onChange={(event) => onChange(event.target.value, path)} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 outline-none focus:border-[#2449A3] focus:ring-2 focus:ring-blue-100"/>;
}
function CollectionEditor({ name, value, refresh }) {
  const isArray = Array.isArray(value);
  const [index, setIndex] = useState(null);
  const [draft, setDraft] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const edit = (i = null) => { const sample = value?.[0] || (name === 'reels' ? { id: '', title: '', description: '', platform: '', cover: '', videoUrl: '' } : { id: '', title: '', description: '', image: '' }); const next = i === null ? emptyLike(sample) : value[i]; if (i === null && next.id !== undefined) next.id = `${name}-${Date.now()}`; setIndex(i); setDraft(next); setError(''); };
  const save = async (event) => { event.preventDefault(); setBusy(true); setError(''); try { if (isArray) await saveArrayItem(name, index, draft); else await saveObjectCollection(name, draft); setDraft(null); setIndex(null); await refresh(); } catch (e) { setError(e.message); } finally { setBusy(false); } };
  const remove = async (i) => { if (!window.confirm('Permanently delete this content item?')) return; setBusy(true); try { await removeArrayItem(name, i); await refresh(); } catch (e) { setError(e.message); } finally { setBusy(false); } };
  return <section className="mb-7 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"><div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-bold text-slate-900">{collectionLabels[name]}</h2><p className="mt-1 text-sm text-slate-500">Manage the content shown on the public website.</p></div>{isArray && !['inbox', 'admissions'].includes(name) && <button onClick={() => edit()} className="rounded-lg bg-[#2449A3] px-4 py-2.5 text-sm font-bold text-white">Add item</button>}</div>{error && <p role="alert" className="mb-3 text-sm text-rose-700">{error}</p>}{isArray ? <div className="space-y-3">{(value || []).map((item, i) => <div key={item.id || i} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4"><div><p className="font-semibold">{getLabel(item)}</p><p className="text-xs text-slate-500">{item.id || item.email || `Record ${i + 1}`}</p></div><div className="flex gap-2"><button onClick={() => edit(i)} className="rounded-lg border px-3 py-2 text-sm font-semibold">Edit</button><button onClick={() => remove(i)} disabled={busy} className="rounded-lg border border-rose-100 px-3 py-2 text-sm font-semibold text-rose-700">Delete</button></div></div>)}{!value?.length && <p className="py-8 text-center text-sm text-slate-500">No records yet.</p>}</div> : <form onSubmit={save}><DraftFields value={draft || value || {}} onChange={(next) => setDraft(next)}/><button disabled={busy} className="mt-5 rounded-lg bg-[#2449A3] px-5 py-2.5 text-sm font-bold text-white">Save changes</button></form>}{isArray && draft !== null && <div className="fixed inset-0 z-40 grid place-items-center overflow-hidden bg-slate-950/45 p-4"><form onSubmit={save} className="my-5 flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"><div className="sticky top-0 z-10 flex shrink-0 items-center justify-between border-b border-slate-100 bg-white px-6 py-4"><h3 className="text-xl font-bold">{index === null ? 'Add' : 'Edit'} {collectionLabels[name]}</h3><button type="button" onClick={() => setDraft(null)} className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100">Close</button></div><div className="min-h-0 flex-1 overflow-y-auto px-6 py-5"><DraftFields value={draft} onChange={(next) => setDraft(next)}/></div><div className="sticky bottom-0 z-10 flex shrink-0 items-center justify-between gap-4 border-t border-slate-100 bg-white px-6 py-4">{error ? <p role="alert" className="text-sm text-rose-700">{error}</p> : <span className="text-sm text-slate-500">Changes save to the website.</span>}<button disabled={busy} className="shrink-0 rounded-lg bg-[#2449A3] px-5 py-2.5 text-sm font-bold text-white disabled:opacity-60">{busy ? 'SavingÃ¢â‚¬Â¦' : 'Save and publish'}</button></div></form></div>}</section>;
}
function ContentEditor({ section, content, onRefresh }) {
  return <><div className="mb-7"><p className="text-[11px] font-bold uppercase tracking-[.18em] text-[#2449A3]">Content manager</p><h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">{section.label}</h1><p className="mt-2 text-sm text-slate-500">Edit labeled fields and nested content below.</p></div>{section.collections.map((name) => <CollectionEditor key={name} name={name} value={content[name]} refresh={onRefresh}/>)}</>;
}
export function AdminDashboard() {
  const content = useContentSnapshot();
  const [active, setActive] = useState('overview');
  const [authenticated, setAuthenticated] = useState(null);
  const [apiError, setApiError] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();
  const section = useMemo(() => sections.find((item) => item.id === active) || sections[0], [active]);

  useEffect(() => {
    api.session().then(async () => {
      setAuthenticated(true);
      try { await loadAdminContent(); } catch (error) { setApiError(error.message); }
    }).catch(() => { setAuthenticated(false); navigate('/admin/login', { replace: true }); });
  }, [navigate]);

  const logout = async () => {
    try { await api.logout(); } finally { navigate('/', { replace: true }); }
  };
  if (authenticated === null) return <div className="grid min-h-screen place-items-center bg-[#f4f6fa] text-sm font-semibold text-slate-500">Checking administrator sessionÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¦</div>;
  if (!authenticated) return <Navigate to="/admin/login" replace/>;

  return <div className="min-h-screen bg-[#f4f6fa] text-slate-900"><AdminHeader onLogout={logout}/><div className="mx-auto flex max-w-[1680px]"><aside className={`fixed inset-y-[72px] left-0 z-20 w-[270px] border-r border-slate-200 bg-white transition-transform lg:sticky lg:top-[72px] lg:z-10 lg:block lg:h-[calc(100vh-72px)] lg:translate-x-0 ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}><div className="flex h-full flex-col px-3 py-5"><p className="px-3 pb-3 text-[10px] font-bold uppercase tracking-[.18em] text-slate-400">Manage website</p><nav className="min-h-0 flex-1 space-y-1 overflow-y-auto">{sections.map((item) => <button key={item.id} onClick={() => { setActive(item.id); setMobileOpen(false); }} className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] font-semibold transition ${section.id === item.id ? 'bg-blue-50 text-[#2449A3]' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}>{item.label}{section.id === item.id && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#2449A3]"/>}</button>)}</nav><div className="mt-4 border-t border-slate-100 pt-3"><button onClick={logout} className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold text-slate-600 transition hover:bg-rose-50 hover:text-rose-700"><span className="grid h-7 w-7 place-items-center rounded-lg bg-slate-100">ÃƒÂ¢Ã¢â‚¬Â Ã‚Âª</span>Log out</button></div></div></aside>{mobileOpen && <button aria-label="Close admin menu" onClick={() => setMobileOpen(false)} className="fixed inset-0 z-10 bg-slate-950/30 lg:hidden"/>}<main className="min-w-0 flex-1 px-4 py-6 sm:px-7 sm:py-8 lg:px-10"><button onClick={() => setMobileOpen((open) => !open)} className="mb-5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold lg:hidden">ÃƒÂ¢Ã‹Å“Ã‚Â° Menu</button><div className="mx-auto max-w-[1280px]">{apiError && <p role="alert" className="mb-5 rounded-xl bg-rose-50 p-4 text-sm font-semibold text-rose-700">{apiError}</p>}{section.id === 'overview' ? <Overview content={content} onSelect={setActive}/> : <ContentEditor key={section.id} section={section} content={content} onRefresh={loadAdminContent}/>}</div></main></div></div>;
}
