import { motion } from 'motion/react';
import { MEDIA, SITE_INFO } from '../../data/kitwosd';

const FLOW_EASE = [0.16, 1, 0.3, 1];

/** Dithered studio backdrop with floating partner testimonial card for /contact. */
export default function StudioPanel() {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.985 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.4, ease: FLOW_EASE }}
      className="relative min-h-[380px] overflow-hidden bg-[#0F172A] sm:min-h-[480px] lg:col-span-6 lg:min-h-[620px]"
    >
      <img
        src={MEDIA.studioWide}
        alt="Kitwosd studio collaboration"
        className="absolute inset-0 h-full w-full object-cover contrast-[1.08] saturate-[0.88]"
      />

      {/* Subtle dither / halftone dot texture + Royal Cobalt wash */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-35 mix-blend-overlay"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.85) 1px, transparent 0)',
          backgroundSize: '3px 3px',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-[#0F172A]/65 via-[#22409A]/25 to-transparent"
      />

      {/* Floating Testimonial Card */}
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.12, ease: FLOW_EASE }}
        className="relative z-10 flex h-full items-center justify-center p-6 sm:p-10"
      >
        <div className="w-full max-w-md rounded-2xl border border-white/60 bg-white/95 p-6 shadow-[0_24px_60px_-20px_rgba(15,23,42,0.45)] backdrop-blur-md sm:p-7">
          <p className="font-display text-base font-medium leading-7 text-[#0F172A] sm:text-[17px]">
            “Kitwosd helped us build our web platform and train our team with clear guidance
            and real follow-through.”
          </p>
          <div className="mt-5 flex items-center gap-3">
            <img
              src={SITE_INFO.logo}
              alt={SITE_INFO.brand}
              className="h-10 w-10 rounded-full border border-[#E2E8F0] bg-[#EFF6FF] object-contain p-1"
            />
            <div>
              <div className="font-service text-sm font-semibold text-[#0F172A]">
                {SITE_INFO.brand} Partners
              </div>
              <div className="text-xs text-[#64748B]">Lalitpur, Nepal</div>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
