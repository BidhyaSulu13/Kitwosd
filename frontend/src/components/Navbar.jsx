
import { useCallback, useEffect, useRef, useState } from 'react';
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
      className={`kw-nav-link relative z-10 inline-flex h-9 items-center justify-center rounded-lg px-3.5 font-display text-[14.5px] font-bold tracking-[-0.01em] whitespace-nowrap transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A] ${
        isOpen || isHovered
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

function BurgerIcon() {
  return (
    <span className="grid gap-[5px]" aria-hidden="true">
      <i />
      <i />
      <i />
    </span>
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
  const [mobileExpanded, setMobileExpanded] = useState(null);
  const [previousPathname, setPreviousPathname] = useState(location.pathname);

  if (previousPathname !== location.pathname) {
    setPreviousPathname(location.pathname);
    setMobileOpen(false);
    setMobileExpanded(null);
    setOpenMenuId(null);
  }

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

// Add Events after Reel
const configuredEventsItem = navItems.find(
  (item) => item.id === 'events'
);

const navItemsWithoutEvents = navItems.filter(
  (item) => item.id !== 'events'
);

const reelIndex = navItemsWithoutEvents.findIndex(
  (item) => item.id === 'reel'
);

const eventsInsertIndex =
  reelIndex >= 0 ? reelIndex + 1 : navItemsWithoutEvents.length;

const displayNavItems = [
  ...navItemsWithoutEvents.slice(0, eventsInsertIndex),
  configuredEventsItem || {
    id: 'events',
    label: 'Events',
    href: '/events',
  },
  ...navItemsWithoutEvents.slice(eventsInsertIndex),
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

      <div className="relative z-50 px-4 py-2 sm:px-6 lg:px-10">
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
                className={`shrink-0 rounded-full object-contain shadow-[0_2px_10px_rgba(15,23,42,0.1)] transition-all duration-300 ${
                  scrolled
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
                    onFocus={() => setHoveredId(item.id)}
                    onKeyDown={(e) => handleTriggerKeyDown(e, item, idx)}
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
<div className="relative z-10 flex items-center gap-2.5 justify-self-end">

  {/* Desktop Enquiry + Admission Buttons */}
  <div className="hidden items-center gap-2.5 lg:flex">

    {/* Enquiry Button */}
    <motion.a
      href="/enquiry"
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.97 }}
      onClick={(e) => {
        e.preventDefault();
        setOpenMenuId(null);
        navigateTo('/enquiry');
      }}
      className="inline-flex items-center justify-center whitespace-nowrap rounded-lg border border-[#22409A] bg-white px-4 py-2.5 font-display text-[13px] font-bold text-[#22409A] transition-all duration-200 hover:bg-[#22409A]/[0.06]"
    >
      Enquiry
    </motion.a>

    {/* Admission Open Button */}
    <motion.a
      href="/admission"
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
      className="inline-flex items-center justify-center whitespace-nowrap rounded-lg bg-[#22409A] px-4 py-2.5 font-display text-[13px] font-bold text-white shadow-[0_3px_10px_rgba(34,64,154,0.16)] transition-colors duration-200 hover:bg-[#1B347F]"
    >
      Admission Open
    </motion.a>

  </div>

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

  {/* Mobile Menu Button */}
  <button
    type="button"
    onClick={() => setMobileOpen((prev) => !prev)}
    aria-label={
      mobileOpen
        ? 'Close navigation menu'
        : 'Open navigation menu'
    }
    aria-expanded={mobileOpen}
    className={`kw-burger grid h-9 w-9 place-items-center rounded-[9px] border border-[#E2E8F0] bg-white/85 backdrop-blur-md transition-colors hover:border-[#22409A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A] lg:hidden ${
      mobileOpen ? 'is-open' : ''
    }`}
  >
    <BurgerIcon />
  </button>

</div>


          {/* Desktop dropdown */}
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
                  // className="pointer-events-auto mx-auto max-w-[840px] pt-3"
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
                                  if (openPanelItem.id === 'services' && openServiceWithTransition) {
                                    openServiceWithTransition(sub, e.currentTarget);
                                  if (
                                    openPanelItem.id === 'services' &&
                                    openServiceWithTransition
                                  ) {
                                    openServiceWithTransition(sub, rowEl);
                                  } else if (
                                    openPanelItem.id === 'courses' &&
                                    openCourseWithTransition
                                  ) {
                                    openCourseWithTransition(sub, e.currentTarget);
                                  } else if (sub.href) {
                                    navigate(sub.href);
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
                                    className={`font-display text-[14.5px] font-bold transition-colors duration-150 ${
                                      isSubActive ? 'text-[#22409A]' : 'text-[#0F172A]'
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
                            }
                          )}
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
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 z-[70] bg-[#0F172A]/40 backdrop-blur-[6px] lg:hidden"
              aria-hidden="true"
            />

            <motion.aside
              initial={{ x: '105%' }}
              animate={{ x: 0 }}
              exit={{ x: '105%' }}
              transition={{
                duration: 0.45,
                ease: EASE_OUT,
              }}
              aria-label="Mobile navigation"
              className="fixed right-0 top-0 z-[80] flex h-[100svh] w-[min(92vw,380px)] flex-col overscroll-contain border-l border-[#E2E8F0] bg-white px-5 pb-[max(1.75rem,env(safe-area-inset-bottom))] pt-5 shadow-[-20px_0_50px_rgba(15,23,42,0.16)] sm:px-6 lg:hidden"
            >
              {/* Mobile header */}
              <div className="mb-5 flex items-center justify-between border-b border-[#E2E8F0] pb-4">
                <span className="flex items-center gap-2.5">
                  <img
                    src={siteInfo.logo}
                    alt={`${siteInfo.brand} logo`}
                    width="40"
                    height="40"
                    decoding="async"
                    className="h-10 w-10 rounded-full object-contain"
                  />

                  <span className="font-display text-base font-bold text-[#0F172A]">
                    {siteInfo.brand}
                  </span>
                </span>

                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close navigation menu"
                  className="kw-burger is-open grid h-9 w-9 place-items-center rounded-[9px] border border-[#E2E8F0] bg-[#F8FAFC] transition-colors hover:border-[#22409A]"
                >
                  <BurgerIcon />
                </button>
              </div>

              {/* Mobile links */}
              <div
                className="grid gap-2.5 overflow-y-auto"
                style={{ touchAction: 'pan-y' }}
              >
                {displayNavItems.map((item, idx) => {
                  const hasPanel = Boolean(item.panel);
                  const isExpanded = mobileExpanded === item.id;

                  const isActive =
                    location.pathname === item.href ||
                    (item.id === 'services' &&
                      location.pathname.startsWith('/services/')) ||
                    (item.id === 'courses' &&
                      location.pathname.startsWith('/courses/')) ||
                    (location.pathname === '/' &&
                      activeId === item.id);

                  return (
                    <motion.div
                      key={item.id}
                      initial={{ opacity: 0, x: 16 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{
                        delay: 0.04 + idx * 0.035,
                        duration: 0.35,
                        ease: EASE_OUT,
                      }}
                      className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]"
                    >
                      <div className="flex items-center justify-between px-4 py-3.5">
                        <a
                          href={item.href || '#'}
                          onClick={(e) => {
                            e.preventDefault();
                            setMobileOpen(false);
                            navigateTo(item.href, item.id);
                          }}
                          className={`font-display text-[18px] font-bold tracking-[-0.02em] ${
                            isActive
                              ? 'text-[#22409A]'
                              : 'text-[#0F172A]'
                          }`}
                        >
                          {item.label}
                        </a>

                        {hasPanel && (
                          <button
                            type="button"
                            onClick={() =>
                              setMobileExpanded(
                                isExpanded ? null : item.id
                              )
                            }
                            aria-expanded={isExpanded}
                            className="rounded-md px-2 py-1 text-xs font-semibold text-[#64748B] hover:text-[#22409A]"
                          >
                            {isExpanded ? 'Less' : 'More'}
                          </button>
                        )}
                      </div>

                      {/* Mobile submenu */}
                      <AnimatePresence initial={false}>
                        {hasPanel && isExpanded && (
                          <motion.div
                            initial={{
                              height: 0,
                              opacity: 0,
                            }}
                            animate={{
                              height: 'auto',
                              opacity: 1,
                            }}
                            exit={{
                              height: 0,
                              opacity: 0,
                            }}
                            transition={{
                              duration: 0.24,
                              ease: EASE_OUT,
                            }}
                            className="overflow-hidden"
                          >
                            <div className="grid gap-1.5 px-4 pb-3.5">
                              {item.panel.items.map((sub) => (
                                <a
                                  key={sub.id}
                                  href={sub.href || '#'}
                                  onClick={(e) => {
                                    e.preventDefault();
                                    setMobileOpen(false);
                                    if (item.id === 'services' && openServiceWithTransition) {
                                      openServiceWithTransition(sub, e.currentTarget);
                                    if (
                                      item.id === 'services' &&
                                      openServiceWithTransition
                                    ) {
                                      openServiceWithTransition(sub, rowEl);
                                    } else if (
                                      item.id === 'courses' &&
                                      openCourseWithTransition
                                    ) {
                                      openCourseWithTransition(sub, e.currentTarget);
                                    } else if (sub.href) {
                                      navigate(sub.href);
                                      openCourseWithTransition(sub, rowEl);
                                    } else {
                                      navigateTo(sub.href, sub.id);
                                    }
                                  }}
                                  className="rounded-lg bg-white px-3 py-2.5 transition-colors hover:bg-[#F1F5F9]"
                                >
                                  <span className="block font-display text-sm font-bold text-[#0F172A]">
                                    {sub.label}
                                  </span>

                                  <span className="mt-0.5 block text-xs text-[#64748B]">
                                    {sub.desc}
                                  </span>
                                </a>
                              ))}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.div>
                  );
                })}
              </div>
              {/* Enquiry + Admission Buttons */}
              <div className="flex flex-col gap-2.5">

                {/* Enquiry Button */}
                <motion.a
                  href="/enquiry"
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={(e) => {
                    e.preventDefault();
                    setOpenMenuId(null);
                    navigateTo('/enquiry');
                  }}
                  className="inline-flex items-center justify-center whitespace-nowrap rounded-lg border border-[#22409A] bg-white px-4 py-2.5 font-display text-[13px] font-bold text-[#22409A] transition-all duration-200 hover:bg-[#22409A]/[0.06]"
                >
                  Enquiry
                </motion.a>

                {/* Admission Open Button */}
                <motion.a
                  href="/admission"
                  whileHover={{
                    y: -1,
                    boxShadow: '0 8px 18px rgba(34,64,154,0.18)'
                  }}
                  whileTap={{ scale: 0.97 }}
                  onClick={(e) => {
                    e.preventDefault();
                    setOpenMenuId(null);
                    navigateTo('/admission');
                  }}
                  className="inline-flex items-center justify-center whitespace-nowrap rounded-lg bg-[#22409A] px-4 py-2.5 font-display text-[13px] font-bold text-white shadow-[0_3px_10px_rgba(34,64,154,0.16)] transition-colors duration-200 hover:bg-[#1B347F]"
                >
                  Admission Open
                </motion.a>

              </div>
              {/* Mobile contact information */}
              <div className="mt-auto border-t border-[#E2E8F0] pt-5 text-xs leading-relaxed text-[#64748B]">
                <p>{siteInfo.address}</p>

                <a
                  href={siteInfo.phoneHref}
                  className="mt-1.5 block font-display text-base font-bold tabular-nums text-[#0F172A]"
                >
                  {siteInfo.phoneDisplay}
                </a>

                <a
                  href={`mailto:${siteInfo.email}`}
                  className="mt-0.5 block font-medium text-[#22409A]"
                >
                  {siteInfo.email}
                </a>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
