
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useMotionValue, useSpring } from 'motion/react';
import { useLocation, useNavigate } from 'react-router-dom';
import { NAV_ITEMS, SITE_INFO } from '../data/kitwosd';
import { EASE_OUT, SPRING_SNAPPY } from '../utils/embers';
import { usePointerSpotlight } from '../utils/hooks';
import { useServiceTransition } from '../utils/vasariTransition';

const PANEL_SPRING = {
  type: 'spring',
  stiffness: 360,
  damping: 32,
  mass: 0.78,
};

const MAGNETIC_SPRING = {
  stiffness: 350,
  damping: 24,
  mass: 0.4,
};

function MagneticNavTrigger({
  item,
  isActive,
  isOpen,
  isHovered,
  onFocus,
  onClick,
  onKeyDown,
  linkRef,
}) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, MAGNETIC_SPRING);
  const sy = useSpring(y, MAGNETIC_SPRING);

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();

    const dx =
      (e.clientX - (rect.left + rect.width / 2)) /
      (rect.width / 2);

    const dy =
      (e.clientY - (rect.top + rect.height / 2)) /
      (rect.height / 2);

    x.set(dx * 2.5);
    y.set(dy * 1.5);
  };

  const resetMagnetic = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.a
      ref={linkRef}
      href={item.href || '#'}
      style={{ x: sx, y: sy }}
      whileTap={{ scale: 0.96 }}
      onMouseMove={handleMouseMove}
      onMouseLeave={resetMagnetic}
      onFocus={onFocus}
      onClick={onClick}
      onKeyDown={onKeyDown}
      aria-current={isActive ? 'page' : undefined}
      aria-expanded={item.panel ? isOpen : undefined}
      aria-haspopup={item.panel ? 'true' : undefined}
      className={`kw-nav-link relative z-10 inline-flex h-9 items-center justify-center rounded-lg px-3.5 font-display text-[14.5px] font-bold tracking-[-0.01em] whitespace-nowrap transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A] ${isOpen || isHovered
        ? 'text-[#22409A]'
        : isActive
          ? 'text-[#0F172A]'
          : 'text-[#64748B]'
        }`}
    >
      <span className="kw-nav-label" data-label={item.label}>
        <span className="kw-nav-label-inner">{item.label}</span>
      </span>
    </motion.a>
  );
}

function SearchTrigger({ onClick, className = '' }) {
  return (
    <motion.button
      type="button"
      whileHover={{ scale: 1.04 }}
      whileTap={{ scale: 0.94 }}
      onClick={onClick}
      title="Search (Ctrl+K)"
      aria-label="Search"
      className={`group grid h-9 w-9 place-items-center rounded-[9px] border border-[#E2E8F0] bg-white/85 text-[#0F172A] transition-colors duration-200 hover:border-[#22409A] hover:text-[#22409A] lg:border-transparent lg:bg-transparent lg:hover:border-transparent lg:hover:bg-[#22409A]/[0.07] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A] ${className}`}
    >
      <svg
        viewBox="0 0 18 18"
        className="h-[17px] w-[17px] transition-transform duration-200 group-hover:scale-105"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="8" cy="8" r="5.2" />
        <path d="m12 12 3.5 3.5" />
      </svg>
    </motion.button>
  );
}

export default function Navbar({
  navItems = NAV_ITEMS,
  siteInfo = SITE_INFO,
  activeSection = 'home',
  onSelectSection,
  onOpenSearch,
  scrolled = false,
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const { openServiceWithTransition, openCourseWithTransition } =
    useServiceTransition();

  const [hoveredId, setHoveredId] = useState(null);
  const [openMenuId, setOpenMenuId] = useState(null);
  const [panelDirection, setPanelDirection] = useState(1);
  const [activeSubId, setActiveSubId] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);


  useEffect(() => {
    const resetFrame = window.requestAnimationFrame(() => {
      setMobileOpen(false);

      setOpenMenuId(null);
    });

    return () => window.cancelAnimationFrame(resetFrame);
  }, [location.pathname]);

  const [shellRef, handleShellPointerMove, clearShellSpotlight] =
    usePointerSpotlight('--mx', '--my', '--spot');

  const navRef = useRef(null);
  const triggerRefs = useRef(new Map());
  const progressBarRef = useRef(null);
  const closeTimerRef = useRef(null);
  const openMenuIdRef = useRef(null);
  const prevPanelIndexRef = useRef(-1);

  const activeId = activeSection || 'home';
  const targetId = hoveredId || activeId;

  // Filter out Events (and any legacy Reel item) and append Events at the end
  const configuredEventsItem = navItems.find(
    (item) => item.id === 'events'
  );

  const navItemsWithoutEvents = navItems.filter(
    (item) => item.id !== 'events' && item.id !== 'reel'
  );

  const displayNavItems = [
    ...navItemsWithoutEvents,
    configuredEventsItem || {
      id: 'events',
      label: 'Events',
      href: '/events',
    },
  ];

  const openPanelItem = displayNavItems.find(
    (item) => item.id === openMenuId && item.panel
  );

  useEffect(() => {
    openMenuIdRef.current = openMenuId;
  }, [openMenuId]);

  const previewItem =
    openPanelItem?.panel.items.find(
      (sub) => sub.id === activeSubId
    ) ||
    openPanelItem?.panel.items[0] ||
    null;

  const selectSection = (id, event) => {
    if (onSelectSection) {
      event?.preventDefault();
      onSelectSection(id);
    }
  };

  // --------------------------------------------------
  // ROUTING: Handle pages, sections and external links
  // --------------------------------------------------

  const navigateTo = useCallback(
    (href, fallbackId) => {
      if (!href || href === '#') {
        if (fallbackId) {
          if (location.pathname !== '/') {
            navigate('/');
            requestAnimationFrame(() => {
              document
                .getElementById(fallbackId)
                ?.scrollIntoView({ behavior: 'smooth' });
            });
          } else {
            onSelectSection?.(fallbackId);
          }
        }
        return;
      }

      // Internal page routes: /services, /about, etc.
      if (href.startsWith('/')) {
        navigate(href);
        window.scrollTo({ top: 0, behavior: 'instant' });
        return;
      }

      // Homepage section links: #courses, #projects, etc.
      if (href.startsWith('#')) {
        const sectionId = href.slice(1);

        if (location.pathname !== '/') {
          navigate('/');

          requestAnimationFrame(() => {
            document
              .getElementById(sectionId)
              ?.scrollIntoView({ behavior: 'smooth' });
          });
        } else {
          onSelectSection?.(sectionId);
          document
            .getElementById(sectionId)
            ?.scrollIntoView({ behavior: 'smooth' });
        }

        return;
      }

      // External links
      window.location.assign(href);
    },
    [navigate, location.pathname, onSelectSection]
  );

  const clearTimer = useCallback(() => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const scheduleClose = useCallback(() => {
    clearTimer();

    closeTimerRef.current = setTimeout(() => {
      setOpenMenuId(null);
      setHoveredId(null);
      setActiveSubId(null);
    }, 140);
  }, [clearTimer]);

  const handleShellPointerLeave = () => {
    clearShellSpotlight();
    scheduleClose();
  };

  // --------------------------------------------------
  // Scroll progress indicator
  // --------------------------------------------------

  useEffect(() => {
    let rafId = null;

    const syncProgress = () => {
      rafId = null;

      if (!progressBarRef.current) return;

      const scrollable =
        document.documentElement.scrollHeight - window.innerHeight;

      const ratio =
        scrollable > 0
          ? Math.min(1, Math.max(0, window.scrollY / scrollable))
          : 0;

      progressBarRef.current.style.transform =
        `scaleX(${ratio.toFixed(4)})`;
    };

    syncProgress();

    const onScroll = () => {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(syncProgress);
    };

    window.addEventListener('scroll', onScroll, {
      passive: true,
    });

    return () => {
      window.removeEventListener('scroll', onScroll);

      if (rafId !== null) {
        cancelAnimationFrame(rafId);
      }

      clearTimer();
    };
  }, [clearTimer]);

  // --------------------------------------------------
  // Dropdown handling
  // --------------------------------------------------

  const openMenuFor = (item, index) => {
    clearTimer();

    if (item.panel) {
      if (
        prevPanelIndexRef.current !== -1 &&
        prevPanelIndexRef.current !== index
      ) {
        setPanelDirection(
          index > prevPanelIndexRef.current ? 1 : -1
        );
      }

      prevPanelIndexRef.current = index;
      setOpenMenuId(item.id);
      setActiveSubId(item.panel.items[0]?.id ?? null);
    } else {
      setOpenMenuId(null);
      setActiveSubId(null);
    }
  };

  // --------------------------------------------------
  // Keyboard navigation
  // --------------------------------------------------

  const handleTriggerKeyDown = (e, item, idx) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();

      const step = e.key === 'ArrowRight' ? 1 : -1;

      const nextIdx =
        (idx + step + displayNavItems.length) % displayNavItems.length;

      const nextItem = displayNavItems[nextIdx];

      triggerRefs.current.get(nextItem.id)?.focus();

      setHoveredId(nextItem.id);

      if (openMenuId) {
        openMenuFor(nextItem, nextIdx);
      }
    } else if (e.key === 'ArrowDown' && item.panel) {
      e.preventDefault();

      if (openMenuId !== item.id) {
        openMenuFor(item, idx);
      } else {
        const items = item.panel.items;

        const curr = items.findIndex(
          (s) => s.id === activeSubId
        );

        const next = items[(curr + 1) % items.length];

        setActiveSubId(next.id);
      }
    } else if (
      e.key === 'ArrowUp' &&
      item.panel &&
      openMenuId === item.id
    ) {
      e.preventDefault();

      const items = item.panel.items;

      const curr = items.findIndex(
        (s) => s.id === activeSubId
      );

      const prev =
        items[(curr - 1 + items.length) % items.length];

      setActiveSubId(prev.id);
    }
  };

  // Escape key
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        const lastOpen = openMenuIdRef.current;

        setOpenMenuId(null);
        setMobileOpen(false);

        if (lastOpen) {
          triggerRefs.current.get(lastOpen)?.focus();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);

    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Lock body scroll when mobile drawer opens
  useEffect(() => {
    if (!mobileOpen) return;

    const prevOverflow = document.body.style.overflow;

    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileOpen]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const onPointerDown = (e) => {
      if (
        shellRef.current &&
        !shellRef.current.contains(e.target)
      ) {
        setOpenMenuId(null);
      }
    };

    document.addEventListener('pointerdown', onPointerDown);

    return () =>
      document.removeEventListener('pointerdown', onPointerDown);
  }, [shellRef]);

  // --------------------------------------------------
  // Render
  // --------------------------------------------------

  return (
    <>
      {/* Background scrim */}
      <AnimatePresence>
        {openPanelItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setOpenMenuId(null)}
            className="fixed inset-0 z-40 hidden bg-[#0F172A]/10 backdrop-blur-[1.5px] lg:block"
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

      <div className="relative z-50 px-4 pt-0 pb-2 sm:px-6 lg:px-10">
        <div
          ref={shellRef}
          onPointerMove={handleShellPointerMove}
          onPointerLeave={handleShellPointerLeave}
          className="kw-shell relative mx-auto grid grid-cols-[1fr_auto] items-center gap-4 lg:grid-cols-[1fr_auto_1fr]"
        >
          {/* Spotlight and progress */}
          <div
            className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]"
            aria-hidden="true"
          >
            <div className="kw-spotlight absolute inset-0" />

            <div className="kw-nav-progress absolute inset-x-0 bottom-0 h-[1.5px] overflow-hidden bg-[#E2E8F0]/60">
              <div
                ref={progressBarRef}
                className="kw-nav-progress-bar h-full w-full"
                style={{ transform: 'scaleX(0)' }}
              />
            </div>
          </div>

          {/* Logo */}
          <div className="relative z-10 justify-self-start">
            <motion.a
              href="/"
              whileTap={{ scale: 0.97 }}
              onClick={(e) => {
                e.preventDefault();
                navigateTo('/');
              }}
              aria-label={siteInfo.brand}
              className="kw-trace-host relative inline-flex items-center gap-3 rounded-lg py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A] focus-visible:ring-offset-4"
            >
              <img
                src={siteInfo.logo}
                alt={`${siteInfo.brand} logo`}
                width="56"
                height="56"
                decoding="async"
                className={`shrink-0 rounded-full object-contain shadow-[0_2px_10px_rgba(15,23,42,0.1)] transition-all duration-300 ${scrolled
                  ? 'h-10 w-10 sm:h-11 sm:w-11'
                  : 'h-11 w-11 sm:h-14 sm:w-14'
                  }`}
              />

              <span className="font-display text-[17px] font-bold tracking-[-0.03em] text-[#0F172A] sm:text-[19px]">
                {siteInfo.brand}
              </span>

              <span className="kw-trace" aria-hidden="true" />
            </motion.a>
          </div>

          {/* Desktop navigation */}
          <div className="relative z-10 hidden items-center justify-self-center lg:inline-flex">
            <nav
              ref={navRef}
              aria-label="Primary navigation"
              onMouseEnter={clearTimer}
              onMouseLeave={() => {
                setHoveredId(null);
                scheduleClose();
              }}
              onBlur={(e) => {
                if (!navRef.current?.contains(e.relatedTarget)) {
                  setHoveredId(null);
                }
              }}
              className="inline-flex items-center gap-1"
            >
              {displayNavItems.map((item, idx) => {
                const hasPanel = Boolean(item.panel);

                const isActive =
                  location.pathname === item.href ||
                  (item.id === 'services' &&
                    location.pathname.startsWith('/services/')) ||
                  (item.id === 'courses' &&
                    location.pathname.startsWith('/courses/')) ||
                  (location.pathname === '/' && activeId === item.id);

                const isHighlighted = targetId === item.id;
                const isOpen = openMenuId === item.id;

                return (
                  <div
                    key={item.id}
                    className="kw-nav-item-enter relative"
                    style={{
                      animationDelay: `${0.1 + idx * 0.04}s`,
                    }}
                    onMouseEnter={() => {
                      setHoveredId(item.id);
                      openMenuFor(item, idx);
                    }}
                  >
                    {isHighlighted && (
                      <motion.span
                        layoutId="kw-nav-beam"
                        transition={SPRING_SNAPPY}
                        className="kw-nav-beam z-0"
                        aria-hidden="true"
                      />
                    )}

                    <MagneticNavTrigger
                      item={item}
                      isActive={isActive}
                      isOpen={isOpen}
                      isHovered={hoveredId === item.id}
                      linkRef={(el) => {
                        if (el) {
                          triggerRefs.current.set(item.id, el);
                        } else {
                          triggerRefs.current.delete(item.id);
                        }
                      }}
                      onFocus={() => setHoveredId(item.id)}
                      onKeyDown={(e) =>
                        handleTriggerKeyDown(e, item, idx)
                      }
                      onClick={(e) => {
                        if (
                          item.id === 'home' ||
                          item.id === 'services' ||
                          item.id === 'courses' ||
                          item.id === 'contact'
                        ) {
                          setOpenMenuId(null);
                          selectSection(item.id, e);
                          return;
                        }
                        e.preventDefault();
                        if (
                          hasPanel &&
                          item.href !== '/services' &&
                          item.href !== '/courses'
                        ) {
                          if (isOpen) {
                            setOpenMenuId(null);
                          } else {
                            openMenuFor(item, idx);
                          }
                        } else {
                          setOpenMenuId(null);
                          navigateTo(item.href, item.id);
                        }
                      }}
                    />
                  </div>
                );
              })}
            </nav>

            {onOpenSearch && (
              <SearchTrigger
                onClick={onOpenSearch}
                className="ml-8"
              />
            )}
          </div>


          {/* Right-side actions */}
          <div className="relative z-10 flex items-center gap-2.5 justify-self-end lg:justify-self-start">
            {/* Admission Open Button */}
            <motion.a
              href="/admission"
              aria-current={activeSection === 'admission' ? 'page' : undefined}
              whileHover={{
                y: -2,
                boxShadow: '0 8px 18px rgba(34,64,154,0.18)',
              }}
              whileTap={{ scale: 0.97 }}
              onClick={(e) => {
                e.preventDefault();
                setOpenMenuId(null);
                navigateTo('/admission');
              }}
              className={`hidden items-center justify-center whitespace-nowrap rounded-lg px-4 py-2.5 font-display text-[13px] font-bold text-white shadow-[0_3px_10px_rgba(34,64,154,0.16)] transition-all duration-200 md:inline-flex ${
        activeSection === 'admission'
          ? 'bg-[#B45309] hover:bg-[#92400E]'
          : 'bg-[#22409A] hover:bg-[#1B347F]'
      }`}
            >
              Admission Open
            </motion.a>

            {/* Mobile Search */}
            {onOpenSearch && (
              <SearchTrigger
                onClick={() => {
                  setMobileOpen(false);
                  onOpenSearch();
                }}
                className="lg:hidden"
              />
            )}

            {/* Mobile Contact Us Icon */}
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                navigate('/contact');
              }}
              aria-label="Contact Us"
              className={`grid h-9 w-9 place-items-center rounded-full border transition-all lg:hidden ${location.pathname === '/contact'
                ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm'
                : 'border-emerald-200 bg-emerald-50/90 text-emerald-700 hover:bg-emerald-100'
                }`}
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
            </button>

            {/* Mobile Admission Icon */}
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                navigate('/admission');
              }}
              aria-label="Admission Open"
              className={`grid h-9 w-9 place-items-center rounded-full border transition-all lg:hidden ${location.pathname === '/admission'
                ? 'border-[#22409A] bg-[#22409A] text-white shadow-sm'
                : 'border-blue-200 bg-blue-50/90 text-[#22409A] hover:bg-blue-100'
                }`}
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                <path d="M6 12v5c3 3 9 3 12 0v-5" />
              </svg>
            </button>

          </div>

          {/* Facebook-style Bottom Navigation Bar */}
          {typeof document !== 'undefined' && createPortal(
            <nav
              aria-label="Mobile bottom navigation"
              className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-4 border-t border-[#E2E8F0] bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_rgba(15,23,42,0.06)] backdrop-blur-md lg:hidden"
            >
              {[
                {
                  path: '/',
                  label: 'Home',
                  icon: (
                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                      <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                      <polyline points="9 22 9 12 15 12 15 22" />
                    </svg>
                  ),
                },
                {
                  path: '/services',
                  label: 'Services',
                  icon: (
                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="2" y="7" width="20" height="14" rx="2" />
                      <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
                    </svg>
                  ),
                },
                {
                  path: '/courses',
                  label: 'Courses',
                  icon: (
                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
                    </svg>
                  ),
                },
                {
                  path: '/events',
                  label: 'Events',
                  icon: (
                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="4" width="18" height="18" rx="2" />
                      <path d="M16 2v4M8 2v4M3 10h18" />
                    </svg>
                  ),
                },
              ].map((tab) => {
                const active =
                  tab.path === '/'
                    ? location.pathname === '/'
                    : location.pathname === tab.path || location.pathname.startsWith(`${tab.path}/`);
                return (
                  <button
                    key={tab.path}
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      navigate(tab.path);
                    }}
                    aria-label={tab.label}
                    className={`relative flex flex-col items-center justify-center py-2.5 transition-colors ${active ? 'text-[#22409A]' : 'text-slate-500 hover:text-slate-800'
                      }`}
                  >
                    {tab.icon}
                    {active && (
                      <span className="absolute bottom-0 left-2 right-2 h-[2.5px] rounded-full bg-[#22409A]" />
                    )}
                  </button>
                );
              })}
            </nav>,
            document.body
          )}
          <AnimatePresence>
            {openPanelItem && (
              <motion.div
                key="kw-dropdown-shell"
                initial={{
                  opacity: 0,
                  y: 10,
                  scale: 0.985,
                }}
                animate={{
                  opacity: 1,
                  y: 0,
                  scale: 1,
                }}
                exit={{
                  opacity: 0,
                  y: 8,
                  scale: 0.985,
                }}
                transition={PANEL_SPRING}
                className="pointer-events-none absolute left-0 right-0 top-full z-50 hidden lg:block"
              >
                <div
                  onMouseEnter={clearTimer}
                  onMouseLeave={scheduleClose}
                  className="pointer-events-auto mx-auto max-h-[calc(100svh-var(--header-h)-16px)] max-w-[min(840px,calc(100vw-2rem))] overflow-y-auto overscroll-contain pt-3"
                >
                  <div className="relative overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white/96 shadow-[0_32px_76px_-22px_rgba(15,23,42,0.18)] backdrop-blur-2xl">
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.div
                        key={openPanelItem.id}
                        initial={{
                          opacity: 0,
                          x: panelDirection * 18,
                        }}
                        animate={{
                          opacity: 1,
                          x: 0,
                        }}
                        exit={{
                          opacity: 0,
                          x: panelDirection * -18,
                        }}
                        transition={{
                          duration: 0.2,
                          ease: EASE_OUT,
                        }}
                        className="grid grid-cols-12"
                      >
                        {/* Dropdown item list */}
                        <div className="col-span-7 p-4">
                          <div className="mb-2.5 flex items-center justify-between px-3 pt-1">
                            <h3 className="font-display text-[12.5px] font-bold uppercase tracking-[0.14em] text-[#22409A]">
                              {openPanelItem.panel.heading}
                            </h3>

                            <span className="text-[11px] font-semibold tabular-nums text-[#64748B]">
                              {openPanelItem.panel.items.length}{' '}
                              {openPanelItem.id === 'courses'
                                ? 'courses'
                                : 'areas'}
                            </span>
                          </div>

                          <div className="space-y-1">
                            {openPanelItem.panel.items.map((sub, subIdx) => {
                              const isSubActive = previewItem?.id === sub.id;

                              return (
                                <motion.a
                                  key={sub.id}
                                  href={sub.href}
                                  onMouseEnter={() => setActiveSubId(sub.id)}
                                  onFocus={() => setActiveSubId(sub.id)}
                                  onClick={(e) => {
                                    e.preventDefault();
                                    const rowEl = e.currentTarget;
                                    setOpenMenuId(null);
                                    if (
                                      openPanelItem.id === 'services' &&
                                      openServiceWithTransition
                                    ) {
                                      openServiceWithTransition(sub, rowEl);
                                    } else if (
                                      openPanelItem.id === 'courses' &&
                                      openCourseWithTransition
                                    ) {
                                      openCourseWithTransition(sub, rowEl);
                                    } else {
                                      navigateTo(sub.href, sub.id);
                                    }
                                  }}
                                  initial={{ opacity: 0, y: 6 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  transition={{
                                    delay: subIdx * 0.026,
                                    duration: 0.22,
                                    ease: EASE_OUT,
                                  }}
                                  className="relative block rounded-xl px-3.5 py-2.5 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A]"
                                >
                                  {isSubActive && (
                                    <motion.span
                                      layoutId={`kw-panel-row-${openPanelItem.id}`}
                                      transition={SPRING_SNAPPY}
                                      className="pointer-events-none absolute inset-0 rounded-xl bg-[#F8FAFC]"
                                      aria-hidden="true"
                                    />
                                  )}
                                  {isSubActive && (
                                    <motion.span
                                      layoutId={`kw-panel-accent-${openPanelItem.id}`}
                                      transition={SPRING_SNAPPY}
                                      className="pointer-events-none absolute bottom-2.5 left-1 top-2.5 w-[2px] rounded-full bg-[#22409A]"
                                      aria-hidden="true"
                                    />
                                  )}

                                  <div className="relative z-10">
                                    <div
                                      className={`font-display text-[14.5px] font-bold transition-colors duration-150 ${isSubActive ? 'text-[#22409A]' : 'text-[#0F172A]'
                                        }`}
                                    >
                                      {sub.label}
                                    </div>
                                    <div className="mt-0.5 text-[12.5px] leading-snug text-[#64748B]">
                                      {sub.desc}
                                    </div>
                                  </div>
                                </motion.a>
                              );
                            })}
                          </div>
                        </div>

                        {/* Preview panel */}
                        <div className="col-span-5 flex flex-col justify-between border-l border-[#E2E8F0] bg-[#F8FAFC] p-6">
                          <div>
                            <p className="text-[12.5px] leading-relaxed text-[#64748B]">
                              {openPanelItem.panel.summary}
                            </p>

                            <div className="my-5 h-px bg-[#E2E8F0]" />

                            {previewItem && (
                              <AnimatePresence
                                mode="wait"
                                initial={false}
                              >
                                <motion.div
                                  key={previewItem.id}
                                  initial={{
                                    opacity: 0,
                                    y: 6,
                                  }}
                                  animate={{
                                    opacity: 1,
                                    y: 0,
                                  }}
                                  exit={{
                                    opacity: 0,
                                    y: -4,
                                  }}
                                  transition={{
                                    duration: 0.18,
                                    ease: EASE_OUT,
                                  }}
                                >
                                  <span className="text-[10.5px] font-bold uppercase tracking-[0.15em] text-[#64748B]">
                                    {previewItem.specLabel}
                                  </span>

                                  <div className="mt-1 font-display text-[16px] font-bold leading-snug text-[#0F172A]">
                                    {previewItem.specValue}
                                  </div>

                                  <div className="mt-3 flex flex-wrap gap-1.5">
                                    {previewItem.tags?.map(
                                      (tag, tagIdx) => (
                                        <motion.span
                                          key={tag}
                                          initial={{
                                            opacity: 0,
                                            scale: 0.94,
                                          }}
                                          animate={{
                                            opacity: 1,
                                            scale: 1,
                                          }}
                                          transition={{
                                            delay: tagIdx * 0.025,
                                            duration: 0.18,
                                            ease: EASE_OUT,
                                          }}
                                          className="rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1 text-[11.5px] font-semibold text-[#0F172A]"
                                        >
                                          {tag}
                                        </motion.span>
                                      )
                                    )}
                                  </div>

                                  <p className="mt-3.5 text-[12.5px] leading-relaxed text-[#64748B]">
                                    {previewItem.note}
                                  </p>
                                </motion.div>
                              </AnimatePresence>
                            )}
                          </div>

                          <div className="mt-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-[#E2E8F0] pt-3.5 text-[11.5px] text-[#64748B]">
                            <span>{siteInfo.address}</span>

                            <a
                              href={`mailto:${siteInfo.email}`}
                              className="font-semibold text-[#22409A] hover:underline"
                            >
                              {siteInfo.email}
                            </a>
                          </div>
                        </div>
                      </motion.div>
                    </AnimatePresence>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Mobile backdrop and drawer */}
    </>
  );
}
