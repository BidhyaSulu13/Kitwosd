import { useEffect, useRef, useState } from 'react';
import { INK_CIRCLES_LANDSCAPE, useInkCircles } from '../../utils/pageTransitions';
import { TiltCardShell } from './CursorRing';

/** 3D tilted gallery carousel with ink-blot crossfades for /services/:serviceId. */
export function ServiceCarousel({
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
  const imageCount = images.length;

  useEffect(() => {
    return registerCard('detail-poster', {
      surfaceEl: surfaceRef.current,
      shadowEl: shadowRef.current,
    });
  }, [registerCard]);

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

  useInkCircles(inkCirclesRef, [activeIndex, prevIndex], {
    initialDelay: activeIndex === 0 && prevIndex === 0 ? 120 : 40,
  });

  const filterId = `detail-carousel-ink-filter-${service.id}`;
  const maskId = `detail-carousel-ink-mask-${service.id}`;

  return (
    <TiltCardShell
      shadowRef={shadowRef}
      surfaceRef={surfaceRef}
      onPointerEnter={(e) => onHoverCard('detail-poster', e, frameRef.current)}
      onPointerMove={(e) => onHoverCard('detail-poster', e, frameRef.current)}
      onPointerLeave={() => onLeaveCard('detail-poster')}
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
    </TiltCardShell>
  );
}
