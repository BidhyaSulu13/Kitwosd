import { useEffect, useRef } from 'react';
import { INK_CIRCLES_LANDSCAPE, useInkCircles } from '../../utils/pageTransitions';
import { ArrowRight } from '../Primitives';
import { TiltCardShell } from '../services/Effects';

/** Interactive 3D tilt course card with ink-blot hover bloom for /courses. */
export function CourseCard({
  course,
  index,
  registerCard,
  onHoverCard,
  onLeaveCard,
  onOpenCourse,
}) {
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
          onClick={() => onOpenCourse(course, cardBtnRef.current)}
          onPointerEnter={(e) => onHoverCard(course.id, e, cardBtnRef.current)}
          onPointerMove={(e) => onHoverCard(course.id, e, cardBtnRef.current)}
          onPointerLeave={() => onLeaveCard(course.id)}
          aria-label={`Open ${course.label}`}
          className="flex h-full w-full flex-col overflow-hidden rounded-2xl border border-[#CBD5E1]/90 bg-white text-left shadow-[0_20px_52px_-30px_rgba(15,23,42,0.28)] transition-[border-color,box-shadow] duration-300 hover:border-[#22409A]/50 hover:shadow-[0_28px_64px_-28px_rgba(34,64,154,0.24)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A] focus-visible:ring-offset-4 [@media(pointer:fine)]:cursor-none"
        >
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

            <span className="font-display absolute left-4 top-4 z-[6] rounded-full border border-white/60 bg-white/95 px-3 py-1.5 text-xs font-semibold text-[#22409A] shadow-sm">
              {course.duration}
            </span>
          </div>

          <div className="flex flex-1 flex-col p-5 sm:p-6">
            <div className="overflow-hidden">
              <p
                data-kw-slide
                data-kw-delay={delay + 80}
                className="font-service block text-[11px] font-bold uppercase tracking-[0.15em] text-[#22409A] will-change-transform"
              >
                {course.specValue}
              </p>
            </div>

            <div className="mt-2 overflow-hidden">
              <h2
                data-kw-slide
                data-kw-delay={delay + 140}
                className="font-service block text-2xl font-semibold tracking-[-0.035em] text-[#0F172A] transition-colors duration-300 will-change-transform group-hover:text-[#22409A]"
              >
                {course.label}
              </h2>
            </div>

            <div className="mt-3 flex-1 overflow-hidden">
              <p
                data-kw-slide
                data-kw-delay={delay + 200}
                className="block text-sm leading-6 text-[#64748B] will-change-transform"
              >
                {course.desc}
              </p>
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              {course.tags.slice(0, 4).map((tag) => (
                <span
                  key={tag}
                  className="font-display rounded-full bg-[#F1F5F9] px-2.5 py-1 text-[11px] font-medium text-[#475569] transition-colors duration-200 group-hover:bg-[#EFF6FF] group-hover:text-[#1E3A8A]"
                >
                  {tag}
                </span>
              ))}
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

/** 3D tilted hero poster with ink-blot reveal for /courses/:courseId. */
export function CoursePoster({ course, registerCard, onHoverCard, onLeaveCard }) {
  const surfaceRef = useRef(null);
  const shadowRef = useRef(null);
  const frameRef = useRef(null);
  const inkCirclesRef = useRef([]);

  useEffect(() => {
    return registerCard('course-hero-poster', {
      surfaceEl: surfaceRef.current,
      shadowEl: shadowRef.current,
    });
  }, [registerCard]);

  useInkCircles(inkCirclesRef, [course.id]);

  const filterId = `course-detail-ink-filter-${course.id}`;
  const maskId = `course-detail-ink-mask-${course.id}`;

  return (
    <TiltCardShell
      shadowRef={shadowRef}
      surfaceRef={surfaceRef}
      onPointerEnter={(e) => onHoverCard('course-hero-poster', e, frameRef.current)}
      onPointerMove={(e) => onHoverCard('course-hero-poster', e, frameRef.current)}
      onPointerLeave={() => onLeaveCard('course-hero-poster')}
    >
      <div
        ref={frameRef}
        className="relative aspect-[1.4] overflow-hidden rounded-2xl border border-[#CBD5E1]/80 bg-[#E6E1D6] shadow-[0_28px_64px_-32px_rgba(15,23,42,0.3)]"
      >
          <svg
            viewBox="0 0 700 500"
            preserveAspectRatio="xMidYMid slice"
            role="img"
            aria-label={`${course.label} course`}
            className="h-full w-full"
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
              href={course.image}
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

/** Interactive 3D tilt highlight card for CourseDetailPage sections. */
export function CourseHighlightCard({
  id,
  title,
  description,
  index,
  registerCard,
  onHoverCard,
  onLeaveCard,
}) {
  const surfaceRef = useRef(null);
  const shadowRef = useRef(null);
  const cardRef = useRef(null);
  const delay = (index % 3) * 70;

  useEffect(() => {
    return registerCard(id, {
      surfaceEl: surfaceRef.current,
      shadowEl: shadowRef.current,
    });
  }, [id, registerCard]);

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
        onPointerEnter={(e) => onHoverCard(id, e, cardRef.current)}
        onPointerMove={(e) => onHoverCard(id, e, cardRef.current)}
        onPointerLeave={() => onLeaveCard(id)}
        className="relative origin-center rounded-xl [transform-style:preserve-3d] will-change-transform [--shade:0] after:pointer-events-none after:absolute after:inset-0 after:z-[5] after:rounded-[inherit] after:bg-[#0f172a] after:opacity-[var(--shade)] after:content-['']"
      >
        <div
          ref={cardRef}
          className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-[0_14px_34px_-26px_rgba(15,23,42,0.18)] transition-[border-color,background-color,box-shadow] duration-200 hover:border-[#93C5FD] hover:bg-[#EFF6FF]/60"
        >
          <div
            data-kw-rule
            data-kw-delay={delay + 30}
            className="mb-3.5 h-[2px] w-10 bg-[#22409A]"
          />
          <div className="overflow-hidden">
            <h3
              data-kw-slide
              data-kw-delay={delay + 70}
              className="font-service block text-base font-semibold text-[#0F172A] transition-colors duration-200 will-change-transform group-hover:text-[#22409A]"
            >
              {title}
            </h3>
          </div>
          <div className="mt-2 overflow-hidden">
            <p
              data-kw-slide
              data-kw-delay={delay + 120}
              className="block text-sm leading-6 text-[#64748B] will-change-transform"
            >
              {description}
            </p>
          </div>
        </div>
      </div>
    </article>
  );
}
