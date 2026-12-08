import { useEffect, useRef } from 'react';
import { SERVICES } from '../../data/kitwosd';
import {
  useCardTilt,
  useMaskReveal,
  useServiceTransition,
} from '../../utils/pageTransitions';
import { OfferingCard } from './Cards';

/** Service offerings grid, Why Kitwosd FAQ accordion, and sticky sidebar. */
export default function ServiceDetailBody({ service }) {
  const serviceId = service.id;
  const { openServiceWithTransition } = useServiceTransition();

  const includesSectionRef = useRef(null);
  const whySectionRef = useRef(null);
  const sidebarRef = useRef(null);
  const topServicesSurfaceRef = useRef(null);
  const topServicesShadowRef = useRef(null);
  const topServicesCardRef = useRef(null);
  const tagsSurfaceRef = useRef(null);
  const tagsShadowRef = useRef(null);
  const tagsCardRef = useRef(null);

  const { registerCard, handleHoverCard, handleLeaveCard } = useCardTilt({
    tiltXRange: 8,
    tiltYRange: 12,
    liftPx: 5,
  });

  useEffect(() => {
    const unregTop = registerCard('sidebar-top-services', {
      surfaceEl: topServicesSurfaceRef.current,
      shadowEl: topServicesShadowRef.current,
    });
    const unregTags = registerCard('sidebar-tags', {
      surfaceEl: tagsSurfaceRef.current,
      shadowEl: tagsShadowRef.current,
    });
    return () => {
      unregTop();
      unregTags();
    };
  }, [registerCard, serviceId]);

  useMaskReveal(includesSectionRef, { triggerKey: serviceId });
  useMaskReveal(whySectionRef, { triggerKey: serviceId });
  useMaskReveal(sidebarRef, { triggerKey: serviceId });

  return (
    <section className="px-4 py-12 sm:px-6 sm:py-16 lg:px-10 lg:py-20">
      <div className="mx-auto grid max-w-[1340px] items-start gap-8 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-12">
        <article className="space-y-14 sm:space-y-16">
          <section ref={includesSectionRef} aria-labelledby="service-includes-heading">
            <div className="mb-7">
              <div className="overflow-hidden">
                <p
                  data-kw-slide
                  data-kw-delay="20"
                  className="font-service block text-xs font-bold uppercase tracking-[0.16em] text-[#22409A] will-change-transform"
                >
                  What we can help with
                </p>
              </div>
              <div className="mt-2 overflow-hidden">
                <h2
                  id="service-includes-heading"
                  data-kw-slide
                  data-kw-delay="90"
                  className="font-service block text-3xl font-semibold tracking-[-0.04em] text-[#0F172A] will-change-transform sm:text-4xl"
                >
                  Services included
                </h2>
              </div>
              <div className="mt-3 max-w-2xl overflow-hidden">
                <p
                  data-kw-slide
                  data-kw-delay="150"
                  className="block text-sm leading-6 text-[#64748B] will-change-transform"
                >
                  WeÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ll shape the work around what you need. Here are the areas we can help you
                  with.
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {service.offerings.map((offering, index) => (
                <OfferingCard
                  key={offering.title}
                  offering={offering}
                  index={index}
                  registerCard={registerCard}
                  onHoverCard={handleHoverCard}
                  onLeaveCard={handleLeaveCard}
                />
              ))}
            </div>
          </section>

          <section ref={whySectionRef} aria-labelledby="why-kitwosd-heading">
            <div className="mb-7">
              <div className="overflow-hidden">
                <p
                  data-kw-slide
                  data-kw-delay="20"
                  className="font-service block text-xs font-bold uppercase tracking-[0.16em] text-[#22409A] will-change-transform"
                >
                  A process shaped around the work
                </p>
              </div>
              <div className="mt-2 overflow-hidden">
                <h2
                  id="why-kitwosd-heading"
                  data-kw-slide
                  data-kw-delay="90"
                  className="font-service block text-3xl font-semibold tracking-[-0.04em] text-[#0F172A] will-change-transform sm:text-4xl"
                >
                  Why choose Kitwosd for {service.label}?
                </h2>
              </div>
              <div className="mt-3 max-w-3xl overflow-hidden">
                <p
                  data-kw-slide
                  data-kw-delay="150"
                  className="block text-sm leading-7 text-[#64748B] will-change-transform"
                >
                  {service.whyChooseIntro}
                </p>
              </div>
            </div>

            <div className="divide-y divide-[#E2E8F0] border-y border-[#E2E8F0]">
              {service.whyChooseUs.map((reason, index) => (
                <details key={reason.title} open={index === 0} className="group py-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-5 rounded-sm text-[#0F172A] transition-colors hover:text-[#22409A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A] [&::-webkit-details-marker]:hidden">
                    <span className="overflow-hidden">
                      <span
                        data-kw-slide
                        data-kw-delay={60 + index * 60}
                        className="font-service block text-base font-semibold leading-6 will-change-transform"
                      >
                        {reason.title}
                      </span>
                    </span>
                    <svg
                      viewBox="0 0 20 20"
                      aria-hidden="true"
                      className="h-4 w-4 shrink-0 text-[#22409A] transition-transform duration-200 group-open:rotate-180"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="m5 7.5 5 5 5-5" />
                    </svg>
                  </summary>
                  <p className="font-sans mt-3 max-w-3xl pr-8 text-sm leading-7 text-[#64748B]">
                    {reason.description}
                  </p>
                </details>
              ))}
            </div>
          </section>
        </article>

        <aside ref={sidebarRef} className="space-y-6 lg:sticky lg:top-32">
          <div data-kw-card-scale data-kw-delay="60" className="relative [perspective:1200px]">
            <div
              ref={topServicesShadowRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-[6%] -bottom-4 h-7 origin-center bg-[radial-gradient(50%_50%_at_50%_40%,rgba(20,24,40,0.22),rgba(20,24,40,0.08)_55%,transparent_74%)] will-change-transform"
            />
            <div
              ref={topServicesSurfaceRef}
              onPointerEnter={(e) =>
                handleHoverCard('sidebar-top-services', e, topServicesCardRef.current)
              }
              onPointerMove={(e) =>
                handleHoverCard('sidebar-top-services', e, topServicesCardRef.current)
              }
              onPointerLeave={() => handleLeaveCard('sidebar-top-services')}
              className="relative origin-center rounded-xl [transform-style:preserve-3d] will-change-transform [--shade:0] after:pointer-events-none after:absolute after:inset-0 after:z-[5] after:rounded-[inherit] after:bg-[#0f172a] after:opacity-[var(--shade)] after:content-['']"
            >
              <section
                ref={topServicesCardRef}
                className="rounded-xl border border-[#CBD5E1]/90 bg-[#F3F0EA]/65 p-5 shadow-[0_14px_34px_-26px_rgba(15,23,42,0.22)] sm:p-6"
              >
                <div className="overflow-hidden">
                  <h2
                    data-kw-slide
                    data-kw-delay="100"
                    className="font-service block text-lg font-semibold text-[#0F172A] will-change-transform"
                  >
                    Top services
                  </h2>
                </div>
                <div
                  data-kw-rule
                  data-kw-delay="140"
                  className="mt-3 h-px w-10 bg-[#22409A]"
                />
                <nav aria-label="Top services" className="mt-4 space-y-1">
                  {SERVICES.map((item) => {
                    const isCurrent = item.id === service.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        aria-current={isCurrent ? 'page' : undefined}
                        onClick={(e) => {
                          if (!isCurrent) {
                            openServiceWithTransition?.(item, e.currentTarget);
                          }
                        }}
                        className={`block w-full rounded-lg px-3 py-2.5 text-left text-sm transition-colors duration-200 hover:bg-[#DBEAFE] hover:text-[#1E3A8A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A] ${
                          isCurrent
                            ? 'bg-[#EFF6FF] font-medium text-[#22409A]'
                            : 'text-[#64748B]'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </nav>
              </section>
            </div>
          </div>

          <div data-kw-card-scale data-kw-delay="140" className="relative [perspective:1200px]">
            <div
              ref={tagsShadowRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-[6%] -bottom-4 h-7 origin-center bg-[radial-gradient(50%_50%_at_50%_40%,rgba(20,24,40,0.22),rgba(20,24,40,0.08)_55%,transparent_74%)] will-change-transform"
            />
            <div
              ref={tagsSurfaceRef}
              onPointerEnter={(e) => handleHoverCard('sidebar-tags', e, tagsCardRef.current)}
              onPointerMove={(e) => handleHoverCard('sidebar-tags', e, tagsCardRef.current)}
              onPointerLeave={() => handleLeaveCard('sidebar-tags')}
              className="relative origin-center rounded-xl [transform-style:preserve-3d] will-change-transform [--shade:0] after:pointer-events-none after:absolute after:inset-0 after:z-[5] after:rounded-[inherit] after:bg-[#0f172a] after:opacity-[var(--shade)] after:content-['']"
            >
              <section
                ref={tagsCardRef}
                className="rounded-xl border border-[#CBD5E1]/90 bg-[#F3F0EA]/65 p-5 shadow-[0_14px_34px_-26px_rgba(15,23,42,0.22)] sm:p-6"
              >
                <div className="overflow-hidden">
                  <h2
                    data-kw-slide
                    data-kw-delay="180"
                    className="font-service block text-lg font-semibold text-[#0F172A] will-change-transform"
                  >
                    Tags
                  </h2>
                </div>
                <div
                  data-kw-rule
                  data-kw-delay="220"
                  className="mt-3 h-px w-10 bg-[#22409A]"
                />
                <div className="mt-4 flex flex-wrap gap-2">
                  {service.detailTags.map((tag) => (
                    <span
                      key={tag}
                      className="font-display rounded-md border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-medium text-[#475569] transition-colors duration-200 hover:border-[#BFDBFE] hover:bg-[#DBEAFE] hover:text-[#1E3A8A]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </section>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}
