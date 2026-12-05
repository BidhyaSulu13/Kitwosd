import { useCallback, useEffect, useState } from 'react';
import { BrowserRouter, useLocation, useNavigate } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import Header from './components/Header';
import Footer from './components/Footer';
import SearchModal from './components/SearchModal';
import HomePages from './pages/HomePages';
import { useActiveSection } from './utils/hooks';

const PATH_TO_SECTION = {
  '/': 'home',
  '/home': 'home',
  '/services': 'services',
  '/courses': 'courses',
  '/blog': 'blog',
  '/contact': 'contact',
  '/about': 'about',
};

const SCROLL_SPY_SECTIONS = ['home', 'services', 'about', 'courses', 'blog', 'contact'];

function AppShell() {
  const [searchOpen, setSearchOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const routeSection = PATH_TO_SECTION[location.pathname] || 'home';
  const activeSection = useActiveSection(SCROLL_SPY_SECTIONS, routeSection);

  const handleSelectSection = useCallback(
    (sectionId) => {
      const targetPath = !sectionId || sectionId === 'home' ? '/' : `/${sectionId}`;
      if (location.pathname !== targetPath && PATH_TO_SECTION[targetPath]) {
        navigate(targetPath);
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
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <Header
        activeSection={activeSection}
        onSelectSection={handleSelectSection}
        onOpenSearch={() => setSearchOpen(true)}
      />
      <HomePages onSelectSection={handleSelectSection} />
      <Footer onSelectSection={handleSelectSection} />
      <SearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onSelectSection={handleSelectSection}
      />
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <AppShell />
      </BrowserRouter>
    </MotionConfig>
  );
}
