import { useEffect } from 'react';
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
export function HomePage({ focusSection = 'home', onSelectSection }) {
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
      <Projects onSelectSection={onSelectSection} />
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
      <Route
        path="/services"
        element={<HomePage focusSection="services" onSelectSection={onSelectSection} />}
      />
      <Route
        path="/courses"
        element={<HomePage focusSection="courses" onSelectSection={onSelectSection} />}
      />
      <Route
        path="/blog"
        element={<HomePage focusSection="blog" onSelectSection={onSelectSection} />}
      />
      <Route
        path="/contact"
        element={<HomePage focusSection="contact" onSelectSection={onSelectSection} />}
      />
      <Route
        path="/about"
        element={<HomePage focusSection="about" onSelectSection={onSelectSection} />}
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
