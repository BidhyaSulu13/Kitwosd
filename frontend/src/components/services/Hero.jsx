import { useRef } from 'react';
import { useMaskReveal } from '../../utils/pageTransitions';

/** Editorial hero header for /services. */
export default function ServicesHero() {
  const heroRef = useRef(null);
  useMaskReveal(heroRef, { immediate: true });

  return (
    <section
      ref={heroRef}
      className="kw-reveal-pending relative overflow-hidden border-b border-[#E2E8F0] bg-[#F3F0EA]/60 px-4 py-14 sm:px-6 sm:py-18 lg:px-10 lg:py-20"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 -top-32 hidden h-96 w-96 rounded-full border border-[#22409A]/[0.09] lg:block"
      />
      <div className="relative mx-auto flex max-w-[1340px] flex-col justify-between gap-6 sm:flex-row sm:items-end">
        <div className="max-w-3xl">
          <div className="mb-4 overflow-hidden">
            <p
              data-kw-slide
              data-kw-delay="40"
              className="font-service block text-xs font-bold uppercase tracking-[0.16em] text-[#22409A] will-change-transform"
            >
              Our services
            </p>
          </div>
          <h1 className="font-service text-4xl font-semibold leading-[1.05] tracking-[-0.045em] text-[#0F172A] sm:text-5xl lg:text-7xl">
            <span className="block overflow-hidden">
              <span data-kw-slide data-kw-delay="110" className="block will-change-transform">
                What can we help
              </span>
            </span>
            <span className="block overflow-hidden">
              <span
                data-kw-slide
                data-kw-delay="190"
                className="block text-[#22409A] will-change-transform"
              >
                you build?
              </span>
            </span>
          </h1>
          <div className="mt-5 max-w-xl overflow-hidden">
            <p
              data-kw-slide
              data-kw-delay="260"
              className="block text-sm leading-6 text-[#64748B] will-change-transform"
            >
              Choose a service to learn how we can help with your next project.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
