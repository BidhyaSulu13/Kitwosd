import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  LINE_EASE,
  SHEET_EASE,
  prefersReducedMotion,
  useCardTilt,
} from '../../utils/pageTransitions';
import { ArrowRight } from '../Primitives';
import { CoursePoster } from './Cards';

/** Editorial Paper & Cobalt hero band + 3D ink-blot poster for /courses/:courseId. */
export default function CourseDetailHero({
  course,
  details,
  onOpenInquiry,
  onOpenSyllabus,
}) {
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
          delay: 120 + idx * 60,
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
  }, [course.id]);

  return (
    <section
      ref={heroSectionRef}
      className="border-b border-[#E2E8F0] bg-[#F3F0EA]/65 px-4 py-8 sm:px-6 sm:py-12 lg:px-10 lg:py-14"
    >
      <div className="mx-auto max-w-[1340px]">
        <div className="inline-block overflow-hidden">
          <Link
            to="/courses"
            ref={(el) => {
              heroLinesRef.current[0] = el;
            }}
            className="font-service block text-xs font-bold uppercase tracking-[0.1em] text-[#64748B] transition-colors will-change-transform hover:text-[#22409A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A]"
          >
            Back to all courses
          </Link>
        </div>

        <div className="mt-7 grid items-center gap-8 lg:grid-cols-[1fr_0.92fr] lg:gap-14">
          <div key={course.id}>
            <div className="overflow-hidden">
              <p
                ref={(el) => {
                  heroLinesRef.current[1] = el;
                }}
                className="font-display block text-xs font-bold uppercase tracking-[0.16em] text-[#22409A] will-change-transform"
              >
                Edu-kit course
              </p>
            </div>

            <div className="mt-3 overflow-hidden">
              <h1
                ref={(el) => {
                  heroLinesRef.current[2] = el;
                }}
                className="font-service block text-4xl font-semibold leading-[1.05] tracking-[-0.045em] text-[#0F172A] will-change-transform sm:text-5xl lg:text-6xl"
              >
                {course.label}
              </h1>
            </div>

            <div className="mt-5 max-w-xl overflow-hidden">
              <p
                ref={(el) => {
                  heroLinesRef.current[3] = el;
                }}
                className="font-display block text-base font-medium leading-7 text-[#334155] will-change-transform sm:text-lg"
              >
                {course.desc}
              </p>
            </div>

            <div className="mt-4 max-w-xl overflow-hidden">
              <p
                ref={(el) => {
                  heroLinesRef.current[4] = el;
                }}
                className="block text-sm leading-7 text-[#475569] will-change-transform"
              >
                {details.overview}
              </p>
            </div>

            <div className="mt-5 overflow-hidden">
              <div
                ref={(el) => {
                  heroLinesRef.current[5] = el;
                }}
                className="flex flex-wrap items-center gap-x-5 gap-y-2 will-change-transform"
              >
                <span className="font-display inline-flex items-center gap-2 text-sm font-semibold text-[#1E3A8A]">
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 rounded-full bg-[#3B82F6]"
                  />
                  Duration: {course.duration}
                </span>
                <span className="text-sm text-[#64748B]">{course.specValue}</span>
              </div>
            </div>

            {details.prerequisites && (
              <div className="mt-5 overflow-hidden border-l-2 border-[#93C5FD] pl-4">
                <div
                  ref={(el) => {
                    heroLinesRef.current[6] = el;
                  }}
                  className="block will-change-transform"
                >
                  <h2 className="font-display text-[11px] font-semibold uppercase tracking-[0.1em] text-[#1E3A8A]">
                    Helpful prerequisites
                  </h2>
                  <ul className="mt-2 space-y-1">
                    {details.prerequisites.map((prerequisite) => (
                      <li key={prerequisite} className="text-sm leading-6 text-[#475569]">
                        {prerequisite}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            <div className="mt-5 overflow-hidden">
              <div
                ref={(el) => {
                  heroLinesRef.current[7] = el;
                }}
                className="flex flex-wrap gap-2 will-change-transform"
              >
                {course.tags.map((tag) => (
                  <span
                    key={tag}
                    className="font-display rounded-md border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-medium text-[#475569] transition-colors duration-200 hover:border-[#BFDBFE] hover:bg-[#DBEAFE] hover:text-[#1E3A8A]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-6 overflow-hidden">
              <div
                ref={(el) => {
                  heroLinesRef.current[8] = el;
                }}
                className="flex flex-wrap gap-3 will-change-transform"
              >
                <button
                  type="button"
                  aria-haspopup="dialog"
                  onClick={onOpenInquiry}
                  className="font-service group inline-flex items-center gap-2 rounded-xl bg-[#22409A] px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-[#2563EB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A] focus-visible:ring-offset-2"
                >
                  Ask about this course
                  <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                </button>
                <button
                  type="button"
                  aria-haspopup="dialog"
                  onClick={onOpenSyllabus}
                  className="font-service group inline-flex items-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-5 py-3 text-sm font-bold text-[#22409A] transition-colors hover:border-[#93C5FD] hover:bg-[#EFF6FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A]"
                >
                  View course syllabus
                  <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                </button>
              </div>
            </div>
          </div>

          <CoursePoster
            key={course.id}
            course={course}
            registerCard={registerCard}
            onHoverCard={handleHoverCard}
            onLeaveCard={handleLeaveCard}
          />
        </div>
      </div>
    </section>
  );
}
