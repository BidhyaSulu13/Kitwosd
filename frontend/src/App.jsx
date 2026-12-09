import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { BrowserRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { MotionConfig } from 'motion/react';

import Header from './components/Header';
import Footer from './components/Footer';
import { ServiceTransitionProvider } from './components/services/Transition';
import HomePages from './pages/HomePages';
import ServicesPage from './pages/ServicesPage';
import ServiceDetailPage from './pages/ServiceDetailPage';
import CoursesPage from './pages/CoursesPage';
import CourseDetailPage from './pages/CourseDetailPage';

import { useScrolled } from './utils/hooks';

const SearchModal = lazy(() => import('./components/SearchModal'));
const ServicesPage = lazy(() =>
  import('./pages/ServicesPages').then((m) => ({ default: m.ServicesPage }))
);
const ServiceDetailPage = lazy(() =>
  import('./pages/ServicesPages').then((m) => ({ default: m.ServiceDetailPage }))
);
const CoursesPage = lazy(() =>
  import('./pages/CoursesPages').then((m) => ({ default: m.CoursesPage }))
);
const CourseDetailPage = lazy(() =>
  import('./pages/CoursesPages').then((m) => ({ default: m.CourseDetailPage }))
);
const ContactPage = lazy(() =>
  import('./pages/ContactPages').then((m) => ({ default: m.ContactPage }))
);

// Scroll to Top Button
function ScrollToTopButton() {
  const visible = useScrolled({
    collapseAt: 350,
    expandAt: 280,
  });

  return (
    <button
      type="button"
      onClick={() =>
        window.scrollTo({
          top: 0,
          behavior: 'smooth',
        })
      }
      aria-label="Scroll to top"
      className={`fixed bottom-6 right-6 z-40 flex h-11 w-11 items-center justify-center rounded-full bg-[#22409A] text-white shadow-[0_14px_30px_-8px_rgba(34,64,154,0.48)] ring-2 ring-white/80 transition-all duration-300 hover:bg-[#2563EB] active:scale-95 ${
        visible
          ? 'pointer-events-auto translate-y-0 opacity-100'
          : 'pointer-events-none translate-y-4 opacity-0'
      }`}
    >
      <svg
        viewBox="0 0 24 24"
        className="h-5 w-5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M12 19V5M5 12l7-7 7 7" />
      </svg>
    </button>
  );
}

// Main Application Layout
function AppShell() {
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchMounted, setSearchMounted] = useState(false);

  const location = useLocation();
  const navigate = useNavigate();
  const pendingSectionRef = useRef(null);

  const isServicePage =
    location.pathname === '/services' || location.pathname.startsWith('/services/');
  const isCoursePage =
    location.pathname === '/courses' || location.pathname.startsWith('/courses/');
  const isContactPage =
    location.pathname === '/contact' || location.pathname.startsWith('/contact/');
  const activeSection = isServicePage
    ? 'services'
    : isCoursePage
      ? 'courses'
      : isContactPage
        ? 'contact'
        : 'home';

  // Open Search
  const openSearch = useCallback(() => {
    setSearchMounted(true);
    setSearchOpen(true);
  }, []);

  // Close Search
  const closeSearch = useCallback(() => {
    setSearchOpen(false);
  }, []);

  // Navigation handler
  const handleSelectSection = useCallback(
    (sectionId) => {
      if (sectionId === 'services') {
        navigate('/services');
        return;
      }

      if (sectionId === 'courses') {
        navigate('/courses');
        return;
      }

      if (sectionId === 'contact') {
        navigate('/contact');
        return;
      }

      if (location.pathname !== '/') {
        pendingSectionRef.current = sectionId || 'home';
        navigate('/');
        return;
      }

      if (!sectionId || sectionId === 'home') {
        window.scrollTo({
          top: 0,
          behavior: 'smooth',
        });
      } else {
        document
          .getElementById(sectionId)
          ?.scrollIntoView({ behavior: 'smooth' });
      }
    },
    [location.pathname, navigate]
  );

  // Keyboard shortcut: Ctrl + K
  useEffect(() => {
    const pending = pendingSectionRef.current;
    if (location.pathname === '/' && pending) {
      pendingSectionRef.current = null;
      requestAnimationFrame(() => {
        if (pending === 'home') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
          document.getElementById(pending)?.scrollIntoView({ behavior: 'smooth' });
        }
      });
      return;
    }

    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [location.pathname]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (
        (e.metaKey || e.ctrlKey) &&
        e.key.toLowerCase() === 'k'
      ) {
        e.preventDefault();

        setSearchMounted(true);
        setSearchOpen((prev) => !prev);
      }
    };

    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  // Scroll to top whenever route changes
  useEffect(() => {
    window.scrollTo({
      top: 0,
      behavior: 'instant',
    });
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-[#F8FAFC]">

      {/* Global Header and Navbar */}
      <Header
        activeSection={activeSection}
        onSelectSection={handleSelectSection}
        onOpenSearch={openSearch}
      />
      <Suspense fallback={<div className="min-h-screen bg-[#F8FAFC]" />}>
        <Routes>
          <Route path="/" element={<HomePages onSelectSection={handleSelectSection} />} />
          <Route path="/home" element={<HomePages onSelectSection={handleSelectSection} />} />
          <Route path="/services" element={<ServicesPage />} />
          <Route path="/services/:serviceId" element={<ServiceDetailPage />} />
          <Route path="/courses" element={<CoursesPage />} />
          <Route path="/courses/:courseId" element={<CourseDetailPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route
            path="*"
            element={
              <main className="flex min-h-[70vh] flex-col items-center justify-center px-6 pt-[var(--header-h)] text-center">
                <h1 className="text-7xl font-bold text-[#22409A]">404</h1>
                <h2 className="mt-4 text-2xl font-bold text-[#0F172A]">Page Not Found</h2>
                <p className="mt-2 text-[#64748B]">
                  Sorry, the page you are looking for does not exist.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/')}
                  className="mt-6 rounded-lg bg-[#22409A] px-6 py-3 font-semibold text-white transition hover:bg-[#2563EB]"
                >
                  Back to Home
                </button>
              </main>
            }
          />
        </Routes>
      </Suspense>
      <Footer onSelectSection={handleSelectSection} />

      {/* Scroll to Top */}
      <ScrollToTopButton />

      {/* Search Modal */}
      {searchMounted && (
        <Suspense fallback={null}>
          <SearchModal
            open={searchOpen}
            onClose={closeSearch}
            onSelectSection={handleSelectSection}
          />
        </Suspense>
      )}

    </div>
  );
}

// Root Application
export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <ServiceTransitionProvider>
          <AppShell />
        </ServiceTransitionProvider>
      </BrowserRouter>
    </MotionConfig>
  );
}
