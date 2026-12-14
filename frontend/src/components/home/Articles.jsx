import { useCallback, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ARTICLES } from '../../data/kitwosd';
import { EASE_OUT, useEmbersReveal } from '../../utils/embers';
import { useDialogBehavior } from '../../utils/hooks';
import { ArrowRight, SectionHeader } from '../Primitives';
import PolaroidLineCarousel from '../ui/PolaroidLineCarousel';

function ArticleDialog({ article, onClose, onSelectSection }) {
  const closeBtnRef = useRef(null);
  useDialogBehavior(true, onClose, closeBtnRef);

  const paragraphs = article.body?.length ? article.body : [article.excerpt];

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
        transition={{ duration: 0.22, ease: EASE_OUT }}
        className="relative z-10 max-h-[90svh] w-full max-w-[600px] overflow-y-auto rounded-2xl border border-[#E2E8F0] bg-white shadow-[0_32px_80px_-20px_rgba(15,23,42,0.28)]"
      >
        <div className="relative h-48 overflow-hidden bg-[#E2E8F0]">
          <img src={article.image} alt={article.title} decoding="async" className="h-full w-full object-cover" />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0F172A]/55 via-transparent to-transparent"
          />
          <span className="absolute bottom-3 left-5 rounded-md bg-white/92 px-2.5 py-1 font-display text-[11px] font-bold uppercase tracking-[0.12em] text-[#22409A] backdrop-blur-md">
            {article.date}
          </span>
        </div>

        <div className="p-6 sm:p-7">
          <div className="flex items-start justify-between gap-4">
            <h3
              id="article-modal-title"
              className="font-display text-[21px] font-bold leading-snug tracking-[-0.02em] text-[#0F172A]"
            >
              {article.title}
            </h3>
            <button
              ref={closeBtnRef}
              type="button"
              onClick={onClose}
              className="shrink-0 rounded-lg border border-[#E2E8F0] px-2.5 py-1 font-display text-[11.5px] font-bold text-[#64748B] transition-colors hover:border-[#22409A] hover:text-[#22409A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A]"
            >
              Close
            </button>
          </div>

          <div className="mt-4 space-y-3.5 text-[14.5px] leading-relaxed text-[#475569]">
            {paragraphs.map((para, idx) => (
              <p key={idx}>{para}</p>
            ))}
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] pt-5">
            {article.url && (
              <a
                href={article.url}
                target="_blank"
                rel="noreferrer"
                className="font-display text-[13px] font-bold text-[#64748B] transition-colors hover:text-[#22409A]"
              >
                Open on kitwosd.com
              </a>
            )}
            <button
              type="button"
              onClick={() => {
                onClose();
                onSelectSection?.('footer');
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-[#22409A] px-5 py-2.5 font-display text-[13.5px] font-bold text-white transition-colors hover:bg-[#2563EB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A]"
            >
              <span>Talk with us</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

/**
 * Official Kitwosd News & Articles band (05) displaying live posts from kitwosd.com/blog.
 */
export default function Articles({ onSelectSection }) {
  const sectionRef = useEmbersReveal();
  const [selectedArticle, setSelectedArticle] = useState(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const closeDialog = useCallback(() => setSelectedArticle(null), []);

  const slides = useMemo(
    () =>
      ARTICLES.map((article) => ({
        image: article.image,
        title: article.title,
        caption: `${article.category} · ${article.date} · ${article.readTime}`,
        alt: article.title,
      })),
    []
  );

  return (
    <section
      id="blog"
      ref={sectionRef}
      aria-labelledby="articles-heading"
      className="kw-embers-section relative overflow-hidden bg-white py-16 sm:py-22 lg:py-28"
    >
      <div className="mx-auto max-w-[1340px] px-4 sm:px-6 lg:px-10">
        <SectionHeader
          eyebrow="Our recent news"
          headingId="articles-heading"
          title="Latest news &"
          accent="articles."
          description="Practical articles from Kitwosd on digital transformation, custom software, and choosing the right IT partner in Nepal."
        />

        <div className="mt-10 overflow-hidden rounded-3xl border border-[#CBD5E1]/80 bg-[#F4F7FC] shadow-[0_24px_56px_-26px_rgba(15,23,42,0.12)]">
          <PolaroidLineCarousel
            slides={slides}
            height="560px"
            cardWidth={270}
            background="#F4F7FC"
            ink="#0F172A"
            string="#94A3B8"
            onChange={setActiveIndex}
            onSelectSlide={(idx) => setSelectedArticle(ARTICLES[idx] || null)}
            ariaLabel="Latest news and articles"
          />
          <div className="flex items-center justify-end border-t border-slate-200/80 bg-white/80 px-6 py-4 backdrop-blur-sm">
            <button
              type="button"
              onClick={() => setSelectedArticle(ARTICLES[activeIndex] || ARTICLES[0])}
              className="inline-flex items-center gap-2 rounded-full bg-[#2449A3] px-5 py-2 text-xs font-bold text-white transition hover:bg-[#1b3d8e]"
            >
              <span>Read article</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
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