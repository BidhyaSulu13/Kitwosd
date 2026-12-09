import { useCallback, useEffect, useRef } from 'react';
import { ArrowRight } from '../components/Primitives';
import { COURSES } from '../data/kitwosd';
import {
  PAPER_GRAIN_URI,
  clamp,
  prefersReducedMotion,
  useMaskReveal,
  useServiceTransition,
} from '../utils/vasariTransition';
import '../components/services/servicesTransition.css';

function CourseCard({ course, index, registerCard, onHoverCard, onLeaveCard, onOpenCourse }) {
  const surfaceRef = useRef(null);
  const shadowRef = useRef(null);
  const inkCircleRef = useRef(null);
  const cardBtnRef = useRef(null);
  const filterId = `course-ink-filter-${course.id}`;
  const maskId = `course-ink-mask-${course.id}`;

  useEffect(() => {
    return registerCard(course.id, {
      surfaceEl: surfaceRef.current,
      shadowEl: shadowRef.current,
      inkCircleEl: inkCircleRef.current,
      cardEl: cardBtnRef.current,
    });
  }, [course.id, registerCard]);

  const delay = (index % 3) * 85;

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
          onClick={() => onOpenCourse(course, cardBtnRef.current)}
          onPointerEnter={(e) => onHoverCard(course.id, e, cardBtnRef.current)}
          onPointerMove={(e) => onHoverCard(course.id, e, cardBtnRef.current)}
          onPointerLeave={() => onLeaveCard(course.id)}
          aria-label={`Open ${course.label}`}
          className="vasari-card-interactive flex h-full w-full flex-col overflow-hidden rounded-2xl border border-[#CBD5E1]/90 bg-white text-left shadow-[0_20px_52px_-30px_rgba(15,23,42,0.28)] transition-[border-color,box-shadow] duration-300 hover:border-[#22409A]/50 hover:shadow-[0_28px_64px_-28px_rgba(34,64,154,0.24)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A] focus-visible:ring-offset-4"
        >
          {/* Media frame with editorial resting photo + ragged SVG ink-blot bloom on hover */}
          <div className="relative aspect-[1.45] w-full overflow-hidden bg-[#ECE8E0]">
            <img
              src={course.image}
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
                    seed={index + 11}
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
                href={course.image}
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

            <span className="absolute left-4 top-4 z-[6] rounded-full border border-white/60 bg-white/95 px-3 py-1.5 font-display text-xs font-semibold text-[#22409A] shadow-sm">
              {course.duration}
            </span>
          </div>

          <div className="flex flex-1 flex-col p-5 sm:p-6">
            <div className="vasari-mask">
              <p
                data-vasari-slide
                data-vasari-delay={delay + 80}
                className="vasari-mask-line font-service text-[11px] font-bold uppercase tracking-[0.15em] text-[#22409A]"
              >
                {course.specValue}
              </p>
            </div>

            <div className="vasari-mask mt-2">
              <h2
                data-vasari-slide
                data-vasari-delay={delay + 140}
                className="vasari-mask-line font-service text-2xl font-semibold tracking-[-0.035em] text-[#0F172A] transition-colors duration-300 group-hover:text-[#22409A]"
              >
                {course.label}
              </h2>
            </div>

            <div className="vasari-mask mt-3 flex-1">
              <p
                data-vasari-slide
                data-vasari-delay={delay + 200}
                className="vasari-mask-line text-sm leading-6 text-[#64748B]"
              >
                {course.desc}
              </p>
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              {course.tags.slice(0, 4).map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-[#F1F5F9] px-2.5 py-1 font-display text-[11px] font-medium text-[#475569] transition-colors duration-200 group-hover:bg-[#EFF6FF] group-hover:text-[#1E3A8A]"
                >
                  {tag}
                </span>
              ))}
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
                  <span>View course details</span>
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

export default function CoursesPage() {
  const { openCourseWithTransition } = useServiceTransition();

  const heroRef = useRef(null);
  const coursesSectionRef = useRef(null);
  const cursorRef = useRef(null);
  const cardsMapRef = useRef(new Map());

  const animStateRef = useRef({
    mx: -200,
    my: -200,
    cx: -200,
    cy: -200,
    cursorActive: false,
    hoveredId: null,
  });

  useMaskReveal(heroRef, { immediate: true });
  useMaskReveal(coursesSectionRef);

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

  const handleOpenCourseCard = useCallback(
    (course, cardEl) => {
      animStateRef.current.cursorActive = false;
      animStateRef.current.hoveredId = null;
      openCourseWithTransition?.(course, cardEl);
    },
    [openCourseWithTransition]
  );

  // Single requestAnimationFrame loop driving 3D tilt, lift, ink blooms, and floating OPEN cursor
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
        cursorEl.classList.toggle('is-active', state.cursorActive);
        cursorEl.classList.toggle('is-open', state.cursorActive);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="vasari-services-scope relative bg-white pt-[var(--header-h)] text-[#0F172A]">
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

      <section
        ref={heroRef}
        className="vasari-reveal-pending relative overflow-hidden border-b border-[#E2E8F0] bg-[#F3F0EA]/60 px-4 py-14 sm:px-6 sm:py-18 lg:px-10 lg:py-20"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-32 hidden h-96 w-96 rounded-full border border-[#22409A]/[0.07] lg:block"
        />
        <div className="relative mx-auto max-w-[1340px]">
          <div className="vasari-mask mb-4">
            <p
              data-vasari-slide
              data-vasari-delay="40"
              className="vasari-mask-line font-service text-xs font-bold uppercase tracking-[0.16em] text-[#22409A]"
            >
              Edu-kit · The Educational Hub
            </p>
          </div>
          <h1 className="font-service max-w-4xl text-4xl font-semibold leading-[1.05] tracking-[-0.045em] text-[#0F172A] sm:text-5xl lg:text-7xl">
            <span className="vasari-mask block">
              <span data-vasari-slide data-vasari-delay="110" className="vasari-mask-line">
                Learn skills you can
              </span>
            </span>
            <span className="vasari-mask block">
              <span
                data-vasari-slide
                data-vasari-delay="190"
                className="vasari-mask-line text-[#22409A]"
              >
                put to work.
              </span>
            </span>
          </h1>
          <div className="vasari-mask mt-5 max-w-2xl">
            <p
              data-vasari-slide
              data-vasari-delay="260"
              className="vasari-mask-line text-sm leading-7 text-[#64748B] sm:text-base"
            >
              Explore practical training in design, web development, mobile apps,
              and digital marketing. Open a course to see what you’ll learn, its
              duration, and where the skills can take you.
            </p>
          </div>
        </div>
      </section>

      <section
        ref={coursesSectionRef}
        aria-label="Available courses"
        className="vasari-reveal-pending px-4 py-10 sm:px-6 sm:py-14 lg:px-10 lg:py-18"
      >
        <div className="mx-auto grid max-w-[1340px] gap-7 md:grid-cols-2 lg:grid-cols-3 lg:gap-8">
          {COURSES.map((course, index) => (
            <CourseCard
              key={course.id}
              course={course}
              index={index}
              registerCard={registerCard}
              onHoverCard={handleHoverCard}
              onLeaveCard={handleLeaveCard}
              onOpenCourse={handleOpenCourseCard}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
