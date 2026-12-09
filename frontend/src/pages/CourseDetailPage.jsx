import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ArrowRight } from '../components/Primitives';
import { CourseDialogLayer } from '../components/courses/CourseDialogs';
import EmberleafCourseStage from '../components/courses/EmberleafCourseStage';
import { COURSE_DETAILS } from '../data/courseDetails';
import { COURSES } from '../data/kitwosd';
import {
  INK_CIRCLES_LANDSCAPE,
  LINE_EASE,
  PAPER_GRAIN_URI,
  SHEET_EASE,
  clamp,
  prefersReducedMotion,
  useMaskReveal,
} from '../utils/vasariTransition';
import '../components/services/servicesTransition.css';

function CoursePoster({ course, registerCard, onHoverCard, onLeaveCard }) {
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

  useEffect(() => {
    const reduced = prefersReducedMotion();
    if (reduced) {
      inkCirclesRef.current.forEach((el) => el?.setAttribute('r', '620'));
      return undefined;
    }

    inkCirclesRef.current.forEach((el) => el?.setAttribute('r', '0'));
    const startAt = performance.now();
    let rafId = 0;

    const tickInk = (now) => {
      let allDone = true;
      INK_CIRCLES_LANDSCAPE.forEach(([, , delay], idx) => {
        const circleEl = inkCirclesRef.current[idx];
        if (!circleEl) return;
        const elapsed = now - startAt - 120 - delay;
        const t = clamp(elapsed / 1150, 0, 1);
        if (t < 1) allDone = false;
        const eased = 1 - Math.pow(1 - t, 3);
        circleEl.setAttribute('r', (eased * 620).toFixed(1));
      });
      if (!allDone) {
        rafId = window.requestAnimationFrame(tickInk);
      }
    };

    rafId = window.requestAnimationFrame(tickInk);
    return () => window.cancelAnimationFrame(rafId);
  }, [course.id]);

  const filterId = `course-detail-ink-filter-${course.id}`;
  const maskId = `course-detail-ink-mask-${course.id}`;

  return (
    <div className="vasari-card-wrap">
      <div ref={shadowRef} aria-hidden="true" className="vasari-card-floor-shadow" />
      <div
        ref={surfaceRef}
        onPointerEnter={(e) => onHoverCard('course-hero-poster', e, frameRef.current)}
        onPointerMove={(e) => onHoverCard('course-hero-poster', e, frameRef.current)}
        onPointerLeave={() => onLeaveCard('course-hero-poster')}
        className="vasari-card-surface rounded-2xl"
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
      </div>
    </div>
  );
}

function EditorialInfoCard({ id, title, description, index, registerCard, onHoverCard, onLeaveCard }) {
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
      data-vasari-card-scale
      data-vasari-delay={delay}
      className="vasari-card-wrap group"
    >
      <div ref={shadowRef} aria-hidden="true" className="vasari-card-floor-shadow" />
      <div
        ref={surfaceRef}
        onPointerEnter={(e) => onHoverCard(id, e, cardRef.current)}
        onPointerMove={(e) => onHoverCard(id, e, cardRef.current)}
        onPointerLeave={() => onLeaveCard(id)}
        className="vasari-card-surface rounded-xl"
      >
        <div
          ref={cardRef}
          className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-[0_14px_34px_-26px_rgba(15,23,42,0.18)] transition-[border-color,background-color,box-shadow] duration-200 hover:border-[#93C5FD] hover:bg-[#EFF6FF]/60"
        >
          <div
            data-vasari-rule
            data-vasari-delay={delay + 30}
            className="mb-3.5 h-[2px] w-10 bg-[#22409A]"
          />
          <div className="vasari-mask">
            <h3
              data-vasari-slide
              data-vasari-delay={delay + 70}
              className="vasari-mask-line font-service text-base font-semibold text-[#0F172A] transition-colors duration-200 group-hover:text-[#22409A]"
            >
              {title}
            </h3>
          </div>
          <div className="vasari-mask mt-2">
            <p
              data-vasari-slide
              data-vasari-delay={delay + 120}
              className="vasari-mask-line text-sm leading-6 text-[#64748B]"
            >
              {description}
            </p>
          </div>
        </div>
      </div>
    </article>
  );
}

export default function CourseDetailPage() {
  const { courseId } = useParams();
  const course = COURSES.find((item) => item.id === courseId);
  const details = Object.hasOwn(COURSE_DETAILS, courseId)
    ? COURSE_DETAILS[courseId]
    : undefined;

  if (!course || !details) {
    return <Navigate to="/courses" replace />;
  }

  return <CourseDetailContent key={course.id} course={course} details={details} />;
}

function CourseDetailContent({ course, details }) {
  const courseId = course.id;
  const [syllabusOpen, setSyllabusOpen] = useState(false);
  const [inquiryOpen, setInquiryOpen] = useState(false);

  const heroSectionRef = useRef(null);
  const heroLinesRef = useRef([]);
  const benefitsSectionRef = useRef(null);
  const syllabusSectionRef = useRef(null);
  const careersSectionRef = useRef(null);
  const cardsMapRef = useRef(new Map());

  const closeSyllabus = useCallback(() => setSyllabusOpen(false), [setSyllabusOpen]);
  const closeInquiry = useCallback(() => setInquiryOpen(false), [setInquiryOpen]);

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
  }, [courseId]);

  useMaskReveal(benefitsSectionRef, { triggerKey: courseId });
  useMaskReveal(syllabusSectionRef, { triggerKey: courseId });
  useMaskReveal(careersSectionRef, { triggerKey: courseId });

  const weekCount = Number.parseInt(course.duration, 10) * 4;

  return (
    <div className="vasari-services-scope relative bg-white pt-[var(--header-h)] text-[#0F172A]">
      <div
        aria-hidden="true"
        className="vasari-paper-grain"
        style={{ backgroundImage: PAPER_GRAIN_URI }}
      />

      {/* Editorial Paper & Cobalt Hero Band (matching /services and /courses theme) */}
      <section
        ref={heroSectionRef}
        className="border-b border-[#E2E8F0] bg-[#F3F0EA]/65 px-4 py-8 sm:px-6 sm:py-12 lg:px-10 lg:py-14"
      >
        <div className="mx-auto max-w-[1340px]">
          <div className="vasari-mask inline-block">
            <Link
              to="/courses"
              ref={(el) => {
                heroLinesRef.current[0] = el;
              }}
              className="vasari-mask-line font-service text-xs font-bold uppercase tracking-[0.1em] text-[#64748B] transition-colors hover:text-[#22409A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A]"
            >
              Back to all courses
            </Link>
          </div>

          <div className="mt-7 grid items-center gap-8 lg:grid-cols-[1fr_0.92fr] lg:gap-14">
            <div key={course.id}>
              <div className="vasari-mask">
                <p
                  ref={(el) => {
                    heroLinesRef.current[1] = el;
                  }}
                  className="vasari-mask-line font-display text-xs font-bold uppercase tracking-[0.16em] text-[#22409A]"
                >
                  Edu-kit course
                </p>
              </div>

              <div className="vasari-mask mt-3">
                <h1
                  ref={(el) => {
                    heroLinesRef.current[2] = el;
                  }}
                  className="vasari-mask-line font-service text-4xl font-semibold leading-[1.05] tracking-[-0.045em] text-[#0F172A] sm:text-5xl lg:text-6xl"
                >
                  {course.label}
                </h1>
              </div>

              <div className="vasari-mask mt-5 max-w-xl">
                <p
                  ref={(el) => {
                    heroLinesRef.current[3] = el;
                  }}
                  className="vasari-mask-line font-display text-base font-medium leading-7 text-[#334155] sm:text-lg"
                >
                  {course.desc}
                </p>
              </div>

              <div className="vasari-mask mt-4 max-w-xl">
                <p
                  ref={(el) => {
                    heroLinesRef.current[4] = el;
                  }}
                  className="vasari-mask-line text-sm leading-7 text-[#475569]"
                >
                  {details.overview}
                </p>
              </div>

              <div className="vasari-mask mt-5">
                <div
                  ref={(el) => {
                    heroLinesRef.current[5] = el;
                  }}
                  className="vasari-mask-line flex flex-wrap items-center gap-x-5 gap-y-2"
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
                <div className="vasari-mask mt-5 border-l-2 border-[#93C5FD] pl-4">
                  <div
                    ref={(el) => {
                      heroLinesRef.current[6] = el;
                    }}
                    className="vasari-mask-line"
                  >
                    <h2 className="font-display text-[11px] font-semibold uppercase tracking-[0.1em] text-[#1E3A8A]">
                      Helpful prerequisites
                    </h2>
                    <ul className="mt-2 space-y-1">
                      {details.prerequisites.map((prerequisite) => (
                        <li
                          key={prerequisite}
                          className="text-sm leading-6 text-[#475569]"
                        >
                          {prerequisite}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              <div className="vasari-mask mt-5">
                <div
                  ref={(el) => {
                    heroLinesRef.current[7] = el;
                  }}
                  className="vasari-mask-line flex flex-wrap gap-2"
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

              <div className="vasari-mask mt-6">
                <div
                  ref={(el) => {
                    heroLinesRef.current[8] = el;
                  }}
                  className="vasari-mask-line flex flex-wrap gap-3"
                >
                  <button
                    type="button"
                    aria-haspopup="dialog"
                    onClick={() => setInquiryOpen(true)}
                    className="group inline-flex items-center gap-2 rounded-xl bg-[#22409A] px-5 py-3 font-service text-sm font-bold text-white transition-colors hover:bg-[#2563EB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A] focus-visible:ring-offset-2"
                  >
                    Ask about this course
                    <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                  </button>
                  <button
                    type="button"
                    aria-haspopup="dialog"
                    onClick={() => setSyllabusOpen(true)}
                    className="group inline-flex items-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-5 py-3 font-service text-sm font-bold text-[#22409A] transition-colors hover:border-[#93C5FD] hover:bg-[#EFF6FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A]"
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

      {/* Auto-Transitioning (4s) 6-State Curriculum & Outcome Stage */}
      <EmberleafCourseStage
        key={`emberleaf-${course.id}`}
        course={course}
        details={details}
        onOpenSyllabus={() => setSyllabusOpen(true)}
      />

      <section className="px-4 py-12 sm:px-6 sm:py-16 lg:px-10 lg:py-20">
        <div className="mx-auto max-w-[1340px]">
          <section ref={benefitsSectionRef} aria-labelledby="course-benefits-heading">
            <div className="mb-7">
              <div className="vasari-mask">
                <p
                  data-vasari-slide
                  data-vasari-delay="20"
                  className="vasari-mask-line font-service text-xs font-bold uppercase tracking-[0.16em] text-[#22409A]"
                >
                  What you’ll take away
                </p>
              </div>
              <div className="vasari-mask mt-2">
                <h2
                  id="course-benefits-heading"
                  data-vasari-slide
                  data-vasari-delay="90"
                  className="vasari-mask-line font-service text-3xl font-semibold tracking-[-0.04em] text-[#0F172A] sm:text-4xl"
                >
                  Benefits of the course
                </h2>
              </div>
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {details.benefits.map((benefit, index) => (
                <EditorialInfoCard
                  key={benefit.title}
                  id={`benefit-${index}`}
                  title={benefit.title}
                  description={benefit.description}
                  index={index}
                  registerCard={registerCard}
                  onHoverCard={handleHoverCard}
                  onLeaveCard={handleLeaveCard}
                />
              ))}
            </div>
          </section>

          <section
            ref={syllabusSectionRef}
            aria-labelledby="course-syllabus-heading"
            className="mt-14 sm:mt-16"
          >
            <div className="mb-7">
              <div className="vasari-mask">
                <p
                  data-vasari-slide
                  data-vasari-delay="20"
                  className="vasari-mask-line font-service text-xs font-bold uppercase tracking-[0.16em] text-[#22409A]"
                >
                  What we’ll cover
                </p>
              </div>
              <div className="vasari-mask mt-2">
                <h2
                  id="course-syllabus-heading"
                  data-vasari-slide
                  data-vasari-delay="90"
                  className="vasari-mask-line font-service text-3xl font-semibold tracking-[-0.04em] text-[#0F172A] sm:text-4xl"
                >
                  Week-by-week syllabus
                </h2>
              </div>
              <div className="vasari-mask mt-3 max-w-2xl">
                <p
                  data-vasari-slide
                  data-vasari-delay="150"
                  className="vasari-mask-line text-sm leading-6 text-[#64748B]"
                >
                  Explore an illustrative {weekCount}-week plan based on the
                  published course topics, with five study days in each week.
                  Open the syllabus panel to see the day-by-day outline.
                </p>
              </div>
            </div>
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={() => setSyllabusOpen(true)}
              className="group inline-flex items-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-5 py-3 font-service text-sm font-bold text-[#22409A] transition-colors hover:border-[#93C5FD] hover:bg-[#EFF6FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A]"
            >
              View course syllabus
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
            </button>
          </section>

          <section
            ref={careersSectionRef}
            aria-labelledby="course-careers-heading"
            className="mt-14 sm:mt-16"
          >
            <div className="mb-7">
              <div className="vasari-mask">
                <p
                  data-vasari-slide
                  data-vasari-delay="20"
                  className="vasari-mask-line font-service text-xs font-bold uppercase tracking-[0.16em] text-[#22409A]"
                >
                  Where your skills can lead
                </p>
              </div>
              <div className="vasari-mask mt-2">
                <h2
                  id="course-careers-heading"
                  data-vasari-slide
                  data-vasari-delay="90"
                  className="vasari-mask-line font-service text-3xl font-semibold tracking-[-0.04em] text-[#0F172A] sm:text-4xl"
                >
                  Career options
                </h2>
              </div>
              <div className="vasari-mask mt-3 max-w-3xl">
                <p
                  data-vasari-slide
                  data-vasari-delay="150"
                  className="vasari-mask-line text-sm leading-7 text-[#64748B]"
                >
                  {details.careerIntro}
                </p>
              </div>
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {details.careerOptions.map((career, index) => (
                <EditorialInfoCard
                  key={career.title}
                  id={`career-${index}`}
                  title={career.title}
                  description={career.description}
                  index={index}
                  registerCard={registerCard}
                  onHoverCard={handleHoverCard}
                  onLeaveCard={handleLeaveCard}
                />
              ))}
            </div>
          </section>

          <section className="mt-14 flex flex-col gap-5 border-t border-[#E2E8F0] pt-8 sm:mt-16 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-service text-2xl font-semibold tracking-[-0.03em] text-[#0F172A]">
                Ready to learn {course.label}?
              </h2>
              <p className="mt-2 text-sm leading-6 text-[#64748B]">
                Get in touch with Edu-kit to ask about the course and upcoming
                training.
              </p>
            </div>
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={() => setInquiryOpen(true)}
              className="group inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#22409A] px-5 py-3 font-service text-sm font-bold text-white transition-colors hover:bg-[#2563EB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A] focus-visible:ring-offset-2"
            >
              Ask about this course
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
            </button>
          </section>
        </div>
      </section>

      <CourseDialogLayer
        course={course}
        syllabus={details.syllabus}
        syllabusOpen={syllabusOpen}
        inquiryOpen={inquiryOpen}
        onCloseSyllabus={closeSyllabus}
        onCloseInquiry={closeInquiry}
      />
    </div>
  );
}
