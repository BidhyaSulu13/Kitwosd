import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { AnimatePresence, motion } from 'motion/react';

const SCRAMBLE_GLYPHS = '.:·,;_';

function useScrambleText(text, active) {
  const [display, setDisplay] = useState(text);

  useEffect(() => {
    if (!active) return undefined;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return undefined;

    const chars = text.split('');
    const thresholds = chars.map((_, i) => 0.7 * (i / Math.max(1, chars.length)) + 0.3 * Math.random());
    const state = { p: 0 };
    const tween = gsap.to(state, {
      p: 1,
      duration: 0.55,
      ease: 'power2.out',
      onUpdate: () => {
        const out = chars
          .map((ch, i) => {
            if (ch === ' ' || state.p >= thresholds[i]) return ch;
            return SCRAMBLE_GLYPHS[(Math.random() * SCRAMBLE_GLYPHS.length) | 0];
          })
          .join('');
        setDisplay(out);
      },
      onComplete: () => setDisplay(text),
    });
    return () => tween.kill();
  }, [text, active]);

  return display;
}

const EVENT_DAY_FORMATTER = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

function formatEventDay(date, fallback) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) return fallback;
  return EVENT_DAY_FORMATTER.format(new Date(`${date}T00:00:00Z`));
}

function getEventDays(startDate, endDate) {
  const start = Date.parse(`${startDate}T00:00:00Z`);
  const end = Date.parse(`${endDate}T00:00:00Z`);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) return 1;
  return Math.floor((end - start) / 86400000) + 1;
}

function EventSchedule({ event, formatDate }) {
  const startDate = event.startDate || '';
  const endDate = event.endDate || startDate;
  const startFallback = formatDate(event);
  const endFallback = event.endDate
    ? formatDate({ ...event, startDate: event.endDate, endDate: event.endDate, date: event.endDate })
    : startFallback;
  const schedule = [
    { label: 'Start day', value: formatEventDay(startDate, startFallback) },
    { label: 'End day', value: formatEventDay(endDate, endFallback) },
    { label: 'Total days', value: String(getEventDays(startDate || endDate, endDate)) },
  ];

  return (
    <div aria-label="Event schedule" className="group/schedule mt-3 grid grid-cols-3 gap-2 rounded-2xl border border-slate-200/80 bg-slate-50 px-3 py-3 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#22409A] hover:bg-[#22409A] hover:shadow-[0_14px_30px_-18px_rgba(15,35,91,0.65)] sm:px-4">
      {schedule.map(({ label, value }) => (
        <div key={label} className="min-w-0 border-r border-slate-200 pr-2 last:border-0 last:pr-0 transition-colors duration-300 group-hover/schedule:border-white/25">
          <span className="block text-[9px] font-bold uppercase tracking-[0.1em] text-slate-500 transition-colors duration-300 group-hover/schedule:text-blue-100">{label}</span>
          <span className="mt-1 block truncate text-[11px] font-bold text-slate-800 transition-colors duration-300 group-hover/schedule:text-white">{value}</span>
        </div>
      ))}
    </div>
  );
}

export default function EventIndex({
  active,
  events,
  albumIds,
  statusFilter,
  searchQuery,
  formatDate,
  onStatusChange,
  onSearchChange,
  onOpenGallery,
  onOpenEventAlbum,
  onRegisterEvent,
  onSelectEvent,
  registerCard,
  onHoverCard,
  onLeaveCard,
}) {
  const scrambledLead = useScrambleText('Workshops & Sprints ', active);
  const scrambledSub = useScrambleText('A curated index of hands-on builds and community sessions.', active);

  return (
    <section className="mx-auto max-w-[1320px] px-4 pb-20 pt-12 sm:px-8 lg:px-10">
      <div className="mx-auto max-w-2xl text-center">
        <h1 className="font-display mt-3 text-2xl font-bold tracking-[-0.03em] text-[#0F172A] sm:text-4xl">
          {scrambledLead}
          <span className="font-serif font-normal italic text-[#22409A]">{scrambledSub}</span>
        </h1>
        {/* <p className="mt-3 text-sm text-slate-600">
          Hands-on engineering workshops, design critiques, and live cohorts in Lalitpur &amp; online.
        </p> */}
      </div>

      <div className="mt-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white p-2.5 shadow-xs">
        <div className="flex flex-wrap items-center gap-1">
          {[
            { id: 'all', label: 'All' },
            { id: 'upcoming', label: 'Upcoming' },
            { id: 'ongoing', label: 'Ongoing' },
            { id: 'completed', label: 'Completed' },
          ].map((f) => {
            const isActive = statusFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => onStatusChange(f.id)}
                className={`relative rounded-xl px-3.5 py-2 text-xs font-bold transition-colors ${isActive ? 'text-white' : 'text-slate-600 hover:text-slate-900'
                  }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="events-active-tab"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-xl bg-[#22409A] shadow-xs"
                  />
                )}
                <span className="relative z-10">{f.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search sessions..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-xs font-medium text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#22409A] focus:bg-white sm:w-56"
          />
          <button
            type="button"
            onClick={onOpenGallery}
            aria-label="Open event photo albums"
            title="Event Photo Albums"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-[#22409A] shadow-2xs transition hover:border-[#22409A]/40 hover:bg-[#EEF3FB]"
          >
            <svg
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-4 w-4"
              aria-hidden="true"
            >
              <rect x="2.5" y="3.5" width="15" height="13" rx="2.5" />
              <circle cx="7" cy="8" r="1.4" />
              <path d="m17.5 13-4.2-4.2-6.8 6.7" />
            </svg>
            <span>Gallery</span>
          </button>
        </div>
      </div>

      <motion.div layout className="mt-10 grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        <AnimatePresence mode="popLayout">
          {events.map((event, idx) => (
            <motion.article
              layout
              key={event.id}
              ref={(el) => {
                if (el) registerCard(event.id, {});
              }}
              initial={{ opacity: 0, y: 34, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{
                duration: 0.7,
                delay: 0.08 + (idx % 3) * 0.065 + Math.floor(idx / 3) * 0.045,
                ease: [0.16, 1, 0.3, 1],
              }}
              onClick={() => onSelectEvent(event)}
              onPointerEnter={(e) => onHoverCard(event.id, e, e.currentTarget)}
              onPointerMove={(e) => onHoverCard(event.id, e, e.currentTarget)}
              onPointerLeave={() => onLeaveCard(event.id)}
              className="group cursor-pointer [@media(pointer:fine)]:cursor-none"
            >
              <div className="relative aspect-video overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-100 shadow-xs transition-all duration-500 ease-out group-hover:-translate-y-1.5 group-hover:border-[#22409A]/35 group-hover:shadow-[0_24px_48px_-24px_rgba(34,64,154,0.38)]">
                <img
                  src={event.image}
                  alt={event.imageAlt || event.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-full"
                />
                <span className="absolute left-3 top-3 inline-flex items-center rounded-lg bg-white/90 px-2.5 py-1 text-[11px] font-bold text-[#0F172A] shadow-sm backdrop-blur-md">
                  {event.format || 'Event'}
                </span>
                {event.status === 'ongoing' && (
                  <span className="absolute right-3 top-3 inline-flex items-center rounded-lg bg-[#22409A]/90 px-2.5 py-1 text-[11px] font-bold text-white shadow-sm backdrop-blur-md">
                    Ongoing
                  </span>
                )}
              </div>

              <div className="mt-3.5 flex items-baseline justify-between gap-3">
                <h2 className="font-display text-[15px] font-bold text-[#0F172A] transition-colors group-hover:text-[#22409A]">
                  {event.title}
                </h2>
                <span className="shrink-0 text-xs font-semibold text-slate-500">
                  {formatDate(event)}
                </span>
              </div>
              <EventSchedule event={event} formatDate={formatDate} />
              <div className="mt-1 flex items-center justify-between gap-2">
                <p className="truncate text-xs font-medium text-slate-500">
                  {event.location || 'Lalitpur · Kitwosd'}
                </p>
                {event.status === 'completed' && albumIds?.has(event.id) && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenEventAlbum(event.id);
                    }}
                    className="shrink-0 rounded-full bg-[#22409A] px-3 py-1 text-[11px] font-bold text-white transition hover:bg-[#1B347F]"
                  >
                    View album →
                  </button>
                )}
                {event.status === 'completed' && !albumIds?.has(event.id) && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectEvent(event);
                    }}
                    className="shrink-0 rounded-full bg-[#22409A] px-3 py-1 text-[11px] font-bold text-white transition hover:bg-[#1B347F]"
                  >
                    View details →
                  </button>
                )}
                {event.status === 'ongoing' && (
                  <Link
                    to={event.href || '/courses'}
                    onClick={(e) => e.stopPropagation()}
                    className="shrink-0 rounded-full bg-[#22409A] px-3 py-1 text-[11px] font-bold text-white transition hover:bg-[#1B347F]"
                  >
                    Explore courses →
                  </Link>
                )}
                {event.status === 'upcoming' && onRegisterEvent && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRegisterEvent(event);
                    }}
                    className="shrink-0 rounded-full bg-[#22409A] px-3 py-1 text-[11px] font-bold text-white transition hover:bg-[#1B347F]"
                  >
                    Register →
                  </button>
                )}
              </div>
            </motion.article>
          ))}
        </AnimatePresence>
      </motion.div>

      {events.length === 0 && (
        <div className="mt-10 rounded-3xl border border-dashed border-slate-300 bg-white py-16 text-center">
          <p className="font-display text-base font-bold text-slate-900">No sessions match your filter</p>
          <button
            type="button"
            onClick={() => {
              onStatusChange('all');
              onSearchChange('');
            }}
            className="mt-3 rounded-full bg-[#22409A] px-4 py-2 text-xs font-bold text-white"
          >
            Reset filters
          </button>
        </div>
      )}
    </section>
  );
}
