import { useCallback, useRef } from 'react';
import { COURSES } from '../../data/kitwosd';
import { useCardTilt, useMaskReveal, useServiceTransition } from '../../utils/pageTransitions';
import { OpenCursorRing } from '../services/CursorRing';
import { CourseCard } from './Cards';

/** Courses 3-col catalog grid with floating OPEN ring cursor. */
export default function CoursesCatalog() {
  const { openCourseWithTransition } = useServiceTransition();

  const coursesSectionRef = useRef(null);
  const cursorRef = useRef(null);

  useMaskReveal(coursesSectionRef);

  const { registerCard, handleHoverCard, handleLeaveCard, resetCursor } = useCardTilt({
    cursorRef,
  });

  const handleOpenCourseCard = useCallback(
    (course, cardEl) => {
      resetCursor();
      openCourseWithTransition?.(course, cardEl);
    },
    [openCourseWithTransition, resetCursor]
  );

  return (
    <>
      <OpenCursorRing cursorRef={cursorRef} />

      <section
        ref={coursesSectionRef}
        aria-label="Available courses"
        className="kw-reveal-pending px-4 py-10 sm:px-6 sm:py-14 lg:px-10 lg:py-18"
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
    </>
  );
}
