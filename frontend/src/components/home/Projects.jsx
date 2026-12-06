import { PROJECTS } from '../../data/kitwosd';
import { useEmbersReveal } from '../../utils/embers';
import { ArrowRight, SectionHeader } from '../Primitives';

/**
 * Official Kitwosd Projects showcase (02) displaying both live kitwosd.com projects
 * side-by-side in a clean 2-column exhibition grid.
 */
export default function Projects() {
  const sectionRef = useEmbersReveal();

  return (
    <section
      id="projects"
      ref={sectionRef}
      aria-labelledby="projects-heading"
      className="kw-embers-section relative overflow-hidden border-b border-[#E2E8F0] bg-[#EFF6FF]/70 py-16 sm:py-22 lg:py-28"
    >
      <div className="mx-auto max-w-[1340px] px-4 sm:px-6 lg:px-10">
        <SectionHeader
          index="02"
          eyebrow="Recently completed work"
          headingId="projects-heading"
          title="Our latest"
          accent="projects."
          description="Selected web and mobile applications built and delivered by the Kitwosd team in Lalitpur."
          ruleClassName="from-[#22409A]/45 via-[#CBD5E1] to-transparent"
        />

        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-8">
          {PROJECTS.map((project, idx) => (
            <article
              key={project.id}
              data-embers="settle"
              data-lag={String(idx * 90)}
              data-dist="85"
              className="kw-stage-card group relative flex flex-col overflow-hidden rounded-2xl border border-[#CBD5E1] bg-white shadow-[0_30px_68px_-28px_rgba(15,23,42,0.14)] transition-colors duration-300 hover:border-[#22409A]/45"
            >
              {/* Live kitwosd.com Project Visual */}
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#DBEAFE]">
                <img
                  src={project.image}
                  alt={project.title}
                  loading="lazy"
                  decoding="async"
                  className="kw-stage-card-img h-full w-full object-cover"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0F172A]/55 via-transparent to-transparent"
                />
                <span className="font-display absolute left-4 top-4 rounded-lg bg-white/92 px-2.5 py-1 text-[12px] font-bold tabular-nums text-[#22409A] backdrop-blur-md">
                  0{idx + 1}
                </span>
              </div>

              {/* Project Body */}
              <div className="flex flex-1 flex-col justify-between p-6 sm:p-8">
                <div>
                  <span className="font-display text-[11px] font-bold uppercase tracking-[0.16em] text-[#22409A]">
                    {project.category}
                  </span>
                  <h3
                    className="font-display mt-2 font-bold tracking-[-0.026em] text-[#0F172A]"
                    style={{ fontSize: 'clamp(1.35rem, 2.1vw, 1.75rem)', lineHeight: 1.18 }}
                  >
                    {project.title}
                  </h3>
                  <p className="mt-3.5 text-[14.5px] leading-[1.68] text-[#475569]">
                    {project.summary}
                  </p>

                  <div className="mt-5 flex flex-wrap gap-2">
                    {project.stack.map((tech) => (
                      <span
                        key={tech}
                        className="rounded-md border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 py-1 font-display text-[11.5px] font-bold text-[#0F172A]"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>

                {project.liveUrl && (
                  <div className="mt-6 border-t border-[#E2E8F0] pt-4">
                    <a
                      href={project.liveUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="kw-trace-host group/link relative inline-flex items-center gap-2 py-0.5 font-display text-[12.5px] font-bold uppercase tracking-[0.08em] text-[#22409A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A]"
                    >
                      <span>Visit live site</span>
                      <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover/link:translate-x-1" />
                      <span className="kw-trace" aria-hidden="true" />
                    </a>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
