import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Link, useNavigate } from 'react-router-dom';
import { ARTICLES } from '../../data/kitwosd';
import { ArrowRight } from '../Primitives';

const EASE = [0.16, 1, 0.3, 1];
const RING_EASE = [0.45, 0, 0.12, 1];
const AUTO_ADVANCE_MS = 4800;
const INTRO_DURATION_MS = 4200;
const RECENT_ARTICLES = [...ARTICLES].sort(
  (first, second) => Date.parse(second.date) - Date.parse(first.date)
);
const FEATURED_ARTICLES = RECENT_ARTICLES.slice(0, 5);
const ARCHIVE_ARTICLES = RECENT_ARTICLES.slice(5);

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export default function BlogExperience() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [ringRotation, setRingRotation] = useState(0);
  const [cameraPitch, setCameraPitch] = useState(0);
  const [isDark, setIsDark] = useState(false);
  const [themeDrop, setThemeDrop] = useState(null);
  const [showRing, setShowRing] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const reducedMotion = useReducedMotion();
  const navigate = useNavigate();
  const stageRef = useRef(null);
  const dragStart = useRef(null);
  const lastWheelTime = useRef(0);
  const suppressClick = useRef(false);
  const ringStep = 360 / FEATURED_ARTICLES.length;
  const activeArticle = FEATURED_ARTICLES[activeIndex];

  const move = useCallback((step) => {
    setActiveIndex((current) => (current + step + FEATURED_ARTICLES.length) % FEATURED_ARTICLES.length);
    setRingRotation((current) => current - step * ringStep);
  }, [ringStep]);

  const moveTo = useCallback((index) => {
    const count = FEATURED_ARTICLES.length;
    const distance = ((index - activeIndex + count / 2) % count + count) % count - count / 2;
    setActiveIndex(index);
    setRingRotation((rotation) => rotation - distance * ringStep);
  }, [activeIndex, ringStep]);

  useEffect(() => {
    const timer = window.setTimeout(
      () => setShowRing(true),
      reducedMotion ? 10 : INTRO_DURATION_MS
    );
    return () => window.clearTimeout(timer);
  }, [reducedMotion]);

  useEffect(() => {
    if (!showRing || !isPlaying || reducedMotion) return undefined;
    const timer = window.setInterval(() => move(1), AUTO_ADVANCE_MS);
    return () => window.clearInterval(timer);
  }, [isPlaying, move, reducedMotion, showRing]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || !showRing) return undefined;

    const handleWheel = (event) => {
      if (event.ctrlKey || Math.abs(event.deltaX) + Math.abs(event.deltaY) < 14) return;
      event.preventDefault();
      const now = Date.now();
      if (now - lastWheelTime.current < 420) return;
      lastWheelTime.current = now;
      move(event.deltaX + event.deltaY > 0 ? 1 : -1);
    };

    stage.addEventListener('wheel', handleWheel, { passive: false });
    return () => stage.removeEventListener('wheel', handleWheel);
  }, [move, showRing]);

  const handleKeyDown = (event) => {
    if (event.target !== event.currentTarget) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault();
      move(1);
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault();
      move(-1);
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      navigate(`/blog/${activeArticle.id}`);
    }
  };

  const handlePointerDown = (event) => {
    if (event.target.closest('button:not([data-ring-card]), a')) return;
    dragStart.current = {
      x: event.clientX,
      y: event.clientY,
      pitch: cameraPitch,
      pointerId: event.pointerId,
    };
  };

  const handlePointerUp = (event) => {
    const start = dragStart.current;
    if (!start) return;
    dragStart.current = null;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) > 38 && Math.abs(dx) > Math.abs(dy)) {
      suppressClick.current = true;
      move(dx < 0 ? 1 : -1);
      window.setTimeout(() => {
        suppressClick.current = false;
      }, 0);
    } else if (Math.abs(dy) > 30) {
      setCameraPitch(clamp(start.pitch + dy * 0.22, -68, 68));
    }
  };

  const handleThemeToggle = (event) => {
    if (themeDrop) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = event.clientX || bounds.left + bounds.width / 2;
    const y = event.clientY || bounds.top + bounds.height / 2;
    const dark = !isDark;

    if (reducedMotion) {
      setIsDark(dark);
      return;
    }

    setThemeDrop({ x, y, dark });
  };

  const finishThemeDrop = () => {
    if (!themeDrop) return;
    setIsDark(themeDrop.dark);
    setThemeDrop(null);
  };

  return (
    <main
      className={`relative min-h-screen overflow-x-hidden pt-[var(--header-h)] transition-colors duration-500 ${
        isDark ? 'bg-[#111C35] text-[#F8FAFC]' : 'bg-[#F7F9FC] text-[#111827]'
      }`}
    >
      <button
        type="button"
        onClick={handleThemeToggle}
        className={`font-display absolute right-5 top-[calc(var(--header-h)+18px)] z-30 inline-flex h-9 min-w-[84px] items-center justify-center rounded-full border px-3 text-[10px] font-bold uppercase tracking-[0.14em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D91D9] sm:right-8 lg:right-12 ${
          isDark
            ? 'border-white/20 text-white hover:bg-white/10'
            : 'border-[#DCE3EF] text-[#475569] hover:border-[#9AB0DB] hover:bg-white'
        }`}
      >
        {isDark ? 'Light' : 'Dark'}
      </button>

      <AnimatePresence mode="wait" initial={false}>
        {!showRing ? (
          <motion.section
            key="journal-intro"
            initial={{ opacity: 0, x: reducedMotion ? 0 : 0 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: reducedMotion ? 0 : '-18%' }}
            transition={{ duration: reducedMotion ? 0.01 : 0.75, ease: EASE }}
            className="relative flex min-h-[calc(100svh-var(--header-h))] items-center border-b border-[#E1E7F0] px-5 py-14 sm:px-8 lg:px-12"
          >
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 ${
                isDark
                  ? 'bg-[radial-gradient(ellipse_at_72%_22%,rgba(109,145,217,0.2),transparent_38%)]'
                  : 'bg-[radial-gradient(ellipse_at_72%_22%,rgba(109,145,217,0.18),transparent_38%)]'
              }`}
            />
            <div className="relative mx-auto w-full max-w-[1320px]">
              <div className="flex items-center gap-2.5">
                <span className="h-px w-7 bg-[#23469B]" />
                <span className="font-display text-[10px] font-bold uppercase tracking-[0.2em] text-[#23469B] sm:text-[11px]">
                  The Kitwosd Journal
                </span>
              </div>

              <div className="mt-14 grid items-end gap-8 lg:mt-20 lg:grid-cols-[1.2fr_.8fr] lg:gap-16">
                <motion.div
                  initial={{ opacity: 0, y: reducedMotion ? 0 : 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: reducedMotion ? 0.01 : 0.7, ease: EASE }}
                >
                  <h1
                    className={`font-display max-w-[900px] text-[clamp(2.8rem,8vw,7.2rem)] font-semibold leading-[0.96] tracking-[-0.065em] ${
                      isDark ? 'text-white' : 'text-[#111827]'
                    }`}
                  >
                    Ideas that move
                    <span className="block text-[#23469B]">business forward.</span>
                  </h1>
                </motion.div>
                <motion.div
                  initial={{ opacity: 0, y: reducedMotion ? 0 : 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: reducedMotion ? 0 : 0.16, duration: reducedMotion ? 0.01 : 0.7, ease: EASE }}
                  className="max-w-[390px] lg:justify-self-end"
                >
                  <p className={`text-[14px] leading-7 sm:text-[16px] ${isDark ? 'text-[#C4CFDF]' : 'text-[#68758B]'}`}>
                    Clear perspectives on technology, digital growth, and the ideas shaping better businesses.
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowRing(true)}
                    className="font-display group mt-7 inline-flex items-center gap-3 rounded-xl bg-[#23469B] px-5 py-3 text-[12px] font-semibold text-white shadow-[0_14px_30px_-14px_rgba(35,70,155,0.65)] transition hover:-translate-y-0.5 hover:bg-[#1B397F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#23469B] focus-visible:ring-offset-2"
                  >
                    Explore the stories
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </button>
                </motion.div>
              </div>
              <p className={`mt-14 flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.16em] sm:mt-20 ${isDark ? 'text-[#9EACC3]' : 'text-[#929DB0]'}`}>
                <span className="h-8 w-px bg-[#6D91D9]" />
                Perspectives from the Kitwosd team
              </p>
            </div>
          </motion.section>
        ) : (
          <motion.section
            key="journal-ring"
            initial={{ opacity: 0, x: reducedMotion ? 0 : '18%' }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: reducedMotion ? 0 : '-10%' }}
            transition={{ duration: reducedMotion ? 0.01 : 0.85, ease: EASE }}
            className="relative flex min-h-[calc(100svh-var(--header-h))] items-center overflow-hidden px-5 pb-3 pt-10 sm:px-8 sm:pb-8 sm:pt-16 lg:px-12 [@media(max-height:520px)]:pb-1 [@media(max-height:520px)]:pt-2"
          >
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 ${
                isDark
                  ? 'bg-[radial-gradient(ellipse_at_46%_46%,rgba(109,145,217,0.18),transparent_38%)]'
                  : 'bg-[radial-gradient(ellipse_at_46%_46%,rgba(109,145,217,0.16),transparent_38%)]'
              }`}
            />
            <div className="relative mx-auto grid w-full max-w-[1440px] items-center gap-1 md:grid-cols-[1.35fr_.8fr] md:gap-5 lg:grid-cols-[1.45fr_.75fr] lg:gap-8 [@media(orientation:landscape)_and_(max-height:520px)]:grid-cols-[1.25fr_.8fr]">
              <div
                ref={stageRef}
                role="region"
                aria-roledescription="carousel"
                aria-label="Kitwosd journal articles"
                tabIndex={0}
                onKeyDown={handleKeyDown}
                onPointerDown={handlePointerDown}
                onPointerUp={handlePointerUp}
                onPointerCancel={() => {
                  dragStart.current = null;
                }}
                className="relative h-[min(34svh,380px)] min-h-[190px] touch-none [perspective:1500px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D91D9] focus-visible:ring-offset-4 sm:h-[min(58svh,560px)] sm:min-h-[360px] max-[520px]:h-[min(48svh,300px)] max-[520px]:min-h-[220px] [@media(max-height:520px)]:h-[min(42svh,220px)] [@media(max-height:520px)]:min-h-[160px]"
              >
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-x-[7%] top-[12%] h-[72%] rounded-[50%] border border-dashed ${
                    isDark ? 'border-[#6D91D9]/35' : 'border-[#6D91D9]/45'
                  }`}
                  style={{
                    transform: `perspective(900px) rotateX(${cameraPitch}deg) rotateY(${ringRotation}deg)`,
                  }}
                >
                  {Array.from({ length: 14 }, (_, index) => {
                    const angle = (index / 14) * Math.PI * 2;
                    return (
                      <span
                        key={index}
                        className={`absolute h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full ${
                          index === Math.round((activeIndex * 14) / FEATURED_ARTICLES.length) % 14
                            ? 'bg-[#9AB9FF] shadow-[0_0_10px_#9AB9FF]'
                            : isDark
                              ? 'bg-[#AFC2E7]/60'
                              : 'bg-[#8DA6D6]/65'
                        }`}
                        style={{
                          left: `${50 + Math.cos(angle) * 49}%`,
                          top: `${50 + Math.sin(angle) * 49}%`,
                        }}
                      />
                    );
                  })}
                </div>

                <motion.div
                  animate={{ rotateY: ringRotation, rotateX: cameraPitch }}
                  transition={{
                    duration: reducedMotion ? 0.01 : 1.45,
                    ease: RING_EASE,
                  }}
                  className="absolute inset-0 z-[1]"
                  style={{
                    transformStyle: 'preserve-3d',
                    '--ring-depth': 'clamp(185px, 27vw, 340px)',
                  }}
                >
                  {FEATURED_ARTICLES.map((article, index) => (
                    <button
                      key={article.id}
                      data-ring-card=""
                      type="button"
                      onClick={() => {
                        if (suppressClick.current) return;
                        if (index === activeIndex) {
                          navigate(`/blog/${article.id}`);
                        } else {
                          moveTo(index);
                        }
                      }}
                      aria-label={
                        index === activeIndex
                          ? `Open ${article.title}`
                          : `Bring ${article.title} to the front`
                      }
                      aria-current={index === activeIndex ? 'true' : undefined}
                      className="absolute left-1/2 top-1/2 h-[min(32svh,300px)] min-h-[190px] w-[clamp(168px,68vw,260px)] max-w-[72vw] rounded-[16px] border border-white/65 bg-[#17294B] text-left shadow-[0_26px_65px_-25px_rgba(0,0,0,0.55)] outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white sm:h-[min(49svh,390px)] sm:min-h-[300px] sm:w-[clamp(188px,22vw,290px)] max-[520px]:h-[min(44svh,260px)] max-[520px]:min-h-[200px] max-[520px]:w-[clamp(168px,27vw,240px)] [@media(max-height:520px)]:h-[min(40svh,210px)] [@media(max-height:520px)]:min-h-[170px]"
                      style={{
                        transform: `translate(-50%, -50%) rotateY(${index * ringStep}deg) translateZ(var(--ring-depth))`,
                        transformStyle: 'preserve-3d',
                        zIndex: index === activeIndex ? 4 : 1,
                      }}
                    >
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 overflow-hidden rounded-[inherit]"
                        style={{ backfaceVisibility: 'hidden' }}
                      >
                        <img
                          src={article.image}
                          alt=""
                          draggable="false"
                          loading={index < 3 ? 'eager' : 'lazy'}
                          decoding="async"
                          className="h-full w-full select-none object-cover transition-transform duration-700 ease-out"
                        />
                        <span className="absolute inset-0 bg-gradient-to-t from-[#08142D]/90 via-[#0F2344]/10 to-[#10234A]/20" />
                        <span className="absolute inset-x-4 bottom-4 sm:inset-x-5 sm:bottom-5">
                          <span className="font-display block text-[9px] font-semibold uppercase tracking-[0.15em] text-white/70">
                            {article.date}
                          </span>
                          <span className="font-display mt-1.5 block text-[17px] font-semibold leading-tight tracking-[-0.025em] text-white sm:text-[21px]">
                            {article.title}
                          </span>
                          <span className="mt-1.5 block text-[10px] font-medium text-white/70">
                            {article.readTime}
                          </span>
                        </span>
                      </div>
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 overflow-hidden rounded-[inherit]"
                        style={{
                          transform: 'rotateY(180deg)',
                          backfaceVisibility: 'hidden',
                        }}
                      >
                        <img
                          src={article.image}
                          alt=""
                          draggable="false"
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full select-none object-cover"
                        />
                        <span className="absolute inset-0 bg-gradient-to-t from-[#08142D]/80 via-[#0F2344]/15 to-[#10234A]/30" />
                        <span className="absolute inset-x-4 bottom-4 sm:inset-x-5 sm:bottom-5">
                          <span className="font-display block text-[9px] font-semibold uppercase tracking-[0.15em] text-white/70">
                            {article.date}
                          </span>
                          <span className="font-display mt-1.5 block text-[17px] font-semibold leading-tight tracking-[-0.025em] text-white sm:text-[21px]">
                            {article.title}
                          </span>
                          <span className="mt-1.5 block text-[10px] font-medium text-white/70">
                            {article.readTime}
                          </span>
                        </span>
                      </div>
                    </button>
                  ))}
                </motion.div>

                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 top-[11%] z-10 grid h-3.5 w-3.5 -translate-x-1/2 place-items-center border border-[#23469B] bg-[#F7F9FC]"
                >
                  <span className="h-1 w-1 bg-[#23469B]" />
                </span>
              </div>

              <AnimatePresence mode="wait" initial={false}>
                <motion.article
                  key={activeArticle.id}
                  initial={{ opacity: 0, x: reducedMotion ? 0 : 18 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: reducedMotion ? 0 : -14 }}
                  transition={{ duration: reducedMotion ? 0.01 : 0.42, ease: EASE }}
                  className="relative z-10 px-1 pb-3 pt-1 md:pl-3 lg:pl-5"
                >
                  <h1 className={`font-display mt-2 text-[clamp(1.5rem,6.5vw,3rem)] font-semibold leading-[1.08] tracking-[-0.05em] sm:mt-4 sm:text-[clamp(1.75rem,3.2vw,3rem)] [@media(max-height:520px)]:text-[22px] ${isDark ? 'text-white' : 'text-[#111827]'}`}>
                    {activeArticle.title}
                  </h1>
                  <p className={`mt-4 hidden max-w-[470px] text-[13px] leading-6 sm:block sm:text-[14px] max-[520px]:hidden [@media(max-height:520px)]:hidden ${isDark ? 'text-[#C4CFDF]' : 'text-[#68758B]'}`}>
                    {activeArticle.excerpt}
                  </p>
                  <div className={`font-display mt-3 flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.12em] sm:mt-5 ${isDark ? 'text-[#9EACC3]' : 'text-[#8994A6]'}`}>
                    <span>{activeArticle.date}</span>
                    <span className="h-1 w-1 rounded-full bg-[#6D91D9]" />
                    <span>{activeArticle.readTime}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate(`/blog/${activeArticle.id}`)}
                    className="font-display group mt-4 inline-flex items-center gap-3 rounded-xl bg-[#23469B] px-4 py-2.5 text-[12px] font-semibold text-white shadow-[0_14px_30px_-14px_rgba(35,70,155,0.65)] transition hover:-translate-y-0.5 hover:bg-[#1B397F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#23469B] focus-visible:ring-offset-2 sm:mt-6 sm:px-5 sm:py-3"
                  >
                    Read the story
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </button>
                </motion.article>
              </AnimatePresence>

              <div className="col-span-full mt-1 flex flex-col items-center gap-1 sm:flex-row sm:justify-between sm:gap-3 lg:mt-0">
                <div className="flex items-center justify-center gap-2 sm:justify-start" aria-label="Choose an article">
                  {FEATURED_ARTICLES.map((article, index) => (
                    <button
                      key={article.id}
                      type="button"
                      onClick={() => moveTo(index)}
                      aria-label={`Show article ${index + 1}: ${article.title}`}
                      aria-current={index === activeIndex ? 'true' : undefined}
                      className={`h-1.5 rounded-full transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#23469B] focus-visible:ring-offset-2 ${
                        index === activeIndex
                          ? 'w-8 bg-[#23469B]'
                          : isDark
                            ? 'w-3.5 bg-white/25 hover:bg-white/50'
                            : 'w-3.5 bg-[#C8D2E2] hover:bg-[#8DA6D6]'
                      }`}
                    />
                  ))}
                </div>
                <div className="flex items-center justify-between gap-2 sm:justify-end sm:gap-3">
                  <button
                    type="button"
                    onClick={() => setCameraPitch(0)}
                    className={`font-display rounded-full border px-3 py-1.5 text-[9px] font-bold uppercase tracking-[0.11em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D91D9] ${
                      isDark
                        ? 'border-white/15 text-[#D8CCDE] hover:bg-white/10'
                        : 'border-[#DCE3EF] text-[#66748A] hover:border-[#9AB0DB] hover:text-[#23469B]'
                    }`}
                  >
                    Front view
                  </button>
                  {!reducedMotion && (
                    <button
                      type="button"
                      onClick={() => setIsPlaying((playing) => !playing)}
                      aria-label={isPlaying ? 'Pause automatic article rotation' : 'Resume automatic article rotation'}
                      aria-pressed={isPlaying}
                      className={`font-display rounded-full border px-3 py-1.5 text-[9px] font-bold uppercase tracking-[0.11em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D91D9] ${
                        isDark
                          ? 'border-white/15 text-[#D8CCDE] hover:bg-white/10'
                          : 'border-[#DCE3EF] text-[#66748A] hover:border-[#9AB0DB] hover:text-[#23469B]'
                      }`}
                    >
                      {isPlaying ? 'Pause' : 'Play'}
                    </button>
                  )}
                  <span className={`font-display text-[10px] font-bold uppercase tracking-[0.12em] ${isDark ? 'text-[#BBAFC3]' : 'text-[#7D899D]'}`}>
                    {String(activeIndex + 1).padStart(2, '0')}
                    <span className="mx-1 text-[#BBC4D2]">/</span>
                    {String(FEATURED_ARTICLES.length).padStart(2, '0')}
                  </span>
                </div>
              </div>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {ARCHIVE_ARTICLES.length > 0 && (
        <section
          className={`relative border-t px-5 py-16 sm:px-8 sm:py-20 lg:px-12 ${
            isDark ? 'border-white/10 bg-[#0D172C]' : 'border-[#E1E7F0] bg-white'
          }`}
        >
          <div className="mx-auto max-w-[1320px]">
            <div className="mb-9 flex flex-wrap items-end justify-between gap-4 sm:mb-12">
              <div>
                <p className={`font-display text-[10px] font-bold uppercase tracking-[0.2em] ${isDark ? 'text-[#AFC2E7]' : 'text-[#23469B]'}`}>
                  The journal
                </p>
                <h2 className={`font-display mt-2 text-3xl font-semibold tracking-[-0.045em] sm:text-4xl ${isDark ? 'text-white' : 'text-[#111827]'}`}>
                  More to explore
                </h2>
              </div>
              <p className={`max-w-md text-sm leading-6 ${isDark ? 'text-[#AEBBD0]' : 'text-[#68758B]'}`}>
                More ideas and practical guides from the Kitwosd team.
              </p>
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {ARCHIVE_ARTICLES.map((article) => (
                <Link
                  key={article.id}
                  to={`/blog/${article.id}`}
                  className={`group overflow-hidden rounded-2xl border transition duration-300 hover:-translate-y-1 hover:shadow-[0_24px_50px_-26px_rgba(15,23,42,0.35)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D91D9] ${
                    isDark
                      ? 'border-white/10 bg-white/[0.04] hover:border-white/20'
                      : 'border-[#E4EAF2] bg-[#F8FAFC] hover:border-[#C8D6EC]'
                  }`}
                >
                  <div className="h-44 overflow-hidden bg-[#E4EAF2]">
                    <img
                      src={article.image}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-5">
                    <p className={`font-display text-[10px] font-semibold uppercase tracking-[0.13em] ${isDark ? 'text-[#AEBBD0]' : 'text-[#8994A6]'}`}>
                      {article.date} <span className="mx-1.5 text-[#6D91D9]">·</span> {article.readTime}
                    </p>
                    <h3 className={`font-display mt-3 text-lg font-semibold leading-snug tracking-[-0.025em] ${isDark ? 'text-white' : 'text-[#172033]'}`}>
                      {article.title}
                    </h3>
                    <p className={`mt-3 line-clamp-3 text-sm leading-6 ${isDark ? 'text-[#AEBBD0]' : 'text-[#68758B]'}`}>
                      {article.excerpt}
                    </p>
                    <span className={`font-display mt-5 inline-flex items-center gap-2 text-xs font-semibold ${isDark ? 'text-[#BFD1FA]' : 'text-[#23469B]'}`}>
                      Read article
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
      {themeDrop && (
        <motion.div
          aria-hidden="true"
          initial={{ clipPath: `circle(0px at ${themeDrop.x}px ${themeDrop.y}px)` }}
          animate={{ clipPath: `circle(160vmax at ${themeDrop.x}px ${themeDrop.y}px)` }}
          transition={{ duration: reducedMotion ? 0.01 : 1.2, ease: [0.65, 0.04, 0.4, 1] }}
          onAnimationComplete={finishThemeDrop}
          className={`pointer-events-none fixed inset-0 z-[45] ${
            themeDrop.dark ? 'bg-[#111C35]' : 'bg-[#F7F9FC]'
          }`}
        />
      )}
    </main>
  );
}
