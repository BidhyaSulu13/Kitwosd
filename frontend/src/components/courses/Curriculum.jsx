import { useRef } from 'react';
import { useCardTilt, useMaskReveal } from '../../utils/pageTransitions';
import { ArrowRight } from '../Primitives';
import { CourseHighlightCard } from './Cards';

/** Course benefits, week-by-week syllabus summary, career options, and inquiry CTA. */
export default function CourseDetailBody({
  course,
  details,
  onOpenInquiry,
  onOpenSyllabus,
}) {
  const courseId = course.id;
  const benefitsSectionRef = useRef(null);
  const syllabusSectionRef = useRef(null);
  const careersSectionRef = useRef(null);

  const { registerCard, handleHoverCard, handleLeaveCard } = useCardTilt({
    tiltXRange: 8,
    tiltYRange: 12,
    liftPx: 5,
  });

  useMaskReveal(benefitsSectionRef, { triggerKey: courseId });
  useMaskReveal(syllabusSectionRef, { triggerKey: courseId });
  useMaskReveal(careersSectionRef, { triggerKey: courseId });

  const weekCount = Number.parseInt(course.duration, 10) * 4;

  return (
    <section className="px-4 py-12 sm:px-6 sm:py-16 lg:px-10 lg:py-20">
      <div className="mx-auto max-w-[1340px]">
        <section ref={benefitsSectionRef} aria-labelledby="course-benefits-heading">
          <div className="mb-7">
            <div className="overflow-hidden">
              <p
                data-kw-slide
                data-kw-delay="20"
                className="font-service block text-xs font-bold uppercase tracking-[0.16em] text-[#22409A] will-change-transform"
              >
                What youÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ll take away
              </p>
            </div>
            <div className="mt-2 overflow-hidden">
              <h2
                id="course-benefits-heading"
                data-kw-slide
                data-kw-delay="90"
                className="font-service block text-3xl font-semibold tracking-[-0.04em] text-[#0F172A] will-change-transform sm:text-4xl"
              >
                Benefits of the course
              </h2>
            </div>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {details.benefits.map((benefit, index) => (
              <CourseHighlightCard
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
            <div className="overflow-hidden">
              <p
                data-kw-slide
                data-kw-delay="20"
                className="font-service block text-xs font-bold uppercase tracking-[0.16em] text-[#22409A] will-change-transform"
              >
                What weÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ll cover
              </p>
            </div>
            <div className="mt-2 overflow-hidden">
              <h2
                id="course-syllabus-heading"
                data-kw-slide
                data-kw-delay="90"
                className="font-service block text-3xl font-semibold tracking-[-0.04em] text-[#0F172A] will-change-transform sm:text-4xl"
              >
                Week-by-week syllabus
              </h2>
            </div>
            <div className="mt-3 max-w-2xl overflow-hidden">
              <p
                data-kw-slide
                data-kw-delay="150"
                className="block text-sm leading-6 text-[#64748B] will-change-transform"
              >
                Explore an illustrative {weekCount}-week plan based on the published course
                topics, with five study days in each week. Open the syllabus panel to see the
                day-by-day outline.
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={onOpenSyllabus}
            className="font-service group inline-flex items-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-5 py-3 text-sm font-bold text-[#22409A] transition-colors hover:border-[#93C5FD] hover:bg-[#EFF6FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A]"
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
            <div className="overflow-hidden">
              <p
                data-kw-slide
                data-kw-delay="20"
                className="font-service block text-xs font-bold uppercase tracking-[0.16em] text-[#22409A] will-change-transform"
              >
                Where your skills can lead
              </p>
            </div>
            <div className="mt-2 overflow-hidden">
              <h2
                id="course-careers-heading"
                data-kw-slide
                data-kw-delay="90"
                className="font-service block text-3xl font-semibold tracking-[-0.04em] text-[#0F172A] will-change-transform sm:text-4xl"
              >
                Career options
              </h2>
            </div>
            <div className="mt-3 max-w-3xl overflow-hidden">
              <p
                data-kw-slide
                data-kw-delay="150"
                className="block text-sm leading-7 text-[#64748B] will-change-transform"
              >
                {details.careerIntro}
              </p>
            </div>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {details.careerOptions.map((career, index) => (
              <CourseHighlightCard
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
              Get in touch with Edu-kit to ask about the course and upcoming training.
            </p>
          </div>
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={onOpenInquiry}
            className="font-service group inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#22409A] px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-[#2563EB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A] focus-visible:ring-offset-2"
          >
            Ask about this course
            <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
          </button>
        </section>
      </div>
    </section>
  );
}
