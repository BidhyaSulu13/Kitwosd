import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import Navbar from './Navbar';
import { SITE_INFO } from '../data/kitwosd';
import { useCopyFeedback, usePointerSpotlight, useScrolled } from '../utils/hooks';

const SLOT_TRANSITION = { duration: 0.28, ease: [0.16, 1, 0.3, 1] };

function bindHover(setter) {
  return {
    onMouseEnter: () => setter(true),
    onMouseLeave: () => setter(false),
    onFocus: () => setter(true),
    onBlur: () => setter(false),
  };
}

/**
 * Vertically transitions between stacked labels in a CSS Grid cell
 * so width naturally fits the longest text with zero truncation.
 */
function SlideSlot({ states, activeIndex }) {
  return (
    <span className="relative grid h-[20px] overflow-hidden leading-[20px] whitespace-nowrap">
      {states.map((state, index) => {
        const y = index === activeIndex ? '0%' : index < activeIndex ? '-100%' : '100%';
        const isActive = index === activeIndex;
        return (
          <motion.span
            key={state.key}
            initial={false}
            aria-hidden={!isActive}
            animate={{ y, opacity: isActive ? 1 : 0 }}
            transition={SLOT_TRANSITION}
            className={`col-start-1 row-start-1 block ${state.className}`}
          >
            {state.text}
          </motion.span>
        );
      })}
    </span>
  );
}

/** Dual Kitwosd speech-bubble icon with animated dots on hover. */
function SupportBubbles({ active }) {
  const dotOffsets = [0, 0.08, 0.16];
  const dotX = [18, 22.5, 27];

  return (
    <svg
      viewBox="0 0 36 34"
      className="h-6 w-6 shrink-0 overflow-visible"
      aria-hidden="true"
    >
      <motion.g
        animate={active ? { x: -1.5, y: -1 } : { x: 0, y: 0 }}
        transition={{ type: 'spring', stiffness: 360, damping: 24 }}
      >
        <path
          d="M6 4h17a4 4 0 0 1 4 4v9a4 4 0 0 1-4 4H13l-5 4v-4H6a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4Z"
          fill="#22409A"
        />
      </motion.g>
      <motion.g
        animate={active ? { x: 1.5, y: 1 } : { x: 0, y: 0 }}
        transition={{ type: 'spring', stiffness: 360, damping: 24 }}
      >
        <path
          d="M14 11h16a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4h-2v4l-5-4h-9a4 4 0 0 1-4-4v-8a4 4 0 0 1 4-4Z"
          fill="#38BDF8"
        />
        {dotX.map((cx, i) => (
          <motion.circle
            key={cx}
            cx={cx}
            cy="19"
            r="1.35"
            fill="#0F172A"
            animate={active ? { cy: [19, 17.4, 19] } : { cy: 19 }}
            transition={
              active
                ? {
                    repeat: Infinity,
                    duration: 0.7,
                    delay: dotOffsets[i],
                    ease: 'easeInOut',
                  }
                : { duration: 0.2 }
            }
          />
        ))}
      </motion.g>
    </svg>
  );
}

/** Fixed top header combining the collapsible utility bar and animated navbar. */
export default function Header({
  navItems,
  siteInfo = SITE_INFO,
  activeSection,
  onSelectSection,
  onOpenSearch,
}) {
  const scrolled = useScrolled();
  const [copiedEmail, copyEmail] = useCopyFeedback();
  const [copiedPhone, copyPhone] = useCopyFeedback();
  const [addressHover, setAddressHover] = useState(false);
  const [emailHover, setEmailHover] = useState(false);
  const [phoneHover, setPhoneHover] = useState(false);

  const [barRef, handleBarPointerMove, handleBarPointerLeave] = usePointerSpotlight(
    '--hx',
    '--hy',
    '--hspot'
  );

  const email = siteInfo.email || SITE_INFO.email;
  const phoneDisplay = siteInfo.phoneDisplay || SITE_INFO.phoneDisplay;

  const locationStates = [
    {
      key: 'address',
      text: siteInfo.address || SITE_INFO.address,
      className: 'text-[#64748B]',
    },
    {
      key: 'map',
      text: siteInfo.addressHover || SITE_INFO.addressHover,
      className: 'font-medium text-[#22409A]',
    },
  ];

  const emailStates = [
    { key: 'email', text: email, className: 'text-[#64748B]' },
    { key: 'copy', text: 'Copy email', className: 'font-medium text-[#22409A]' },
    { key: 'copied', text: 'Copied!', className: 'font-semibold text-[#22409A]' },
  ];

  const phoneStates = [
    {
      key: 'free',
      text: `Free ${phoneDisplay}`,
      className: 'font-display font-bold tabular-nums text-[#0F172A]',
    },
    {
      key: 'copy',
      text: `Copy ${phoneDisplay}`,
      className: 'font-display font-bold tabular-nums text-[#22409A]',
    },
    { key: 'copied', text: 'Copied!', className: 'font-semibold text-[#22409A]' },
  ];

  const emailIndex = copiedEmail ? 2 : emailHover ? 1 : 0;
  const phoneIndex = copiedPhone ? 2 : phoneHover ? 1 : 0;

  return (
    <header
      className={`kw-header kw-header-enter fixed inset-x-0 top-0 z-50 ${
        scrolled ? 'is-scrolled' : ''
      }`}
    >
      {/* Architectural Royal Cobalt top viewport accent rule */}
      <div
        aria-hidden="true"
        className={`h-[2px] w-full bg-gradient-to-r from-[#22409A] via-[#2563EB] to-[#0EA5E9] transition-opacity duration-300 ${
          scrolled ? 'opacity-0' : 'opacity-90'
        }`}
      />

      {/* Top Utility Bar — collapses cleanly on scroll */}
      <AnimatePresence initial={false}>
        {!scrolled && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="hidden overflow-hidden md:block"
          >
            <div
              ref={barRef}
              onPointerMove={handleBarPointerMove}
              onPointerLeave={handleBarPointerLeave}
              className="kw-topbar relative mx-auto max-w-[1340px] px-4 sm:px-6 lg:px-10"
            >
              <div className="kw-topbar-sheen pointer-events-none absolute inset-0" aria-hidden="true" />

              <div className="relative z-10 flex items-center justify-between gap-2.5 border-b border-[#E2E8F0]/85 py-2 text-[11.5px] text-[#64748B] lg:gap-4 lg:text-[12.5px]">
                {/* Left: Lalitpur Office Location with zero-truncation grid slide */}
                <a
                  href={siteInfo.mapUrl || SITE_INFO.mapUrl}
                  target="_blank"
                  rel="noreferrer"
                  {...bindHover(setAddressHover)}
                  className="kw-trace-host relative inline-flex items-center gap-2 rounded py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A]"
                >
                  <span
                    className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-[6px] transition-colors duration-200 ${
                      addressHover ? 'bg-[#22409A]/14 text-[#22409A]' : 'bg-[#22409A]/[0.07] text-[#22409A]'
                    }`}
                  >
                    <motion.svg
                      viewBox="0 0 16 16"
                      className="h-3.5 w-3.5"
                      fill="currentColor"
                      aria-hidden="true"
                      animate={addressHover ? { y: -1.5, scale: 1.08 } : { y: 0, scale: 1 }}
                      transition={{ type: 'spring', stiffness: 420, damping: 22 }}
                    >
                      <path d="M8 1.5a4.5 4.5 0 0 0-4.5 4.5c0 3.2 4.5 8.5 4.5 8.5S12.5 9.2 12.5 6A4.5 4.5 0 0 0 8 1.5Zm0 6.2a1.7 1.7 0 1 1 0-3.4 1.7 1.7 0 0 1 0 3.4Z" />
                    </motion.svg>
                  </span>
                  <SlideSlot states={locationStates} activeIndex={addressHover ? 1 : 0} />
                  <span className="kw-trace" aria-hidden="true" />
                </a>

                {/* Right: Copyable Email & Copyable Support Number */}
                <div className="flex shrink-0 items-center gap-2.5 lg:gap-4">
                  <button
                    type="button"
                    onClick={() => copyEmail(email)}
                    {...bindHover(setEmailHover)}
                    aria-label={copiedEmail ? `${email} copied to clipboard` : `Copy ${email}`}
                    className="kw-trace-host relative inline-flex items-center gap-2 rounded py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A]"
                  >
                    <span
                      className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-[6px] transition-colors duration-200 ${
                        copiedEmail
                          ? 'bg-[#22409A] text-white'
                          : emailHover
                            ? 'bg-[#22409A]/14 text-[#22409A]'
                            : 'bg-[#22409A]/[0.07] text-[#22409A]'
                      }`}
                    >
                      <AnimatePresence mode="wait" initial={false}>
                        {copiedEmail ? (
                          <motion.svg
                            key="check"
                            viewBox="0 0 16 16"
                            className="h-3.5 w-3.5"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                            initial={{ scale: 0.7, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.7, opacity: 0 }}
                            transition={{ duration: 0.16 }}
                          >
                            <motion.path
                              d="M3.5 8.5 6.5 11.5 12.5 4.5"
                              initial={{ pathLength: 0 }}
                              animate={{ pathLength: 1 }}
                              transition={{ duration: 0.22, ease: 'easeOut' }}
                            />
                          </motion.svg>
                        ) : (
                          <motion.svg
                            key="mail"
                            viewBox="0 0 16 16"
                            className="h-3.5 w-3.5"
                            fill="currentColor"
                            aria-hidden="true"
                            initial={{ scale: 0.85, opacity: 0 }}
                            animate={{
                              scale: emailHover ? 1.08 : 1,
                              y: emailHover ? -1 : 0,
                              opacity: 1,
                            }}
                            exit={{ scale: 0.85, opacity: 0 }}
                            transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                          >
                            <path d="M2 3.5A1.5 1.5 0 0 1 3.5 2h9A1.5 1.5 0 0 1 14 3.5v9a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 2 12.5v-9Zm1.4.4L8 7.2l4.6-3.3H3.4Zm9.1 1.7L8 8.8 3.5 5.6v6.9h9V5.6Z" />
                          </motion.svg>
                        )}
                      </AnimatePresence>
                    </span>
                    <SlideSlot states={emailStates} activeIndex={emailIndex} />
                    <span className="kw-trace" aria-hidden="true" />
                  </button>

                  <span className="h-3.5 w-px bg-[#E2E8F0]" aria-hidden="true" />

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={() => copyPhone(phoneDisplay)}
                    {...bindHover(setPhoneHover)}
                    aria-label={
                      copiedPhone ? `${phoneDisplay} copied to clipboard` : `Copy ${phoneDisplay}`
                    }
                    className="kw-trace-host relative inline-flex items-center gap-2 rounded py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A]"
                  >
                    <SupportBubbles active={phoneHover || copiedPhone} />
                    <span className="hidden text-[12px] text-[#64748B] xl:inline">
                      Have any IT/Tech question?
                    </span>
                    <SlideSlot states={phoneStates} activeIndex={phoneIndex} />
                    <span className="kw-trace" aria-hidden="true" />
                  </motion.button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Animated Navigation Bar */}
      <Navbar
        embedded
        scrolled={scrolled}
        navItems={navItems}
        siteInfo={siteInfo}
        activeSection={activeSection}
        onSelectSection={onSelectSection}
        onOpenSearch={onOpenSearch}
      />
    </header>
  );
}
