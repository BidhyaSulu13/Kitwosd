import { AnimatePresence, motion } from 'motion/react';
import { Link } from 'react-router-dom';

export default function EventModal({ event, dateLabel, actionLabel, hasAlbum, onViewAlbum, onRegister, onClose }) {
  return (
    <AnimatePresence>
      {event && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-md"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
          >
            <div className="relative aspect-video bg-slate-100">
              <img
                src={event.image}
                alt={event.imageAlt || event.title}
                className="h-full w-full object-cover"
              />
              <button
                type="button"
                onClick={onClose}
                className="absolute right-4 top-4 rounded-full bg-white/90 px-3.5 py-1.5 text-xs font-bold text-slate-800 shadow-sm backdrop-blur-md transition hover:bg-white"
              >
                Close
              </button>
            </div>
            <div className="p-6">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#22409A]">
                    {event.format || 'Workshop'} · {event.status}
                  </span>
                  <h3 className="font-display mt-0.5 text-xl font-bold text-[#0F172A]">
                    {event.title}
                  </h3>
                </div>
                <span className="text-xs font-semibold text-slate-500">{dateLabel}</span>
              </div>
              <p className="mt-3 text-sm leading-6 text-slate-600">
                {event.description || event.summary}
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                <span className="text-xs font-medium text-slate-500">
                  {[event.location, event.time].filter(Boolean).join(' · ')}
                </span>
                {hasAlbum && onViewAlbum ? (
                  <button
                    type="button"
                    onClick={() => onViewAlbum(event.id)}
                    className="rounded-full bg-[#22409A] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#1B347F]"
                  >
                    View album →
                  </button>
                ) : event.status === 'upcoming' && onRegister ? (
                  <button
                    type="button"
                    onClick={() => onRegister(event)}
                    className="rounded-full bg-[#22409A] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#1B347F]"
                  >
                    {actionLabel} →
                  </button>
                ) : (
                  <Link
                    to={event.href || '/contact'}
                    onClick={onClose}
                    className="rounded-full bg-[#22409A] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#1B347F]"
                  >
                    {actionLabel} →
                  </Link>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
