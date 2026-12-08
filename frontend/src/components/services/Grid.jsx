import { useCallback, useMemo, useRef, useState } from 'react';
import { MEDIA, SERVICES, SITE_INFO, WHY_KITWOSD } from '../../data/kitwosd';
import { useCardTilt, useMaskReveal, useServiceTransition } from '../../utils/pageTransitions';
import { ServiceCard, WhyKitwosdCard } from './Cards';
import { ServiceDetailSheet } from './WhyModal';
import { OpenCursorRing } from './Effects';

const WHY_MEDIA = [MEDIA.studioWide, MEDIA.tableCollab, MEDIA.cohortLab];

/** Services 3-col catalog grid + Why Choose Kitwosd principles + detail sheet. */
export default function ServicesCatalog() {
  const { openServiceWithTransition } = useServiceTransition();

  const servicesSectionRef = useRef(null);
  const whySectionRef = useRef(null);
  const cursorRef = useRef(null);
  const sourceCardElRef = useRef(null);

  const [activeSheet, setActiveSheet] = useState(null);

  const whyCards = useMemo(
    () =>
      WHY_KITWOSD.map((reason, idx) => ({
        ...reason,
        cardPayload: {
          id: `why-${idx}`,
          eyebrow: `0${idx + 1} ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Why Choose Kitwosd`,
          title: reason.title,
          meta: 'Strategy  /  Tailored Process  /  Support Beyond Launch',
          description: reason.description,
          note: 'Kitwosd IT Support Center & Edu-kit Hub ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Lalitpur, Nepal.',
          image: WHY_MEDIA[idx % WHY_MEDIA.length],
          primaryHref: '/services/it-consultation',
          primaryLabel: 'Book an IT consultation',
          secondaryHref: `mailto:${SITE_INFO.email}?subject=${encodeURIComponent(reason.title)}`,
          secondaryLabel: 'Contact our team',
        },
      })),
    []
  );

  useMaskReveal(servicesSectionRef);
  useMaskReveal(whySectionRef);

  const { registerCard, handleHoverCard, handleLeaveCard, resetCursor } = useCardTilt({
    cursorRef,
  });

  const handleOpenServiceCard = useCallback(
    (service, cardEl) => {
      resetCursor();
      openServiceWithTransition?.(service, cardEl);
    },
    [openServiceWithTransition, resetCursor]
  );

  const handleOpenWhySheet = useCallback(
    (payload, cardEl) => {
      resetCursor();
      sourceCardElRef.current = cardEl;
      setActiveSheet(payload);
    },
    [resetCursor]
  );

  const handleCloseWhySheet = useCallback(() => {
    setActiveSheet(null);
  }, []);

  return (
    <>
      {!activeSheet && <OpenCursorRing cursorRef={cursorRef} />}

      {/* All Services Cards Grid */}
      <section
        ref={servicesSectionRef}
        aria-label="All services"
        className="kw-reveal-pending bg-white px-4 py-12 sm:px-6 sm:py-16 lg:px-10 lg:py-20"
      >
        <div className="mx-auto grid max-w-[1340px] gap-7 md:grid-cols-2 lg:grid-cols-3 lg:gap-8">
          {SERVICES.map((service, index) => (
            <ServiceCard
              key={service.id}
              service={service}
              index={index}
              registerCard={registerCard}
              onHoverCard={handleHoverCard}
              onLeaveCard={handleLeaveCard}
              onOpenService={handleOpenServiceCard}
            />
          ))}
        </div>
      </section>

      {/* Why Choose Kitwosd Cards Grid */}
      <section
        ref={whySectionRef}
        aria-labelledby="why-kitwosd-heading"
        className="kw-reveal-pending border-t border-[#E2E8F0] bg-[#F3F0EA]/55 px-4 py-14 sm:px-6 sm:py-18 lg:px-10 lg:py-22"
      >
        <div className="mx-auto max-w-[1340px]">
          <div className="mb-10 max-w-2xl">
            <div className="overflow-hidden">
              <p
                data-kw-slide
                data-kw-delay="40"
                className="font-service block text-xs font-bold uppercase tracking-[0.16em] text-[#22409A] will-change-transform"
              >
                Good work, built together
              </p>
            </div>
            <div className="mt-2 overflow-hidden">
              <h2
                id="why-kitwosd-heading"
                data-kw-slide
                data-kw-delay="110"
                className="font-service block text-3xl font-semibold tracking-[-0.04em] text-[#0F172A] will-change-transform sm:text-4xl"
              >
                Why choose Kitwosd?
              </h2>
            </div>
            <div className="mt-3 overflow-hidden">
              <p
                data-kw-slide
                data-kw-delay="180"
                className="block text-sm leading-7 text-[#64748B] will-change-transform"
              >
                Every project has its own needs. We bring the right mix of planning, skills, and
                follow-through to help you move from an idea to work you can keep building on.
              </p>
            </div>
          </div>

          <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
            {whyCards.map((reason, index) => (
              <WhyKitwosdCard
                key={reason.title}
                reason={reason}
                index={index}
                registerCard={registerCard}
                onHoverCard={handleHoverCard}
                onLeaveCard={handleLeaveCard}
                onOpen={handleOpenWhySheet}
              />
            ))}
          </div>
        </div>
      </section>

      <ServiceDetailSheet
        activeSheet={activeSheet}
        sourceCardElRef={sourceCardElRef}
        onClose={handleCloseWhySheet}
      />
    </>
  );
}
