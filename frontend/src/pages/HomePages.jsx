import { Navigate, Route, Routes } from 'react-router-dom';
import Hero from '../components/home/Hero';
import Services from '../components/home/Services';
import Clients from '../components/home/Clients';
import Team from '../components/home/Team';
import Courses from '../components/home/Courses';
import Articles from '../components/home/Articles';
import ServicesPage from './ServicesPage';
import ServiceDetailPage from './ServiceDetailPage';
import CoursesPage from './CoursesPage';
import CourseDetailPage from './CourseDetailPage';

/**
 * Full Kitwosd home landing page ordered in a bright daylight Royal Cobalt cadence.
 */
function HomePage({ onSelectSection }) {
  return (
    <main className="bg-[#F8FAFC] pt-[var(--header-h)]">
      <Hero onSelectSection={onSelectSection} />
      <Services onSelectSection={onSelectSection} />
      <Clients />
      <Team />
      <Courses onSelectSection={onSelectSection} />
      <Articles onSelectSection={onSelectSection} />
    </main>
  );
}

/**
 * Route switch rendering the Home landing page plus Services & Courses pages.
 */
export default function HomePages({ onSelectSection }) {
  return (
    <Routes>
      <Route path="/" element={<HomePage onSelectSection={onSelectSection} />} />
      <Route path="/home" element={<Navigate to="/" replace />} />
      <Route path="/services" element={<ServicesPage />} />
      <Route path="/services/:serviceId" element={<ServiceDetailPage />} />
      <Route path="/courses" element={<CoursesPage />} />
      <Route path="/courses/:courseId" element={<CourseDetailPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
