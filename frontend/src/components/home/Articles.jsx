import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ARTICLES } from '../../data/kitwosd';
import { useEmbersReveal } from '../../utils/embers';
import { ArrowRight, SectionHeader } from '../Primitives';
import PolaroidLineCarousel from '../ui/PolaroidLineCarousel';

/**
 * Official Kitwosd News & Articles band (05) displaying live posts from kitwosd.com/blog.
 */
export default function Articles() {
  const navigate = useNavigate();
  const sectionRef = useEmbersReveal();
  const [activeIndex, setActiveIndex] = useState(0);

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
      className="kw-embers-section relative overflow-hidden bg-white py-10 sm:py-12 lg:py-14"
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
            ariaLabel="Latest news and articles"
          />
          <div className="flex items-center justify-end border-t border-slate-200/80 bg-white/80 px-6 py-4 backdrop-blur-sm">
            <button
              type="button"
              onClick={() => {
                const target = ARTICLES[activeIndex] || ARTICLES[0];
                if (target?.id) navigate(`/blog/${target.id}`);
                else navigate('/blog');
              }}
              className="inline-flex items-center gap-2 rounded-full bg-[#2449A3] px-5 py-2 text-xs font-bold text-white transition hover:bg-[#1b3d8e]"
            >
              <span>Read article</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}