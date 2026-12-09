import { Link, useParams } from 'react-router-dom';
import { ARTICLES } from '../data/kitwosd';
import BlogExperience from '../components/blog/BlogExperience';
import { ArrowRight } from '../components/Primitives';

export function BlogPage() {
  return <BlogExperience />;
}

export function BlogArticlePage() {
  const { articleId } = useParams();
  const article = ARTICLES.find((item) => item.id === articleId);

  if (!article) {
    return (
      <main className="flex min-h-[70vh] flex-col items-center justify-center px-6 pt-[var(--header-h)] text-center">
        <h1 className="font-display text-3xl font-semibold text-[#111827]">Article not found</h1>
        <Link
          to="/blog"
          className="font-display mt-6 inline-flex items-center gap-2 rounded-xl bg-[#23469B] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#1B397F]"
        >
          Return to the journal
          <ArrowRight className="h-4 w-4 rotate-180" />
        </Link>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F7F9FC] px-5 pb-20 pt-[calc(var(--header-h)+32px)] sm:px-8 sm:pt-[calc(var(--header-h)+48px)]">
      <article className="mx-auto max-w-[1240px] overflow-hidden rounded-[24px] border border-[#E2E8F0] bg-white shadow-[0_28px_80px_-40px_rgba(15,23,42,0.28)]">
        <div className="relative h-[260px] overflow-hidden bg-[#DCE5F2] sm:h-[390px]">
          <img
            src={article.image}
            alt=""
            fetchPriority="high"
            className="h-full w-full object-cover"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#101C39]/70 via-transparent to-transparent"
          />
          <Link
            to="/blog"
            className="font-display absolute left-5 top-5 inline-flex items-center gap-2 rounded-full border border-white/40 bg-white/90 px-4 py-2 text-xs font-semibold text-[#23469B] shadow-sm backdrop-blur transition hover:bg-white sm:left-8 sm:top-8"
          >
            <ArrowRight className="h-4 w-4 rotate-180" />
            Journal
          </Link>
        </div>
        <div className="px-6 py-8 sm:px-12 sm:py-12 lg:px-16">
          <div className="font-display flex flex-wrap items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.13em] text-[#7D899D]">
            <span>{article.date}</span>
            <span aria-hidden="true" className="h-1 w-1 rounded-full bg-[#6D91D9]" />
            <span>{article.readTime}</span>
          </div>
          <h1 className="font-display mt-4 max-w-[980px] text-[clamp(2rem,5vw,3.5rem)] font-semibold leading-[1.08] tracking-[-0.05em] text-[#111827]">
            {article.title}
          </h1>
          <p className="mt-5 max-w-[900px] text-base leading-7 text-[#68758B] sm:text-lg sm:leading-8">
            {article.excerpt}
          </p>
          <div className="mt-8 space-y-5 border-t border-[#E7EBF2] pt-8 text-[15px] leading-8 text-[#526078] sm:text-base">
            {article.body.map((paragraph, index) => (
              <p key={`${article.id}-${index}`}>{paragraph}</p>
            ))}
          </div>
          <section
            aria-label="Article key ideas and takeaways"
            className="mt-10 grid gap-4 border-t border-[#E7EBF2] pt-8 md:grid-cols-3"
          >
            <div className="rounded-2xl border border-[#E4EAF2] bg-[#F8FAFC] p-5 sm:p-6">
              <h2 className="font-display text-base font-semibold text-[#172033]">Key ideas</h2>
              <ul className="mt-4 space-y-3 text-sm leading-6 text-[#526078]">
                {(article.keyIdeas ?? [article.excerpt]).map((idea) => (
                  <li key={idea} className="flex gap-2.5">
                    <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#6D91D9]" />
                    <span>{idea}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl border border-[#E4EAF2] bg-[#F8FAFC] p-5 sm:p-6">
              <h2 className="font-display text-base font-semibold text-[#172033]">Highlights</h2>
              <p className="mt-4 text-sm leading-6 text-[#526078]">
                {article.highlights ?? article.body[0]}
              </p>
            </div>
            <div className="rounded-2xl border border-[#DCE6F5] bg-[#F1F6FD] p-5 sm:p-6">
              <h2 className="font-display text-base font-semibold text-[#23469B]">Focus</h2>
              <p className="mt-4 text-sm leading-6 text-[#526078]">
                {article.focus ?? article.body.at(-1)}
              </p>
            </div>
          </section>
          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-[#E7EBF2] pt-7">
            <Link
              to="/blog"
              className="font-display inline-flex items-center gap-2 text-sm font-semibold text-[#23469B] hover:text-[#1B397F]"
            >
              <ArrowRight className="h-4 w-4 rotate-180" />
              More articles
            </Link>
            <Link
              to="/contact"
              className="font-display inline-flex items-center gap-2 rounded-xl bg-[#23469B] px-5 py-3 text-sm font-semibold text-white shadow-[0_10px_24px_-12px_rgba(35,70,155,0.65)] transition hover:-translate-y-0.5 hover:bg-[#1B397F]"
            >
              Talk with our team
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </article>
    </main>
  );
}
