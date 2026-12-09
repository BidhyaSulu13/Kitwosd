import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { NAV_ITEMS, SITE_INFO } from '../data/kitwosd';
import { EASE_OUT, prefersReducedMotion, useEmbersReveal } from '../utils/embers';
import SkyFlockLayer from './SkyFlockLayer';

// Individual swooping crow-flight arcs for each letter of KITWOSD
const CROW_LETTER_PATHS = [
  { x: [-240, -90, 12, 0], y: [-140, 26, -10, 0], r: [-28, 12, -5, 0], s: [0.62, 1.08, 0.96, 1], delay: 0.0 },
  { x: [-160, -45, 8, 0], y: [-190, -24, 14, 0], r: [-18, 16, -6, 0], s: [0.68, 1.05, 0.97, 1], delay: 0.08 },
  { x: [-70, 22, -6, 0], y: [-165, 22, -8, 0], r: [20, -14, 4, 0], s: [0.65, 1.06, 0.98, 1], delay: 0.16 },
  { x: [0, -18, 6, 0], y: [-210, -18, 10, 0], r: [-14, 10, -3, 0], s: [0.6, 1.1, 0.96, 1], delay: 0.22 },
  { x: [85, -20, 8, 0], y: [-170, 24, -10, 0], r: [24, -12, 5, 0], s: [0.66, 1.06, 0.97, 1], delay: 0.28 },
  { x: [175, 42, -10, 0], y: [-185, -20, 12, 0], r: [26, -15, 6, 0], s: [0.64, 1.08, 0.96, 1], delay: 0.36 },
  { x: [250, 95, -14, 0], y: [-135, 28, -9, 0], r: [32, -14, 4, 0], s: [0.6, 1.08, 0.97, 1], delay: 0.44 },
];

/**
 * Clean architectural Footer with crow-flight KITWOSD letter choreography behind the columns.
 */
export default function Footer({ siteInfo = SITE_INFO, navItems = NAV_ITEMS, onSelectSection }) {
  const footerRef = useEmbersReveal();
  const [inView, setInView] = useState(false);
  const [reduced, setReduced] = useState(() => prefersReducedMotion());

  useEffect(() => {
    const query = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const onChange = () => setReduced(query.matches);
    query?.addEventListener?.('change', onChange);

    const el = footerRef.current;
    if (!el) return () => query?.removeEventListener?.('change', onChange);

    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold: 0.12 }
    );
    io.observe(el);
    return () => {
      io.disconnect();
      query?.removeEventListener?.('change', onChange);
    };
  }, [footerRef]);

  const brandLetters = siteInfo.brand.split('');

  return (
    <footer
      id="footer"
      ref={footerRef}
      className="kw-embers-section relative overflow-hidden bg-white text-[#475569]"
    >
      <div
        data-embers="line"
        aria-hidden="true"
        className="h-[2px] w-full origin-left bg-gradient-to-r from-[#22409A] via-[#2563EB] to-[#0EA5E9]"
      />

      <div
        aria-hidden="true"
        className="kw-arch-grid pointer-events-none absolute inset-0 opacity-35 [mask-image:radial-gradient(ellipse_80%_70%_at_50%_0%,#000_25%,transparent_100%)]"
      />

      <SkyFlockLayer containerRef={footerRef} variant="footer" delayMs={1350} />

      <div className="relative z-10 mx-auto max-w-[1340px] px-4 pb-8 pt-6 sm:px-6 sm:pb-10 sm:pt-8 lg:px-10">
        {/* Framed 3-Column Band with Centered Background Watermark */}
        <div className="relative py-8 sm:py-10">
          {/* Giant Architectural Watermark — each letter swoops in like a flock of crows */}
          <div
            aria-hidden="true"
            className="font-display pointer-events-none absolute inset-0 z-0 flex select-none items-center justify-center overflow-hidden text-center font-extrabold uppercase leading-none tracking-[-0.045em] text-[#22409A]/[0.065]"
            style={{ fontSize: 'clamp(56px, 18vw, 260px)' }}
          >
            <span className="inline-flex items-center justify-center">
              {brandLetters.map((char, idx) => {
                const flight = CROW_LETTER_PATHS[idx % CROW_LETTER_PATHS.length];
                return (
                  <motion.span
                    key={`${char}-${idx}`}
                    className="inline-block will-change-transform"
                    initial={
                      reduced
                        ? { opacity: 1 }
                        : {
                            opacity: 0,
                            x: flight.x[0],
                            y: flight.y[0],
                            rotate: flight.r[0],
                            scale: flight.s[0],
                          }
                    }
                    animate={
                      reduced
                        ? { opacity: 1 }
                        : inView
                          ? {
                              opacity: [0, 0.85, 1, 1],
                              x: flight.x,
                              y: flight.y,
                              rotate: flight.r,
                              scale: flight.s,
                            }
                          : {}
                    }
                    transition={{
                      duration: 1.45,
                      delay: flight.delay,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                  >
                    <motion.span
                      className="inline-block"
                      animate={
                        !reduced && inView
                          ? {
                              y: [0, idx % 2 === 0 ? -9 : 7, 0],
                              rotate: [0, idx % 2 === 0 ? -2.2 : 2.2, 0],
                              scaleY: [1, 0.96, 1.02, 1],
                            }
                          : {}
                      }
                      transition={{
                        duration: 4.2 + idx * 0.35,
                        delay: 1.5 + idx * 0.18,
                        repeat: Infinity,
                        ease: 'easeInOut',
                      }}
                    >
                      {char}
                    </motion.span>
                  </motion.span>
                );
              })}
            </span>
          </div>

          <div className="relative z-10 grid grid-cols-1 gap-8 sm:grid-cols-2 md:grid-cols-12 md:gap-10">
            {/* Brand Column */}
            <motion.div
              className="sm:col-span-2 md:col-span-5"
              initial={reduced ? false : { opacity: 0, y: 18 }}
              animate={reduced || inView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.65, delay: 0.12, ease: EASE_OUT }}
            >
              <a
                href="/"
                onClick={(e) => {
                  if (onSelectSection) e.preventDefault();
                  onSelectSection?.('home');
                }}
                className="inline-flex items-center gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A]"
              >
                <img
                  src={siteInfo.logo}
                  alt={`${siteInfo.brand} logo`}
                  width="48"
                  height="48"
                  decoding="async"
                  className="h-12 w-12 rounded-full object-contain shadow-[0_4px_16px_rgba(15,23,42,0.12)]"
                />
                <div>
                  <span className="font-display block text-[21px] font-extrabold leading-none tracking-[-0.03em] text-[#0F172A]">
                    {siteInfo.brand}
                  </span>
                  <span className="mt-1 block font-display text-[11px] font-semibold text-[#22409A]">
                    Software &amp; IT Training, Lalitpur
                  </span>
                </div>
              </a>

              <div className="mt-4 overflow-hidden">
                <p data-embers="body" className="max-w-[380px] text-[14px] leading-relaxed text-[#475569]">
                  Kitwosd IT Support Center and our Edu-kit hub deliver practical software
                  development, digital marketing, and hands-on IT training in Lalitpur, Nepal.
                </p>
              </div>
            </motion.div>

            {/* Navigation Links */}
            <motion.div
              className="md:col-span-3"
              initial={reduced ? false : { opacity: 0, y: 18 }}
              animate={reduced || inView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.65, delay: 0.22, ease: EASE_OUT }}
            >
              <h3 className="font-display text-[12px] font-bold uppercase tracking-[0.14em] text-[#22409A]">
                Pages
              </h3>
              <ul className="mt-4 space-y-2.5 text-[14px]">
                {navItems.map((item) => (
                  <li key={item.id}>
                    <a
                      href={item.href}
                      onClick={(e) => {
                        e.preventDefault();
                        if (item.id === 'home') onSelectSection?.('home');
                        const targetId =
                          item.id === 'about' ? 'team' : item.id === 'contact' ? 'footer' : item.id;
                        onSelectSection?.(targetId);
                      }}
                      className="kw-trace-host relative inline-block py-0.5 font-medium text-[#334155] transition-colors hover:text-[#22409A]"
                    >
                      {item.label}
                      <span className="kw-trace" aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            </motion.div>

            {/* Contact Column */}
            <motion.div
              className="md:col-span-4"
              initial={reduced ? false : { opacity: 0, y: 18 }}
              animate={reduced || inView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.65, delay: 0.32, ease: EASE_OUT }}
            >
              <h3 className="font-display text-[12px] font-bold uppercase tracking-[0.14em] text-[#22409A]">
                Visit or reach us
              </h3>
              <ul className="mt-4 space-y-3 text-[14px]">
                <li>
                  <a
                    href={siteInfo.mapUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#475569] transition-colors hover:text-[#22409A]"
                  >
                    {siteInfo.address}
                  </a>
                </li>
                <li>
                  <a
                    href={siteInfo.phoneHref}
                    className="font-display font-bold tabular-nums text-[#0F172A] transition-colors hover:text-[#22409A]"
                  >
                    {siteInfo.phoneDisplay}
                  </a>
                </li>
                <li>
                  <a
                    href={`mailto:${siteInfo.email}`}
                    className="font-semibold text-[#22409A] transition-colors hover:underline"
                  >
                    {siteInfo.email}
                  </a>
                </li>
              </ul>
            </motion.div>
          </div>
        </div>

        {/* Bottom Hairline */}
        <div
          data-embers="line"
          aria-hidden="true"
          className="h-px w-full origin-left bg-[#E2E8F0]"
        />

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 text-[12.5px] font-medium text-[#64748B]">
          <p>
            &copy; {new Date().getFullYear()} {siteInfo.brand}. All Rights Reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
