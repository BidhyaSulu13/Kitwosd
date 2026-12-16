import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { BrowserRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import Header from './components/Header';
import Footer from './components/Footer';
import { ServiceTransitionProvider as PageTransitionProvider } from './components/services/Transition';
import { ServiceTransitionProvider as VasariTransitionProvider } from './components/services/ServiceVasariTransition';
import HomePages from './pages/HomePages';
import { useScrolled } from './utils/hooks';
import { loadPublicContent, useContentSnapshot } from './admin/contentStore';
import { AdminDashboard, AdminLoginPage } from './pages/AdminPages';

const SearchModal = lazy(() => import('./components/SearchModal'));
const ServicesPage = lazy(() =>
  import('./pages/ServicesPages').then((module) => ({ default: module.ServicesPage }))
);
const ServiceDetailPage = lazy(() =>
  import('./pages/ServicesPages').then((module) => ({ default: module.ServiceDetailPage }))
);
const CoursesPage = lazy(() =>
  import('./pages/CoursesPages').then((module) => ({ default: module.CoursesPage }))
);
const CourseDetailPage = lazy(() =>
  import('./pages/CoursesPages').then((module) => ({ default: module.CourseDetailPage }))
);
const BlogPage = lazy(() =>
  import('./pages/BlogPages').then((module) => ({ default: module.BlogPage }))
);
const BlogArticlePage = lazy(() =>
  import('./pages/BlogPages').then((module) => ({ default: module.BlogArticlePage }))
);
const AboutPage = lazy(() => import('./pages/AboutPage'));
const EventsPage = lazy(() => import('./pages/EventsPage'));
const AdmissionPage = lazy(() => import('./pages/AdmissionPage'));
const ReelPage = lazy(() => import('./pages/ReelPage'));
const ContactPage = lazy(() =>
  import('./pages/ContactPages').then((module) => ({ default: module.ContactPage }))
);

function ScrollToTopButton({ isEventsPage = false }) {
  const visible = useScrolled({ collapseAt: 350, expandAt: 280 });

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label="Scroll to top"
      className={`fixed right-4 z-40 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-[#22409A] text-white shadow-[0_14px_30px_-8px_rgba(34,64,154,0.48)] ring-2 ring-white/80 transition-all duration-300 hover:bg-[#2563EB] hover:shadow-[0_18px_36px_-8px_rgba(37,99,235,0.55)] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A] focus-visible:ring-offset-2 lg:right-6 ${
        isEventsPage ? 'bottom-36 lg:bottom-24' : 'bottom-20 lg:bottom-6'
      } ${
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

function AppShell() {
  useContentSnapshot();
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchMounted, setSearchMounted] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const pendingSectionRef = useRef(null);

  const isServicePage =
    location.pathname === '/services' || location.pathname.startsWith('/services/');
  const isCoursePage =
    location.pathname === '/courses' || location.pathname.startsWith('/courses/');
  const isBlogPage = location.pathname === '/blog' || location.pathname.startsWith('/blog/');
  const isEventsPage =
    location.pathname === '/events' || location.pathname.startsWith('/events/');
  const isReelPage = location.pathname === '/reel' || location.pathname.startsWith('/reel/');
  const isAboutPage =
    location.pathname === '/about' ||
    location.pathname.startsWith('/about/') ||
    location.pathname === '/aboutus' ||
    location.pathname.startsWith('/aboutus/');
  const isAdmissionPage =
    location.pathname === '/admission' || location.pathname.startsWith('/admission/');
  const isContactPage =
    location.pathname === '/contact' || location.pathname.startsWith('/contact/');
  const isAdminPage = location.pathname === '/admin' || location.pathname.startsWith('/admin/');
  const activeSection = isServicePage
    ? 'services'
    : isCoursePage
      ? 'courses'
      : isBlogPage
        ? 'blog'
        : isEventsPage
          ? 'events'
          : isReelPage
            ? 'reel'
            : isAboutPage
              ? 'about'
              : isAdmissionPage
                ? 'admission'
                : isContactPage
                  ? 'contact'
                  : 'home';

  const openSearch = useCallback(() => {
    setSearchMounted(true);
    setSearchOpen(true);
  }, []);

  const closeSearch = useCallback(() => {
    setSearchOpen(false);
  }, []);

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

      if (sectionId === 'blog') {
        navigate('/blog');
        return;
      }

      if (sectionId === 'events') {
        navigate('/events');
        return;
      }

      if (sectionId === 'reel') {
        navigate('/reel');
        return;
      }

      if (sectionId === 'about') {
        navigate('/about');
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
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }
    },
    [location.pathname, navigate]
  );

  useEffect(() => {
    loadPublicContent();
  }, []);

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
    const onKeyDown = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchMounted(true);
        setSearchOpen((previous) => !previous);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  if (isAdminPage) {
    return (
      <Suspense fallback={<div className="min-h-screen bg-[#F4F6FA]" />}>
        <Routes>
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route path="/admin/*" element={<AdminDashboard />} />
        </Routes>
      </Suspense>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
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
          <Route path="/blog" element={<BlogPage />} />
          <Route path="/blog/:articleId" element={<BlogArticlePage />} />
          <Route path="/events" element={<EventsPage />} />
          <Route path="/reel" element={<ReelPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/aboutus" element={<AboutPage />} />
          <Route path="/admission" element={<AdmissionPage />} />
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
      <ScrollToTopButton isEventsPage={location.pathname === '/events'} />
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

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <PageTransitionProvider>
          <VasariTransitionProvider>
            <AppShell />
          </VasariTransitionProvider>
        </PageTransitionProvider>
      </BrowserRouter>
    </MotionConfig>
  );
}
