import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { SERVICES } from '../../data/kitwosd';
import { EASE_OUT, EASE_SMOOTH, SPRING_SNAPPY, useEmbersReveal } from '../../utils/embers';
import { usePointerSpotlight } from '../../utils/hooks';
import { ArrowRight, SectionHeader, VNotchDivider } from '../Primitives';

/**
 * Official Kitwosd Services band (01) featuring Web Development, Digital Marketing,
 * and App Development with live kitwosd.com photography and interactive ledger.
 */
export default function Services({ onSelectSection }) {
  const sectionRef = useEmbersReveal();
  const [activeId, setActiveId] = useState(SERVICES[0]?.id || 'web-development');
  const [spotRef, onPointerMove, onPointerLeave] = usePointerSpotlight('--sx', '--sy', '--sopa');

  const activeService = SERVICES.find((s) => s.id === activeId) || SERVICES[0];

  return (
    <section
      id="services"
      ref={sectionRef}
      aria-labelledby="services-heading"
      className="kw-embers-section relative overflow-hidden border-b border-[#E2E8F0] bg-white py-16 sm:py-22 lg:py-28"
    >
      <div
        aria-hidden="true"
        className="kw-arch-grid pointer-events-none absolute inset-0 opacity-50 [mask-image:radial-gradient(ellipse_80%_70%_at_50%_30%,#000_25%,transparent_100%)]"
      />

      <div className="relative z-10 mx-auto max-w-[1340px] px-4 sm:px-6 lg:px-10">
        <SectionHeader
          index="01"
          eyebrow="What we're offering"
          headingId="services-heading"
          title="Services we're providing"
          accent="to our customers."
          description="Our IT education and software development services bring together practical engineering, digital marketing, and hands-on training tailored for real results."
        />

        {/* Interactive Ledger + Live kitwosd.com Photography Plate */}
        <div
          ref={spotRef}
          onPointerMove={onPointerMove}
          onPointerLeave={onPointerLeave}
          data-embers="settle"
          data-lag="80"
          data-dist="90"
          className="kw-surface-spot relative mt-10 grid overflow-hidden rounded-2xl border border-[#CBD5E1]/90 bg-white/95 shadow-[0_32px_74px_-28px_rgba(15,23,42,0.12)] lg:grid-cols-12"
        >
          {/* Left 7 Cols: 3 Official Kitwosd Services */}
          <div className="relative z-10 flex flex-col divide-y divide-[#E2E8F0] lg:col-span-7 lg:border-r lg:border-[#E2E8F0]">
            {SERVICES.map((service, idx) => {
              const isSelected = service.id === activeService?.id;
              return (
                <button
                  key={service.id}
                  type="button"
                  aria-pressed={isSelected}
                  onMouseEnter={() => setActiveId(service.id)}
                  onFocus={() => setActiveId(service.id)}
                  onClick={() => setActiveId(service.id)}
                  className={`group relative flex flex-1 w-full items-center justify-between gap-4 px-5 py-6 text-left transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#22409A] sm:px-7 sm:py-7 ${
                    isSelected ? 'bg-[#EFF6FF]/65' : 'bg-transparent hover:bg-[#F8FAFC]'
                  }`}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="kw-service-rail"
                      transition={SPRING_SNAPPY}
                      className="pointer-events-none absolute bottom-3 left-0 top-3 w-[3px] rounded-r-full bg-[#22409A]"
                      aria-hidden="true"
                    />
                  )}

                  <div className="flex items-start gap-4 sm:items-center sm:gap-5">
                    <span
                      className={`font-display shrink-0 text-[24px] font-semibold tabular-nums leading-none tracking-[-0.03em] transition-colors sm:text-[28px] ${
                        isSelected ? 'text-[#22409A]' : 'text-[#94A3B8] group-hover:text-[#22409A]/70'
                      }`}
                    >
                      0{idx + 1}
                    </span>

                    <div className="border-l border-[#CBD5E1] pl-4">
                      <h3
                        className={`font-display text-[18px] font-bold tracking-[-0.02em] transition-colors sm:text-[21px] ${
                          isSelected ? 'text-[#22409A]' : 'text-[#0F172A]'
                        }`}
                      >
                        {service.label}
                      </h3>
                      <p className="mt-1.5 max-w-[480px] text-[13.5px] leading-relaxed text-[#475569]">
                        {service.desc}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-all duration-300 sm:inline-flex ${
                      isSelected
                        ? 'border-[#22409A] bg-[#22409A] text-white'
                        : 'border-[#E2E8F0] bg-white text-[#64748B] group-hover:border-[#22409A]/40 group-hover:text-[#22409A]'
                    }`}
                    aria-hidden="true"
                  >
                    <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5" />
                  </span>
                </button>
              );
            })}
          </div>

          {/* Right 5 Cols: Live kitwosd.com Service Image & Details */}
          {activeService && (
            <div className="kw-stage-card relative z-10 flex flex-col justify-between bg-[#F8FAFC] lg:col-span-5">
              <div className="relative h-56 overflow-hidden bg-[#DBEAFE] sm:h-64 lg:h-72">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.img
                    key={activeService.id}
                    src={activeService.image}
                    alt={activeService.label}
                    loading="lazy"
                    decoding="async"
                    initial={{ opacity: 0, scale: 1.07 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.45, ease: EASE_OUT }}
                    className="kw-stage-card-img h-full w-full object-cover"
                  />
                </AnimatePresence>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0F172A]/45 via-transparent to-transparent"
                />
                <VNotchDivider fill="#F8FAFC" />
              </div>

              <div className="flex flex-1 flex-col justify-between p-6 sm:p-7">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={activeService.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.22, ease: EASE_SMOOTH }}
                  >
                    <p className="text-[14.5px] leading-relaxed text-[#334155]">
                      {activeService.note}
                    </p>

                    <div className="mt-5 flex flex-wrap gap-1.5">
                      {activeService.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1 font-display text-[11.5px] font-bold text-[#0F172A]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </motion.div>
                </AnimatePresence>

                <div className="mt-6 border-t border-[#E2E8F0] pt-5">
                  <button
                    type="button"
                    onClick={() => onSelectSection?.('contact')}
                    className="kw-cta-sheen group relative inline-flex h-11 w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-[#22409A] px-5 font-display text-[12.5px] font-bold uppercase tracking-[0.08em] text-white shadow-[0_14px_28px_-10px_rgba(34,64,154,0.48)] transition-colors hover:bg-[#2563EB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A]"
                  >
                    <span className="relative z-10">Talk about {activeService.label}</span>
                    <ArrowRight className="relative z-10 h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
