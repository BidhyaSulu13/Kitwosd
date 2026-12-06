import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { BrowserRouter, useLocation, useNavigate } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import Header from './components/Header';
import Footer from './components/Footer';
import HomePages from './pages/HomePages';
import { SECTION_ROUTES } from './data/kitwosd';

const SearchModal = lazy(() => import('./components/SearchModal'));

const PATH_TO_SECTION = Object.fromEntries([
  ['/', 'home'],
  ['/home', 'home'],
  ...SECTION_ROUTES.map((id) => [`/${id}`, id]),
]);

function AppShell() {
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchMounted, setSearchMounted] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const activeSection = PATH_TO_SECTION[location.pathname] || 'home';

  const openSearch = useCallback(() => {
    setSearchMounted(true);
    setSearchOpen(true);
  }, []);

  const closeSearch = useCallback(() => {
    setSearchOpen(false);
  }, []);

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
        setSearchMounted(true);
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
        onOpenSearch={openSearch}
      />
      <HomePages onSelectSection={handleSelectSection} />
      <Footer onSelectSection={handleSelectSection} />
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
        <AppShell />
      </BrowserRouter>
    </MotionConfig>
  );
}
