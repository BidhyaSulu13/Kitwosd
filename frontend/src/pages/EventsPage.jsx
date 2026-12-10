import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Link } from 'react-router-dom';
import { MEDIA } from '../data/kitwosd';

const EVENT_STATUSES = [
  { id: 'upcoming', label: 'Upcoming', detail: 'Upcoming events' },
  { id: 'ongoing', label: 'Ongoing', detail: 'Happening now' },
  { id: 'completed', label: 'Completed', detail: 'Event history' },
];

const EVENT_DATE_FORMATTER = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

function formatEventDate(date) {
  return EVENT_DATE_FORMATTER.format(new Date(`${date}T00:00:00Z`));
}

function getWorkshopDuration(startDate, endDate) {
  const millisecondsPerDay = 24 * 60 * 60 * 1000;
  const start = Date.parse(`${startDate}T00:00:00Z`);
  const end = Date.parse(`${endDate}T00:00:00Z`);

  return Math.floor((end - start) / millisecondsPerDay) + 1;
}

const EVENTS = [
  {
    id: 'web-foundations',
    status: 'upcoming',
    format: 'Workshop',
    title: 'Build Your First Web Portfolio',
    description:
      'A practical workshop to shape your first project into a polished, shareable portfolio.',
    date: '16 January 2027 · 10:00 AM',
    startDate: '2027-01-16',
    endDate: '2027-01-16',
    time: '10:00 AM',
    location: 'Lalitpur · In person',
    image: MEDIA.dualLaptops,
    imageAlt: 'Learners working together around a laptop',
    action: 'Register interest',
    href: '/contact',
  },
  {
    id: 'creative-code-lab',
    status: 'ongoing',
    format: 'Workshop',
    title: 'Digital Skills Studio',
    description:
      'An active, guided learning sprint covering useful digital tools and practical web skills.',
    date: '08–20 December 2026 · In progress',
    startDate: '2026-12-08',
    endDate: '2026-12-20',
    location: 'Kitwosd · Lalitpur',
    image: MEDIA.cohortLab,
    imageAlt: 'A group collaborating during a learning session',
    action: 'Explore courses',
    href: '/courses',
  },
  {
    id: 'digital-confidence',
    status: 'completed',
    format: 'Webinar',
    title: 'Digital Confidence: Everyday Tools',
    description:
      'A sample webinar highlight about choosing useful digital tools and building confident habits.',
    date: '21 November 2026',
    location: 'Online',
    image: MEDIA.studioWide,
    imageAlt: 'A team sharing ideas in a workshop setting',
    action: 'See photo highlights',
    href: '#event-gallery',
  },
  {
    id: 'designing-first-screen',
    status: 'completed',
    format: 'Workshop',
    title: 'Designing for the First Screen',
    description:
      'A sample hands-on session about clear layouts, useful interfaces, and thoughtful design.',
    date: '26 September 2026',
    startDate: '2026-09-26',
    endDate: '2026-09-26',
    location: 'Lalitpur · In person',
    image: MEDIA.tableCollab,
    imageAlt: 'Colleagues discussing ideas around a table',
    action: 'See photo highlights',
    href: '#event-gallery',
  },
  {
    id: 'portfolio-sprint',
    status: 'completed',
    format: 'Workshop',
    title: 'Portfolio Sprint',
    description:
      'A sample workshop highlight focused on shaping project work into a clear portfolio story.',
    date: '14 June 2026',
    startDate: '2026-06-14',
    endDate: '2026-06-14',
    location: 'Kitwosd · Lalitpur',
    image: MEDIA.cohortLab,
    imageAlt: 'Learners collaborating at a shared workspace',
    action: 'See photo highlights',
    href: '#event-gallery',
  },
];

const EVENT_PHOTOS = [
  {
    id: 'ideas-in-motion',
    title: 'Ideas in motion',
    category: 'Workshop moments',
    image: MEDIA.studioWide,
    imageAlt: 'A team exchanging ideas during a collaborative session',
  },
  {
    id: 'learning-together',
    title: 'Learning together',
    category: 'Learning moments',
    image: MEDIA.cohortLab,
    imageAlt: 'Learners sharing a workspace',
  },
  {
    id: 'shared-perspective',
    title: 'A shared perspective',
    category: 'Community moments',
    image: MEDIA.tableCollab,
    imageAlt: 'Colleagues discussing ideas around a table',
  },
  {
    id: 'hands-on-learning',
    title: 'Hands-on learning',
    category: 'Workshop moments',
    image: MEDIA.dualLaptops,
    imageAlt: 'Learners working through a practical activity',
  },
];

const EVENT_GALLERIES = {
  'designing-first-screen': ['shared-perspective', 'hands-on-learning'],
  'portfolio-sprint': ['learning-together', 'ideas-in-motion'],
};

function ArrowIcon({ className = 'h-4 w-4' }) {
  return (
    <svg
      viewBox="0 0 20 20"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3.5 10h12" />
      <path d="m10 4.5 5.5 5.5-5.5 5.5" />
    </svg>
  );
}

function CalendarIcon() {
  return (
    <svg
      viewBox="0 0 20 20"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="4.5" width="14" height="13" rx="2" />
      <path d="M6.5 2.5v4M13.5 2.5v4M3 8.5h14" />
    </svg>
  );
}

function EventCard({ event, index, onShowHighlights }) {
  const isLive = event.status === 'ongoing';
  const isWorkshop = event.format === 'Workshop';
  const durationDays = isWorkshop
    ? getWorkshopDuration(event.startDate, event.endDate)
    : 0;

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 22, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 14 }}
      whileHover={{ y: -5, transition: { duration: 0.22, ease: 'easeOut' } }}
      transition={{ duration: 0.42, delay: index * 0.07 }}
      className="group overflow-hidden rounded-[22px] border border-[#E2E8F0] bg-white shadow-[0_16px_48px_-36px_rgba(15,23,42,0.42)] transition-shadow duration-300 hover:shadow-[0_24px_54px_-34px_rgba(34,64,154,0.3)]"
    >
      <div className="relative aspect-[1.7] overflow-hidden bg-[#E8EEF8]">
        <img
          src={event.image}
          alt={event.imageAlt}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#101C39]/50 via-transparent to-[#101C39]/10" />
        <span className="absolute left-4 top-4 inline-flex items-center gap-2 rounded-full border border-white/35 bg-[#0F172A]/55 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-white backdrop-blur-md">
          {isLive && (
            <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#86EFAC] opacity-70 motion-reduce:animate-none" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#4ADE80]" />
            </span>
          )}
          {event.format}
        </span>
        <span className="absolute right-4 top-4 rounded-full border border-white/35 bg-white/90 px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.13em] text-[#22409A] backdrop-blur">
          Sample
        </span>
      </div>
      <div className="p-5 sm:p-6">
        {!isWorkshop && (
          <div className="flex items-center gap-2 text-xs font-semibold text-[#64748B]">
            <CalendarIcon />
            <span>{event.date}</span>
          </div>
        )}
        <h3
          className={`${isWorkshop ? 'mt-0' : 'mt-4'} font-display text-xl font-bold leading-tight tracking-[-0.035em] text-[#0F172A] sm:text-[22px]`}
        >
          {event.title}
        </h3>
        {isWorkshop && (
          <div
            role="group"
            aria-label="Workshop schedule details"
            tabIndex={0}
            className="group/schedule relative mt-4 rounded-[14px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5279D0] focus-visible:ring-offset-2"
          >
            <motion.div
              whileHover={{ y: -2, scale: 1.01 }}
              whileFocus={{ y: -2, scale: 1.01 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="grid grid-cols-2 gap-3 rounded-[14px] border border-[#E8EDF4] bg-[#F8FAFC] px-3 py-2.5 transition-all duration-300 ease-out group-hover/schedule:-translate-y-0.5 group-hover/schedule:border-[#22409A] group-hover/schedule:bg-[#22409A] group-hover/schedule:shadow-[0_12px_28px_-16px_rgba(34,64,154,0.75)]"
            >
              <div>
                <span className="block text-[9px] font-bold uppercase tracking-[0.13em] text-[#718096] transition-colors duration-300 group-hover/schedule:text-[#C7D7FF]">
                  Start date
                </span>
                <time
                  dateTime={event.startDate}
                  className="mt-1 block text-xs font-semibold text-[#172B5A] transition-colors duration-300 group-hover/schedule:text-white"
                >
                  {formatEventDate(event.startDate)}
                </time>
              </div>
              <div>
                <span className="block text-[9px] font-bold uppercase tracking-[0.13em] text-[#718096] transition-colors duration-300 group-hover/schedule:text-[#C7D7FF]">
                  End date
                </span>
                <time
                  dateTime={event.endDate}
                  className="mt-1 block text-xs font-semibold text-[#172B5A] transition-colors duration-300 group-hover/schedule:text-white"
                >
                  {formatEventDate(event.endDate)}
                </time>
              </div>
              <div className="col-span-2 flex items-center justify-between gap-2 border-t border-[#E2E8F0] pt-2 transition-colors duration-300 group-hover/schedule:border-white/25">
                <span className="text-[11px] font-bold text-[#22409A] transition-colors duration-300 group-hover/schedule:text-white">
                  {durationDays} {durationDays === 1 ? 'day' : 'days'} total
                </span>
                {(event.status === 'ongoing' || event.time) && (
                  <span className="text-[10px] font-semibold text-[#64748B] transition-colors duration-300 group-hover/schedule:text-white/75">
                    {event.status === 'ongoing' ? 'In progress' : event.time}
                  </span>
                )}
              </div>
            </motion.div>
          </div>
        )}
        <p className="mt-3 min-h-[3rem] text-sm leading-6 text-[#64748B]">
          {event.description}
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#EEF2F7] pt-4">
          <span className="text-xs font-medium text-[#64748B]">{event.location}</span>
          <Link
            to={event.href}
            onClick={(clickEvent) => {
              if (event.status === 'completed' && isWorkshop && onShowHighlights) {
                clickEvent.preventDefault();
                onShowHighlights(event);
              }
            }}
            className="group/register inline-flex items-center gap-2 rounded-full border border-transparent px-3 py-2 text-xs font-bold text-[#22409A] transition-all duration-300 hover:gap-3 hover:border-[#C9D8FA] hover:bg-[#EAF1FE] hover:text-[#172B5A] hover:shadow-[0_8px_20px_-14px_rgba(34,64,154,0.7)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A]"
          >
            {event.action}
            <ArrowIcon className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </motion.article>
  );
}

export default function EventsPage() {
  const [activeStatus, setActiveStatus] = useState('upcoming');
  const [activeFormat, setActiveFormat] = useState('All formats');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const [selectedWorkshop, setSelectedWorkshop] = useState(null);
  const [showNextEvent, setShowNextEvent] = useState(false);
  const [nextEventPinned, setNextEventPinned] = useState(false);
  const closePhotoRef = useRef(null);

  useEffect(() => {
    let closeTimer;
    const openTimer = window.setInterval(() => {
      setShowNextEvent(true);
      window.clearTimeout(closeTimer);
      closeTimer = window.setTimeout(() => setShowNextEvent(false), 4200);
    }, 10000);
    return () => {
      window.clearInterval(openTimer);
      window.clearTimeout(closeTimer);
    };
  }, []);

  useEffect(() => {
    if (!selectedPhoto) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closePhotoRef.current?.focus();
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setSelectedPhoto(null);
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [selectedPhoto]);

  const formats = ['All formats', ...new Set(EVENTS.map((event) => event.format))];
  const normalizedSearch = searchQuery.trim().toLowerCase();
  const visibleEvents = EVENTS.filter(
    (event) => {
      const matchesQuery =
        !normalizedSearch ||
        [
          event.title,
          event.description,
          event.format,
          event.date,
          event.startDate,
          event.endDate,
          event.location,
        ]
          .filter(Boolean)
          .some((value) => value.toLowerCase().includes(normalizedSearch));

      return (
        event.status === activeStatus &&
        (activeFormat === 'All formats' || event.format === activeFormat) &&
        matchesQuery
      );
    }
  );
  const showWorkshopHighlights = (event) => {
    setSelectedWorkshop(event);
    window.setTimeout(() => {
      document.getElementById('event-results')?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }, 30);
  };

  return (
    <main className="overflow-hidden bg-[#F8FAFC] pt-[var(--header-h)] text-[#0F172A]">
      <style>{`
        @keyframes kw-event-photo-drift {
          from { transform: scale(1.04) translateX(-1%); }
          to { transform: scale(1.1) translateX(1%); }
        }
        .kw-event-photo-image {
          animation: kw-event-photo-drift 12s ease-in-out infinite alternate;
        }
        @keyframes kw-event-gallery-marquee {
          to { transform: translateX(-50%); }
        }
        .kw-event-gallery-track {
          animation: kw-event-gallery-marquee 36s linear infinite;
        }
        .kw-event-gallery-track:hover,
        .kw-event-gallery-track:focus-within {
          animation-play-state: paused;
        }
        @media (prefers-reduced-motion: reduce) {
          .kw-event-photo-image { animation: none; }
          .kw-event-gallery-track { animation: none; }
        }
      `}</style>
      <div className="fixed bottom-5 right-4 z-[60] flex flex-col items-end gap-3 sm:bottom-6 sm:right-6">
        <AnimatePresence>
          {(showNextEvent || nextEventPinned) && (
            <motion.div role="status" aria-live="polite" aria-label="Upcoming event information"
              initial={{ opacity: 0, x: 24, scale: 0.94 }} animate={{ opacity: 1, x: 0, scale: 1 }} exit={{ opacity: 0, x: 16, scale: 0.96 }}
              transition={{ duration: 0.28, ease: 'easeOut' }}
              className="relative flex w-[min(290px,calc(100vw-5.5rem))] items-center gap-3 overflow-hidden rounded-2xl border border-[#D8E3F5] bg-white p-3.5 shadow-[0_18px_42px_-20px_rgba(34,64,154,0.45)]">
              <span className="absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-[#72A1FF] via-[#22409A] to-[#60D6A3]" />
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#EAF1FE] text-[#22409A]"><CalendarIcon /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-[9px] font-extrabold uppercase tracking-[0.14em] text-[#22409A]">Latest upcoming event</span>
                <span className="mt-1 block truncate font-display text-sm font-bold text-[#172B5A]">Build Your First Web Portfolio</span>
                <span className="mt-0.5 block text-[10px] font-medium text-[#718096]">16 Jan 2027 - Lalitpur</span>
              </span>
            </motion.div>
          )}
        </AnimatePresence>
        <button type="button" aria-label={nextEventPinned ? 'Hide upcoming event reminder' : 'Show upcoming event reminder'}
          aria-expanded={nextEventPinned || showNextEvent} onClick={() => setNextEventPinned((pinned) => !pinned)}
          className="grid h-12 w-12 place-items-center rounded-full border border-white bg-[#22409A] text-white shadow-[0_12px_30px_-10px_rgba(34,64,154,0.65)] transition duration-300 hover:scale-110 hover:bg-[#172B5A] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#5279D0]/30">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="13" rx="2" /><path d="M8 21h8m-4-4v4M7 8h10M7 11h6" /></svg>
        </button>
      </div>
      <section
        id="event-list"
        className="scroll-mt-24 px-4 pb-16 pt-3 sm:px-8 sm:pb-20 sm:pt-4 lg:px-10"
      >
        <div className="mx-auto max-w-[1240px]">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
             
              <h1 className="mt-1 max-w-[620px] font-display text-2xl font-semibold leading-tight tracking-[-0.045em] text-[#111827] sm:text-3xl lg:text-4xl">
                Find your next learning moment.
              </h1>
              <p className="mt-2 max-w-[600px] text-xs leading-5 text-[#64748B] sm:text-sm sm:leading-6">
                Browse what’s coming up, what’s in progress, and what the community
                has explored together.
              </p>
            </div>
            <div className="flex w-full flex-col gap-2 sm:w-[340px] sm:shrink-0 sm:items-end">
              <div className="relative w-full">
                <label htmlFor="event-search" className="sr-only">
                  Search events
                </label>
                <svg
                  viewBox="0 0 20 20"
                  className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#718096]"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <circle cx="8.5" cy="8.5" r="5.5" />
                  <path d="m12.5 12.5 4 4" />
                </svg>
                <input
                  id="event-search"
                  type="search"
                  value={searchQuery}
                  onChange={(event) => {
                    setSelectedWorkshop(null);
                    setSearchQuery(event.target.value);
                  }}
                  placeholder="Search events, workshops, or locations"
                  className="h-11 w-full rounded-xl border border-[#DDE5F0] bg-white pl-11 pr-4 text-sm text-[#172B5A] shadow-sm outline-none transition placeholder:text-[#94A3B8] hover:border-[#B9C9E2] focus:border-[#22409A] focus:ring-4 focus:ring-[#22409A]/[0.08]"
                />
              </div>
              <Link
                to="/contact"
                className="inline-flex w-fit items-center gap-2 text-sm font-bold text-[#22409A] transition-all hover:gap-3"
              >
                Ask about an event
                <ArrowIcon />
              </Link>
            </div>
          </div>

          <div className="mt-4 rounded-[22px] border border-[#E2E8F0] bg-white p-3 shadow-[0_24px_70px_-52px_rgba(15,23,42,0.4)] sm:mt-5 sm:rounded-[26px] sm:p-4">
            <div
              role="tablist"
              aria-label="Filter events by status"
              className="grid grid-cols-3 gap-1.5 sm:gap-2"
            >
              {EVENT_STATUSES.map((status) => {
                const count = EVENTS.filter((event) => event.status === status.id).length;
                const isActive = activeStatus === status.id;

                return (
                  <motion.button
                    key={status.id}
                    type="button"
                    role="tab"
                    id={`event-tab-${status.id}`}
                    aria-selected={isActive}
                    tabIndex={isActive ? 0 : -1}
                    aria-controls="event-results"
                    onClick={() => {
                      setSelectedWorkshop(null);
                      setActiveStatus(status.id);
                      setActiveFormat('All formats');
                    }}
                    onKeyDown={(event) => {
                      const currentIndex = EVENT_STATUSES.findIndex(
                        (item) => item.id === status.id
                      );
                      let nextIndex;

                      if (event.key === 'ArrowRight') {
                        nextIndex = (currentIndex + 1) % EVENT_STATUSES.length;
                      } else if (event.key === 'ArrowLeft') {
                        nextIndex =
                          (currentIndex - 1 + EVENT_STATUSES.length) %
                          EVENT_STATUSES.length;
                      } else if (event.key === 'Home') {
                        nextIndex = 0;
                      } else if (event.key === 'End') {
                        nextIndex = EVENT_STATUSES.length - 1;
                      } else {
                        return;
                      }

                      event.preventDefault();
                      const nextStatus = EVENT_STATUSES[nextIndex];
                      setSelectedWorkshop(null);
                      setActiveStatus(nextStatus.id);
                      setActiveFormat('All formats');
                      document.getElementById(`event-tab-${nextStatus.id}`)?.focus();
                    }}
                    whileHover={{ y: -2, scale: 1.01 }}
                    whileTap={{ scale: 0.985 }}
                    transition={{ type: 'spring', stiffness: 380, damping: 26 }}
                    className={`relative flex min-h-[68px] items-center justify-between gap-2 overflow-hidden rounded-[15px] px-2.5 py-2 text-left transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A] focus-visible:ring-offset-2 sm:min-h-[72px] sm:rounded-[18px] sm:px-5 sm:py-3 ${
                      isActive
                        ? 'bg-[#172B5A] text-white'
                        : 'bg-[#F5F7FB] text-[#475569] hover:bg-[#EDF2FA]'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="event-status-indicator"
                        className="absolute inset-0 rounded-[18px] bg-[#172B5A]"
                        transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                      />
                    )}
                    <span className="relative z-[1]">
                      <span className="block text-[8px] font-bold uppercase tracking-[0.12em] opacity-70 sm:text-[9px] sm:tracking-[0.16em]">
                        {status.label}
                      </span>
                      <span className="mt-1 block font-display text-[11px] font-bold leading-tight sm:text-sm">
                        {status.detail}
                      </span>
                    </span>
                    <span
                      className={`relative z-[1] grid h-6 min-w-6 place-items-center rounded-full px-1.5 text-[10px] font-bold sm:h-8 sm:min-w-8 sm:px-2 sm:text-xs ${
                        isActive ? 'bg-white/15 text-white' : 'bg-white text-[#22409A]'
                      }`}
                    >
                      {count}
                    </span>
                  </motion.button>
                );
              })}
            </div>

            <div className={`${selectedWorkshop ? 'hidden' : ''} mt-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#E8EDF4] pb-3`}>
              <p className="text-xs font-semibold text-[#64748B]">
                {visibleEvents.length} {visibleEvents.length === 1 ? 'event' : 'events'}
                <span className="px-1.5 text-[#CBD5E1]">/</span>
                {EVENT_STATUSES.find((status) => status.id === activeStatus)?.detail}
              </p>
              <div className="flex flex-wrap gap-1.5" aria-label="Filter by event format">
                {formats.map((format) => (
                  <button
                    key={format}
                    type="button"
                    onClick={() => {
                      setSelectedWorkshop(null);
                      setActiveFormat(format);
                    }}
                    aria-pressed={activeFormat === format}
                    className={`rounded-full px-3 py-1.5 text-[10px] font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A] ${
                      activeFormat === format
                        ? 'bg-[#E8EEF9] text-[#22409A]'
                        : 'text-[#718096] hover:bg-[#F1F5F9] hover:text-[#334155]'
                    }`}
                  >
                    {format}
                  </button>
                ))}
              </div>
            </div>

            <div
              id="event-results"
              role="tabpanel"
              aria-labelledby={`event-tab-${activeStatus}`}
              className="scroll-mt-28 pt-4"
            >
              <AnimatePresence mode="wait" initial={false}>
                {selectedWorkshop ? (
                  <motion.section
                    key={`highlights-${selectedWorkshop.id}`}
                    layout
                    initial={{ opacity: 0, y: 8, scale: 0.99 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 5, scale: 0.995, transition: { duration: 0.48, ease: 'easeInOut' } }}
                    transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                    aria-label={`${selectedWorkshop.title} photo highlights`}
                    className="grid gap-5 rounded-[22px] border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:gap-7 sm:p-6 lg:grid-cols-[minmax(260px,0.78fr)_minmax(0,1.5fr)] lg:items-stretch lg:p-7"
                  >
                    <motion.div
                      layout
                      initial={{ opacity: 0, x: -64 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.72, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
                      className="flex flex-col justify-between rounded-[18px] bg-white p-5 shadow-[0_14px_40px_-32px_rgba(15,23,42,0.45)] sm:p-6"
                    >
                      <div>
                        <span className="inline-flex rounded-full bg-[#E8EEF9] px-3 py-1.5 text-[9px] font-bold uppercase tracking-[0.14em] text-[#22409A]">Workshop highlights</span>
                        <h3 className="mt-4 font-display text-2xl font-bold leading-tight tracking-[-0.04em] text-[#111827] sm:text-3xl">{selectedWorkshop.title}</h3>
                        <p className="mt-3 text-sm leading-6 text-[#64748B]">{selectedWorkshop.description}</p>
                        <div className="mt-5 space-y-2 border-t border-[#E8EDF4] pt-4 text-xs font-semibold text-[#52627D]">
                          <p>{formatEventDate(selectedWorkshop.startDate)}{selectedWorkshop.endDate !== selectedWorkshop.startDate ? ` - ${formatEventDate(selectedWorkshop.endDate)}` : ''}</p>
                          <p>{selectedWorkshop.location}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedWorkshop(null)}
                        className="mt-6 inline-flex w-fit items-center gap-2 rounded-full border border-[#D9E3F2] px-4 py-2.5 text-xs font-bold text-[#22409A] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#22409A] hover:bg-[#EAF1FE] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A]"
                      >
                        <ArrowIcon className="h-3.5 w-3.5 rotate-180" />
                        Back to event history
                      </button>
                    </motion.div>
                    <motion.div layout className="grid auto-rows-fr gap-3 sm:grid-cols-2 sm:gap-4">
                      {(EVENT_GALLERIES[selectedWorkshop.id] || []).map((photoId, index) => {
                        const photo = EVENT_PHOTOS.find((item) => item.id === photoId);
                        if (!photo) return null;
                        return (
                          <motion.button
                            key={photo.id}
                            type="button"
                            layout
                            initial={{ opacity: 0, x: 68, scale: 0.97 }}
                            animate={{ opacity: 1, x: 0, scale: 1 }}
                            transition={{ duration: 0.68, delay: 0.22 + index * 0.14, ease: [0.22, 1, 0.36, 1] }}
                            onClick={() => setSelectedPhoto(photo)}
                            aria-label={`Open photo: ${photo.title}`}
                            className="group relative min-h-[190px] overflow-hidden rounded-[18px] bg-[#DDE6F2] text-left shadow-[0_18px_45px_-30px_rgba(15,23,42,0.5)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A] focus-visible:ring-offset-4 sm:min-h-[250px]"
                          >
                            <img src={photo.image} alt={photo.imageAlt} loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]" />
                            <span className="absolute inset-0 bg-gradient-to-t from-[#101C39]/85 via-[#101C39]/10 to-transparent transition-opacity duration-300 group-hover:opacity-90" />
                            <span className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-3">
                              <span>
                                <span className="text-[9px] font-bold uppercase tracking-[0.15em] text-[#D8E5FF]">{photo.category}</span>
                                <span className="mt-1 block font-display text-lg font-semibold text-white">{photo.title}</span>
                              </span>
                              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/50 bg-white/10 text-white backdrop-blur transition duration-300 group-hover:rotate-45 group-hover:bg-white group-hover:text-[#22409A]">
                                <ArrowIcon className="h-4 w-4 -rotate-45" />
                              </span>
                            </span>
                          </motion.button>
                        );
                      })}
                    </motion.div>
                  </motion.section>
                ) : visibleEvents.length ? (
                  <motion.div
                    key={`${activeStatus}-${activeFormat}-${normalizedSearch}`}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -5, scale: 0.995 }}
                    transition={{ duration: 0.5, ease: 'easeInOut' }}
                    className="grid gap-4 md:grid-cols-2 xl:grid-cols-3"
                  >
                    {visibleEvents.map((event, index) => (
                      <EventCard key={event.id} event={event} index={index} onShowHighlights={showWorkshopHighlights} />
                    ))}
                  </motion.div>
                ) : (
                  <motion.div
                    key={`empty-${activeStatus}-${activeFormat}-${normalizedSearch}`}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.25 }}
                    className="grid min-h-[250px] place-items-center rounded-[20px] border border-dashed border-[#CBD5E1] bg-[#F8FAFC] px-5 py-10 text-center"
                  >
                    <div className="max-w-[420px]">
                      <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#E8EEF9] text-[#22409A]">
                        <CalendarIcon />
                      </span>
                      <h3 className="mt-4 font-display text-lg font-bold text-[#172B5A]">
                        {normalizedSearch
                          ? `No events match “${searchQuery.trim()}”`
                          : `No ${
                              activeFormat === 'All formats'
                                ? ''
                                : `${activeFormat.toLowerCase()} `
                            }${
                              activeStatus === 'upcoming'
                                ? 'events announced yet'
                                : activeStatus === 'ongoing'
                                  ? 'live events right now'
                                  : 'archive entries here yet'
                            }`}
                      </h3>
                      <p className="mt-2 text-sm leading-6 text-[#64748B]">
                        New updates will appear here as event details are confirmed.
                        Check back soon or get in touch with our team.
                      </p>
                      <Link
                        to="/contact"
                        className="mt-5 inline-flex items-center text-xs font-bold text-[#22409A] hover:text-[#1B347F]"
                      >
                        Contact the team
                      </Link>
                      {normalizedSearch && (
                        <button
                          type="button"
                          onClick={() => setSearchQuery('')}
                          className="ml-4 mt-5 text-xs font-semibold text-[#64748B] underline underline-offset-4 hover:text-[#22409A]"
                        >
                          Clear search
                        </button>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </section>

      <section
        id="event-gallery"
        className="scroll-mt-24 overflow-hidden border-y border-[#E4EAF2] bg-white py-12 sm:py-16"
      >
        <div className="mx-auto max-w-[1240px] px-5 sm:px-8 lg:px-10">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              
              <h2 className="mt-2 font-display text-2xl font-semibold leading-tight tracking-[-0.045em] text-[#111827] sm:text-3xl lg:text-4xl">
                Moments from the community.
              </h2>
            </div>
            
          </div>
        </div>
        <div className="mt-7 overflow-hidden">
          <div className="kw-event-gallery-track flex w-max">
            {[false, true].map((duplicate) => (
              <div
                key={duplicate ? 'duplicate-photos' : 'event-photos'}
                aria-hidden={duplicate}
                className="flex shrink-0 gap-3 pr-3"
              >
                {EVENT_PHOTOS.map((photo, index) => (
                  <button
                    key={photo.id}
                    type="button"
                    tabIndex={duplicate ? -1 : undefined}
                    onClick={() => setSelectedPhoto(photo)}
                    aria-label={`Open photo: ${photo.title}`}
                    className="group relative h-[190px] w-[76vw] max-w-[360px] shrink-0 overflow-hidden rounded-[20px] bg-[#E8EEF8] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A] focus-visible:ring-offset-4 sm:h-[230px] sm:w-[42vw] sm:max-w-[460px] sm:rounded-[24px]"
                  >
                    <img
                      src={photo.image}
                      alt={photo.imageAlt}
                      loading="lazy"
                      style={{ animationDelay: `${index * -2}s` }}
                      className="kw-event-photo-image h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.045]"
                    />
                    <span className="absolute inset-0 bg-gradient-to-t from-[#101C39]/80 via-[#101C39]/5 to-transparent" />
                    <span className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-3 sm:inset-x-6 sm:bottom-5">
                      <span>
                        <span className="text-[9px] font-bold uppercase tracking-[0.15em] text-[#D8E5FF]">
                          {photo.category}
                        </span>
                        <span className="mt-1 block font-display text-lg font-semibold text-white sm:text-xl">
                          {photo.title}
                        </span>
                      </span>
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/45 bg-white/10 text-white backdrop-blur transition group-hover:bg-white group-hover:text-[#22409A]">
                        <ArrowIcon className="h-4 w-4 -rotate-45" />
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="px-5 pb-16 sm:px-8 sm:pb-20 lg:px-10">
        <div className="relative mx-auto max-w-[1240px] overflow-hidden rounded-[28px] bg-[#172B5A] px-6 py-9 text-white sm:px-10 sm:py-11 lg:px-14">
          <div className="absolute -right-12 -top-24 h-72 w-72 rounded-full border border-white/10" />
          <div className="absolute -right-2 -top-14 h-52 w-52 rounded-full border border-white/10" />
          <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
            <div className="max-w-[640px]">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#BFD2FF]">
                Have an idea for a session?
              </p>
              <h2 className="mt-3 font-display text-2xl font-semibold tracking-[-0.035em] sm:text-3xl">
                Let’s make it happen together.
              </h2>
              <p className="mt-3 text-sm leading-6 text-[#D1DCF3]">
                Talk to our team about a workshop, webinar, or learning partnership.
              </p>
            </div>
            <Link
              to="/contact"
              className="group inline-flex w-fit shrink-0 items-center gap-2 rounded-xl bg-white px-5 py-3.5 text-sm font-bold text-[#172B5A] transition hover:-translate-y-0.5 hover:bg-[#EEF4FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#172B5A]"
            >
              Get in touch
              <ArrowIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>
      </section>

      <AnimatePresence>
        {selectedPhoto && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setSelectedPhoto(null);
            }}
            className="fixed inset-0 z-[100] grid place-items-center bg-[#071126]/90 p-4 backdrop-blur-sm sm:p-8"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={selectedPhoto.title}
              initial={{ opacity: 0, y: 18, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              className="relative w-full max-w-[1000px] overflow-hidden rounded-[24px] border border-white/20 bg-[#101C39] shadow-2xl"
            >
              <div className="relative max-h-[75svh] overflow-hidden bg-black">
                <img
                  src={selectedPhoto.image}
                  alt={selectedPhoto.imageAlt}
                  className="mx-auto max-h-[75svh] w-full object-contain"
                />
                <button
                  ref={closePhotoRef}
                  type="button"
                  onClick={() => setSelectedPhoto(null)}
                  aria-label="Close photo"
                  className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-full border border-white/35 bg-[#0F172A]/70 text-white backdrop-blur transition hover:bg-white hover:text-[#172B5A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                    <path d="m5 5 10 10M15 5 5 15" />
                  </svg>
                </button>
              </div>
              <div className="flex items-center justify-between gap-4 px-5 py-4 text-white sm:px-7">
                <div>
                  <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-[#BFD2FF]">
                    {selectedPhoto.category}
                  </p>
                  <p className="mt-1 font-display text-lg font-semibold">{selectedPhoto.title}</p>
                </div>
                <span className="text-[9px] font-bold uppercase tracking-[0.14em] text-white/55">
                  Sample image
                </span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
