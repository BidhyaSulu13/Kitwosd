import { useEffect, useRef, useState } from 'react';
import { useInView } from 'motion/react';
import { MILESTONES, TEAM_MEMBERS } from '../../data/kitwosd';
import { useEmbersReveal } from '../../utils/embers';
import { SectionHeader } from '../Primitives';

/** Scroll-triggered cubic ease-out counter respecting reduced motion. */
function AnimatedStat({ target, suffix }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-40px' });
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!inView) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const id = requestAnimationFrame(() => setValue(target));
      return () => cancelAnimationFrame(id);
    }

    let rafId = null;
    const duration = 950;
    const start = performance.now();

    const step = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(target * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [inView, target]);

  return (
    <span ref={ref} className="tabular-nums">
      {value}
      {suffix}
    </span>
  );
}

/**
 * Embers-choreographed Team & Kitwosd Milestones band anchored to #about.
 */
export default function Team() {
  const sectionRef = useEmbersReveal();

  return (
    <section
      id="about"
      ref={sectionRef}
      aria-labelledby="team-heading"
      className="kw-embers-section relative overflow-hidden border-b border-[#E2E8F0] bg-white py-14 sm:py-20 lg:py-28"
    >
      <div className="mx-auto max-w-[1340px] px-4 sm:px-6 lg:px-10">
        <SectionHeader
          index="03"
          eyebrow="Meet the team"
          headingId="team-heading"
          title="Engineers shaping"
          accent="Kitwosd."
          description="Practicing developers shipping client software and guiding developer cohorts from our Lalitpur IT Support Center."
        />

        {/* 3 Team Cards settling on the 55-keyframe curve */}
        <div className="mt-8 grid gap-5 sm:mt-10 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
          {TEAM_MEMBERS.map((member, idx) => (
            <article
              key={member.id}
              data-embers="settle"
              data-lag={idx * 140}
              data-dist="96"
              className="group relative overflow-hidden rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-7 transition-colors duration-300 hover:border-[#22409A]/50 hover:bg-white hover:shadow-[0_24px_52px_-20px_rgba(34,64,154,0.16)]"
            >
              <div className="flex items-center justify-between">
                <div className="kw-stage-archivo grid h-14 w-14 place-items-center rounded-xl bg-gradient-to-br from-[#22409A] to-[#0EA5E9] text-[18px] font-semibold text-white shadow-[0_10px_24px_-8px_rgba(34,64,154,0.45)] transition-transform duration-500 ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-105">
                  {member.initials}
                </div>
                <span className="kw-stage-archivo text-[26px] font-light leading-none text-[#22409A]/55">
                  0{idx + 1}
                </span>
              </div>

              <h3 className="kw-stage-archivo mt-6 text-[19px] font-semibold uppercase tracking-[-0.015em] text-[#0F172A] transition-colors group-hover:text-[#22409A]">
                {member.name}
              </h3>
              <p className="mt-0.5 font-display text-[13px] font-bold text-[#22409A]">
                {member.role}
              </p>

              <p className="mt-4 text-[13.5px] leading-relaxed text-[#475569]">{member.bio}</p>

              <div className="mt-5 border-t border-[#E2E8F0] pt-4">
                <span className="font-display text-[12px] font-bold text-[#0F172A]">
                  {member.focus}
                </span>
              </div>
            </article>
          ))}
        </div>

        {/* Embers Caption-Styled Milestones Strip */}
        <div className="mt-12 grid grid-cols-2 gap-4 border-t border-[#E2E8F0] pt-8 sm:mt-14 sm:gap-6 sm:pt-10 lg:grid-cols-4">
          {MILESTONES.map((stat, idx) => (
            <div key={stat.id} className="overflow-hidden">
              <div
                data-embers="caption"
                data-lag={idx * 80}
                className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:gap-4"
              >
                <span
                  className="kw-stage-archivo font-light leading-none text-[#22409A]"
                  style={{ fontSize: 'clamp(26px, 3vw, 40px)', fontStretch: '104%' }}
                >
                  <AnimatedStat target={stat.target} suffix={stat.suffix} />
                </span>
                <span className="border-l border-[#22409A]/35 pl-2.5 text-[12px] font-semibold leading-snug text-[#334155] sm:pl-3 sm:text-[12.5px]">
                  {stat.label}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
