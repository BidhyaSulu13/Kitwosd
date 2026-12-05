import { useCallback, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ARTICLES } from '../../data/kitwosd';
import { useEmbersReveal } from '../../utils/embers';
import { useDialogBehavior } from '../../utils/hooks';
import { CornerBrackets, SectionHeader, UpRightArrow } from '../Primitives';

function ArticleDialog({ article, onClose, onSelectSection }) {
  const closeBtnRef = useRef(null);
  useDialogBehavior(true, onClose, closeBtnRef);

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="article-modal-title"
    >
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 bg-[#0F172A]/45 backdrop-blur-sm"
        aria-hidden="true"
      />
      <motion.div
        initial={{ opacity: 0, y: 12, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 8, scale: 0.97 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 max-h-[90svh] w-full max-w-[560px] overflow-y-auto rounded-2xl border border-[#E2E8F0] bg-white shadow-[0_32px_80px_-20px_rgba(15,23,42,0.28)]"
      >
        <CornerBrackets className="z-20 !opacity-65" />

        <div className="relative h-44 overflow-hidden bg-[#E2E8F0]">
          <img src={article.image} alt={article.title} className="h-full w-full object-cover" />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0F172A]/55 via-transparent to-transparent"
          />
          <span className="absolute bottom-3 left-5 rounded-md bg-white/92 px-2.5 py-1 font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#22409A] backdrop-blur-md">
            {article.category} · {article.readTime}
          </span>
        </div>

        <div className="p-7">
          <div className="flex items-start justify-between gap-4">
            <h3
              id="article-modal-title"
              className="kw-stage-archivo text-[21px] font-semibold uppercase leading-snug text-[#0F172A]"
            >
              {article.title}
            </h3>
            <button
              ref={closeBtnRef}
              type="button"
              onClick={onClose}
              className="shrink-0 rounded-lg border border-[#E2E8F0] px-2.5 py-1 font-display text-[11.5px] font-bold text-[#64748B] transition-colors hover:border-[#22409A] hover:text-[#22409A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A]"
            >
              ESC
            </button>
          </div>

          <p className="mt-4 text-[15px] leading-relaxed text-[#475569]">{article.excerpt}</p>

          <div className="mt-7 flex items-center justify-end gap-3 border-t border-[#E2E8F0] pt-5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2.5 font-display text-[13px] font-bold text-[#475569] transition-colors hover:border-[#22409A]/40 hover:text-[#0F172A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A]"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onSelectSection?.('contact');
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-[#22409A] px-5 py-2.5 font-display text-[13.5px] font-bold text-white transition-colors hover:bg-[#2563EB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A]"
            >
              <span>Talk with Kitwosd</span>
              <UpRightArrow className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

/**
 * Embers-choreographed News & Articles gallery featuring .9s hover photo zoom
 * and an accessible summary reader dialog.
 */
export default function Articles({ onSelectSection }) {
  const sectionRef = useEmbersReveal();
  const [selectedArticle, setSelectedArticle] = useState(null);
  const closeDialog = useCallback(() => setSelectedArticle(null), []);

  return (
    <section
      id="blog"
      ref={sectionRef}
      aria-labelledby="articles-heading"
      className="kw-embers-section relative overflow-hidden border-b border-[#E2E8F0] bg-white py-14 sm:py-20 lg:py-28"
    >
      <div className="mx-auto max-w-[1340px] px-4 sm:px-6 lg:px-10">
        <SectionHeader
          index="05"
          eyebrow="Our recent news"
          headingId="articles-heading"
          title="Latest news &"
          accent="articles."
          description="Field notes on software architecture, digital strategy, and developer careers in Nepal."
        />

        <div className="mt-8 grid gap-5 sm:mt-10 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
          {ARTICLES.map((article, idx) => (
            <article
              key={article.id}
              data-embers="settle"
              data-lag={idx * 140}
              data-dist="100"
              className="kw-stage-card group flex flex-col overflow-hidden rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] transition-colors duration-300 hover:border-[#22409A]/50 hover:bg-white hover:shadow-[0_24px_54px_-22px_rgba(34,64,154,0.16)]"
            >
              <div className="relative h-48 overflow-hidden bg-[#E2E8F0]">
                <img
                  src={article.image}
                  alt={article.title}
                  loading="lazy"
                  className="kw-stage-card-img h-full w-full object-cover"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0F172A]/55 via-transparent to-transparent"
                />
                <span className="absolute bottom-3 left-4 rounded-md bg-white/92 px-2.5 py-0.5 font-display text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#22409A] backdrop-blur-md">
                  {article.category}
                </span>
              </div>

              <div className="flex flex-1 flex-col justify-between p-6">
                <div>
                  <div className="flex items-center justify-between text-[11.5px] font-semibold text-[#64748B]">
                    <span>{article.date}</span>
                    <span>{article.readTime}</span>
                  </div>

                  <h3 className="kw-stage-archivo mt-3 text-[18px] font-semibold uppercase leading-snug tracking-[-0.015em] text-[#0F172A] transition-colors group-hover:text-[#22409A]">
                    {article.title}
                  </h3>

                  <p className="mt-2.5 text-[13.5px] leading-relaxed text-[#475569]">
                    {article.excerpt}
                  </p>
                </div>

                <div className="mt-6 border-t border-[#E2E8F0] pt-4">
                  <button
                    type="button"
                    onClick={() => setSelectedArticle(article)}
                    className="kw-trace-host relative inline-flex items-center gap-2 py-0.5 font-display text-[12.5px] font-bold uppercase tracking-[0.08em] text-[#22409A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A]"
                  >
                    <span>Read summary</span>
                    <UpRightArrow className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                    <span className="kw-trace" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>

      <AnimatePresence>
        {selectedArticle && (
          <ArticleDialog
            article={selectedArticle}
            onClose={closeDialog}
            onSelectSection={onSelectSection}
          />
        )}
      </AnimatePresence>
    </section>
  );
}
