import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { SERVICES, SITE_INFO } from '../data/kitwosd';
import {
  INK_CIRCLES_LANDSCAPE,
  LINE_EASE,
  PAPER_GRAIN_URI,
  SHEET_EASE,
  clamp,
  prefersReducedMotion,
  useMaskReveal,
  useServiceTransition,
} from '../utils/vasariTransition';
import '../components/services/servicesTransition.css';

function ServiceCarousel({
  service,
  registerCard,
  onHoverCard,
  onLeaveCard,
}) {
  const images = service.gallery?.length ? service.gallery : [service.image];
  const [activeIndex, setActiveIndex] = useState(0);
  const [prevIndex, setPrevIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const surfaceRef = useRef(null);
  const shadowRef = useRef(null);
  const frameRef = useRef(null);
  const inkCirclesRef = useRef([]);
  const inkStartRef = useRef(null);
  const imageCount = images.length;

  useEffect(() => {
    return registerCard('detail-poster', {
      surfaceEl: surfaceRef.current,
      shadowEl: shadowRef.current,
    });
  }, [registerCard]);

  // Auto-advance gallery every 5s when unpaused
  useEffect(() => {
    if (paused || imageCount < 2) return undefined;

    const timer = window.setInterval(() => {
      setActiveIndex((current) => {
        setPrevIndex(current);
        return (current + 1) % imageCount;
      });
    }, 5000);

    return () => window.clearInterval(timer);
  }, [imageCount, paused]);

  // Animate 7-circle ragged ink-blot reveal whenever activeIndex changes (or on mount)
  useEffect(() => {
    const reduced = prefersReducedMotion();

    if (reduced) {
      inkCirclesRef.current.forEach((el) => el?.setAttribute('r', '620'));
      return undefined;
    }

    inkCirclesRef.current.forEach((el) => el?.setAttribute('r', '0'));
    inkStartRef.current = performance.now();
    const initialDelay = activeIndex === 0 && prevIndex === 0 ? 120 : 40;

    let rafId = 0;
    const tickInk = (now) => {
      let allComplete = true;
      INK_CIRCLES_LANDSCAPE.forEach(([, , delay], idx) => {
        const circleEl = inkCirclesRef.current[idx];
        if (!circleEl) return;
        const elapsed = now - inkStartRef.current - initialDelay - delay;
        const t = clamp(elapsed / 1150, 0, 1);
        if (t < 1) allComplete = false;
        const eased = 1 - Math.pow(1 - t, 3);
        circleEl.setAttribute('r', (eased * 620).toFixed(1));
      });
      if (!allComplete) {
        rafId = window.requestAnimationFrame(tickInk);
      }
    };

    rafId = window.requestAnimationFrame(tickInk);
    return () => window.cancelAnimationFrame(rafId);
  }, [activeIndex, prevIndex]);

  const filterId = `detail-carousel-ink-filter-${service.id}`;
  const maskId = `detail-carousel-ink-mask-${service.id}`;

  return (
    <div className="vasari-card-wrap">
      <div ref={shadowRef} aria-hidden="true" className="vasari-card-floor-shadow" />
      <div
        ref={surfaceRef}
        onPointerEnter={(e) => onHoverCard('detail-poster', e, frameRef.current)}
        onPointerMove={(e) => onHoverCard('detail-poster', e, frameRef.current)}
        onPointerLeave={() => onLeaveCard('detail-poster')}
        className="vasari-card-surface rounded-2xl"
      >
        <div
          ref={frameRef}
          role="region"
          aria-label={`${service.label} gallery`}
          aria-roledescription="carousel"
          aria-live="off"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          className="relative aspect-[1.4] overflow-hidden rounded-2xl border border-[#CBD5E1]/80 bg-[#E6E1D6] shadow-[0_28px_64px_-32px_rgba(15,23,42,0.3)]"
        >
          {/* Underlying previous photo so ink-blot bleeds directly from one photo to the next */}
          <img
            src={images[prevIndex]}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 h-full w-full object-cover"
          />

          <svg
            viewBox="0 0 700 500"
            preserveAspectRatio="xMidYMid slice"
            role="img"
            aria-label={`${service.label} project example ${activeIndex + 1}`}
            className="relative z-10 h-full w-full"
          >
            <defs>
              <filter id={filterId} x="-25%" y="-25%" width="150%" height="150%">
                <feTurbulence
                  type="fractalNoise"
                  baseFrequency="0.011"
                  numOctaves="3"
                  seed="7"
                  result="noise"
                />
                <feDisplacementMap
                  in="SourceGraphic"
                  in2="noise"
                  scale="120"
                  xChannelSelector="R"
                  yChannelSelector="G"
                />
              </filter>
              <mask id={maskId}>
                <rect width="700" height="500" fill="#000" />
                <g filter={`url(#${filterId})`}>
                  {INK_CIRCLES_LANDSCAPE.map(([cx, cy], idx) => (
                    <circle
                      key={`${cx}-${cy}`}
                      ref={(el) => {
                        inkCirclesRef.current[idx] = el;
                      }}
                      cx={cx}
                      cy={cy}
                      r="0"
                      fill="#fff"
                    />
                  ))}
                </g>
              </mask>
            </defs>
            <image
              href={images[activeIndex]}
              x="0"
              y="0"
              width="700"
              height="500"
              preserveAspectRatio="xMidYMid slice"
              mask={`url(#${maskId})`}
            />
          </svg>
        </div>
      </div>
    </div>
  );
}

function OfferingCard({ offering, index, registerCard, onHoverCard, onLeaveCard }) {
  const surfaceRef = useRef(null);
  const shadowRef = useRef(null);
  const cardRef = useRef(null);
  const cardId = `offering-${index}`;
  const delay = (index % 2) * 85;

  useEffect(() => {
    return registerCard(cardId, {
      surfaceEl: surfaceRef.current,
      shadowEl: shadowRef.current,
    });
  }, [cardId, registerCard]);

  return (
    <article
      data-vasari-card-scale
      data-vasari-delay={delay}
      className="vasari-card-wrap group"
    >
      <div ref={shadowRef} aria-hidden="true" className="vasari-card-floor-shadow" />
      <div
        ref={surfaceRef}
        onPointerEnter={(e) => onHoverCard(cardId, e, cardRef.current)}
        onPointerMove={(e) => onHoverCard(cardId, e, cardRef.current)}
        onPointerLeave={() => onLeaveCard(cardId)}
        className="vasari-card-surface rounded-xl"
      >
        <div
          ref={cardRef}
          className="relative overflow-hidden rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-[0_14px_34px_-26px_rgba(15,23,42,0.22)] transition-[border-color,background-color,box-shadow] duration-300 hover:border-[#93C5FD] hover:bg-[#EFF6FF]/70 hover:shadow-[0_22px_44px_-26px_rgba(34,64,154,0.34)] sm:p-6"
        >
          <span
            aria-hidden="true"
            className="absolute inset-y-0 left-0 w-1 origin-top scale-y-0 bg-[#22409A] transition-transform duration-500 ease-[cubic-bezier(.2,.8,.2,1)] group-hover:scale-y-100"
          />
          <div className="vasari-mask">
            <h3
              data-vasari-slide
              data-vasari-delay={delay + 70}
              className="vasari-mask-line font-service text-base font-semibold leading-6 text-[#0F172A] transition-colors duration-300 group-hover:text-[#22409A]"
            >
              {offering.title}
            </h3>
          </div>
          <div className="vasari-mask mt-2.5">
            <p
              data-vasari-slide
              data-vasari-delay={delay + 130}
              className="vasari-mask-line text-sm leading-6 text-[#64748B]"
            >
              {offering.description}
            </p>
          </div>
        </div>
      </div>
    </article>
  );
}

export default function ServiceDetailPage() {
  const { serviceId } = useParams();
  const service = SERVICES.find((item) => item.id === serviceId);

  if (!service) {
    return <Navigate to="/services" replace />;
  }

  return <ServiceDetailContent key={service.id} service={service} />;
}

function ServiceDetailContent({ service }) {
  const serviceId = service.id;
  const { openServiceWithTransition } = useServiceTransition();

  const heroSectionRef = useRef(null);
  const heroLinesRef = useRef([]);
  const includesSectionRef = useRef(null);
  const whySectionRef = useRef(null);
  const sidebarRef = useRef(null);
  const topServicesSurfaceRef = useRef(null);
  const topServicesShadowRef = useRef(null);
  const topServicesCardRef = useRef(null);
  const tagsSurfaceRef = useRef(null);
  const tagsShadowRef = useRef(null);
  const tagsCardRef = useRef(null);

  const cardsMapRef = useRef(new Map());

  const registerCard = useCallback((id, refs) => {
    cardsMapRef.current.set(id, {
      ...refs,
      tiltX: 0,
      tiltY: 0,
      targetTiltX: 0,
      targetTiltY: 0,
      lift: 0,
      targetLift: 0,
    });
    return () => {
      cardsMapRef.current.delete(id);
    };
  }, []);

  const handleHoverCard = useCallback((id, event, cardEl) => {
    const entry = cardsMapRef.current.get(id);
    if (!entry || !cardEl || prefersReducedMotion()) return;

    const bounds = cardEl.getBoundingClientRect();
    const nx = clamp((event.clientX - bounds.left) / bounds.width, 0, 1);
    const ny = clamp((event.clientY - bounds.top) / bounds.height, 0, 1);

    entry.targetTiltY = (nx - 0.5) * 12;
    entry.targetTiltX = -(ny - 0.5) * 8;
    entry.targetLift = 1;
  }, []);

  const handleLeaveCard = useCallback((id) => {
    const entry = cardsMapRef.current.get(id);
    if (!entry) return;
    entry.targetTiltX = 0;
    entry.targetTiltY = 0;
    entry.targetLift = 0;
  }, []);

  // Register sidebar cards into the shared rAF 3D tilt/lift loop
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

  // Single requestAnimationFrame loop for all cards & poster on /services/:serviceId
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const reduced = prefersReducedMotion();
      const tiltEase = reduced ? 1 : 1 - Math.exp(-7 * dt);
      const liftEase = reduced ? 1 : 1 - Math.exp(-12 * dt);

      cardsMapRef.current.forEach((entry) => {
        entry.tiltX += (entry.targetTiltX - entry.tiltX) * tiltEase;
        entry.tiltY += (entry.targetTiltY - entry.tiltY) * tiltEase;
        entry.lift += (entry.targetLift - entry.lift) * liftEase;

        if (entry.surfaceEl) {
          const yOffset = -entry.lift * 5;
          entry.surfaceEl.style.transform = `translate3d(0, ${yOffset.toFixed(2)}px, 0) rotateX(${entry.tiltX.toFixed(2)}deg) rotateY(${entry.tiltY.toFixed(2)}deg)`;
          const shade = Math.min(0.1, Math.abs(entry.tiltY) * 0.008);
          entry.surfaceEl.style.setProperty('--shade', shade.toFixed(3));
        }

        if (entry.shadowEl) {
          const sy = entry.lift * 3;
          const sxScale = 1 - entry.lift * 0.05;
          const syScale = 1 - entry.lift * 0.08;
          entry.shadowEl.style.transform = `translate3d(0, ${sy.toFixed(2)}px, 0) scale(${sxScale.toFixed(3)}, ${syScale.toFixed(3)})`;
        }
      });

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  // Hero clip-path + masked text lines on mount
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
  }, [serviceId]);

  useMaskReveal(includesSectionRef, { triggerKey: serviceId });
  useMaskReveal(whySectionRef, { triggerKey: serviceId });
  useMaskReveal(sidebarRef, { triggerKey: serviceId });

  const contactHref = `mailto:${SITE_INFO.email}?subject=${encodeURIComponent(
    `Let's discuss ${service.label}`
  )}`;

  return (
    <div className="vasari-services-scope relative bg-white pt-[var(--header-h)] text-[#0F172A]">
      {/* Subtle fixed paper grain overlay */}
      <div
        aria-hidden="true"
        className="vasari-paper-grain"
        style={{ backgroundImage: PAPER_GRAIN_URI }}
      />

      <section
        ref={heroSectionRef}
        className="border-b border-[#E2E8F0] bg-[#F3F0EA]/65 px-4 py-8 sm:px-6 sm:py-12 lg:px-10 lg:py-14"
      >
        <div className="mx-auto max-w-[1340px]">
          <div className="vasari-mask inline-block">
            <Link
              to="/services"
              ref={(el) => {
                heroLinesRef.current[0] = el;
              }}
              className="vasari-mask-line font-service text-xs font-bold uppercase tracking-[0.1em] text-[#64748B] transition-colors hover:text-[#22409A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A]"
            >
              Back to all services
            </Link>
          </div>

          <div className="mt-7 grid items-center gap-8 lg:grid-cols-[1fr_0.92fr] lg:gap-14">
            <div key={service.id}>
              <div className="vasari-mask">
                <p
                  ref={(el) => {
                    heroLinesRef.current[1] = el;
                  }}
                  className="vasari-mask-line font-display text-xs font-bold uppercase tracking-[0.16em] text-[#22409A]"
                >
                  {service.specLabel}
                </p>
              </div>

              <div className="vasari-mask mt-3">
                <h1
                  ref={(el) => {
                    heroLinesRef.current[2] = el;
                  }}
                  className="vasari-mask-line font-service text-4xl font-semibold leading-[1.05] tracking-[-0.045em] text-[#0F172A] sm:text-5xl lg:text-6xl"
                >
                  {service.label}
                </h1>
              </div>

              <div className="vasari-mask mt-5 max-w-xl">
                <p
                  ref={(el) => {
                    heroLinesRef.current[3] = el;
                  }}
                  className="vasari-mask-line font-display text-base font-medium leading-7 text-[#334155] sm:text-lg"
                >
                  {service.desc}
                </p>
              </div>

              <div className="vasari-mask mt-5">
                <h2
                  ref={(el) => {
                    heroLinesRef.current[4] = el;
                  }}
                  className="vasari-mask-line font-service text-lg font-semibold text-[#0F172A]"
                >
                  {service.aboutHeading}
                </h2>
              </div>

              <div className="vasari-mask mt-2 max-w-xl">
                <p
                  ref={(el) => {
                    heroLinesRef.current[5] = el;
                  }}
                  className="vasari-mask-line font-sans text-[15px] leading-7 text-[#475569]"
                >
                  {service.overview}
                </p>
              </div>

              <div className="vasari-mask mt-4 border-l-2 border-[#93C5FD] pl-4">
                <div
                  ref={(el) => {
                    heroLinesRef.current[6] = el;
                  }}
                  className="vasari-mask-line"
                >
                  <p className="font-display text-[11px] font-semibold uppercase tracking-[0.1em] text-[#1E3A8A]">
                    What to expect
                  </p>
                  <p className="font-sans mt-1.5 text-sm leading-6 text-[#475569]">
                    {service.note}
                  </p>
                </div>
              </div>

              <div className="vasari-mask mt-5">
                <div
                  ref={(el) => {
                    heroLinesRef.current[7] = el;
                  }}
                  className="vasari-mask-line"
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

              <div className="vasari-mask mt-5">
                <div
                  ref={(el) => {
                    heroLinesRef.current[8] = el;
                  }}
                  className="vasari-mask-line inline-block"
                >
                  {service.id === 'it-training' ? (
                    <Link
                      to="/courses"
                      className="inline-flex items-center rounded-xl bg-[#22409A] px-5 py-3 font-service text-sm font-bold text-white transition-colors hover:bg-[#2563EB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A] focus-visible:ring-offset-2"
                    >
                      Explore our courses
                    </Link>
                  ) : (
                    <a
                      href={contactHref}
                      className="inline-flex items-center rounded-xl bg-[#22409A] px-5 py-3 font-service text-sm font-bold text-white transition-colors hover:bg-[#2563EB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A] focus-visible:ring-offset-2"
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

      <section className="px-4 py-12 sm:px-6 sm:py-16 lg:px-10 lg:py-20">
        <div className="mx-auto grid max-w-[1340px] items-start gap-8 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-12">
          <article className="space-y-14 sm:space-y-16">
            <section
              ref={includesSectionRef}
              aria-labelledby="service-includes-heading"
            >
              <div className="mb-7">
                <div className="vasari-mask">
                  <p
                    data-vasari-slide
                    data-vasari-delay="20"
                    className="vasari-mask-line font-service text-xs font-bold uppercase tracking-[0.16em] text-[#22409A]"
                  >
                    What we can help with
                  </p>
                </div>
                <div className="vasari-mask mt-2">
                  <h2
                    id="service-includes-heading"
                    data-vasari-slide
                    data-vasari-delay="90"
                    className="vasari-mask-line font-service text-3xl font-semibold tracking-[-0.04em] text-[#0F172A] sm:text-4xl"
                  >
                    Services included
                  </h2>
                </div>
                <div className="vasari-mask mt-3 max-w-2xl">
                  <p
                    data-vasari-slide
                    data-vasari-delay="150"
                    className="vasari-mask-line text-sm leading-6 text-[#64748B]"
                  >
                    We’ll shape the work around what you need. Here are the areas
                    we can help you with.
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

            <section
              ref={whySectionRef}
              aria-labelledby="why-kitwosd-heading"
            >
              <div className="mb-7">
                <div className="vasari-mask">
                  <p
                    data-vasari-slide
                    data-vasari-delay="20"
                    className="vasari-mask-line font-service text-xs font-bold uppercase tracking-[0.16em] text-[#22409A]"
                  >
                    A process shaped around the work
                  </p>
                </div>
                <div className="vasari-mask mt-2">
                  <h2
                    id="why-kitwosd-heading"
                    data-vasari-slide
                    data-vasari-delay="90"
                    className="vasari-mask-line font-service text-3xl font-semibold tracking-[-0.04em] text-[#0F172A] sm:text-4xl"
                  >
                    Why choose Kitwosd for {service.label}?
                  </h2>
                </div>
                <div className="vasari-mask mt-3 max-w-3xl">
                  <p
                    data-vasari-slide
                    data-vasari-delay="150"
                    className="vasari-mask-line text-sm leading-7 text-[#64748B]"
                  >
                    {service.whyChooseIntro}
                  </p>
                </div>
              </div>

              <div className="divide-y divide-[#E2E8F0] border-y border-[#E2E8F0]">
                {service.whyChooseUs.map((reason, index) => (
                  <details
                    key={reason.title}
                    open={index === 0}
                    className="group py-4"
                  >
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-5 rounded-sm text-[#0F172A] transition-colors hover:text-[#22409A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A] [&::-webkit-details-marker]:hidden">
                      <span className="vasari-mask">
                        <span
                          data-vasari-slide
                          data-vasari-delay={60 + index * 60}
                          className="vasari-mask-line font-service text-base font-semibold leading-6"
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
            <div data-vasari-card-scale data-vasari-delay="60" className="vasari-card-wrap">
              <div ref={topServicesShadowRef} aria-hidden="true" className="vasari-card-floor-shadow" />
              <div
                ref={topServicesSurfaceRef}
                onPointerEnter={(e) => handleHoverCard('sidebar-top-services', e, topServicesCardRef.current)}
                onPointerMove={(e) => handleHoverCard('sidebar-top-services', e, topServicesCardRef.current)}
                onPointerLeave={() => handleLeaveCard('sidebar-top-services')}
                className="vasari-card-surface rounded-xl"
              >
                <section
                  ref={topServicesCardRef}
                  className="rounded-xl border border-[#CBD5E1]/90 bg-[#F3F0EA]/65 p-5 shadow-[0_14px_34px_-26px_rgba(15,23,42,0.22)] sm:p-6"
                >
                  <div className="vasari-mask">
                    <h2
                      data-vasari-slide
                      data-vasari-delay="100"
                      className="vasari-mask-line font-service text-lg font-semibold text-[#0F172A]"
                    >
                      Top services
                    </h2>
                  </div>
                  <div
                    data-vasari-rule
                    data-vasari-delay="140"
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

            <div data-vasari-card-scale data-vasari-delay="140" className="vasari-card-wrap">
              <div ref={tagsShadowRef} aria-hidden="true" className="vasari-card-floor-shadow" />
              <div
                ref={tagsSurfaceRef}
                onPointerEnter={(e) => handleHoverCard('sidebar-tags', e, tagsCardRef.current)}
                onPointerMove={(e) => handleHoverCard('sidebar-tags', e, tagsCardRef.current)}
                onPointerLeave={() => handleLeaveCard('sidebar-tags')}
                className="vasari-card-surface rounded-xl"
              >
                <section
                  ref={tagsCardRef}
                  className="rounded-xl border border-[#CBD5E1]/90 bg-[#F3F0EA]/65 p-5 shadow-[0_14px_34px_-26px_rgba(15,23,42,0.22)] sm:p-6"
                >
                  <div className="vasari-mask">
                    <h2
                      data-vasari-slide
                      data-vasari-delay="180"
                      className="vasari-mask-line font-service text-lg font-semibold text-[#0F172A]"
                    >
                      Tags
                    </h2>
                  </div>
                  <div
                    data-vasari-rule
                    data-vasari-delay="220"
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
    </div>
  );
}
