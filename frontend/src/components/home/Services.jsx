import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { Link } from 'react-router-dom';
import { SERVICES } from '../../data/kitwosd';
import { useEmbersReveal } from '../../utils/embers';
import { SectionHeader } from '../SharedUI';

const cn = (...classes) => classes.filter(Boolean).join(' ');
const size = (value) => (typeof value === 'number' ? `${value}px` : value);
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

const SHARES = [0.34, 0.22, 0.22, 0.22];
const STRETCHED = [0.46, 0.34, 0.34, 0.34];
const SQUEEZE_HOVER = [0.28, 0.18, 0.18, 0.18];

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const read = () => setReduced(query.matches);
    read();
    query.addEventListener('change', read);
    return () => query.removeEventListener('change', read);
  }, []);

  return reduced;
}

function Picture({ slide, front, still }) {
  const box = {
    width: 'var(--sq-hero)',
    minWidth: '100%',
    transform: front
      ? 'translate3d(-50%, 0, 0) scale(1)'
      : 'translate3d(-50%, 0, 0) scale(1.07)',
    filter: front ? 'brightness(1) saturate(1)' : 'brightness(0.84) saturate(0.88)',
    transition: still
      ? 'none'
      : 'transform var(--sq-ms) var(--sq-ease), filter var(--sq-ms) var(--sq-ease)',
  };

  if (slide.image) {
    return (
      <img
        src={slide.image}
        alt={slide.imageAlt ?? ''}
        draggable={false}
        loading="lazy"
        decoding="async"
        className="absolute inset-y-0 left-1/2 h-full max-w-none object-cover will-change-transform group-hover/sq-panel:brightness-100"
        style={box}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className="absolute inset-y-0 left-1/2 will-change-transform"
      style={{ background: slide.background, ...box }}
    />
  );
}

function Arrow({ back = false, label, onClick }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="grid size-9 cursor-pointer place-items-center rounded-md bg-[var(--sq-fill)] text-[var(--sq-on-fill)] transition-opacity hover:opacity-85 outline-none focus-visible:ring-2 focus-visible:ring-[var(--sq-fill)] focus-visible:ring-offset-2 focus-visible:ring-offset-white"
    >
      <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
        <path
          d={
            back
              ? 'M9.6 2.6 5.1 7.1h9.1v1.8H5.1l4.5 4.5-1.2 1.2-6-6L1.8 8l.6-.6 6-6 1.2 1.2Z'
              : 'M6.4 2.6l4.5 4.5H1.8v1.8h9.1l-4.5 4.5 1.2 1.2 6-6 .6-.6-.6-.6-6-6-1.2 1.2Z'
          }
        />
      </svg>
    </button>
  );
}

function Action({ slide, shown }) {
  const inside = (
    <>
      {slide.action}
      <svg
        width="6"
        height="9"
        viewBox="0 0 6 9"
        fill="none"
        aria-hidden="true"
        className="transition-transform duration-200 group-hover/sq-action:translate-x-0.5"
      >
        <path
          d="M1.2 1 4.7 4.5 1.2 8"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </>
  );

  const dress =
    'group/sq-action font-display inline-flex w-fit self-start shrink-0 cursor-pointer items-center gap-2 rounded-lg bg-[var(--sq-fill)] px-4 py-2.5 text-sm font-semibold text-[var(--sq-on-fill)] transition-opacity hover:opacity-85 outline-none focus-visible:ring-2 focus-visible:ring-[var(--sq-fill)] focus-visible:ring-offset-2 focus-visible:ring-offset-white';

  if (slide.href) {
    if (slide.href.startsWith('/')) {
      return (
        <Link
          to={slide.href}
          tabIndex={shown ? 0 : -1}
          onClick={slide.onAction}
          className={dress}
        >
          {inside}
        </Link>
      );
    }

    return (
      <a
        href={slide.href}
        target={slide.target}
        rel={slide.target === '_blank' ? 'noreferrer' : undefined}
        tabIndex={shown ? 0 : -1}
        onClick={slide.onAction}
        className={dress}
      >
        {inside}
      </a>
    );
  }

  return (
    <button type="button" tabIndex={shown ? 0 : -1} onClick={slide.onAction} className={dress}>
      {inside}
    </button>
  );
}

function SqueezeCarousel({
  slides,
  defaultIndex = 0,
  onIndexChange,
  height = 'clamp(220px, 32cqi, 380px)',
  slatWidth = 8,
  slatGap = 8,
  gap = 16,
  radius = 12,
  duration = 1100,
  hoverGrow = true,
  autoplay = false,
  interval = 6000,
  controls = true,
  accent = '#22409A',
  accentForeground = '#FFFFFF',
  label = 'Featured',
  panelClassName,
  className,
  style,
  ...props
}) {
  const count = slides.length;
  const wrap = useCallback((i) => ((i % count) + count) % count, [count]);

  const slats = clamp(count - 4, 1, 3);
  const visible = Math.min(count, 4 + slats);

  const reduced = useReducedMotion();
  const ms = reduced ? 0 : duration;

  const ids = useId();
  const rootRef = useRef(null);
  const seed = useRef(visible);
  const strip = useRef(null);
  const swipeRef = useRef({ active: false, pointerId: null, x: 0, moved: false });
  const suppressClickRef = useRef(false);
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isCompact, setIsCompact] = useState(false);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return undefined;
    const check = () => setIsCompact(el.clientWidth > 0 && el.clientWidth < 720);
    check();
    const observer = new ResizeObserver(check);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const [cards, setCards] = useState(() =>
    Array.from({ length: visible }, (_, p) => ({
      key: p,
      slide: wrap(defaultIndex + p),
    }))
  );
  const [column, setColumn] = useState(0);
  const columnRef = useRef(0);
  const forward = useRef(true);
  const [slid, setSlid] = useState(0);
  const [still, setStill] = useState(false);
  const [hover, setHover] = useState(-1);

  const open = cards[-column]?.slide ?? defaultIndex;
  const timers = useRef([]);
  const rafs = useRef([]);

  const clearScheduled = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    rafs.current.forEach(cancelAnimationFrame);
    rafs.current = [];
  }, []);

  useEffect(() => clearScheduled, [clearScheduled]);

  const settle = useCallback(() => {
    setCards((current) =>
      forward.current ? current.slice(-visible) : current.slice(0, visible)
    );
    columnRef.current = 0;
    setColumn(0);
    setSlid(0);
    setStill(true);
  }, [visible]);

  useLayoutEffect(() => {
    if (!still) return undefined;
    const id = requestAnimationFrame(() => setStill(false));
    return () => cancelAnimationFrame(id);
  }, [still]);

  const step = useCallback(
    (by) => {
      if (count < 2 || by === 0) return;

      clearScheduled();

      if (by > 0) {
        forward.current = true;
        setCards((current) => {
          const base = columnRef.current < 0 ? current.slice(-visible) : current;
          return [
            ...base,
            ...Array.from({ length: by }, (_, k) => ({
              key: seed.current++,
              slide: wrap(base[base.length - 1].slide + 1 + k),
            })),
          ];
        });
        columnRef.current = -by;
        setColumn(-by);
        setSlid(-by);
        timers.current.push(window.setTimeout(settle, ms + 20));
      } else {
        const steps = -by;
        forward.current = false;
        setCards((current) => {
          const base = columnRef.current < 0 ? current.slice(-visible) : current.slice(0, visible);
          return [
            ...Array.from({ length: steps }, (_, k) => ({
              key: seed.current++,
              slide: wrap(base[0].slide - (steps - k)),
            })),
            ...base,
          ];
        });
        columnRef.current = 0;
        setColumn(0);
        setSlid(-steps);
        setStill(true);

        const raf1 = requestAnimationFrame(() => {
          const raf2 = requestAnimationFrame(() => {
            setStill(false);
            setSlid(0);
          });
          rafs.current.push(raf2);
        });
        rafs.current.push(raf1);
        timers.current.push(window.setTimeout(settle, ms + 40));
      }
    },
    [clearScheduled, count, ms, settle, visible, wrap]
  );

  useEffect(() => {
    onIndexChange?.(open);
  }, [onIndexChange, open]);

  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!autoplay || paused || reduced || count < 2) return undefined;
    const timer = window.setTimeout(() => step(1), interval);
    return () => clearTimeout(timer);
  }, [autoplay, paused, reduced, count, open, interval, step]);

  const onKeyDown = (event) => {
    const moves = { ArrowRight: 1, ArrowLeft: -1 };
    const by = moves[event.key];
    if (by === undefined) return;
    event.preventDefault();
    step(by);
  };

  if (!count) return null;

  const activeCols = isCompact ? 2 : 4;
  const activeSlats = Math.max(0, visible - activeCols);
  const slat = size(isCompact ? Math.min(slatWidth, 6) : slatWidth);
  const activeGap = isCompact ? Math.min(gap, 10) : gap;
  const activeSlatGap = isCompact ? Math.min(slatGap, 6) : slatGap;
  const shares = hoverGrow && !isCompact && hover >= 0 && hover < activeCols && !reduced ? null : SHARES;

  const shareOf = (col) => {
    if (isCompact) return col === 0 ? 0.55 : 0.45;
    if (shares) return SHARES[col];
    return hover === col ? STRETCHED[col] : SQUEEZE_HOVER[col];
  };

  const widthOf = (col) => {
    if (col < 0 || col >= activeCols) return slat;
    if (col === 0) return `calc(var(--sq-hero) + var(--sq-room) * ${shareOf(0)})`;
    return `calc(var(--sq-room) * ${shareOf(col)})`;
  };

  const vars = {
    '--sq-h': isCompact ? 'clamp(220px, 56cqi, 320px)' : size(height),
    '--sq-gap': size(activeGap),
    '--sq-slat-gap': size(activeSlatGap),
    '--sq-radius': size(radius),
    '--sq-ms': `${ms}ms`,
    '--sq-ease': 'cubic-bezier(0.22, 1, 0.36, 1)',
    '--sq-fill': accent,
    '--sq-on-fill': accentForeground,
    '--sq-hero': isCompact ? 'min(calc(var(--sq-h) * 1.45), 68cqi)' : 'calc(var(--sq-h) * 16 / 9)',
    '--sq-room': `max(0px, calc(100cqi - var(--sq-hero) - ${activeSlats} * var(--sq-slat-gap) - ${activeCols - 1} * var(--sq-gap) - ${activeSlats} * ${slat}))`,
  };

  const move = `translate3d(calc(${slid} * (${slat} + var(--sq-gap)) + ${dragOffset}px), 0, 0)`;

  const finishDrag = (e, cancelled = false) => {
    const swipe = swipeRef.current;
    if (!swipe.active) return;
    if (e.currentTarget.hasPointerCapture?.(swipe.pointerId)) {
      e.currentTarget.releasePointerCapture(swipe.pointerId);
    }
    const dx = cancelled ? 0 : e.clientX - swipe.x;
    const didMove = swipe.moved;
    swipeRef.current = { active: false, pointerId: null, x: 0, moved: false };
    setIsDragging(false);
    setDragOffset(0);
    if (didMove) {
      suppressClickRef.current = true;
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 80);
    }
    if (!cancelled && Math.abs(dx) > 32) {
      step(dx < 0 ? 1 : -1);
    }
  };

  return (
    <div
      ref={rootRef}
      className={cn('flex w-full flex-col', className)}
      style={{
        containerType: 'inline-size',
        ...vars,
        ...style,
      }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => {
        setPaused(false);
        setHover(-1);
      }}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      {...props}
    >
      {controls && count > 1 && (
        <div className="mb-4 flex justify-end gap-2">
          <Arrow back label="Previous service" onClick={() => step(-1)} />
          <Arrow label="Next service" onClick={() => step(1)} />
        </div>
      )}

      <div
        className="w-full cursor-grab select-none overflow-hidden active:cursor-grabbing"
        style={{ height: 'var(--sq-h)', touchAction: 'pan-y' }}
        onPointerDown={(e) => {
          if (e.pointerType === 'mouse' && e.button !== 0) return;
          setHover(-1);
          setPaused(true);
          swipeRef.current = { active: true, pointerId: e.pointerId, x: e.clientX, moved: false };
        }}
        onPointerMove={(e) => {
          const swipe = swipeRef.current;
          if (!swipe.active) return;
          const dx = e.clientX - swipe.x;
          if (!swipe.moved && Math.abs(dx) > 6) {
            swipe.moved = true;
            setIsDragging(true);
            e.currentTarget.setPointerCapture?.(swipe.pointerId);
          }
          if (swipe.moved) {
            setDragOffset(clamp(dx * 0.42, -120, 120));
          }
        }}
        onPointerUp={(e) => finishDrag(e, false)}
        onPointerCancel={(e) => finishDrag(e, true)}
      >
        <div
          ref={strip}
          role="tablist"
          aria-label={label}
          aria-orientation="horizontal"
          onKeyDown={onKeyDown}
          className="flex h-full w-max will-change-transform"
          style={{
            transform: move,
            transition: still || isDragging ? 'none' : 'transform var(--sq-ms) var(--sq-ease)',
          }}
        >
          {cards.map((card, place) => {
            const col = place + column;
            const slide = slides[card.slide];
            const front = col === 0;

            return (
              <button
                key={card.key}
                type="button"
                role="tab"
                id={`${ids}-tab-${card.key}`}
                aria-selected={front}
                aria-controls={`${ids}-panel`}
                aria-label={slide.title}
                tabIndex={front ? 0 : -1}
                onMouseMove={() => !isDragging && hoverGrow && !isCompact && setHover(col)}
                onClick={() => !suppressClickRef.current && col > 0 && step(col)}
                className={cn(
                  'group/sq-panel relative isolate h-full shrink-0 cursor-pointer overflow-hidden bg-[#EFF6FF] p-0',
                  'outline-none focus-visible:ring-2 focus-visible:ring-[var(--sq-fill)] focus-visible:ring-offset-2 focus-visible:ring-offset-white',
                  panelClassName
                )}
                style={{
                  width: widthOf(col),
                  marginLeft:
                    place === 0 ? 0 : col < activeCols ? 'var(--sq-gap)' : 'var(--sq-slat-gap)',
                  borderRadius: `min(var(--sq-radius), calc(${widthOf(col)} / 2))`,
                  transitionProperty: 'width, margin-left, border-radius',
                  transitionDuration: still ? '0s' : 'var(--sq-ms)',
                  transitionTimingFunction: 'var(--sq-ease)',
                }}
              >
                <Picture slide={slide} front={front} still={still} />

                {slide.overlay && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end p-4 pt-16 sm:p-6 sm:pt-20"
                    style={{
                      opacity: front ? 1 : 0,
                      transform: front ? 'translate3d(0, 0, 0)' : 'translate3d(0, 14px, 0)',
                      transition: still
                        ? 'none'
                        : 'opacity var(--sq-ms) var(--sq-ease), transform var(--sq-ms) var(--sq-ease)',
                      backgroundImage: 'linear-gradient(to top, rgb(15 23 42 / 0.68), transparent)',
                    }}
                  >
                    {slide.overlay}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div id={`${ids}-panel`} role="tabpanel" aria-live="polite" className="mt-6 grid sm:mt-7">
        {slides.map((slide, i) => {
          const shown = i === open;

          return (
            <div
              key={slide.id ?? i}
              aria-hidden={!shown}
              className="col-start-1 row-start-1 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between lg:gap-10"
              style={{
                opacity: shown ? 1 : 0,
                transform: shown ? 'translate3d(0, 0, 0)' : 'translate3d(0, 14px, 0)',
                visibility: shown ? 'visible' : 'hidden',
                pointerEvents: shown ? 'auto' : 'none',
                transition:
                  'opacity var(--sq-ms) var(--sq-ease), transform var(--sq-ms) var(--sq-ease), visibility var(--sq-ms)',
              }}
            >
              <p
                className="max-w-[46rem] text-[15px] leading-[1.6] text-balance sm:text-[17px]"
                style={{ textAlign: 'left' }}
              >
                <span className="font-display font-bold text-[#0F172A]">{slide.title}</span>{' '}
                {slide.description && <span className="text-[#475569]">{slide.description}</span>}
              </p>

              {slide.action && <Action slide={slide} shown={shown} />}
            </div>
          );
        })}
      </div>
    </div>
  );
}

const getServiceSlides = () => SERVICES.map((service) => ({
  id: service.id,
  title: `${service.label}.`,
  description: service.desc,
  image: service.image,
  imageAlt: service.label,
  action: 'Explore service',
  href: '/services',
  overlay: (
    <div className="flex flex-col gap-1">
      <span className="font-display text-[11px] font-bold uppercase tracking-[0.12em] text-white/80">
        {service.specValue}
      </span>
      <span className="font-display text-base font-bold tracking-tight text-white sm:text-lg">
        {service.label}
      </span>
    </div>
  ),
}));

// Services section with an expanding horizontal card carousel.
export default function Services() {
  const sectionRef = useEmbersReveal();
  const serviceSlides = getServiceSlides();

  return (
    <section
      id="services"
      ref={sectionRef}
      aria-labelledby="services-heading"
      className="kw-embers-section relative overflow-hidden border-b border-[#E2E8F0] bg-white py-10 sm:py-12 lg:py-14"
    >
      <div
        aria-hidden="true"
        className="kw-arch-grid pointer-events-none absolute inset-0 opacity-45 [mask-image:radial-gradient(ellipse_80%_70%_at_50%_30%,#000_25%,transparent_100%)]"
      />

      <div className="relative z-10 mx-auto max-w-[1340px] px-4 sm:px-6 lg:px-10">
        <SectionHeader
          eyebrow="What we're offering"
          headingId="services-heading"
          title="Services we're providing"
          accent="to our customers."
          description="Practical software engineering, digital growth, and mobile builds crafted for businesses across Nepal."
        />

        <div data-embers="settle" data-lag="80" data-dist="64" className="mt-8 sm:mt-10">
          <SqueezeCarousel
            slides={serviceSlides}
            label="Services we provide"
            height="clamp(220px, 32cqi, 380px)"
            radius={12}
            duration={750}
            controls={false}
            autoplay
            interval={4200}
            accent="#22409A"
            accentForeground="#FFFFFF"
          />
        </div>
      </div>
    </section>
  );
}
