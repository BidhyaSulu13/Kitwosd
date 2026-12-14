import { useCallback, useEffect, useMemo, useState } from 'react';
import { SITE_INFO } from '../../data/kitwosd';
import { adminRequest } from '../../utils/api';
import AdminCrudPanel from './AdminCrudPanel';
import AdminSubmissionsPanel from './AdminSubmissionsPanel';

const NAV_GROUPS = [
  {
    title: 'Workspace',
    items: [
      { id: 'overview', label: 'Overview' },
      { id: 'admissions', label: 'Admissions' },
      { id: 'contacts', label: 'Contacts' },
    ],
  },
  {
    title: 'Content Management',
    items: [
      { id: 'services', label: 'Services' },
      { id: 'courses', label: 'Courses' },
      { id: 'articles', label: 'Blog' },
      { id: 'events', label: 'Events' },
      { id: 'team', label: 'Team' },
    ],
  },
];

export default function AdminDashboard({ token, onLogout }) {
  const [activeTab, setActiveTab] = useState('overview');
  const [counts, setCounts] = useState({});
  const [items, setItems] = useState([]);
  const [recentAdmissions, setRecentAdmissions] = useState([]);
  const [recentContacts, setRecentContacts] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const overview = await adminRequest('/api/admin/overview', token);
      setCounts(overview.counts || {});

      if (activeTab === 'overview') {
        const [adm, con] = await Promise.all([
          adminRequest('/api/admin/admissions', token),
          adminRequest('/api/admin/contacts', token),
        ]);
        setRecentAdmissions(Array.isArray(adm) ? adm.slice(0, 5) : []);
        setRecentContacts(Array.isArray(con) ? con.slice(0, 5) : []);
      } else {
        const list = await adminRequest(`/api/admin/${activeTab}`, token);
        setItems(Array.isArray(list) ? list : []);
      }
    } catch {
      onLogout();
    } finally {
      setLoading(false);
    }
  }, [activeTab, onLogout, token]);

  useEffect(() => {
    let active = true;
    adminRequest('/api/admin/overview', token)
      .then(async (overview) => {
        if (!active) return;
        setCounts(overview.counts || {});
        if (activeTab === 'overview') {
          const [adm, con] = await Promise.all([
            adminRequest('/api/admin/admissions', token),
            adminRequest('/api/admin/contacts', token),
          ]);
          if (!active) return;
          setRecentAdmissions(Array.isArray(adm) ? adm.slice(0, 5) : []);
          setRecentContacts(Array.isArray(con) ? con.slice(0, 5) : []);
        } else {
          const list = await adminRequest(`/api/admin/${activeTab}`, token);
          if (!active) return;
          setItems(Array.isArray(list) ? list : []);
        }
        setLoading(false);
      })
      .catch(() => {
        if (active) onLogout();
      });
    return () => {
      active = false;
    };
  }, [activeTab, onLogout, token]);

  const handleUpdateStatus = async (id, status) => {
    await adminRequest(`/api/admin/${activeTab}/${id}`, token, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    });
    loadData();
  };

  const handleDelete = async (id) => {
    await adminRequest(`/api/admin/${activeTab}/${id}`, token, {
      method: 'DELETE',
    });
    loadData();
  };

  const handleCreate = async (payload) => {
    await adminRequest(`/api/admin/${activeTab}`, token, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    loadData();
  };

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) =>
      JSON.stringify(item).toLowerCase().includes(q)
    );
  }, [items, search]);

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white px-4 py-5">
      <div>
        <div className="flex items-center gap-3 px-2 pb-5 border-b border-[#E2E8F0]">
          <img
            src={SITE_INFO.logo}
            alt="Kitwosd"
            className="h-9 w-9 rounded-full border border-[#E2E8F0] object-contain"
          />
          <div>
            <p className="font-display text-sm font-bold text-[#0F172A]">Kitwosd</p>
            <p className="text-[11px] font-medium text-[#64748B]">Admin Workspace</p>
          </div>
        </div>

        <nav className="mt-5 space-y-6" aria-label="Admin navigation">
          {NAV_GROUPS.map((group) => (
            <div key={group.title}>
              <p className="px-2.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#94A3B8]">
                {group.title}
              </p>
              <div className="mt-2 space-y-1">
                {group.items.map((item) => {
                  const active = activeTab === item.id;
                  const count = counts[item.id];
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveTab(item.id);
                        setSearch('');
                        setMobileNavOpen(false);
                      }}
                      className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-left text-sm font-semibold transition ${
                        active
                          ? 'bg-[#EFF6FF] text-[#22409A]'
                          : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
                      }`}
                    >
                      <span>{item.label}</span>
                      {typeof count === 'number' && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                            active
                              ? 'bg-[#22409A] text-white'
                              : 'bg-[#F1F5F9] text-[#64748B]'
                          }`}
                        >
                          {count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>

      <div className="border-t border-[#E2E8F0] pt-4">
        <div className="rounded-xl bg-[#F8FAFC] p-3">
          <p className="truncate text-xs font-bold text-[#0F172A]">admin@gmail.com</p>
          <p className="text-[11px] text-[#64748B]">Administrator</p>
        </div>
        <div className="mt-3 flex items-center gap-2">
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-center text-xs font-bold text-[#22409A] transition hover:border-[#22409A]"
          >
            Live Site &nearr;
          </a>
          <button
            type="button"
            onClick={onLogout}
            className="flex-1 cursor-pointer rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-bold text-[#DC2626] transition hover:bg-[#FEF2F2]"
          >
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-[260px] shrink-0 border-r border-[#E2E8F0] bg-white lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#0F172A]/40 backdrop-blur-xs"
            onClick={() => setMobileNavOpen(false)}
          />
          <div className="relative z-10 h-full w-[260px] border-r border-[#E2E8F0] bg-white">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E8F0] bg-white/90 px-5 py-3.5 backdrop-blur-md lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open admin menu"
              className="rounded-lg border border-[#E2E8F0] p-2 text-[#475569] lg:hidden"
            >
              <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M3 5h14M3 10h14M3 15h14" strokeLinecap="round" />
              </svg>
            </button>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#64748B]">
                Control Center / <span className="text-[#22409A]">{activeTab}</span>
              </p>
              <h1 className="font-display text-lg font-bold capitalize text-[#0F172A]">
                {activeTab === 'overview' ? 'Dashboard Overview' : activeTab}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {activeTab !== 'overview' && (
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={`Filter ${activeTab}...`}
                className="h-9 w-48 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 text-xs text-[#0F172A] outline-none focus:border-[#22409A] focus:bg-white sm:w-64"
              />
            )}
            <button
              type="button"
              onClick={loadData}
              className="cursor-pointer rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-semibold text-[#475569] transition hover:border-[#22409A] hover:text-[#22409A]"
            >
              Refresh
            </button>
          </div>
        </header>

        <main className="flex-1 p-5 lg:p-8">
          {loading ? (
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-12 text-center text-sm text-[#64748B]">
              Loading {activeTab}...
            </div>
          ) : activeTab === 'overview' ? (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { id: 'admissions', label: 'Total Admissions', sub: 'Edu-kit enrollments' },
                  { id: 'contacts', label: 'Contact Inquiries', sub: 'Client & support messages' },
                  { id: 'courses', label: 'Active Courses', sub: 'Published training programs' },
                  { id: 'articles', label: 'Blog Articles', sub: 'The Kitwosd Journal' },
                ].map((kpi) => (
                  <button
                    key={kpi.id}
                    type="button"
                    onClick={() => setActiveTab(kpi.id)}
                    className="cursor-pointer rounded-2xl border border-[#E2E8F0] bg-white p-5 text-left shadow-xs transition hover:border-[#22409A]/40"
                  >
                    <p className="text-xs font-semibold text-[#64748B]">{kpi.label}</p>
                    <p className="font-display mt-2 text-3xl font-bold text-[#0F172A]">
                      {counts[kpi.id] ?? 0}
                    </p>
                    <p className="mt-1 text-[11px] font-medium text-[#22409A]">{kpi.sub}</p>
                  </button>
                ))}
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-base font-bold text-[#0F172A]">
                      Recent Admissions
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('admissions')}
                      className="cursor-pointer text-xs font-bold text-[#22409A] hover:underline"
                    >
                      View all
                    </button>
                  </div>
                  <div className="mt-4 space-y-3">
                    {recentAdmissions.length === 0 ? (
                      <p className="text-xs text-[#64748B]">No admissions submitted yet.</p>
                    ) : (
                      recentAdmissions.map((adm) => (
                        <div
                          key={adm.id}
                          className="flex items-center justify-between rounded-xl border border-[#F1F5F9] bg-[#F8FAFC] px-4 py-3"
                        >
                          <div>
                            <p className="text-sm font-semibold text-[#0F172A]">{adm.name}</p>
                            <p className="text-xs text-[#64748B]">
                              {(adm.courses || []).join(', ')} · {adm.shift}
                            </p>
                          </div>
                          <span className="rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-[11px] font-bold uppercase text-[#22409A]">
                            {adm.status}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </section>

                <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-base font-bold text-[#0F172A]">
                      Recent Contact Inquiries
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('contacts')}
                      className="cursor-pointer text-xs font-bold text-[#22409A] hover:underline"
                    >
                      View all
                    </button>
                  </div>
                  <div className="mt-4 space-y-3">
                    {recentContacts.length === 0 ? (
                      <p className="text-xs text-[#64748B]">No contact messages yet.</p>
                    ) : (
                      recentContacts.map((con) => (
                        <div
                          key={con.id}
                          className="flex items-center justify-between rounded-xl border border-[#F1F5F9] bg-[#F8FAFC] px-4 py-3"
                        >
                          <div className="min-w-0 pr-3">
                            <p className="truncate text-sm font-semibold text-[#0F172A]">{con.name}</p>
                            <p className="truncate text-xs text-[#64748B]">{con.message}</p>
                          </div>
                          <span className="shrink-0 rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-[11px] font-bold uppercase text-[#475569]">
                            {con.status}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </section>
              </div>
            </div>
          ) : activeTab === 'admissions' || activeTab === 'contacts' ? (
            <AdminSubmissionsPanel
              type={activeTab}
              items={filteredItems}
              onUpdateStatus={handleUpdateStatus}
              onDelete={handleDelete}
            />
          ) : (
            <AdminCrudPanel
              resource={activeTab}
              items={filteredItems}
              onCreate={handleCreate}
              onDelete={handleDelete}
            />
          )}
        </main>
      </div>
    </div>
  );
}
