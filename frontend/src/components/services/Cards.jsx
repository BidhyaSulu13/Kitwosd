import { useEffect, useRef } from 'react';
import { ArrowRight } from '../Primitives';
import { TiltCardShell } from './Effects';

/** Interactive 3D tilt service card with ink-blot hover bloom for /services. */
export function ServiceCard({
  service,
  index,
  registerCard,
  onHoverCard,
  onLeaveCard,
  onOpenService,
}) {
  const surfaceRef = useRef(null);
  const shadowRef = useRef(null);
  const inkCircleRef = useRef(null);
  const cardBtnRef = useRef(null);
  const filterId = `card-ink-filter-${service.id}`;
  const maskId = `card-ink-mask-${service.id}`;

  useEffect(() => {
    return registerCard(service.id, {
      surfaceEl: surfaceRef.current,
      shadowEl: shadowRef.current,
      inkCircleEl: inkCircleRef.current,
      cardEl: cardBtnRef.current,
    });
  }, [registerCard, service.id]);

  const delay = index * 85;

  return (
    <article
      data-kw-card-scale
      data-kw-delay={delay}
      className="group relative [perspective:1200px]"
    >
      <div
        ref={shadowRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-[6%] -bottom-4 h-7 origin-center bg-[radial-gradient(50%_50%_at_50%_40%,rgba(20,24,40,0.22),rgba(20,24,40,0.08)_55%,transparent_74%)] will-change-transform"
      />

      <div
        ref={surfaceRef}
        className="relative origin-center rounded-2xl [transform-style:preserve-3d] will-change-transform [--shade:0] after:pointer-events-none after:absolute after:inset-0 after:z-[5] after:rounded-[inherit] after:bg-[#0f172a] after:opacity-[var(--shade)] after:content-['']"
      >
        <button
          ref={cardBtnRef}
          type="button"
          onClick={() => onOpenService(service, cardBtnRef.current)}
          onPointerEnter={(e) => onHoverCard(service.id, e, cardBtnRef.current)}
          onPointerMove={(e) => onHoverCard(service.id, e, cardBtnRef.current)}
          onPointerLeave={() => onLeaveCard(service.id)}
          aria-label={`Open ${service.label}`}
          className="flex h-full w-full flex-col overflow-hidden rounded-2xl border border-[#CBD5E1]/90 bg-white text-left shadow-[0_20px_52px_-30px_rgba(15,23,42,0.28)] transition-[border-color,box-shadow] duration-300 hover:border-[#22409A]/50 hover:shadow-[0_28px_64px_-28px_rgba(34,64,154,0.24)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A] focus-visible:ring-offset-4 [@media(pointer:fine)]:cursor-none"
        >
          <div className="relative aspect-[1.45] w-full overflow-hidden bg-[#ECE8E0]">
            <img
              src={service.image}
              alt=""
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover saturate-[0.78] contrast-[1.03] brightness-[0.97] transition-transform duration-700 ease-[cubic-bezier(.2,.8,.2,1)] group-hover:scale-[1.04]"
            />

            <svg
              viewBox="0 0 400 276"
              preserveAspectRatio="xMidYMid slice"
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full"
            >
              <defs>
                <filter id={filterId} x="-25%" y="-25%" width="150%" height="150%">
                  <feTurbulence
                    type="fractalNoise"
                    baseFrequency="0.018"
                    numOctaves="3"
                    seed={index + 3}
                    result="noise"
                  />
                  <feDisplacementMap
                    in="SourceGraphic"
                    in2="noise"
                    scale="54"
                    xChannelSelector="R"
                    yChannelSelector="G"
                  />
                </filter>
                <mask id={maskId}>
                  <rect width="400" height="276" fill="#000" />
                  <g filter={`url(#${filterId})`}>
                    <circle
                      ref={inkCircleRef}
                      cx="200"
                      cy="138"
                      r="0"
                      fill="#fff"
                    />
                  </g>
                </mask>
              </defs>
              <image
                href={service.image}
                x="0"
                y="0"
                width="400"
                height="276"
                preserveAspectRatio="xMidYMid slice"
                mask={`url(#${maskId})`}
              />
            </svg>

            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0F172A]/40 via-transparent to-transparent"
            />
          </div>

          <div className="flex flex-1 flex-col p-5 sm:p-6">
            <div className="overflow-hidden">
              <p
                data-kw-slide
                data-kw-delay={delay + 80}
                className="font-service block text-[11px] font-bold uppercase tracking-[0.15em] text-[#22409A] will-change-transform"
              >
                {service.specValue}
              </p>
            </div>

            <div className="mt-2 overflow-hidden">
              <h2
                data-kw-slide
                data-kw-delay={delay + 140}
                className="font-service block text-2xl font-semibold tracking-[-0.035em] text-[#0F172A] transition-colors duration-300 will-change-transform group-hover:text-[#22409A]"
              >
                {service.label}
              </h2>
            </div>

            <div className="mt-3 flex-1 overflow-hidden">
              <p
                data-kw-slide
                data-kw-delay={delay + 200}
                className="block text-sm leading-6 text-[#64748B] will-change-transform"
              >
                {service.desc}
              </p>
            </div>

            <div className="mt-6 pt-4">
              <div
                data-kw-rule
                data-kw-delay={delay + 230}
                className="mb-4 h-px w-full bg-[#E2E8F0]"
              />
              <div className="overflow-hidden">
                <span
                  data-kw-slide
                  data-kw-delay={delay + 260}
                  className="font-service flex items-center justify-between text-xs font-bold uppercase tracking-[0.09em] text-[#22409A] will-change-transform"
                >
                  <span>View service details</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1.5" />
                </span>
              </div>
            </div>
          </div>
        </button>
      </div>
    </article>
  );
}

/** Interactive Kitwosd principle card opening the editorial detail sheet. */
export function WhyKitwosdCard({
  reason,
  index,
  registerCard,
  onHoverCard,
  onLeaveCard,
  onOpen,
}) {
  const surfaceRef = useRef(null);
  const shadowRef = useRef(null);
  const cardBtnRef = useRef(null);
  const cardId = `why-${index}`;
  const delay = index * 90;

  useEffect(() => {
    return registerCard(cardId, {
      surfaceEl: surfaceRef.current,
      shadowEl: shadowRef.current,
      inkCircleEl: null,
      cardEl: cardBtnRef.current,
    });
  }, [cardId, registerCard]);

  return (
    <article
      data-kw-card-scale
      data-kw-delay={delay}
      className="group relative [perspective:1200px]"
    >
      <div
        ref={shadowRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-[6%] -bottom-4 h-7 origin-center bg-[radial-gradient(50%_50%_at_50%_40%,rgba(20,24,40,0.22),rgba(20,24,40,0.08)_55%,transparent_74%)] will-change-transform"
      />

      <div
        ref={surfaceRef}
        className="relative origin-center rounded-2xl [transform-style:preserve-3d] will-change-transform [--shade:0] after:pointer-events-none after:absolute after:inset-0 after:z-[5] after:rounded-[inherit] after:bg-[#0f172a] after:opacity-[var(--shade)] after:content-['']"
      >
        <button
          ref={cardBtnRef}
          type="button"
          onClick={() => onOpen(reason.cardPayload, cardBtnRef.current)}
          onPointerEnter={(e) => onHoverCard(cardId, e, cardBtnRef.current)}
          onPointerMove={(e) => onHoverCard(cardId, e, cardBtnRef.current)}
          onPointerLeave={() => onLeaveCard(cardId)}
          aria-label={`Open ${reason.title} detail sheet`}
          className="relative flex h-full w-full flex-col justify-between rounded-2xl border border-[#CBD5E1]/90 bg-white p-6 text-left shadow-[0_18px_42px_-28px_rgba(15,23,42,0.22)] transition-[border-color,box-shadow] duration-300 hover:border-[#22409A]/50 hover:shadow-[0_26px_54px_-26px_rgba(34,64,154,0.22)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A] focus-visible:ring-offset-4 [@media(pointer:fine)]:cursor-none"
        >
          <div>
            <div
              data-kw-rule
              data-kw-delay={delay + 40}
              className="mb-5 h-[2px] w-12 bg-[#22409A]"
            />

            <div className="overflow-hidden">
              <span
                data-kw-slide
                data-kw-delay={delay + 80}
                className="font-service block text-[10.5px] font-semibold uppercase leading-none tracking-[0.14em] text-[#22409A] will-change-transform"
              >
                0{index + 1} ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â KITWOSD PRINCIPLE
              </span>
            </div>

            <div className="mt-3 overflow-hidden">
              <h3
                data-kw-slide
                data-kw-delay={delay + 140}
                className="font-service block text-xl font-semibold tracking-[-0.025em] text-[#0F172A] transition-colors duration-300 will-change-transform group-hover:text-[#22409A]"
              >
                {reason.title}
              </h3>
            </div>

            <div className="mt-3 overflow-hidden">
              <p
                data-kw-slide
                data-kw-delay={delay + 200}
                className="block text-sm leading-7 text-[#64748B] will-change-transform"
              >
                {reason.description}
              </p>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-[#E2E8F0] pt-4">
            <div className="w-full overflow-hidden">
              <span
                data-kw-slide
                data-kw-delay={delay + 240}
                className="font-service flex w-full items-center justify-between text-[11px] font-bold uppercase tracking-[0.12em] text-[#22409A] will-change-transform"
              >
                <span>Read approach</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1.5" />
              </span>
            </div>
          </div>
        </button>
      </div>
    </article>
  );
}

/** Interactive 3D tilt offering card in ServiceDetailPage. */
export function OfferingCard({ offering, index, registerCard, onHoverCard, onLeaveCard }) {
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
    <TiltCardShell
      shadowRef={shadowRef}
      surfaceRef={surfaceRef}
      roundedClass="rounded-xl"
      className="group"
      data-kw-card-scale
      data-kw-delay={delay}
      onPointerEnter={(e) => onHoverCard(cardId, e, cardRef.current)}
      onPointerMove={(e) => onHoverCard(cardId, e, cardRef.current)}
      onPointerLeave={() => onLeaveCard(cardId)}
    >
      <div
        ref={cardRef}
        className="relative overflow-hidden rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-[0_14px_34px_-26px_rgba(15,23,42,0.22)] transition-[border-color,background-color,box-shadow] duration-300 hover:border-[#93C5FD] hover:bg-[#EFF6FF]/70 hover:shadow-[0_22px_44px_-26px_rgba(34,64,154,0.34)] sm:p-6"
      >
          <span
            aria-hidden="true"
            className="absolute inset-y-0 left-0 w-1 origin-top scale-y-0 bg-[#22409A] transition-transform duration-500 ease-[cubic-bezier(.2,.8,.2,1)] group-hover:scale-y-100"
          />
          <div className="overflow-hidden">
            <h3
              data-kw-slide
              data-kw-delay={delay + 70}
              className="font-service block text-base font-semibold leading-6 text-[#0F172A] transition-colors duration-300 will-change-transform group-hover:text-[#22409A]"
            >
              {offering.title}
            </h3>
          </div>
          <div className="mt-2.5 overflow-hidden">
            <p
              data-kw-slide
              data-kw-delay={delay + 130}
              className="block text-sm leading-6 text-[#64748B] will-change-transform"
            >
              {offering.description}
            </p>
          </div>
        </div>
    </TiltCardShell>
  );
}
