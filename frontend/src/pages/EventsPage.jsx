import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { EVENTS, EVENT_GALLERIES, EVENT_PHOTOS } from '../data/events';
import { useContentSnapshot } from '../admin/contentStore';
import { OpenCursorRing } from '../components/services/CursorRing';
import { useCardTilt } from '../utils/pageTransitions';
import SphereIntro from '../components/events/SphereIntro';
import EventIndex from '../components/events/EventIndex';
import { GalleryAlbumModal } from '../components/events/Gallery';
import EventModal from '../components/events/EventModal';
import EventRegistrationModal from './EventRegistrationPage';

const EVENT_DATE_FORMATTER = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

function formatEventDate(date) {
  return EVENT_DATE_FORMATTER.format(new Date(`${date}T00:00:00Z`));
}

function getLocalDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function isDateKey(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function getEventDateRange(event) {
  let startDate = isDateKey(event.startDate) ? event.startDate : '';
  let endDate = isDateKey(event.endDate) ? event.endDate : '';
  if (!startDate && event.date) {
    const m = event.date.match(/(\d{1,2})(?:\s*[–-]\s*(\d{1,2}))?\s+([a-z]+)\s+(\d{4})/i);
    if (m) {
      const [, firstDay, lastDay, monthName, year] = m;
      const month = new Date(`${monthName} 1, ${year}`).getMonth();
      if (!Number.isNaN(month)) {
        const mk = String(month + 1).padStart(2, '0');
        startDate = `${year}-${mk}-${firstDay.padStart(2, '0')}`;
        endDate = `${year}-${mk}-${(lastDay || firstDay).padStart(2, '0')}`;
      }
    }
  }
  if (!startDate) return null;
  return { startDate, endDate: endDate || startDate };
}

function getEventStatus(event, today) {
  const range = getEventDateRange(event);
  if (!range) return event.status || 'upcoming';
  if (today < range.startDate) return 'upcoming';
  if (today > range.endDate) return 'completed';
  return 'ongoing';
}

function getEventActionLabel(status) {
  if (status === 'completed' || status === 'past') return 'View album';
  if (status === 'ongoing') return 'Explore courses';
  return 'Register interest';
}

function getEventDateLabel(event) {
  const range = getEventDateRange(event);
  return range ? formatEventDate(range.startDate) : event.date || 'TBA';
}

export default function EventsPage() {
  useContentSnapshot();
  const [today, setToday] = useState(() => getLocalDateKey());
  const [stage, setStage] = useState('intro');
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [albumModal, setAlbumModal] = useState({ open: false, albumId: null });

  const cursorRef = useRef(null);
  const { registerCard, handleHoverCard, handleLeaveCard, resetCursor } = useCardTilt({
    cursorRef,
  });

  useEffect(() => {
    const t = window.setInterval(() => setToday(getLocalDateKey()), 60_000);
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && selectedEvent) {
        setSelectedEvent(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedEvent]);

  const datedEvents = useMemo(
    () => EVENTS.map((event) => ({ ...event, status: getEventStatus(event, today) })),
    [today]
  );

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return datedEvents.filter((event) => {
      if (statusFilter !== 'all' && event.status !== statusFilter) return false;
      if (!q) return true;
      return [event.title, event.description, event.summary, event.format, event.location]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [datedEvents, statusFilter, searchQuery]);

  // Build album list from completed events + their gallery photos
  const albums = useMemo(() => {
    const byId = new Map(EVENT_PHOTOS.map((p) => [p.id, p]));
    const usedIds = new Set();
    const list = [];

    datedEvents
      .filter((e) => e.status === 'completed')
      .forEach((ev) => {
        const photos = (EVENT_GALLERIES[ev.id] || [])
          .map((pid) => byId.get(pid))
          .filter(Boolean);
        if (photos.length > 0) {
          photos.forEach((p) => usedIds.add(p.id));
          list.push({
            id: ev.id,
            title: ev.title,
            subtitle: `${getEventDateLabel(ev)} · ${ev.location || 'Lalitpur'}`,
            photos,
          });
        }
      });

    const extraPhotos = EVENT_PHOTOS.filter((p) => !usedIds.has(p.id));
    if (extraPhotos.length > 0) {
      list.push({
        id: 'community-highlights',
        title: 'Community Highlights',
        subtitle: 'Workshops & moments at Kitwosd',
        photos: extraPhotos,
      });
    }

    return list;
  }, [datedEvents]);

  const albumIds = useMemo(() => new Set(albums.map((a) => a.id)), [albums]);

  const finishIntro = useCallback(() => setStage('index'), []);
  const [registerEvent, setRegisterEvent] = useState(null);

  const openAlbum = useCallback(
    (albumId = null) => {
      resetCursor();
      setSelectedEvent(null);
      setAlbumModal({ open: true, albumId });
    },
    [resetCursor]
  );

  return (
    <main className="relative min-h-screen bg-[#F8FAFC] pt-[var(--header-h)] text-[#0F172A]">
      <AnimatePresence mode="wait">
        {stage === 'intro' ? (
          <SphereIntro key="intro" items={datedEvents} onComplete={finishIntro} />
        ) : (
          <motion.div
            key="index"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
          >
            <EventIndex
              active={stage === 'index'}
              events={filteredEvents}
              albumIds={albumIds}
              statusFilter={statusFilter}
              searchQuery={searchQuery}
              formatDate={getEventDateLabel}
              onStatusChange={setStatusFilter}
              onSearchChange={setSearchQuery}
              onOpenGallery={() => openAlbum(null)}
              onOpenEventAlbum={(eventId) => openAlbum(eventId)}
              onRegisterEvent={(ev) => {
                resetCursor();
                setSelectedEvent(null);
                setRegisterEvent(ev);
              }}
              onSelectEvent={(ev) => {
                resetCursor();
                setSelectedEvent(ev);
              }}
              registerCard={registerCard}
              onHoverCard={handleHoverCard}
              onLeaveCard={handleLeaveCard}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {stage === 'index' && !selectedEvent && !albumModal.open && !registerEvent && (
        <OpenCursorRing cursorRef={cursorRef} />
      )}

      <EventModal
        event={selectedEvent}
        dateLabel={selectedEvent ? getEventDateLabel(selectedEvent) : ''}
        actionLabel={selectedEvent ? getEventActionLabel(selectedEvent.status) : ''}
        hasAlbum={Boolean(
          selectedEvent &&
            selectedEvent.status === 'completed' &&
            albumIds.has(selectedEvent.id)
        )}
        onViewAlbum={(eventId) => openAlbum(eventId)}
        onRegister={(ev) => {
          setSelectedEvent(null);
          setRegisterEvent(ev);
        }}
        onClose={() => setSelectedEvent(null)}
      />

      <AnimatePresence>
        {registerEvent && (
          <EventRegistrationModal
            event={registerEvent}
            onClose={() => setRegisterEvent(null)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {albumModal.open && (
          <GalleryAlbumModal
            key={albumModal.albumId || 'all-albums'}
            open={albumModal.open}
            initialAlbumId={albumModal.albumId}
            albums={albums}
            onClose={() => setAlbumModal({ open: false, albumId: null })}
          />
        )}
      </AnimatePresence>
    </main>
  );
}
