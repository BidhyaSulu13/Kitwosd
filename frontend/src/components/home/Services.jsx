import { CLIENTS, NAV_ITEMS } from '../../data/kitwosd';
import { useEmbersReveal } from '../../utils/embers';
import { CornerBrackets, SectionHeader, UpRightArrow } from '../Primitives';

/**
 * Daylight architectural Services & Clients band driven by Embers mask reveals
 * and 55-keyframe exponential-settle choreography.
 */
export default function Services({ onSelectSection }) {
  const sectionRef = useEmbersReveal();
  const services = NAV_ITEMS.find((item) => item.id === 'services')?.panel?.items || [];

  return (
    <section
      id="services"
      ref={sectionRef}
      aria-labelledby="services-heading"
      className="kw-embers-section relative overflow-hidden border-b border-[#E2E8F0] bg-white py-14 sm:py-20 lg:py-28"
    >
      <div className="mx-auto max-w-[1340px] px-4 sm:px-6 lg:px-10">
        <SectionHeader
          index="01"
          eyebrow="What we're offering"
          headingId="services-heading"
          title="Services we're providing to"
          accent="our customers."
          description="Software platforms, mobile applications, and technical growth systems engineered cleanly from our Lalitpur studio — built for daily reliability."
        />

        {/* 4 Service Cards settling on the 55-keyframe Embers curve */}
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {services.map((service, idx) => (
            <article
              key={service.id}
              data-embers="settle"
              data-lag={idx * 120}
              data-dist="100"
              className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-6 transition-colors duration-300 hover:border-[#22409A]/50 hover:bg-white hover:shadow-[0_26px_54px_-22px_rgba(34,64,154,0.16)]"
            >
              <CornerBrackets className="!opacity-0 group-hover:!opacity-70" />

              <div>
                <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-4">
                  <span className="kw-stage-archivo text-[28px] font-light leading-none text-[#22409A]">
                    0{idx + 1}
                  </span>
                  <span className="font-display text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#64748B]">
                    {service.specValue}
                  </span>
                </div>

                <h3 className="kw-stage-archivo mt-5 text-[19px] font-semibold uppercase tracking-[-0.015em] text-[#0F172A] transition-colors group-hover:text-[#22409A]">
                  {service.label}
                </h3>

                <p className="mt-2.5 text-[13.5px] leading-relaxed text-[#475569]">
                  {service.desc}
                </p>
              </div>

              <div className="mt-6">
                <div className="flex flex-wrap gap-1.5">
                  {service.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-md border border-[#E2E8F0] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#475569]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => onSelectSection?.('contact')}
                  className="kw-trace-host relative mt-6 inline-flex items-center gap-2 py-0.5 font-display text-[12.5px] font-bold uppercase tracking-[0.08em] text-[#22409A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A]"
                >
                  <span>Discuss build</span>
                  <UpRightArrow className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  <span className="kw-trace" aria-hidden="true" />
                </button>
              </div>
            </article>
          ))}
        </div>

        {/* Embers Caption-Styled Clients Strip */}
        <div className="mt-12 border-t border-[#E2E8F0] pt-8 sm:mt-16 sm:pt-10">
          <div className="grid grid-cols-1 gap-5 min-[440px]:grid-cols-2 sm:grid-cols-3 sm:gap-6 lg:grid-cols-5">
            {CLIENTS.map((client, idx) => (
              <div key={client.id} className="overflow-hidden">
                <div
                  data-embers="caption"
                  data-lag={idx * 70}
                  className="flex items-center gap-3"
                >
                  <span className="kw-stage-archivo text-[22px] font-light leading-none text-[#22409A]/70">
                    0{idx + 1}
                  </span>
                  <div className="border-l border-[#22409A]/25 pl-3">
                    <span className="block font-display text-[15px] font-bold text-[#0F172A]">
                      {client.name}
                    </span>
                    <span className="block text-[11.5px] text-[#64748B]">{client.sector}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
