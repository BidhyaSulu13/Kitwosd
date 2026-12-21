import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';

export function GalleryAlbumModal({ open, initialAlbumId = null, albums, onClose }) {
  const [activeAlbumId, setActiveAlbumId] = useState(initialAlbumId);
  const [photoIndex, setPhotoIndex] = useState(-1);

  const activeAlbum = activeAlbumId
    ? albums.find((a) => a.id === activeAlbumId) || null
    : null;
  const activePhotos = activeAlbum ? activeAlbum.photos : [];
  const activePhoto = photoIndex >= 0 ? activePhotos[photoIndex] || null : null;

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        if (photoIndex >= 0) setPhotoIndex(-1);
        else if (activeAlbumId && !initialAlbumId) setActiveAlbumId(null);
        else onClose();
      } else if (photoIndex >= 0 && e.key === 'ArrowRight') {
        setPhotoIndex((i) => (i + 1) % Math.max(1, activePhotos.length));
      } else if (photoIndex >= 0 && e.key === 'ArrowLeft') {
        setPhotoIndex((i) => (i - 1 + activePhotos.length) % Math.max(1, activePhotos.length));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, photoIndex, activeAlbumId, initialAlbumId, activePhotos.length, onClose]);

  if (!open) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/70 p-3 backdrop-blur-xl sm:p-6"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90vh] w-full max-w-6xl flex-col overflow-hidden rounded-[28px] border border-white/60 bg-[#F8FAFC] text-[#0F172A] shadow-[0_32px_90px_-24px_rgba(15,23,42,0.55)]"
      >
        {/* Editorial Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/80 bg-white/95 px-6 py-5 backdrop-blur-md sm:px-8">
          <div className="flex items-center gap-3.5">
            {activeAlbum && (
              <button
                type="button"
                onClick={() => {
                  setPhotoIndex(-1);
                  setActiveAlbumId(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:border-[#22409A]/40 hover:bg-[#EEF3FB] hover:text-[#22409A]"
              >
                <span>←</span>
                <span>All Albums</span>
              </button>
            )}
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#22409A]">
                {activeAlbum ? 'Event Archive' : 'Kitwosd Gallery'}
              </p>
              <h2 className="font-display mt-0.5 text-xl font-bold tracking-tight text-[#0F172A] sm:text-2xl">
                {activeAlbum ? activeAlbum.title : 'Past Event Albums'}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close gallery"
            className="grid h-9 w-9 place-items-center rounded-full border border-slate-200 bg-white text-sm font-bold text-slate-500 transition hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900"
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-8 sm:px-8">
          <AnimatePresence mode="wait">
            {!activeAlbum ? (
              <motion.div
                key="albums"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                className="grid gap-9 sm:grid-cols-2 lg:grid-cols-3"
              >
                {albums.map((album, idx) => {
                  const cover = album.photos[0];
                  const second = album.photos[1];
                  const third = album.photos[2];
                  return (
                    <motion.button
                      key={album.id}
                      type="button"
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.45, delay: idx * 0.06, ease: [0.16, 1, 0.3, 1] }}
                      onClick={() => {
                        setPhotoIndex(-1);
                        setActiveAlbumId(album.id);
                      }}
                      className="group text-left focus-visible:outline-none"
                    >
                      {/* 3-Layer Fanned Print Stack */}
                      <div className="relative mx-auto pt-5">
                        {third && (
                          <div className="absolute inset-x-5 top-0 aspect-[4/3] overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs transition-all duration-500 ease-out -rotate-3 group-hover:-translate-y-2.5 group-hover:-rotate-6">
                            <img
                              src={third.image}
                              alt=""
                              aria-hidden="true"
                              className="h-full w-full object-cover opacity-80"
                            />
                          </div>
                        )}
                        {second && (
                          <div className="absolute inset-x-2.5 top-2.5 aspect-[4/3] overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm transition-all duration-500 ease-out rotate-2 group-hover:-translate-y-1.5 group-hover:rotate-4">
                            <img
                              src={second.image}
                              alt=""
                              aria-hidden="true"
                              className="h-full w-full object-cover opacity-90"
                            />
                          </div>
                        )}

                        <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-white bg-slate-100 shadow-[0_18px_40px_-20px_rgba(15,23,42,0.35)] ring-1 ring-slate-200/90 transition-all duration-500 ease-out group-hover:-translate-y-1.5 group-hover:ring-[#22409A]/40 group-hover:shadow-[0_28px_56px_-22px_rgba(34,64,154,0.38)]">
                          {cover ? (
                            <img
                              src={cover.image}
                              alt={cover.imageAlt || album.title}
                              loading="lazy"
                              className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
                            />
                          ) : (
                            <div className="grid h-full w-full place-items-center text-xs text-slate-400">
                              No photos
                            </div>
                          )}
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-full"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent" />
                          <span className="absolute bottom-3.5 left-3.5 rounded-full bg-white/92 px-3 py-1 text-[11px] font-bold text-[#0F172A] shadow-sm backdrop-blur-md">
                            {album.photos.length} {album.photos.length === 1 ? 'Photo' : 'Photos'}
                          </span>
                          <span className="absolute bottom-3.5 right-3.5 rounded-full bg-[#22409A]/90 px-3 py-1 text-[11px] font-bold text-white opacity-0 shadow-sm backdrop-blur-md transition-all duration-300 group-hover:opacity-100">
                            Open →
                          </span>
                        </div>
                      </div>

                      <div className="mt-4 px-1">
                        <h3 className="font-display text-base font-bold text-[#0F172A] transition-colors group-hover:text-[#22409A]">
                          {album.title}
                        </h3>
                        {album.subtitle && (
                          <p className="mt-1 text-xs font-medium text-slate-500">{album.subtitle}</p>
                        )}
                      </div>
                    </motion.button>
                  );
                })}
                {albums.length === 0 && (
                  <p className="col-span-full py-16 text-center text-sm text-slate-500">
                    No event albums available yet.
                  </p>
                )}
              </motion.div>
            ) : (
              <motion.div
                key={activeAlbum.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              >
                {activeAlbum.subtitle && (
                  <p className="mb-6 text-xs font-medium text-slate-500">{activeAlbum.subtitle}</p>
                )}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-12">
                  {activePhotos.map((photo, idx) => {
                    const isLead = idx === 0 && activePhotos.length >= 3;
                    return (
                      <motion.button
                        key={photo.id}
                        type="button"
                        initial={{ opacity: 0, y: 18 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.45, delay: Math.min(idx * 0.05, 0.25), ease: [0.16, 1, 0.3, 1] }}
                        onClick={() => setPhotoIndex(idx)}
                        className={`group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-100 text-left shadow-xs transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_22px_48px_-22px_rgba(34,64,154,0.34)] ${
                          isLead ? 'aspect-[16/10] sm:col-span-2 lg:col-span-8' : 'aspect-[4/3] lg:col-span-4'
                        }`}
                      >
                        <img
                          src={photo.image}
                          alt={photo.imageAlt || photo.title}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
                        />
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-full"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/15 to-transparent opacity-90 transition group-hover:opacity-100" />
                        <div className="absolute inset-x-0 bottom-0 p-4 text-white sm:p-5">
                          <span className="block text-[10px] font-bold uppercase tracking-[0.16em] text-blue-200">
                            {photo.category}
                          </span>
                          <span className="font-display mt-0.5 block text-sm font-bold sm:text-base">
                            {photo.title}
                          </span>
                        </div>
                      </motion.button>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>

      {/* Museum-Grade Full-Screen Theater Lightbox with Filmstrip */}
      <AnimatePresence>
        {activePhoto && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={(e) => {
              e.stopPropagation();
              setPhotoIndex(-1);
            }}
            className="fixed inset-0 z-[70] flex flex-col items-center justify-between bg-slate-950/92 p-4 text-white backdrop-blur-xl sm:p-6"
          >
            {/* Top Bar */}
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex w-full max-w-5xl items-center justify-between gap-4"
            >
              <div className="min-w-0">
                <span className="block text-[10px] font-bold uppercase tracking-[0.18em] text-blue-300">
                  {activeAlbum?.title || activePhoto.category}
                </span>
                <p className="font-display truncate text-base font-bold text-white sm:text-lg">
                  {activePhoto.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPhotoIndex(-1)}
                className="rounded-full border border-white/15 bg-white/10 px-4 py-1.5 text-xs font-bold text-white backdrop-blur-md transition hover:bg-white/20"
              >
                Close
              </button>
            </div>

            {/* Main Photo Stage */}
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative my-4 flex min-h-0 w-full max-w-5xl flex-1 items-center justify-center"
            >
              {activePhotos.length > 1 && (
                <button
                  type="button"
                  aria-label="Previous photo"
                  onClick={() =>
                    setPhotoIndex((i) => (i - 1 + activePhotos.length) % activePhotos.length)
                  }
                  className="absolute left-2 z-10 grid h-11 w-11 place-items-center rounded-full border border-white/15 bg-slate-900/75 text-base font-bold text-white backdrop-blur-md transition hover:scale-105 hover:bg-white hover:text-slate-950 sm:left-4"
                >
                  ←
                </button>
              )}

              <AnimatePresence mode="wait">
                <motion.img
                  key={activePhoto.id}
                  src={activePhoto.image}
                  alt={activePhoto.imageAlt || activePhoto.title}
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                  className="max-h-[68vh] max-w-full rounded-2xl object-contain shadow-2xl"
                />
              </AnimatePresence>

              {activePhotos.length > 1 && (
                <button
                  type="button"
                  aria-label="Next photo"
                  onClick={() =>
                    setPhotoIndex((i) => (i + 1) % activePhotos.length)
                  }
                  className="absolute right-2 z-10 grid h-11 w-11 place-items-center rounded-full border border-white/15 bg-slate-900/75 text-base font-bold text-white backdrop-blur-md transition hover:scale-105 hover:bg-white hover:text-slate-950 sm:right-4"
                >
                  →
                </button>
              )}
            </div>

            {/* Bottom Thumbnail Filmstrip */}
            {activePhotos.length > 1 && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="flex max-w-full items-center gap-2 overflow-x-auto rounded-2xl border border-white/10 bg-white/5 p-2 backdrop-blur-md"
              >
                {activePhotos.map((thumb, idx) => (
                  <button
                    key={thumb.id}
                    type="button"
                    onClick={() => setPhotoIndex(idx)}
                    className={`relative h-12 w-16 shrink-0 overflow-hidden rounded-lg transition-all ${
                      idx === photoIndex
                        ? 'ring-2 ring-white opacity-100 scale-105'
                        : 'opacity-45 hover:opacity-80'
                    }`}
                  >
                    <img
                      src={thumb.image}
                      alt={thumb.imageAlt || thumb.title}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
