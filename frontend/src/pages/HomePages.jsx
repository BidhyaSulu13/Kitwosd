import { Navigate, Route, Routes } from 'react-router-dom';
import Hero from '../components/home/Hero';
import Services from '../components/home/Services';
import Projects from '../components/home/Projects';
import Team from '../components/home/Team';
import Courses from '../components/home/Courses';
import Articles from '../components/home/Articles';
import Contact from '../components/home/Contact';

/**
 * Full Kitwosd home landing page ordered in a bright daylight Royal Cobalt cadence.
 */
function HomePage({ onSelectSection }) {
  return (
    <main className="bg-[#F8FAFC] pt-[var(--header-h)]">
      <Hero onSelectSection={onSelectSection} />
      <Services onSelectSection={onSelectSection} />
      <Projects />
      <Team />
      <Courses onSelectSection={onSelectSection} />
      <Articles onSelectSection={onSelectSection} />
      <Contact />
    </main>
  );
}

/**
 * Route switch rendering the Home landing page.
 */
export default function HomePages({ onSelectSection }) {
  return (
    <Routes>
      <Route path="/" element={<HomePage onSelectSection={onSelectSection} />} />
      <Route path="/home" element={<Navigate to="/" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
