import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { SITE_INFO } from '../../data/kitwosd';
import {
  LINE_EASE,
  SHEET_EASE,
  prefersReducedMotion,
  useCardTilt,
} from '../../utils/pageTransitions';
import { ServiceCarousel } from './Carousel';

/** Editorial hero section + 3D ink-blot gallery carousel for /services/:serviceId. */
export default function ServiceDetailHero({ service }) {
  const heroSectionRef = useRef(null);
  const heroLinesRef = useRef([]);

  const { registerCard, handleHoverCard, handleLeaveCard } = useCardTilt({
    tiltXRange: 8,
    tiltYRange: 12,
    liftPx: 5,
  });

  useEffect(() => {
    const heroEl = heroSectionRef.current;
    if (!heroEl || prefersReducedMotion()) return undefined;

    const anims = [];
    const clipAnim = heroEl.animate(
      [
        { clipPath: 'inset(3.5% 3.5% 3.5% 3.5% round 16px)' },
        { clipPath: 'inset(0px 0px 0px 0px round 0px)' },
      ],
      { duration: 850, easing: SHEET_EASE, fill: 'both' }
    );
    clipAnim.onfinish = () => clipAnim.cancel();
    anims.push(clipAnim);

    heroLinesRef.current.forEach((lineEl, idx) => {
      if (!lineEl) return;
      const anim = lineEl.animate(
        [
          { transform: 'translate3d(0, 110%, 0)' },
          { transform: 'translate3d(0, 0, 0)' },
        ],
        {
          duration: 850,
          delay: 140 + idx * 65,
          easing: LINE_EASE,
          fill: 'both',
        }
      );
      anim.onfinish = () => anim.cancel();
      anims.push(anim);
    });

    return () => {
      anims.forEach((a) => {
        try {
          a.cancel();
        } catch {
          // Ignore finished animations
        }
      });
    };
  }, [service.id]);

  const contactHref = `mailto:${SITE_INFO.email}?subject=${encodeURIComponent(
    `Let's discuss ${service.label}`
  )}`;

  return (
    <section
      ref={heroSectionRef}
      className="border-b border-[#E2E8F0] bg-[#F3F0EA]/65 px-4 py-8 sm:px-6 sm:py-12 lg:px-10 lg:py-14"
    >
      <div className="mx-auto max-w-[1340px]">
        <div className="inline-block overflow-hidden">
          <Link
            to="/services"
            ref={(el) => {
              heroLinesRef.current[0] = el;
            }}
            className="font-service block text-xs font-bold uppercase tracking-[0.1em] text-[#64748B] transition-colors will-change-transform hover:text-[#22409A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A]"
          >
            Back to all services
          </Link>
        </div>

        <div className="mt-7 grid items-center gap-8 lg:grid-cols-[1fr_0.92fr] lg:gap-14">
          <div key={service.id}>
            <div className="overflow-hidden">
              <p
                ref={(el) => {
                  heroLinesRef.current[1] = el;
                }}
                className="font-display block text-xs font-bold uppercase tracking-[0.16em] text-[#22409A] will-change-transform"
              >
                {service.specLabel}
              </p>
            </div>

            <div className="mt-3 overflow-hidden">
              <h1
                ref={(el) => {
                  heroLinesRef.current[2] = el;
                }}
                className="font-service block text-4xl font-semibold leading-[1.05] tracking-[-0.045em] text-[#0F172A] will-change-transform sm:text-5xl lg:text-6xl"
              >
                {service.label}
              </h1>
            </div>

            <div className="mt-5 max-w-xl overflow-hidden">
              <p
                ref={(el) => {
                  heroLinesRef.current[3] = el;
                }}
                className="font-display block text-base font-medium leading-7 text-[#334155] will-change-transform sm:text-lg"
              >
                {service.desc}
              </p>
            </div>

            <div className="mt-5 overflow-hidden">
              <h2
                ref={(el) => {
                  heroLinesRef.current[4] = el;
                }}
                className="font-service block text-lg font-semibold text-[#0F172A] will-change-transform"
              >
                {service.aboutHeading}
              </h2>
            </div>

            <div className="mt-2 max-w-xl overflow-hidden">
              <p
                ref={(el) => {
                  heroLinesRef.current[5] = el;
                }}
                className="font-sans block text-[15px] leading-7 text-[#475569] will-change-transform"
              >
                {service.overview}
              </p>
            </div>

            <div className="mt-4 overflow-hidden border-l-2 border-[#93C5FD] pl-4">
              <div
                ref={(el) => {
                  heroLinesRef.current[6] = el;
                }}
                className="block will-change-transform"
              >
                <p className="font-display text-[11px] font-semibold uppercase tracking-[0.1em] text-[#1E3A8A]">
                  What to expect
                </p>
                <p className="font-sans mt-1.5 text-sm leading-6 text-[#475569]">
                  {service.note}
                </p>
              </div>
            </div>

            <div className="mt-5 overflow-hidden">
              <div
                ref={(el) => {
                  heroLinesRef.current[7] = el;
                }}
                className="block will-change-transform"
              >
                <p className="font-display text-[11px] font-semibold uppercase tracking-[0.1em] text-[#1E3A8A]">
                  Highlights
                </p>
                <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-2">
                  {service.highlights.map((highlight) => (
                    <li
                      key={highlight}
                      className="font-sans inline-flex items-center gap-2 text-sm leading-6 text-[#475569]"
                    >
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#3B82F6]"
                      />
                      {highlight}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="mt-5 overflow-hidden">
              <div
                ref={(el) => {
                  heroLinesRef.current[8] = el;
                }}
                className="inline-block will-change-transform"
              >
                {service.id === 'it-training' ? (
                  <Link
                    to="/courses"
                    className="font-service inline-flex items-center rounded-xl bg-[#22409A] px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-[#2563EB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A] focus-visible:ring-offset-2"
                  >
                    Explore our courses
                  </Link>
                ) : (
                  <a
                    href={contactHref}
                    className="font-service inline-flex items-center rounded-xl bg-[#22409A] px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-[#2563EB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A] focus-visible:ring-offset-2"
                  >
                    {service.id === 'it-consultation'
                      ? 'Discuss your IT needs'
                      : 'Discuss your project'}
                  </a>
                )}
              </div>
            </div>
          </div>

          <ServiceCarousel
            key={service.id}
            service={service}
            registerCard={registerCard}
            onHoverCard={handleHoverCard}
            onLeaveCard={handleLeaveCard}
          />
        </div>
      </div>
    </section>
  );
}
