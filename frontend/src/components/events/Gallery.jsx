import { AnimatePresence, motion } from 'motion/react';

export function PastEventsGallery({
  completedEvents,
  eventGalleries,
  galleryEventFilter,
  visibleGalleryPhotos,
  onFilterChange,
  onSelectPhoto,
}) {
  if (!visibleGalleryPhotos.length && galleryEventFilter === 'all') return null;

  return (
    <section
      id="past-events-gallery"
      className="scroll-mt-24 border-t border-slate-200/80 bg-white px-4 py-16 sm:px-8 sm:py-20 lg:px-10"
    >
      <div className="mx-auto max-w-[1320px]">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#22409A]">
              Past Events Gallery
            </p>
            <h2 className="font-display mt-1.5 text-2xl font-bold tracking-tight text-[#0F172A] sm:text-4xl">
              Everything that happened in past sessions.
            </h2>
            <p className="mt-2 max-w-xl text-sm text-slate-500">
              Browse highlights, workshop builds, and community moments from our completed events.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => onFilterChange('all')}
              className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                galleryEventFilter === 'all'
                  ? 'bg-[#22409A] text-white shadow-xs'
                  : 'border border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 hover:text-slate-900'
              }`}
            >
              All Past Events
            </button>
            {completedEvents
              .filter((ev) => (eventGalleries[ev.id] || []).length > 0)
              .map((ev) => (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => onFilterChange(ev.id)}
                  className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                    galleryEventFilter === ev.id
                      ? 'bg-[#22409A] text-white shadow-xs'
                      : 'border border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 hover:text-slate-900'
                  }`}
                >
                  {ev.title}
                </button>
              ))}
          </div>
        </div>

        <motion.div layout className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-12">
          <AnimatePresence mode="popLayout">
            {visibleGalleryPhotos.map((photo, idx) => {
              const isWide = idx % 5 === 0 || idx % 5 === 3;
              return (
                <motion.button
                  layout
                  key={photo.id}
                  type="button"
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{
                    duration: 0.55,
                    delay: Math.min(idx * 0.05, 0.25),
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  onClick={() => onSelectPhoto(idx)}
                  className={`group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-100 text-left shadow-xs transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_22px_48px_-24px_rgba(34,64,154,0.32)] ${
                    isWide ? 'aspect-[16/10] lg:col-span-6' : 'aspect-[4/3] lg:col-span-3'
                  }`}
                >
                  <img
                    src={photo.image}
                    alt={photo.imageAlt || photo.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent opacity-90 transition group-hover:opacity-100" />
                  <div className="absolute inset-x-0 bottom-0 p-4 text-white sm:p-5">
                    <span className="block text-[10px] font-bold uppercase tracking-[0.16em] text-blue-200">
                      {photo.eventTitle || photo.category}
                    </span>
                    <span className="mt-0.5 block font-display text-sm font-bold leading-snug sm:text-base">
                      {photo.title}
                    </span>
                  </div>
                </motion.button>
              );
            })}
          </AnimatePresence>
        </motion.div>
      </div>
    </section>
  );
}

export function PhotoLightbox({ photo, total, onClose, onPrev, onNext }) {
  return (
    <AnimatePresence>
      {photo && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-md"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-4xl overflow-hidden rounded-3xl bg-white shadow-2xl"
          >
            <button
              type="button"
              onClick={onClose}
              className="absolute right-4 top-4 z-10 rounded-full bg-white/90 px-3.5 py-1.5 text-xs font-bold text-slate-800 shadow-sm"
            >
              Close
            </button>
            {total > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Previous photo"
                  onClick={onPrev}
                  className="absolute left-4 top-1/2 z-10 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-sm font-bold text-slate-800 shadow-md transition hover:bg-white"
                >
                  ←
                </button>
                <button
                  type="button"
                  aria-label="Next photo"
                  onClick={onNext}
                  className="absolute right-4 top-1/2 z-10 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-sm font-bold text-slate-800 shadow-md transition hover:bg-white"
                >
                  →
                </button>
              </>
            )}
            <img
              src={photo.image}
              alt={photo.imageAlt || photo.title}
              className="max-h-[75vh] w-full bg-slate-950 object-contain"
            />
            <div className="flex flex-wrap items-center justify-between gap-2 px-6 py-4">
              <div>
                <span className="block text-[10px] font-bold uppercase tracking-[0.14em] text-[#22409A]">
                  {photo.eventTitle || photo.category}
                </span>
                <span className="font-display text-base font-bold text-[#0F172A]">{photo.title}</span>
              </div>
              {photo.imageAlt && <span className="text-xs text-slate-500">{photo.imageAlt}</span>}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
