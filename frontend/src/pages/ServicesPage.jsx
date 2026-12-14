import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { MEDIA, SERVICES, SITE_INFO, WHY_KITWOSD } from '../data/kitwosd';
import { ArrowRight } from '../components/Primitives';
import {
  INK_CIRCLES,
  LINE_EASE,
  PAPER_GRAIN_URI,
  SHEET_EASE,
  clamp,
  computeClipInset,
  prefersReducedMotion,
  useMaskReveal,
  useServiceTransition,
} from '../utils/vasariTransition';
import '../components/services/servicesTransition.css';

const getWhyMedia = () => [MEDIA.studioWide, MEDIA.tableCollab, MEDIA.cohortLab];

function ServiceCard({ service, index, registerCard, onHoverCard, onLeaveCard, onOpenService }) {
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
      data-vasari-card-scale
      data-vasari-delay={delay}
      className="vasari-card-wrap group"
    >
      <div ref={shadowRef} aria-hidden="true" className="vasari-card-floor-shadow" />

      <div ref={surfaceRef} className="vasari-card-surface rounded-2xl">
        <button
          ref={cardBtnRef}
          type="button"
          onClick={() => onOpenService(service, cardBtnRef.current)}
          onPointerEnter={(e) => onHoverCard(service.id, e, cardBtnRef.current)}
          onPointerMove={(e) => onHoverCard(service.id, e, cardBtnRef.current)}
          onPointerLeave={() => onLeaveCard(service.id)}
          aria-label={`Open ${service.label}`}
          className="vasari-card-interactive flex h-full w-full flex-col overflow-hidden rounded-2xl border border-[#CBD5E1]/90 bg-white text-left shadow-[0_20px_52px_-30px_rgba(15,23,42,0.28)] transition-[border-color,box-shadow] duration-300 hover:border-[#22409A]/50 hover:shadow-[0_28px_64px_-28px_rgba(34,64,154,0.24)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A] focus-visible:ring-offset-4"
        >
          {/* Media frame with editorial resting photo + ragged SVG ink-blot bloom on hover */}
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
            <div className="vasari-mask">
              <p
                data-vasari-slide
                data-vasari-delay={delay + 80}
                className="vasari-mask-line font-service text-[11px] font-bold uppercase tracking-[0.15em] text-[#22409A]"
              >
                {service.specValue}
              </p>
            </div>

            <div className="vasari-mask mt-2">
              <h2
                data-vasari-slide
                data-vasari-delay={delay + 140}
                className="vasari-mask-line font-service text-2xl font-semibold tracking-[-0.035em] text-[#0F172A] transition-colors duration-300 group-hover:text-[#22409A]"
              >
                {service.label}
              </h2>
            </div>

            <div className="vasari-mask mt-3 flex-1">
              <p
                data-vasari-slide
                data-vasari-delay={delay + 200}
                className="vasari-mask-line text-sm leading-6 text-[#64748B]"
              >
                {service.desc}
              </p>
            </div>

            <div className="mt-6 pt-4">
              <div
                data-vasari-rule
                data-vasari-delay={delay + 230}
                className="mb-4 h-px w-full bg-[#E2E8F0]"
              />
              <div className="vasari-mask">
                <span
                  data-vasari-slide
                  data-vasari-delay={delay + 260}
                  className="vasari-mask-line flex items-center justify-between font-service text-xs font-bold uppercase tracking-[0.09em] text-[#22409A]"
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

function WhyCard({ reason, index, registerCard, onHoverCard, onLeaveCard, onOpen }) {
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
      data-vasari-card-scale
      data-vasari-delay={delay}
      className="vasari-card-wrap group"
    >
      <div ref={shadowRef} aria-hidden="true" className="vasari-card-floor-shadow" />

      <div ref={surfaceRef} className="vasari-card-surface rounded-2xl">
        <button
          ref={cardBtnRef}
          type="button"
          onClick={() => onOpen(reason.cardPayload, cardBtnRef.current)}
          onPointerEnter={(e) => onHoverCard(cardId, e, cardBtnRef.current)}
          onPointerMove={(e) => onHoverCard(cardId, e, cardBtnRef.current)}
          onPointerLeave={() => onLeaveCard(cardId)}
          aria-label={`Open ${reason.title} detail sheet`}
          className="vasari-card-interactive relative flex h-full w-full flex-col justify-between rounded-2xl border border-[#CBD5E1]/90 bg-white p-6 text-left shadow-[0_18px_42px_-28px_rgba(15,23,42,0.22)] transition-[border-color,box-shadow] duration-300 hover:border-[#22409A]/50 hover:shadow-[0_26px_54px_-26px_rgba(34,64,154,0.22)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A] focus-visible:ring-offset-4"
        >
          <div>
            <div
              data-vasari-rule
              data-vasari-delay={delay + 40}
              className="mb-5 h-[2px] w-12 bg-[#22409A]"
            />

            <div className="vasari-mask">
              <span
                data-vasari-slide
                data-vasari-delay={delay + 80}
                className="vasari-mask-line vasari-lbl text-[#22409A]"
              >
                0{index + 1} — KITWOSD PRINCIPLE
              </span>
            </div>

            <div className="vasari-mask mt-3">
              <h3
                data-vasari-slide
                data-vasari-delay={delay + 140}
                className="vasari-mask-line font-service text-xl font-semibold tracking-[-0.025em] text-[#0F172A] transition-colors duration-300 group-hover:text-[#22409A]"
              >
                {reason.title}
              </h3>
            </div>

            <div className="vasari-mask mt-3">
              <p
                data-vasari-slide
                data-vasari-delay={delay + 200}
                className="vasari-mask-line text-sm leading-7 text-[#64748B]"
              >
                {reason.description}
              </p>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-[#E2E8F0] pt-4">
            <div className="vasari-mask w-full">
              <span
                data-vasari-slide
                data-vasari-delay={delay + 240}
                className="vasari-mask-line flex w-full items-center justify-between font-service text-[11px] font-bold uppercase tracking-[0.12em] text-[#22409A]"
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

export default function ServicesPage() {
  const whyMedia = getWhyMedia();
  const { openServiceWithTransition } = useServiceTransition();

  const heroRef = useRef(null);
  const servicesSectionRef = useRef(null);
  const whySectionRef = useRef(null);

  const cursorRef = useRef(null);
  const detailSheetRef = useRef(null);
  const detailCloseBtnRef = useRef(null);
  const detailLinesRef = useRef([]);
  const inkCirclesRef = useRef([]);

  const cardsMapRef = useRef(new Map());
  const sourceCardElRef = useRef(null);
  const detailAnimsRef = useRef([]);
  const isClosingRef = useRef(false);

  const animStateRef = useRef({
    mx: -200,
    my: -200,
    cx: -200,
    cy: -200,
    cursorActive: false,
    hoveredId: null,
    inkOpenAt: null,
    inkDone: false,
  });

  const [activeSheet, setActiveSheet] = useState(null);

  const whyCards = useMemo(
    () =>
      WHY_KITWOSD.map((reason, idx) => ({
        ...reason,
        cardPayload: {
          id: `why-${idx}`,
          eyebrow: `0${idx + 1} — Why Choose Kitwosd`,
          title: reason.title,
          meta: 'Strategy  /  Tailored Process  /  Support Beyond Launch',
          description: reason.description,
          note: 'Kitwosd IT Support Center & Edu-kit Hub — Lalitpur, Nepal.',
          image: whyMedia[idx % whyMedia.length],
          primaryHref: '/services/it-consultation',
          primaryLabel: 'Book an IT consultation',
          secondaryHref: `mailto:${SITE_INFO.email}?subject=${encodeURIComponent(reason.title)}`,
          secondaryLabel: 'Contact our team',
        },
      })),
    [whyMedia]
  );

  useMaskReveal(heroRef, { immediate: true });
  useMaskReveal(servicesSectionRef);
  useMaskReveal(whySectionRef);

  const registerCard = useCallback((id, refs) => {
    cardsMapRef.current.set(id, {
      ...refs,
      tiltX: 0,
      tiltY: 0,
      targetTiltX: 0,
      targetTiltY: 0,
      lift: 0,
      targetLift: 0,
      inkR: 0,
      targetInkR: 0,
    });
    return () => {
      cardsMapRef.current.delete(id);
    };
  }, []);

  const handleHoverCard = useCallback((id, event, cardEl) => {
    const entry = cardsMapRef.current.get(id);
    if (!entry || !cardEl) return;

    const state = animStateRef.current;
    state.mx = event.clientX;
    state.my = event.clientY;
    if (event.pointerType === 'mouse' && !prefersReducedMotion()) {
      state.cursorActive = true;
      state.hoveredId = id;
    }

    if (prefersReducedMotion()) return;

    const bounds = cardEl.getBoundingClientRect();
    const nx = clamp((event.clientX - bounds.left) / bounds.width, 0, 1);
    const ny = clamp((event.clientY - bounds.top) / bounds.height, 0, 1);

    entry.targetTiltY = (nx - 0.5) * 14;
    entry.targetTiltX = -(ny - 0.5) * 10;
    entry.targetLift = 1;

    if (entry.inkCircleEl) {
      entry.inkCircleEl.setAttribute('cx', (nx * 400).toFixed(1));
      entry.inkCircleEl.setAttribute('cy', (ny * 276).toFixed(1));
      entry.targetInkR = 460;
    }
  }, []);

  const handleLeaveCard = useCallback((id) => {
    const entry = cardsMapRef.current.get(id);
    if (entry) {
      entry.targetTiltX = 0;
      entry.targetTiltY = 0;
      entry.targetLift = 0;
      entry.targetInkR = 0;
    }
    const state = animStateRef.current;
    if (state.hoveredId === id) {
      state.hoveredId = null;
      state.cursorActive = false;
    }
  }, []);

  const handleOpenServiceCard = useCallback(
    (service, cardEl) => {
      animStateRef.current.cursorActive = false;
      animStateRef.current.hoveredId = null;
      openServiceWithTransition?.(service, cardEl);
    },
    [openServiceWithTransition]
  );

  // Single requestAnimationFrame loop driving card 3D tilt, lift, ink blooms, custom cursor, and Why-card ink circles
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const state = animStateRef.current;
      const reduced = prefersReducedMotion();
      const tiltEase = reduced ? 1 : 1 - Math.exp(-7 * dt);
      const liftEase = reduced ? 1 : 1 - Math.exp(-12 * dt);
      const inkEase = reduced ? 1 : 1 - Math.exp(-8 * dt);
      const cursorEase = reduced ? 1 : 1 - Math.exp(-16 * dt);

      cardsMapRef.current.forEach((entry) => {
        entry.tiltX += (entry.targetTiltX - entry.tiltX) * tiltEase;
        entry.tiltY += (entry.targetTiltY - entry.tiltY) * tiltEase;
        entry.lift += (entry.targetLift - entry.lift) * liftEase;
        entry.inkR += (entry.targetInkR - entry.inkR) * inkEase;

        if (entry.surfaceEl) {
          const yOffset = -entry.lift * 7;
          entry.surfaceEl.style.transform = `translate3d(0, ${yOffset.toFixed(2)}px, 0) rotateX(${entry.tiltX.toFixed(2)}deg) rotateY(${entry.tiltY.toFixed(2)}deg)`;
          const shade = Math.min(0.16, Math.abs(entry.tiltY) * 0.012);
          entry.surfaceEl.style.setProperty('--shade', shade.toFixed(3));
        }

        if (entry.shadowEl) {
          const sy = entry.lift * 4;
          const sxScale = 1 - entry.lift * 0.06;
          const syScale = 1 - entry.lift * 0.1;
          entry.shadowEl.style.transform = `translate3d(0, ${sy.toFixed(2)}px, 0) scale(${sxScale.toFixed(3)}, ${syScale.toFixed(3)})`;
        }

        if (entry.inkCircleEl) {
          entry.inkCircleEl.setAttribute('r', Math.max(0, entry.inkR).toFixed(1));
        }
      });

      const cursorEl = cursorRef.current;
      if (cursorEl) {
        if (state.cx < -100) {
          state.cx = state.mx;
          state.cy = state.my;
        } else {
          state.cx += (state.mx - state.cx) * cursorEase;
          state.cy += (state.my - state.cy) * cursorEase;
        }
        cursorEl.style.transform = `translate3d(${state.cx.toFixed(1)}px, ${state.cy.toFixed(1)}px, 0)`;
        cursorEl.classList.toggle('is-active', state.cursorActive && !activeSheet);
        cursorEl.classList.toggle('is-open', state.cursorActive && !activeSheet);
      }

      if (state.inkOpenAt !== null && !state.inkDone) {
        let allComplete = true;
        INK_CIRCLES.forEach(([, , delay], idx) => {
          const circleEl = inkCirclesRef.current[idx];
          if (!circleEl) return;
          if (reduced) {
            circleEl.setAttribute('r', '720');
            return;
          }
          const elapsed = now - state.inkOpenAt - 520 - delay;
          const t = clamp(elapsed / 1250, 0, 1);
          if (t < 1) allComplete = false;
          const eased = 1 - Math.pow(1 - t, 3);
          circleEl.setAttribute('r', (eased * 720).toFixed(1));
        });
        if (allComplete) {
          state.inkDone = true;
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [activeSheet]);

  const cancelDetailAnimations = useCallback(() => {
    detailAnimsRef.current.forEach((anim) => {
      try {
        anim.cancel();
      } catch {
        // Ignore already-finished animations
      }
    });
    detailAnimsRef.current = [];
  }, []);

  const openWhySheet = useCallback(
    (payload, cardEl) => {
      if (isClosingRef.current) return;
      cancelDetailAnimations();
      sourceCardElRef.current = cardEl;
      animStateRef.current.cursorActive = false;
      animStateRef.current.hoveredId = null;

      inkCirclesRef.current.forEach((el) => {
        if (el) el.setAttribute('r', prefersReducedMotion() ? '720' : '0');
      });

      setActiveSheet(payload);
    },
    [cancelDetailAnimations]
  );

  useEffect(() => {
    if (!activeSheet) return undefined;

    const sheetEl = detailSheetRef.current;
    const cardEl = sourceCardElRef.current;
    if (!sheetEl) return undefined;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const reduced = prefersReducedMotion();
    const startRect = cardEl?.getBoundingClientRect() ?? {
      top: window.innerHeight * 0.2,
      right: window.innerWidth * 0.75,
      bottom: window.innerHeight * 0.8,
      left: window.innerWidth * 0.25,
    };

    const startClip = computeClipInset(startRect);
    const endClip = 'inset(0px 0px 0px 0px round 0px)';

    const anims = [];
    const sheetAnim = sheetEl.animate(
      [{ clipPath: startClip }, { clipPath: endClip }],
      {
        duration: reduced ? 1 : 1050,
        easing: SHEET_EASE,
        fill: 'both',
      }
    );
    anims.push(sheetAnim);

    detailLinesRef.current.forEach((lineEl, idx) => {
      if (!lineEl) return;
      const anim = lineEl.animate(
        [
          { transform: 'translate3d(0, 110%, 0)' },
          { transform: 'translate3d(0, 0, 0)' },
        ],
        {
          duration: reduced ? 1 : 900,
          delay: reduced ? 0 : 620 + idx * 75,
          easing: LINE_EASE,
          fill: 'both',
        }
      );
      anims.push(anim);
    });

    detailAnimsRef.current = anims;
    animStateRef.current.inkOpenAt = performance.now();
    animStateRef.current.inkDone = reduced;

    if (reduced) {
      inkCirclesRef.current.forEach((el) => el?.setAttribute('r', '720'));
    }

    detailCloseBtnRef.current?.focus({ preventScroll: true });

    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [activeSheet]);

  const closeWhySheet = useCallback(() => {
    if (!activeSheet || isClosingRef.current) return;
    const sheetEl = detailSheetRef.current;
    if (!sheetEl) {
      setActiveSheet(null);
      return;
    }

    isClosingRef.current = true;
    cancelDetailAnimations();

    const reduced = prefersReducedMotion();
    const cardEl = sourceCardElRef.current;
    const targetRect = cardEl?.getBoundingClientRect() ?? {
      top: window.innerHeight * 0.35,
      right: window.innerWidth * 0.65,
      bottom: window.innerHeight * 0.65,
      left: window.innerWidth * 0.35,
    };

    const closeClip = computeClipInset(targetRect);
    const closeAnim = sheetEl.animate(
      [
        { clipPath: 'inset(0px 0px 0px 0px round 0px)' },
        { clipPath: closeClip },
      ],
      {
        duration: reduced ? 1 : 850,
        easing: SHEET_EASE,
        fill: 'both',
      }
    );

    detailAnimsRef.current = [closeAnim];
    closeAnim.onfinish = () => {
      cancelDetailAnimations();
      animStateRef.current.inkOpenAt = null;
      animStateRef.current.inkDone = false;
      isClosingRef.current = false;
      setActiveSheet(null);
      cardEl?.focus({ preventScroll: true });
    };
  }, [activeSheet, cancelDetailAnimations]);

  useEffect(() => {
    if (!activeSheet) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeWhySheet();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeSheet, closeWhySheet]);

  useEffect(() => {
    return () => {
      cancelDetailAnimations();
      document.body.style.overflow = '';
    };
  }, [cancelDetailAnimations]);

  return (
    <div className="vasari-services-scope relative bg-[#F8FAFC] pt-[var(--header-h)] text-[#0F172A]">
      {/* Subtle fixed paper grain overlay */}
      <div
        aria-hidden="true"
        className="vasari-paper-grain"
        style={{ backgroundImage: PAPER_GRAIN_URI }}
      />

      {/* Floating custom ring cursor for cards on fine-pointer devices */}
      <div ref={cursorRef} aria-hidden="true" className="vasari-cursor">
        <div className="vasari-cursor-inner">
          <span className="vasari-cursor-ring" />
          <span className="vasari-cursor-dot" />
          <span className="vasari-cursor-label">
            <span>OPEN</span>
          </span>
        </div>
      </div>

      {/* Hero Header */}
      <section
        ref={heroRef}
        className="vasari-reveal-pending relative overflow-hidden border-b border-[#E2E8F0] bg-[#F3F0EA]/60 px-4 py-14 sm:px-6 sm:py-18 lg:px-10 lg:py-20"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-32 hidden h-96 w-96 rounded-full border border-[#22409A]/[0.09] lg:block"
        />
        <div className="relative mx-auto flex max-w-[1340px] flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div className="max-w-3xl">
            <div className="vasari-mask mb-4">
              <p
                data-vasari-slide
                data-vasari-delay="40"
                className="vasari-mask-line font-service text-xs font-bold uppercase tracking-[0.16em] text-[#22409A]"
              >
                Our services
              </p>
            </div>
            <h1 className="font-service text-4xl font-semibold leading-[1.05] tracking-[-0.045em] text-[#0F172A] sm:text-5xl lg:text-7xl">
              <span className="vasari-mask block">
                <span data-vasari-slide data-vasari-delay="110" className="vasari-mask-line">
                  What can we help
                </span>
              </span>
              <span className="vasari-mask block">
                <span
                  data-vasari-slide
                  data-vasari-delay="190"
                  className="vasari-mask-line text-[#22409A]"
                >
                  you build?
                </span>
              </span>
            </h1>
            <div className="vasari-mask mt-5 max-w-xl">
              <p
                data-vasari-slide
                data-vasari-delay="260"
                className="vasari-mask-line text-sm leading-6 text-[#64748B]"
              >
                Choose a service to learn how we can help with your next project.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* All Services Cards Grid */}
      <section
        ref={servicesSectionRef}
        aria-label="All services"
        className="vasari-reveal-pending bg-white px-4 py-12 sm:px-6 sm:py-16 lg:px-10 lg:py-20"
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
        className="vasari-reveal-pending border-t border-[#E2E8F0] bg-[#F3F0EA]/55 px-4 py-14 sm:px-6 sm:py-18 lg:px-10 lg:py-22"
      >
        <div className="mx-auto max-w-[1340px]">
          <div className="mb-10 max-w-2xl">
            <div className="vasari-mask">
              <p
                data-vasari-slide
                data-vasari-delay="40"
                className="vasari-mask-line font-service text-xs font-bold uppercase tracking-[0.16em] text-[#22409A]"
              >
                Good work, built together
              </p>
            </div>
            <div className="vasari-mask mt-2">
              <h2
                id="why-kitwosd-heading"
                data-vasari-slide
                data-vasari-delay="110"
                className="vasari-mask-line font-service text-3xl font-semibold tracking-[-0.04em] text-[#0F172A] sm:text-4xl"
              >
                Why choose Kitwosd?
              </h2>
            </div>
            <div className="vasari-mask mt-3">
              <p
                data-vasari-slide
                data-vasari-delay="180"
                className="vasari-mask-line text-sm leading-7 text-[#64748B]"
              >
                Every project has its own needs. We bring the right mix of planning, skills, and
                follow-through to help you move from an idea to work you can keep building on.
              </p>
            </div>
          </div>

          <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
            {whyCards.map((reason, index) => (
              <WhyCard
                key={reason.title}
                reason={reason}
                index={index}
                registerCard={registerCard}
                onHoverCard={handleHoverCard}
                onLeaveCard={handleLeaveCard}
                onOpen={openWhySheet}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Why-Kitwosd Paper-Grow Detail Sheet */}
      {activeSheet && (
        <div
          ref={detailSheetRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="vasari-detail-title"
          className="vasari-detail"
        >
          <div
            aria-hidden="true"
            className="vasari-paper-grain vasari-paper-grain--sheet"
            style={{ backgroundImage: PAPER_GRAIN_URI }}
          />

          <header className="vasari-detail-topbar">
            <button
              ref={detailCloseBtnRef}
              type="button"
              onClick={closeWhySheet}
              className="vasari-box vasari-lbl text-[#0F172A] transition-colors duration-200 hover:border-[#22409A] hover:text-[#22409A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A]"
            >
              <span>CLOSE</span>
              <span aria-hidden="true" className="text-[13px] leading-none">
                ×
              </span>
            </button>

            <div className="vasari-lbl hidden items-center gap-3 text-[#22409A] sm:flex">
              <span>{SITE_INFO.brand.toUpperCase()}</span>
              <span className="inline-block h-px w-10 bg-[#22409A]" aria-hidden="true" />
              <span>SERVICE ARCHIVE</span>
            </div>
          </header>

          <div className="vasari-detail-grid">
            <div className="vasari-detail-copy">
              <div className="vasari-mask">
                <p
                  ref={(el) => {
                    detailLinesRef.current[0] = el;
                  }}
                  className="vasari-mask-line vasari-lbl text-[#22409A]"
                >
                  {activeSheet.eyebrow}
                </p>
              </div>

              <div className="vasari-mask">
                <h2
                  id="vasari-detail-title"
                  ref={(el) => {
                    detailLinesRef.current[1] = el;
                  }}
                  className="vasari-mask-line vasari-detail-title"
                >
                  {activeSheet.title}
                </h2>
              </div>

              <div className="vasari-mask">
                <p
                  ref={(el) => {
                    detailLinesRef.current[2] = el;
                  }}
                  className="vasari-mask-line font-service text-xs font-medium tracking-[0.06em] text-[#6D6A63]"
                >
                  {activeSheet.meta}
                </p>
              </div>

              <div className="vasari-mask">
                <p
                  ref={(el) => {
                    detailLinesRef.current[3] = el;
                  }}
                  className="vasari-mask-line max-w-[44ch] text-[16px] leading-[1.6] text-[#141414]"
                >
                  {activeSheet.description}
                </p>
              </div>

              <div className="vasari-mask">
                <p
                  ref={(el) => {
                    detailLinesRef.current[4] = el;
                  }}
                  className="vasari-mask-line text-sm italic text-[#6D6A63]"
                >
                  {activeSheet.note}
                </p>
              </div>

              <div className="vasari-mask pt-2">
                <div
                  ref={(el) => {
                    detailLinesRef.current[5] = el;
                  }}
                  className="vasari-mask-line flex flex-wrap items-center gap-3"
                >
                  <Link
                    to={activeSheet.primaryHref}
                    onClick={() => {
                      document.body.style.overflow = '';
                    }}
                    className="vasari-detail-cta vasari-detail-cta--solid"
                  >
                    <span>{activeSheet.primaryLabel}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>

                  <a href={activeSheet.secondaryHref} className="vasari-detail-cta">
                    {activeSheet.secondaryLabel}
                  </a>
                </div>
              </div>
            </div>

            <div className="vasari-detail-poster-wrap">
              <svg
                viewBox="0 0 474 900"
                className="vasari-detail-poster"
                role="img"
                aria-label={`${activeSheet.title} poster preview`}
              >
                <defs>
                  <filter
                    id="vasari-why-ink-filter"
                    x="-25%"
                    y="-25%"
                    width="150%"
                    height="150%"
                  >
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

                  <mask id="vasari-why-ink-mask">
                    <rect width="474" height="900" fill="#000" />
                    <g filter="url(#vasari-why-ink-filter)">
                      {INK_CIRCLES.map(([cx, cy], idx) => (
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

                <rect width="474" height="900" rx="6" fill="#E6E1D6" />
                <image
                  href={activeSheet.image}
                  x="0"
                  y="0"
                  width="474"
                  height="900"
                  preserveAspectRatio="xMidYMid slice"
                  mask="url(#vasari-why-ink-mask)"
                />
              </svg>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
