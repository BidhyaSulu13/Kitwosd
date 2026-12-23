import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Link, useNavigate } from 'react-router-dom';
import { ARTICLES } from '../../data/kitwosd';
import { ArrowRight } from '../SharedUI';
import { useServiceTransition } from '../../utils/vasariTransition';

const EASE = [0.16, 1, 0.3, 1];
const RING_EASE = [0.45, 0, 0.12, 1];
const DOT_SPRING = { type: 'spring', stiffness: 320, damping: 28, mass: 0.75 };
const AUTO_ADVANCE_MS = 4800;
const INTRO_DURATION_MS = 750;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export default function BlogExperience() {
  const recentArticles = [...ARTICLES].sort((first, second) => Date.parse(second.date) - Date.parse(first.date));
  const featuredArticles = recentArticles.slice(0, 5);
  const archiveArticles = recentArticles.slice(5);
  const [activeIndex, setActiveIndex] = useState(0);
  const [ringRotation, setRingRotation] = useState(0);
  const [cameraPitch, setCameraPitch] = useState(0);
  const [showRing, setShowRing] = useState(false);
  const reducedMotion = useReducedMotion();
  const navigate = useNavigate();
  const { openBlogWithTransition } = useServiceTransition();
  const openArticle = (article, el) => {
    if (!article?.id) return;
    if (openBlogWithTransition) {
      openBlogWithTransition(article, el);
    } else {
      navigate(`/blog/${article.id}`);
    }
  };
  const stageRef = useRef(null);
  const dragStart = useRef(null);
  const lastWheelTime = useRef(0);
  const suppressClick = useRef(false);
  const featuredCount = featuredArticles.length;
  const ringStep = featuredCount ? 360 / featuredCount : 0;
  const safeIndex = featuredCount ? activeIndex % featuredCount : 0;
  const activeArticle = featuredArticles[safeIndex] || featuredArticles[0];

  const move = useCallback((step) => {
    if (!featuredCount) return;
    setActiveIndex((current) => (current + step + featuredCount) % featuredCount);
    setRingRotation((current) => current - step * ringStep);
  }, [featuredCount, ringStep]);

  const moveTo = useCallback((index) => {
    const count = featuredCount;
    if (!count) return;
    const distance = ((index - safeIndex + count / 2) % count + count) % count - count / 2;
    setActiveIndex(index);
    setRingRotation((rotation) => rotation - distance * ringStep);
  }, [safeIndex, featuredCount, ringStep]);

  useEffect(() => {
    const timer = window.setTimeout(
      () => setShowRing(true),
      reducedMotion ? 10 : INTRO_DURATION_MS
    );
    return () => window.clearTimeout(timer);
  }, [reducedMotion]);

  useEffect(() => {
    if (!showRing || reducedMotion || !featuredArticles.length) return undefined;
    const timer = window.setTimeout(() => move(1), AUTO_ADVANCE_MS);
    return () => window.clearTimeout(timer);
  }, [activeIndex, featuredArticles.length, move, reducedMotion, showRing]);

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

  if (!activeArticle) {
    return <main className="min-h-screen bg-[#F7F9FC] px-6 pt-[var(--header-h)]"><div className="mx-auto max-w-5xl py-24 text-center"><h1 className="font-display text-4xl font-semibold text-[#111827]">The journal is being updated</h1><p className="mt-4 text-slate-600">New articles will appear here soon.</p></div></main>;
  }

  return (
    <main className="relative min-h-screen overflow-x-hidden bg-[#F7F9FC] pt-[var(--header-h)] text-[#111827]">
      <div className="relative min-h-[calc(100svh-var(--header-h))] overflow-hidden">
        <AnimatePresence initial={false}>
          {!showRing && (
            <motion.section
              key="journal-intro"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, x: '0%' }}
              exit={{
                x: reducedMotion ? 0 : '100%',
                transition: { duration: reducedMotion ? 0.01 : 0.85, ease: [0.22, 1, 0.36, 1] },
              }}
              transition={{ duration: reducedMotion ? 0.01 : 0.45, ease: [0.22, 1, 0.36, 1] }}
              onClick={() => setShowRing(true)}
              onWheel={() => setShowRing(true)}
              style={{ willChange: 'transform' }}
              className="absolute inset-0 z-10 flex cursor-pointer items-center overflow-hidden border-b border-[#E1E7F0] bg-[radial-gradient(ellipse_75%_65%_at_50%_40%,#FFFFFF_0%,#EFF6FF_60%,#F7F9FC_100%)] px-5 py-14 shadow-[-24px_0_60px_rgba(15,23,42,0.08)] sm:px-8 lg:px-12"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(34,64,154,0.07)_1px,transparent_1px)] [background-size:26px_26px] [mask-image:radial-gradient(ellipse_70%_65%_at_50%_45%,#000_35%,transparent_100%)]"
              />
              <div className="relative mx-auto w-full max-w-[1160px] text-center">
                <h1
                  aria-label="Ideas that move business forward."
                  className="font-display mx-auto max-w-[920px] text-[clamp(2.9rem,8.4vw,6.8rem)] font-semibold leading-[0.95] tracking-[-0.06em] text-[#0F172A]"
                >
                  <span className="block" aria-hidden="true">
                    {'Ideas that move'.split('').map((ch, idx) => (
                      <motion.span
                        key={`l1-${idx}`}
                        initial={reducedMotion ? false : { opacity: 0, y: -140, rotate: -8 }}
                        animate={{ opacity: 1, y: 0, rotate: 0 }}
                        transition={{
                          type: 'spring',
                          stiffness: 260,
                          damping: 16,
                          mass: 0.7,
                          delay: reducedMotion ? 0 : idx * 0.015,
                        }}
                        className="inline-block"
                      >
                        {ch === ' ' ? '\u00A0' : ch}
                      </motion.span>
                    ))}
                  </span>
                  <span
                    className="block bg-gradient-to-r from-[#22409A] via-[#2563EB] to-[#0EA5E9] bg-clip-text text-transparent"
                    aria-hidden="true"
                  >
                    {'business forward.'.split('').map((ch, idx) => (
                      <motion.span
                        key={`l2-${idx}`}
                        initial={reducedMotion ? false : { opacity: 0, y: -140, rotate: 8 }}
                        animate={{ opacity: 1, y: 0, rotate: 0 }}
                        transition={{
                          type: 'spring',
                          stiffness: 260,
                          damping: 16,
                          mass: 0.7,
                          delay: reducedMotion ? 0 : 0.15 + idx * 0.015,
                        }}
                        className="inline-block"
                      >
                        {ch === ' ' ? '\u00A0' : ch}
                      </motion.span>
                    ))}
                  </span>
                </h1>

                <p className="mx-auto mt-7 max-w-[540px] text-[15px] leading-7 text-[#64748B] sm:text-[17px]">
                  Clear perspectives on technology, digital growth, and the ideas shaping better businesses.
                </p>

                <p className="mt-10 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#94A3B8]">
                  Perspectives from the Kitwosd team
                </p>
              </div>
              {!reducedMotion && (
                <motion.div
                  aria-hidden="true"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: INTRO_DURATION_MS / 1000, ease: 'linear' }}
                  className="absolute bottom-0 left-0 right-0 h-[3px] origin-left bg-gradient-to-r from-[#22409A] via-[#38BDF8] to-[#22409A]"
                />
              )}
            </motion.section>
          )}
        </AnimatePresence>

        {showRing && (
          <motion.section
            key="journal-ring"
            initial={{ x: reducedMotion ? 0 : '-100%' }}
            animate={{ x: '0%' }}
            transition={{ duration: reducedMotion ? 0.01 : 0.85, ease: EASE }}
            style={{ willChange: 'transform' }}
            className="relative flex min-h-[calc(100svh-var(--header-h))] items-center overflow-hidden px-5 pb-3 pt-10 sm:px-8 sm:pb-8 sm:pt-16 lg:px-12 [@media(max-height:520px)]:pb-1 [@media(max-height:520px)]:pt-2"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_46%_46%,rgba(109,145,217,0.16),transparent_38%)]"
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
                  className="pointer-events-none absolute inset-x-[7%] top-[12%] h-[72%] rounded-[50%] border border-dashed border-[#6D91D9]/45"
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
                          index === Math.round((activeIndex * 14) / featuredArticles.length) % 14
                            ? 'bg-[#9AB9FF] shadow-[0_0_10px_#9AB9FF]'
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
                  {featuredArticles.map((article, index) => (
                    <button
                      key={article.id}
                      data-ring-card=""
                      type="button"
                      onClick={(event) => {
                        if (suppressClick.current) return;
                        if (index !== activeIndex) {
                          moveTo(index);
                        } else {
                          openArticle(article, event.currentTarget);
                        }
                      }}
                      aria-label={
                        index === activeIndex
                          ? article.title
                          : `Bring ${article.title} to the front`
                      }
                      aria-current={index === activeIndex ? 'true' : undefined}
                      className={`absolute left-1/2 top-1/2 h-[min(32svh,300px)] min-h-[190px] w-[clamp(168px,68vw,260px)] max-w-[72vw] rounded-[16px] border border-white/65 bg-[#17294B] text-left shadow-[0_26px_65px_-25px_rgba(0,0,0,0.55)] outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white sm:h-[min(49svh,390px)] sm:min-h-[300px] sm:w-[clamp(188px,22vw,290px)] max-[520px]:h-[min(44svh,260px)] max-[520px]:min-h-[200px] max-[520px]:w-[clamp(168px,27vw,240px)] [@media(max-height:520px)]:h-[min(40svh,210px)] [@media(max-height:520px)]:min-h-[170px] ${
                        index === activeIndex ? 'cursor-default' : 'cursor-pointer'
                      }`}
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
                  <h1 className="font-display mt-2 text-[clamp(1.5rem,6.5vw,3rem)] font-semibold leading-[1.08] tracking-[-0.05em] text-[#111827] sm:mt-4 sm:text-[clamp(1.75rem,3.2vw,3rem)] [@media(max-height:520px)]:text-[22px]">
                    {activeArticle.title}
                  </h1>
                  <p className="mt-4 hidden max-w-[470px] text-[13px] leading-6 text-[#68758B] sm:block sm:text-[14px] max-[520px]:hidden [@media(max-height:520px)]:hidden">
                    {activeArticle.excerpt}
                  </p>
                  <div className="font-display mt-3 flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#8994A6] sm:mt-5">
                    <span>{activeArticle.date}</span>
                    <span className="h-1 w-1 rounded-full bg-[#6D91D9]" />
                    <span>{activeArticle.readTime}</span>
                  </div>
                  <button
                    type="button"
                    onClick={(event) => openArticle(activeArticle, event.currentTarget)}
                    className="font-display group mt-4 inline-flex items-center gap-3 rounded-xl bg-[#23469B] px-4 py-2.5 text-[12px] font-semibold text-white shadow-[0_14px_30px_-14px_rgba(35,70,155,0.65)] transition hover:-translate-y-0.5 hover:bg-[#1B397F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#23469B] focus-visible:ring-offset-2 sm:mt-6 sm:px-5 sm:py-3"
                  >
                    Read the story
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </button>
                </motion.article>
              </AnimatePresence>

              <div className="col-span-full mt-1 flex flex-col items-center gap-2 md:grid md:grid-cols-[1.35fr_.8fr] md:items-center md:gap-5 lg:mt-0 lg:grid-cols-[1.45fr_.75fr] lg:gap-8 [@media(orientation:landscape)_and_(max-height:520px)]:grid-cols-[1.25fr_.8fr]">
                <div
                  className="flex items-center justify-center gap-1.5 md:justify-self-center"
                  role="tablist"
                  aria-label="Choose an article"
                >
                  {featuredArticles.map((article, index) => {
                    const selected = index === activeIndex;
                    const showProgress = selected && !reducedMotion;

                    return (
                      <motion.button
                        key={article.id}
                        layout
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        aria-label={`Show article ${index + 1}: ${article.title}`}
                        whileHover={{ scale: 1.15 }}
                        whileTap={{ scale: 0.88 }}
                        transition={DOT_SPRING}
                        onClick={() => moveTo(index)}
                        className={`relative h-1.5 cursor-pointer overflow-hidden rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#23469B] ${
                          selected
                            ? showProgress
                              ? 'w-8 border border-[#CBD5E1] bg-white'
                              : 'w-8 bg-[#23469B]'
                            : 'w-3.5 bg-[#C8D2E2] hover:bg-[#8DA6D6]'
                        }`}
                      >
                        {selected && (
                          <motion.span
                            layoutId="kw-blog-dot-pill"
                            transition={DOT_SPRING}
                            className={`absolute inset-0 rounded-full ${
                              showProgress ? 'bg-white' : 'bg-[#23469B]'
                            }`}
                            aria-hidden="true"
                          />
                        )}
                        <AnimatePresence>
                          {showProgress && (
                            <motion.span
                              key={`blog-progress-${activeIndex}`}
                              initial={{ scaleX: 0, opacity: 0.6 }}
                              animate={{
                                scaleX: 1,
                                opacity: 1,
                                transition: {
                                  scaleX: { duration: AUTO_ADVANCE_MS / 1000, ease: 'linear' },
                                  opacity: { duration: 0.2, ease: EASE },
                                },
                              }}
                              exit={{
                                opacity: 0,
                                transition: { duration: 0.22, ease: EASE },
                              }}
                              className="absolute inset-0 origin-left rounded-full bg-gradient-to-r from-[#23469B] to-[#0EA5E9]"
                              aria-hidden="true"
                            />
                          )}
                        </AnimatePresence>
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            </div>
          </motion.section>
        )}
      </div>

      {archiveArticles.length > 0 && (
        <section className="relative border-t border-[#E1E7F0] bg-white px-5 py-16 sm:px-8 sm:py-20 lg:px-12">
          <div className="mx-auto max-w-[1320px]">
            <div className="mb-9 flex flex-wrap items-end justify-between gap-4 sm:mb-12">
              <div>
                <p className="font-display text-[10px] font-bold uppercase tracking-[0.2em] text-[#23469B]">
                  The journal
                </p>
                <h2 className="font-display mt-2 text-3xl font-semibold tracking-[-0.045em] text-[#111827] sm:text-4xl">
                  More to explore
                </h2>
              </div>
              <p className="max-w-md text-sm leading-6 text-[#68758B]">
                More ideas and practical guides from the Kitwosd team.
              </p>
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {archiveArticles.map((article) => (
                <article
                  key={article.id}
                  onClick={(event) => openArticle(article, event.currentTarget)}
                  className="group cursor-pointer overflow-hidden rounded-2xl border border-[#E4EAF2] bg-[#F8FAFC] transition duration-300 hover:-translate-y-1 hover:border-[#C8D6EC] hover:shadow-[0_24px_50px_-26px_rgba(15,23,42,0.35)]"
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
                    <p className="font-display text-[10px] font-semibold uppercase tracking-[0.13em] text-[#8994A6]">
                      {article.date} <span className="mx-1.5 text-[#6D91D9]">·</span> {article.readTime}
                    </p>
                    <h3 className="font-display mt-3 text-lg font-semibold leading-snug tracking-[-0.025em] text-[#172033]">
                      {article.title}
                    </h3>
                    <p className="mt-3 line-clamp-3 text-sm leading-6 text-[#68758B]">
                      {article.excerpt}
                    </p>
                    <Link
                      to={`/blog/${article.id}`}
                      onClick={(event) => {
                        event.preventDefault();
                        event.stopPropagation();
                        openArticle(article, event.currentTarget);
                      }}
                      className="font-display mt-5 inline-flex items-center gap-2 rounded-md text-xs font-semibold text-[#23469B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D91D9]"
                    >
                      Read article
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
