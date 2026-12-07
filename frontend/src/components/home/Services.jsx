import { useState } from 'react';
import { motion } from 'motion/react';
import { SERVICES } from '../../data/kitwosd';
import { SPRING_SNAPPY, useEmbersReveal } from '../../utils/embers';
import { usePointerSpotlight } from '../../utils/hooks';
import { ArrowRight, SectionHeader } from '../Primitives';

const SERVICE_ACCENTS = [
  {
    text: 'text-[#22409A]',
    borderHover: 'hover:border-[#22409A]/45',
    pillBg: 'bg-[#EFF6FF]/95 text-[#22409A]',
    bar: 'bg-[#22409A]',
    glow: 'from-[#22409A]/15',
  },
  {
    text: 'text-[#0F766E]',
    borderHover: 'hover:border-[#0F766E]/45',
    pillBg: 'bg-[#F0FDFA]/95 text-[#0F766E]',
    bar: 'bg-[#0F766E]',
    glow: 'from-[#0F766E]/15',
  },
  {
    text: 'text-[#4338CA]',
    borderHover: 'hover:border-[#4338CA]/45',
    pillBg: 'bg-[#EEF2FF]/95 text-[#4338CA]',
    bar: 'bg-[#4338CA]',
    glow: 'from-[#4338CA]/15',
  },
];

/**
 * Kitwosd Services band: 3-column architectural showcase cards
 * for Web Development, Digital Marketing, and App Development.
 */
export default function Services({ onSelectSection }) {
  const sectionRef = useEmbersReveal();
  const [activeId, setActiveId] = useState(SERVICES[0]?.id || 'web-development');
  const [spotRef, onPointerMove, onPointerLeave] = usePointerSpotlight('--sx', '--sy', '--sopa');

  return (
    <section
      id="services"
      ref={sectionRef}
      aria-labelledby="services-heading"
      className="kw-embers-section relative overflow-hidden border-b border-[#E2E8F0] bg-white py-16 sm:py-22 lg:py-28"
    >
      <div
        aria-hidden="true"
        className="kw-arch-grid pointer-events-none absolute inset-0 opacity-45 [mask-image:radial-gradient(ellipse_80%_70%_at_50%_30%,#000_25%,transparent_100%)]"
      />

      <div className="relative z-10 mx-auto max-w-[1340px] px-4 sm:px-6 lg:px-10">
        <SectionHeader
          eyebrow="What we're offering"
          headingId="services-heading"
          title="Services we're providing"
          accent="to our customers."
          description="Practical software engineering, digital growth, and mobile builds crafted for businesses across Nepal."
        />

        <div
          ref={spotRef}
          onPointerMove={onPointerMove}
          onPointerLeave={onPointerLeave}
          className="kw-surface-spot mt-10 grid grid-cols-1 gap-6 md:grid-cols-3"
        >
          {SERVICES.map((service, idx) => {
            const accent = SERVICE_ACCENTS[idx % SERVICE_ACCENTS.length];
            const isActive = service.id === activeId;

            return (
              <article
                key={service.id}
                data-embers="settle"
                data-lag={60 + idx * 80}
                data-dist="84"
                onMouseEnter={() => setActiveId(service.id)}
                onFocus={() => setActiveId(service.id)}
                className={`kw-stage-card group relative flex flex-col overflow-hidden rounded-2xl border border-[#CBD5E1]/90 bg-[#F8FAFC] shadow-[0_24px_56px_-28px_rgba(15,23,42,0.14)] transition-all duration-300 hover:-translate-y-1 hover:bg-white hover:shadow-[0_32px_68px_-26px_rgba(15,23,42,0.18)] ${accent.borderHover}`}
              >
                {isActive && (
                  <motion.span
                    layoutId="kw-service-card-bar"
                    transition={SPRING_SNAPPY}
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-x-0 top-0 z-20 h-[3px] ${accent.bar}`}
                  />
                )}

                <div className="relative h-56 overflow-hidden bg-[#EFF6FF] sm:h-60">
                  <img
                    src={service.image}
                    alt={service.label}
                    loading="lazy"
                    decoding="async"
                    className="kw-stage-card-img h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-0 bg-gradient-to-t ${accent.glow} via-transparent to-[#0F172A]/25`}
                  />

                  <span
                    className={`font-display absolute bottom-3.5 left-4 rounded-md px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-[0.1em] shadow-sm backdrop-blur-md ${accent.pillBg}`}
                  >
                    {service.specValue}
                  </span>
                </div>

                <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
                  <div>
                    <h3
                      className={`font-display text-[20px] font-bold tracking-[-0.025em] text-[#0F172A] transition-colors sm:text-[22px] ${
                        isActive ? accent.text : ''
                      }`}
                    >
                      {service.label}
                    </h3>
                    <p className="mt-2 text-[13.5px] leading-relaxed text-[#475569] sm:text-[14px]">
                      {service.desc}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-[#E2E8F0] pt-4">
                    <span className="font-display text-[11px] font-bold uppercase tracking-[0.1em] text-[#64748B]">
                      {service.specLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() => onSelectSection?.('courses')}
                      aria-label={`Explore ${service.label} and related courses`}
                      className={`inline-flex cursor-pointer items-center gap-1.5 font-display text-[12.5px] font-bold transition-transform group-hover:translate-x-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A] ${accent.text}`}
                    >
                      <span>Learn more</span>
                      <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
