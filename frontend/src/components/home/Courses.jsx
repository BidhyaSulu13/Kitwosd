import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ABOUT_SUMMARIES, COURSES } from '../../data/kitwosd';
import { EASE_OUT, prefersReducedMotion, useEmbersReveal } from '../../utils/embers';
import { ArrowRight, SectionHeader } from '../Primitives';

const DOT_SPRING = { type: 'spring', stiffness: 320, damping: 28, mass: 0.75 };

const useIsoLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

const cn = (...classes) => classes.filter(Boolean).join(' ');

function CoverflowCarousel({
  slides,
  rotate = 44,
  depth = 0.6,
  perspective = 3,
  falloff = 0.56,
  fade = 0.1,
  cardWidth = 'clamp(190px, 24vw, 310px)',
  gap = 0.08,
  loop = true,
  autoplay = true,
  interval = 3800,
  showPagination = true,
  showNavigation = false,
  label = 'Courses cover carousel',
  className,
  cardClassName,
}) {
  const count = slides.length;
  const [selected, setSelected] = useState(0);

  const frameRef = useRef(null);
  const cardRefs = useRef([]);
  const posRef = useRef(0);
  const targetRef = useRef(0);
  const widthRef = useRef(0);
  const rafRef = useRef(null);
  const dragRef = useRef(null);
  const [paused, setPaused] = useState(false);

  const indexAt = useCallback(
    (pos) => ((Math.round(pos) % count) + count) % count,
    [count]
  );

  const paint = useCallback(() => {
    const width = widthRef.current;
    if (!width) return;
    const pitch = width * (1 + gap);
    const pos = posRef.current;

    cardRefs.current.forEach((card, index) => {
      if (!card) return;

      let offset = index - pos;
      if (loop) {
        offset = ((offset % count) + count) % count;
        if (offset > count / 2) offset -= count;
      }

      const distance = Math.abs(offset);
      const ramp = Math.pow(distance, falloff);
      const tilt = Math.min(rotate * ramp, 82) * Math.sign(offset);

      card.style.transform =
        distance < 0.002
          ? 'translateX(-50%)'
          : `translateX(calc(-50% + ${offset * pitch}px)) translateZ(${-depth * width * ramp}px) rotateY(${-tilt}deg)`;

      const edge = loop ? Math.min(1, Math.max(0, count / 2 - distance)) : 1;
      card.style.opacity = String(Math.max(0, 1 - fade * distance) * edge);
      card.style.zIndex = String(100 - Math.round(distance));
    });
  }, [count, depth, fade, falloff, gap, loop, rotate]);

  const settle = useCallback(
    (target) => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      targetRef.current = target;
      setSelected(indexAt(target));

      const step = () => {
        const remaining = target - posRef.current;
        if (Math.abs(remaining) < 0.0004) {
          posRef.current = target;
          paint();
          rafRef.current = null;
          return;
        }
        posRef.current += remaining * 0.16;
        paint();
        rafRef.current = requestAnimationFrame(step);
      };
      rafRef.current = requestAnimationFrame(step);
    },
    [indexAt, paint]
  );

  const clampPos = useCallback(
    (pos) => (loop ? pos : Math.max(0, Math.min(count - 1, pos))),
    [count, loop]
  );

  const goTo = useCallback(
    (index) => {
      const target = loop
        ? index + Math.round((targetRef.current - index) / count) * count
        : index;
      settle(clampPos(target));
    },
    [clampPos, count, loop, settle]
  );

  const nudge = useCallback(
    (by) => settle(clampPos(Math.round(targetRef.current) + by)),
    [clampPos, settle]
  );

  const onPointerDown = (event) => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    targetRef.current = posRef.current;
    dragRef.current = {
      id: event.pointerId,
      x: event.clientX,
      moved: false,
      pos: posRef.current,
      v: 0,
      t: performance.now(),
    };
  };

  const onPointerMove = (event) => {
    const drag = dragRef.current;
    if (!drag || drag.id !== event.pointerId) return;

    const pitch = widthRef.current * (1 + gap);
    if (!pitch) return;

    if (Math.abs(event.clientX - drag.x) > 5) drag.moved = true;

    const now = performance.now();
    const previous = posRef.current;
    posRef.current = clampPos(drag.pos - (event.clientX - drag.x) / pitch);
    drag.v = ((posRef.current - previous) / Math.max(now - drag.t, 1)) * 1000;
    drag.t = now;

    const index = indexAt(posRef.current);
    if (index !== selected) setSelected(index);
    paint();
  };

  const endDrag = (event) => {
    const drag = dragRef.current;
    if (!drag || drag.id !== event.pointerId) return;
    dragRef.current = null;
    if (!drag.moved) {
      let bestIndex = -1;
      let bestZ = -Infinity;
      cardRefs.current.forEach((node, idx) => {
        if (!node) return;
        const rect = node.getBoundingClientRect();
        if (
          event.clientX >= rect.left &&
          event.clientX <= rect.right &&
          event.clientY >= rect.top &&
          event.clientY <= rect.bottom
        ) {
          const z = Number(node.style.zIndex) || 0;
          if (z > bestZ) {
            bestZ = z;
            bestIndex = idx;
          }
        }
      });
      if (bestIndex !== -1 && bestIndex !== selected) {
        goTo(bestIndex);
      }
      return;
    }
    const carried = Math.max(-2, Math.min(2, drag.v * 0.18));
    settle(clampPos(Math.round(posRef.current + carried)));
  };

  useIsoLayoutEffect(() => {
    const frame = frameRef.current;
    if (!frame) return undefined;

    const measure = () => {
      const card = cardRefs.current[0];
      if (!card) return;
      widthRef.current = card.offsetWidth;
      paint();
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    return () => observer.disconnect();
  }, [paint]);

  useEffect(
    () => () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    },
    []
  );

  useEffect(() => {
    if (!autoplay || paused || count < 2) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const timer = window.setTimeout(() => nudge(1), interval);
    return () => window.clearTimeout(timer);
  }, [autoplay, count, interval, nudge, paused, selected]);

  return (
    <div
      className={cn('w-full', className)}
      style={{ '--cf-card': cardWidth }}
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <div className="relative">
        <div
          ref={frameRef}
          tabIndex={0}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onKeyDown={(event) => {
            if (event.key === 'ArrowLeft') {
              event.preventDefault();
              nudge(-1);
            } else if (event.key === 'ArrowRight') {
              event.preventDefault();
              nudge(1);
            }
          }}
          className="cursor-grab overflow-hidden py-7 outline-none focus-visible:ring-2 focus-visible:ring-[#B45309] active:cursor-grabbing sm:py-10"
          style={{
            perspective: `calc(var(--cf-card) * ${perspective})`,
            touchAction: 'pan-y',
          }}
        >
          <div
            className="relative select-none"
            style={{
              height: 'var(--cf-card)',
              transformStyle: 'preserve-3d',
            }}
          >
            {slides.map((slide, index) => {
              const isCenter = index === selected;
              return (
                <div
                  key={slide.id ?? index}
                  ref={(node) => {
                    cardRefs.current[index] = node;
                  }}
                  role="group"
                  aria-roledescription="slide"
                  aria-label={`${index + 1} of ${count}: ${slide.title}`}
                  onClick={() => {
                    if (!isCenter) goTo(index);
                  }}
                  className={cn(
                    'absolute left-1/2 top-0 aspect-square overflow-hidden rounded-2xl border bg-[#FEF3C7] shadow-[0_24px_60px_-20px_rgba(15,23,42,0.28)] will-change-transform',
                    isCenter ? 'border-[#B45309]/55' : 'cursor-pointer border-white/70',
                    cardClassName
                  )}
                  style={{ width: 'var(--cf-card)' }}
                >
                  <img
                    src={slide.src}
                    alt={slide.alt}
                    draggable={false}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full select-none object-cover"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0F172A]/70 via-[#0F172A]/10 to-transparent"
                  />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 p-4">
                    <span className="font-display block text-[10px] font-bold uppercase tracking-[0.14em] text-[#FDE68A]">
                      {slide.duration}
                    </span>
                    <span className="font-display mt-0.5 block text-sm font-bold leading-snug text-white sm:text-base">
                      {slide.title}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {showNavigation && (
          <>
            <button
              type="button"
              aria-label="Previous course"
              onClick={() => nudge(-1)}
              className="absolute left-2 top-1/2 z-[150] -translate-y-1/2 rounded-full border border-[#E2E8F0] bg-white/90 p-2.5 text-[#0F172A] shadow-md backdrop-blur transition hover:border-[#B45309] hover:text-[#B45309] sm:left-4"
            >
              <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12.5 5 7.5 10l5 5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <button
              type="button"
              aria-label="Next course"
              onClick={() => nudge(1)}
              className="absolute right-2 top-1/2 z-[150] -translate-y-1/2 rounded-full border border-[#E2E8F0] bg-white/90 p-2.5 text-[#0F172A] shadow-md backdrop-blur transition hover:border-[#B45309] hover:text-[#B45309] sm:right-4"
            >
              <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M7.5 5 12.5 10l-5 5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </>
        )}
      </div>

      {showPagination && (
        <div className="mt-2 flex items-center justify-center gap-1.5" role="tablist" aria-label="Choose course">
          {slides.map((slide, index) => {
            const isSelected = index === selected;
            const showProgress =
              isSelected && autoplay && !paused && count > 1 && !prefersReducedMotion();

            return (
              <motion.button
                key={slide.id ?? index}
                layout
                type="button"
                role="tab"
                aria-selected={isSelected}
                aria-label={`Go to ${slide.title}`}
                whileHover={{ scale: 1.15 }}
                whileTap={{ scale: 0.88 }}
                transition={DOT_SPRING}
                onClick={() => goTo(index)}
                className={cn(
                  'relative h-2.5 cursor-pointer overflow-hidden rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B45309]',
                  isSelected
                    ? 'w-7 border border-[#CBD5E1] bg-white'
                    : 'w-2.5 bg-[#1D222B]/20 hover:bg-[#1D222B]/40'
                )}
              >
                {isSelected && (
                  <motion.span
                    layoutId="kw-course-dot-pill"
                    transition={DOT_SPRING}
                    className="absolute inset-0 rounded-full bg-white"
                    aria-hidden="true"
                  />
                )}
                <AnimatePresence>
                  {showProgress && (
                    <motion.span
                      key={`course-progress-${selected}`}
                      initial={{ scaleX: 0, opacity: 0.6 }}
                      animate={{
                        scaleX: 1,
                        opacity: 1,
                        transition: {
                          scaleX: { duration: interval / 1000, ease: 'linear' },
                          opacity: { duration: 0.2, ease: EASE_OUT },
                        },
                      }}
                      exit={{
                        opacity: 0,
                        transition: { duration: 0.22, ease: EASE_OUT },
                      }}
                      className="absolute inset-0 origin-left rounded-full bg-gradient-to-r from-[#B45309] to-[#F59E0B]"
                      aria-hidden="true"
                    />
                  )}
                </AnimatePresence>
              </motion.button>
            );
          })}
        </div>
      )}
    </div>
  );
}

const getCourseSlides = () => COURSES.map((course) => ({
  id: course.id,
  src: course.image,
  alt: course.label,
  title: course.label,
  duration: course.duration,
}));

/**
 * Edu-kit Courses section (04) featuring an interactive 3D Coverflow carousel
 * across all 6 official Kitwosd training tracks.
 */
export default function Courses() {
  const sectionRef = useEmbersReveal();
  const courseSlides = getCourseSlides();

  return (
    <section
      id="courses"
      ref={sectionRef}
      aria-labelledby="courses-heading"
      className="kw-embers-section relative overflow-hidden border-b border-[#E2E8F0] bg-[#FAF8F5] py-10 sm:py-12 lg:py-14"
    >
      <div className="mx-auto max-w-[1340px] px-4 sm:px-6 lg:px-10">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <SectionHeader
              compact
              eyebrow="Edu-kit · The Educational Hub"
              headingId="courses-heading"
              title="Courses we provide"
              accent="to our students."
              description={ABOUT_SUMMARIES.edukit}
            />
          </div>

          <Link
            to="/courses"
            className="kw-cta-sheen group relative inline-flex h-11 shrink-0 items-center justify-center gap-2 self-start overflow-hidden rounded-xl bg-[#B45309] px-5 font-display text-[13px] font-bold text-white shadow-[0_14px_28px_-10px_rgba(180,83,9,0.42)] transition-colors hover:bg-[#D97706] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309] sm:self-auto"
          >
            <span className="relative z-10">Explore courses</span>
            <ArrowRight className="relative z-10 h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
          </Link>
        </div>

        <div data-embers="settle" data-lag="80" data-dist="64" className="mt-4">
          <CoverflowCarousel slides={courseSlides} label="Edu-kit courses" />
        </div>
      </div>
    </section>
  );
}
