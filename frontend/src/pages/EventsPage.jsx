import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { EVENTS, EVENT_GALLERIES, EVENT_PHOTOS } from '../data/events';
import { useContentSnapshot } from '../admin/contentStore';
import { OpenCursorRing } from '../components/services/Effects';
import { useCardTilt } from '../utils/pageTransitions';
import SphereIntro from '../components/events/SphereIntro';
import EventIndex from '../components/events/EventIndex';
import { PastEventsGallery, PhotoLightbox } from '../components/events/Gallery';
import EventModal from '../components/events/EventModal';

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
  if (status === 'completed' || status === 'past') return 'View highlights';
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
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState(-1);
  const [galleryEventFilter, setGalleryEventFilter] = useState('all');

  const cursorRef = useRef(null);
  const { registerCard, handleHoverCard, handleLeaveCard, resetCursor } = useCardTilt({
    cursorRef,
  });

  useEffect(() => {
    const t = window.setInterval(() => setToday(getLocalDateKey()), 60_000);
    return () => window.clearInterval(t);
  }, []);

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

  const completedEvents = useMemo(
    () => datedEvents.filter((e) => e.status === 'completed'),
    [datedEvents]
  );

  const pastGalleryPhotos = useMemo(() => {
    const byId = new Map(EVENT_PHOTOS.map((p) => [p.id, p]));
    const items = [];
    const seen = new Set();

    completedEvents.forEach((ev) => {
      (EVENT_GALLERIES[ev.id] || []).forEach((pid) => {
        const photo = byId.get(pid);
        if (photo && !seen.has(photo.id)) {
          seen.add(photo.id);
          items.push({ ...photo, eventId: ev.id, eventTitle: ev.title });
        }
      });
    });

    EVENT_PHOTOS.forEach((photo) => {
      if (!seen.has(photo.id)) {
        seen.add(photo.id);
        items.push({ ...photo, eventId: 'general', eventTitle: photo.category || 'Past Event' });
      }
    });

    return items;
  }, [completedEvents]);

  const visibleGalleryPhotos =
    galleryEventFilter === 'all'
      ? pastGalleryPhotos
      : pastGalleryPhotos.filter((p) => p.eventId === galleryEventFilter);

  const selectedPhoto =
    selectedPhotoIndex >= 0 ? visibleGalleryPhotos[selectedPhotoIndex] || null : null;

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setSelectedEvent(null);
        setSelectedPhotoIndex(-1);
      } else if (selectedPhotoIndex >= 0 && e.key === 'ArrowRight') {
        setSelectedPhotoIndex((i) => (i + 1) % Math.max(1, visibleGalleryPhotos.length));
      } else if (selectedPhotoIndex >= 0 && e.key === 'ArrowLeft') {
        setSelectedPhotoIndex((i) => (i - 1 + visibleGalleryPhotos.length) % Math.max(1, visibleGalleryPhotos.length));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedPhotoIndex, visibleGalleryPhotos.length]);

  const finishIntro = useCallback(() => setStage('index'), []);

  return (
    <main className="relative min-h-screen bg-[#F8FAFC] pt-[var(--header-h)] text-[#0F172A]">
      <AnimatePresence mode="wait">
        {stage === 'intro' ? (
          <SphereIntro
            key="intro"
            items={datedEvents}
            onComplete={finishIntro}
            onSkip={finishIntro}
          />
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
              statusFilter={statusFilter}
              searchQuery={searchQuery}
              formatDate={getEventDateLabel}
              onStatusChange={setStatusFilter}
              onSearchChange={setSearchQuery}
              onReplay={() => {
                resetCursor();
                setStage('intro');
              }}
              onSelectEvent={(ev) => {
                resetCursor();
                setSelectedEvent(ev);
              }}
              registerCard={registerCard}
              onHoverCard={handleHoverCard}
              onLeaveCard={handleLeaveCard}
            />

            <PastEventsGallery
              completedEvents={completedEvents}
              eventGalleries={EVENT_GALLERIES}
              galleryEventFilter={galleryEventFilter}
              visibleGalleryPhotos={visibleGalleryPhotos}
              onFilterChange={(next) => {
                setGalleryEventFilter(next);
                setSelectedPhotoIndex(-1);
              }}
              onSelectPhoto={setSelectedPhotoIndex}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {stage === 'index' && !selectedEvent && !selectedPhoto && (
        <OpenCursorRing cursorRef={cursorRef} />
      )}

      <EventModal
        event={selectedEvent}
        dateLabel={selectedEvent ? getEventDateLabel(selectedEvent) : ''}
        actionLabel={selectedEvent ? getEventActionLabel(selectedEvent.status) : ''}
        onClose={() => setSelectedEvent(null)}
      />

      <PhotoLightbox
        photo={selectedPhoto}
        total={visibleGalleryPhotos.length}
        onClose={() => setSelectedPhotoIndex(-1)}
        onPrev={() =>
          setSelectedPhotoIndex((i) => (i - 1 + visibleGalleryPhotos.length) % visibleGalleryPhotos.length)
        }
        onNext={() =>
          setSelectedPhotoIndex((i) => (i + 1) % visibleGalleryPhotos.length)
        }
      />
    </main>
  );
}
