import { useEffect } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import Hero from '../components/home/Hero';
import Services from '../components/home/Services';
import Projects from '../components/home/Projects';
import Team from '../components/home/Team';
import Courses from '../components/home/Courses';
import Articles from '../components/home/Articles';
import Contact from '../components/home/Contact';
import { SECTION_ROUTES } from '../data/kitwosd';

/**
 * Full Kitwosd home landing page ordered in a bright daylight Royal Cobalt cadence.
 */
function HomePage({ focusSection = 'home', onSelectSection }) {
  useEffect(() => {
    if (!focusSection || focusSection === 'home') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const rafId = requestAnimationFrame(() => {
      document.getElementById(focusSection)?.scrollIntoView({ behavior: 'smooth' });
    });
    return () => cancelAnimationFrame(rafId);
  }, [focusSection]);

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
 * Route switch synchronizing top-level URLs cleanly to Home sections.
 */
export default function HomePages({ onSelectSection }) {
  return (
    <Routes>
      <Route path="/" element={<HomePage focusSection="home" onSelectSection={onSelectSection} />} />
      <Route path="/home" element={<Navigate to="/" replace />} />
      {SECTION_ROUTES.map((section) => (
        <Route
          key={section}
          path={`/${section}`}
          element={<HomePage focusSection={section} onSelectSection={onSelectSection} />}
        />
      ))}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
