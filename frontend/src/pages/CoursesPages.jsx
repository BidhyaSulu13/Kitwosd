import { useCallback, useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import Catalog from '../components/courses/Grid';
import DetailBody from '../components/courses/Curriculum';
import DetailHero from '../components/courses/Overview';
import { CourseDialogLayer } from '../components/courses/Modals';
import Hero from '../components/courses/Hero';
import Showcase from '../components/courses/Stage';
import { PaperGrainOverlay } from '../components/services/Effects';
import { useContentSnapshot } from '../admin/contentStore';
import { COURSE_DETAILS } from '../data/courseDetails';
import { COURSES } from '../data/kitwosd';

/**
 * Edu-kit Courses catalog page composing the editorial hero and interactive 3-col course grid.
 */
export function CoursesPage() {
  return (
    <main className="relative bg-white pt-[var(--header-h)] text-[#0F172A]">
      <PaperGrainOverlay />
      <Hero />
      <Catalog />
    </main>
  );
}

/**
 * Course detail page composing the editorial hero, 6-state showcase stage, curriculum body, and dialogs.
 */
export function CourseDetailPage() {
  const { courseId } = useParams();
  const content = useContentSnapshot();
  const liveCourses = Array.isArray(content.courses) && content.courses.length ? content.courses : COURSES;
  const course = liveCourses.find((item) => item.id === courseId);
  const rawDetails = content.courseDetails;
  const fromLive = Array.isArray(rawDetails)
    ? rawDetails.find((d) => d?.id === (course?.id || courseId))
    : rawDetails && Object.hasOwn(rawDetails, course?.id || courseId)
      ? rawDetails[course?.id || courseId]
      : undefined;
  const details =
    fromLive ||
    (Object.hasOwn(COURSE_DETAILS, courseId) ? COURSE_DETAILS[courseId] : undefined);

  if (!course || !details) {
    return <Navigate to="/courses" replace />;
  }

  return <CourseDetailView key={course.id} course={course} details={details} />;
}

function CourseDetailView({ course, details }) {
  const [syllabusOpen, setSyllabusOpen] = useState(false);
  const [inquiryOpen, setInquiryOpen] = useState(false);

  const openSyllabus = useCallback(() => setSyllabusOpen(true), []);
  const closeSyllabus = useCallback(() => setSyllabusOpen(false), []);
  const openInquiry = useCallback(() => setInquiryOpen(true), []);
  const closeInquiry = useCallback(() => setInquiryOpen(false), []);

  return (
    <main className="relative bg-white pt-[var(--header-h)] text-[#0F172A]">
      <PaperGrainOverlay />
      <DetailHero
        course={course}
        details={details}
        onOpenInquiry={openInquiry}
        onOpenSyllabus={openSyllabus}
      />
      <Showcase
        key={`course-stage-${course.id}`}
        course={course}
        details={details}
        onOpenSyllabus={openSyllabus}
      />
      <DetailBody
        course={course}
        details={details}
        onOpenInquiry={openInquiry}
        onOpenSyllabus={openSyllabus}
      />
      <CourseDialogLayer
        course={course}
        syllabus={details.syllabus}
        syllabusOpen={syllabusOpen}
        inquiryOpen={inquiryOpen}
        onCloseSyllabus={closeSyllabus}
        onCloseInquiry={closeInquiry}
      />
    </main>
  );
}
