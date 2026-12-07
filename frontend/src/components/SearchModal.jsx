import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ARTICLES, CLIENTS, NAV_ITEMS, SITE_INFO, TEAM_MEMBERS } from '../data/kitwosd';
import { EASE_OUT, SPRING_SNAPPY } from '../utils/embers';
import { copyToClipboard, useDialogBehavior } from '../utils/hooks';

const CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'services', label: 'Services' },
  { id: 'courses', label: 'Courses' },
  { id: 'work', label: 'Clients & Team' },
  { id: 'pages', label: 'Navigation' },
  { id: 'direct', label: 'Direct' },
];

function HighlightMatch({ text, query }) {
  const q = query.trim();
  if (!q) return text;
  const idx = text.toLowerCase().indexOf(q.toLowerCase());
  if (idx === -1) return text;

  const before = text.slice(0, idx);
  const match = text.slice(idx, idx + q.length);
  const after = text.slice(idx + q.length);

  return (
    <>
      {before}
      <mark className="rounded-[3px] bg-[#22409A]/12 px-0.5 text-[#22409A]">{match}</mark>
      {after}
    </>
  );
}

function buildSearchIndex(navItems, siteInfo) {
  const entries = [];

  navItems.forEach((item) => {
    if (item.panel) {
      const cat = item.id === 'courses' ? 'courses' : 'services';
      const catLabel = item.id === 'courses' ? 'Course' : 'Service';

      item.panel.items.forEach((sub) => {
        entries.push({
          id: `${item.id}:${sub.id}`,
          sectionId: item.id,
          category: cat,
          categoryLabel: catLabel,
          label: sub.label,
          desc: sub.desc,
          specLabel: sub.specLabel,
          specValue: sub.specValue,
          tags: sub.tags || [],
          note: sub.note || '',
          href: sub.href || `#${item.id}`,
          actionType: 'section',
          actionLabel: `Open ${item.label}`,
        });
      });
    } else {
      entries.push({
        id: `page:${item.id}`,
        sectionId: item.id,
        category: 'pages',
        categoryLabel: 'Section',
        label: item.label,
        desc: `Jump to ${item.label} on ${siteInfo.brand}`,
        specLabel: 'Page Section',
        specValue: item.label,
        tags: [siteInfo.brand, item.href],
        note: `Navigate directly to the ${item.label} section.`,
        href: item.href,
        actionType: 'section',
        actionLabel: `Go to ${item.label}`,
      });
    }
  });

  CLIENTS.forEach((client) => {
    entries.push({
      id: `client:${client.id}`,
      sectionId: 'clients',
      category: 'work',
      categoryLabel: 'Client',
      label: client.name,
      desc: `Verified Kitwosd partner — ${client.url.replace(/^https?:\/\/|\/$/g, '')}`,
      specLabel: 'Our Clients',
      specValue: 'Live Partner',
      tags: ['Client', 'Partner'],
      note: `Official Kitwosd client: ${client.name}`,
      href: client.url,
      actionType: 'external',
      actionLabel: 'Visit Client',
    });
  });

  TEAM_MEMBERS.forEach((member) => {
    const focusLine = member.skills.join(' · ');
    entries.push({
      id: `team:${member.id}`,
      sectionId: 'team',
      category: 'work',
      categoryLabel: 'Team',
      label: member.name,
      desc: `${member.role} · ${focusLine}`,
      specLabel: 'Engineering Team',
      specValue: member.role,
      tags: member.skills,
      note: `${member.role} at ${siteInfo.brand} · ${focusLine}`,
      href: '/about',
      actionType: 'section',
      actionLabel: 'Meet Team',
    });
  });

  ARTICLES.forEach((article) => {
    entries.push({
      id: `article:${article.id}`,
      sectionId: 'blog',
      category: 'work',
      categoryLabel: 'Article',
      label: article.title,
      desc: article.excerpt,
      specLabel: `${article.category} · ${article.readTime}`,
      specValue: article.date,
      tags: [article.category, article.readTime],
      note: article.excerpt,
      href: '#blog',
      actionType: 'section',
      actionLabel: 'Read Articles',
    });
  });

  entries.push(
    {
      id: 'direct:phone',
      sectionId: 'footer',
      category: 'direct',
      categoryLabel: 'Direct',
      label: `Call ${siteInfo.phoneDisplay}`,
      desc: 'Free IT & tech consultation line',
      specLabel: 'Phone Support',
      specValue: siteInfo.phoneDisplay,
      tags: ['Support', 'Toll-Free Inquiry', 'Tel'],
      note: 'Speak directly with the Kitwosd team about services or training.',
      href: siteInfo.phoneHref,
      actionType: 'link',
      actionLabel: 'Dial number',
    },
    {
      id: 'direct:email',
      sectionId: 'footer',
      category: 'direct',
      categoryLabel: 'Direct',
      label: `Copy ${siteInfo.email}`,
      desc: 'Copy official Kitwosd email address to clipboard',
      specLabel: 'Email',
      specValue: siteInfo.email,
      tags: ['Email', 'Inquiries', 'Clipboard'],
      note: 'Copy the contact email or launch your default mail client.',
      href: `mailto:${siteInfo.email}`,
      actionType: 'copy-email',
      actionLabel: 'Copy email',
    },
    {
      id: 'direct:map',
      sectionId: 'footer',
      category: 'direct',
      categoryLabel: 'Direct',
      label: 'Office Location · Lalitpur',
      desc: siteInfo.address,
      specLabel: 'Directions',
      specValue: 'Google Maps',
      tags: ['Lalitpur', 'Bagmati Province 44700', 'Maps'],
      note: siteInfo.address,
      href: siteInfo.mapUrl,
      actionType: 'external',
      actionLabel: 'Open Maps',
    }
  );

  return entries;
}

function SearchDialog({ onClose, navItems, siteInfo, onSelectSection }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [copiedNotice, setCopiedNotice] = useState(false);

  const inputRef = useRef(null);
  const itemRefs = useRef(new Map());
  const copyTimerRef = useRef(null);

  useDialogBehavior(true, onClose, inputRef);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const allEntries = useMemo(
    () => buildSearchIndex(navItems, siteInfo),
    [navItems, siteInfo]
  );

  const filteredEntries = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allEntries.filter((entry) => {
      if (category !== 'all' && entry.category !== category) return false;
      if (!q) return true;
      const haystack = [
        entry.label,
        entry.desc,
        entry.specValue,
        entry.categoryLabel,
        entry.note,
        ...entry.tags,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [allEntries, category, query]);

  const safeIndex =
    filteredEntries.length > 0 ? Math.min(selectedIndex, filteredEntries.length - 1) : -1;
  const activeEntry = safeIndex >= 0 ? filteredEntries[safeIndex] : null;

  const scrollItemIntoView = (idx) => {
    const target = filteredEntries[idx];
    if (!target) return;
    itemRefs.current.get(target.id)?.scrollIntoView({ block: 'nearest' });
  };

  const executeEntry = async (entry) => {
    if (!entry) return;

    if (entry.actionType === 'copy-email') {
      await copyToClipboard(siteInfo.email);
      setCopiedNotice(true);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => {
        setCopiedNotice(false);
        onClose();
      }, 650);
      return;
    }

    if (entry.actionType === 'external') {
      window.open(entry.href, '_blank', 'noopener,noreferrer');
      onClose();
      return;
    }

    if (entry.actionType === 'link') {
      window.location.assign(entry.href);
      onClose();
      return;
    }

    if (onSelectSection) {
      onSelectSection(entry.sectionId);
    } else if (entry.href?.startsWith('#')) {
      document.getElementById(entry.href.slice(1))?.scrollIntoView({ behavior: 'smooth' });
    }
    onClose();
  };

  const handleKeyDown = (e) => {
    if (!filteredEntries.length) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const next = (safeIndex + 1) % filteredEntries.length;
      setSelectedIndex(next);
      scrollItemIntoView(next);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const prev = (safeIndex - 1 + filteredEntries.length) % filteredEntries.length;
      setSelectedIndex(prev);
      scrollItemIntoView(prev);
    } else if (e.key === 'Enter' && activeEntry) {
      e.preventDefault();
      executeEntry(activeEntry);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-start justify-center px-3 pt-4 sm:px-4 sm:pt-20"
      role="dialog"
      aria-modal="true"
      aria-label={`Search ${siteInfo.brand}`}
      onKeyDown={handleKeyDown}
    >
      {/* Backdrop scrim */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        onClick={onClose}
        className="fixed inset-0 bg-[#0F172A]/35 backdrop-blur-[6px]"
        aria-hidden="true"
      />

      {/* Modal shell */}
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: -12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.975, y: -8 }}
        transition={{ type: 'spring', stiffness: 420, damping: 32, mass: 0.74 }}
        className="relative z-10 w-full max-w-[820px] overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-[0_34px_84px_-22px_rgba(15,23,42,0.28)]"
      >
        {/* Search Input Row */}
        <div className="flex items-center gap-3 border-b border-[#E2E8F0] px-5 py-3.5">
          <svg
            viewBox="0 0 20 20"
            className="h-5 w-5 shrink-0 text-[#22409A]"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="9" cy="9" r="6" />
            <path d="m14 14 3.5 3.5" />
          </svg>

          <input
            ref={inputRef}
            type="text"
            inputMode="search"
            enterKeyHint="search"
            autoComplete="off"
            spellCheck={false}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder="Search services, courses, clients, team, or Lalitpur office..."
            className="w-full bg-transparent font-sans text-[16px] text-[#0F172A] placeholder:text-[#64748B]/75 focus:outline-none sm:text-[15px]"
          />

          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setSelectedIndex(0);
                inputRef.current?.focus();
              }}
              className="shrink-0 rounded-md px-2 py-1 text-[11.5px] font-semibold text-[#64748B] transition-colors hover:bg-[#F8FAFC] hover:text-[#22409A]"
            >
              Clear
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-1 text-[11px] font-bold tracking-wider text-[#64748B] transition-colors hover:border-[#22409A]/40 hover:text-[#22409A]"
          >
            ESC
          </button>
        </div>

        {/* Category Filter Bar */}
        <div className="flex items-center gap-1.5 overflow-x-auto border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2">
          {CATEGORIES.map((cat) => {
            const isActive = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setCategory(cat.id);
                  setSelectedIndex(0);
                  inputRef.current?.focus();
                }}
                className={`relative rounded-lg px-3 py-1 font-display text-[12px] font-bold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A] ${
                  isActive ? 'text-white' : 'text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="kw-search-tab"
                    transition={SPRING_SNAPPY}
                    className="absolute inset-0 rounded-lg bg-[#22409A]"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10">{cat.label}</span>
              </button>
            );
          })}

          <span className="ml-auto hidden pl-3 text-[11.5px] font-medium tabular-nums text-[#64748B] sm:inline">
            {filteredEntries.length} {filteredEntries.length === 1 ? 'result' : 'results'}
          </span>
        </div>

        {/* Split Results + Contextual Spec Preview */}
        {filteredEntries.length > 0 ? (
          <div className="grid max-h-[min(56svh,430px)] grid-cols-12">
            {/* Left: Scrollable Results */}
            <div
              className="col-span-12 space-y-1 overflow-y-auto p-3 md:col-span-7"
              role="listbox"
              aria-label="Search results"
            >
              {filteredEntries.map((entry, idx) => {
                const isSelected = idx === safeIndex;
                return (
                  <button
                    key={entry.id}
                    ref={(el) => {
                      if (el) itemRefs.current.set(entry.id, el);
                      else itemRefs.current.delete(entry.id);
                    }}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onMouseEnter={() => setSelectedIndex(idx)}
                    onClick={() => executeEntry(entry)}
                    className="relative flex w-full items-start justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A]"
                  >
                    {isSelected && (
                      <motion.span
                        layoutId="kw-search-row"
                        transition={SPRING_SNAPPY}
                        className="pointer-events-none absolute inset-0 rounded-xl bg-[#F8FAFC]"
                        aria-hidden="true"
                      />
                    )}
                    {isSelected && (
                      <motion.span
                        layoutId="kw-search-accent"
                        transition={SPRING_SNAPPY}
                        className="pointer-events-none absolute bottom-2.5 left-1 top-2.5 w-[2px] rounded-full bg-[#22409A]"
                        aria-hidden="true"
                      />
                    )}

                    <div className="relative z-10 min-w-0">
                      <div
                        className={`font-display text-[14px] font-bold ${
                          isSelected ? 'text-[#22409A]' : 'text-[#0F172A]'
                        }`}
                      >
                        <HighlightMatch text={entry.label} query={query} />
                      </div>
                      <div className="mt-0.5 line-clamp-1 text-[12px] leading-snug text-[#64748B]">
                        <HighlightMatch text={entry.desc} query={query} />
                      </div>
                    </div>

                    <span
                      className={`relative z-10 mt-0.5 shrink-0 rounded-md border px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-wider ${
                        isSelected
                          ? 'border-[#22409A]/25 bg-white text-[#22409A]'
                          : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]'
                      }`}
                    >
                      {entry.categoryLabel}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Right: Live Detail Preview */}
            <div className="hidden flex-col justify-between border-l border-[#E2E8F0] bg-[#F8FAFC] p-5 md:col-span-5 md:flex">
              {activeEntry && (
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={activeEntry.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.16, ease: EASE_OUT }}
                    className="flex h-full flex-col justify-between"
                  >
                    <div>
                      <span className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#64748B]">
                        {activeEntry.specLabel}
                      </span>
                      <div className="mt-1 font-display text-[17px] font-bold leading-snug text-[#0F172A]">
                        {activeEntry.specValue}
                      </div>

                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {activeEntry.tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1 text-[11.5px] font-semibold text-[#0F172A]"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>

                      <p className="mt-3.5 text-[12.5px] leading-relaxed text-[#64748B]">
                        {activeEntry.note}
                      </p>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-[#E2E8F0] pt-3">
                      <span className="text-[12px] font-semibold text-[#22409A]">
                        {copiedNotice && activeEntry.actionType === 'copy-email'
                          ? 'Copied to clipboard!'
                          : activeEntry.actionLabel}
                      </span>
                      <span className="rounded border border-[#E2E8F0] bg-white px-2 py-0.5 text-[10.5px] font-bold text-[#64748B]">
                        Enter
                      </span>
                    </div>
                  </motion.div>
                </AnimatePresence>
              )}
            </div>
          </div>
        ) : (
          <div className="px-6 py-12 text-center">
            <p className="font-display text-[15px] font-bold text-[#0F172A]">
              No matches for “{query}”
            </p>
            <p className="mt-1 text-[13px] text-[#64748B]">
              Try searching for Web Development, MERN Stack, Flutter, Nepal Recycle, or Lalitpur.
            </p>
          </div>
        )}

        {/* Footer Keyboard Legend */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] bg-white px-5 py-2.5 text-[11.5px] text-[#64748B]">
          <div className="hidden items-center gap-4 sm:flex">
            <span>↑↓ Navigate</span>
            <span>Enter Open</span>
            <span>Esc Close</span>
          </div>
          <span className="text-[11.5px] font-medium tabular-nums text-[#64748B] sm:hidden">
            {filteredEntries.length} {filteredEntries.length === 1 ? 'result' : 'results'}
          </span>
          <span className="font-medium text-[#0F172A]">{siteInfo.brand}</span>
        </div>
      </motion.div>
    </div>
  );
}

export default function SearchModal({
  open,
  onClose,
  navItems = NAV_ITEMS,
  siteInfo = SITE_INFO,
  onSelectSection,
}) {
  return (
    <AnimatePresence>
      {open && (
        <SearchDialog
          onClose={onClose}
          navItems={navItems}
          siteInfo={siteInfo}
          onSelectSection={onSelectSection}
        />
      )}
    </AnimatePresence>
  );
}
