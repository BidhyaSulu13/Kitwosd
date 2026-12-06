import { NAV_ITEMS, SITE_INFO } from '../data/kitwosd';
import { useEmbersReveal } from '../utils/embers';

/**
 * Clean architectural Footer with back-to-top link and KITWOSD watermark.
 */
export default function Footer({ siteInfo = SITE_INFO, navItems = NAV_ITEMS, onSelectSection }) {
  const footerRef = useEmbersReveal();

  return (
    <footer
      ref={footerRef}
      className="kw-embers-section relative overflow-hidden bg-white text-[#475569]"
    >
      <div className="h-[2px] w-full bg-gradient-to-r from-[#22409A] via-[#2563EB] to-[#0EA5E9]" />

      <div
        aria-hidden="true"
        className="kw-arch-grid pointer-events-none absolute inset-0 opacity-35 [mask-image:radial-gradient(ellipse_80%_70%_at_50%_0%,#000_25%,transparent_100%)]"
      />

      <div className="relative z-10 mx-auto max-w-[1340px] px-4 pb-8 pt-12 sm:px-6 sm:pb-10 sm:pt-16 lg:px-10">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 md:grid-cols-12 md:gap-10">
          {/* Brand Column */}
          <div className="sm:col-span-2 md:col-span-5">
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
          </div>

          {/* Navigation Links */}
          <div className="md:col-span-3">
            <h3 className="font-display text-[12px] font-bold uppercase tracking-[0.14em] text-[#22409A]">
              Pages
            </h3>
            <ul className="mt-4 space-y-2.5 text-[14px]">
              {navItems.map((item) => (
                <li key={item.id}>
                  <a
                    href={item.href}
                    onClick={(e) => {
                      if (onSelectSection) e.preventDefault();
                      onSelectSection?.(item.id);
                    }}
                    className="kw-trace-host relative inline-block py-0.5 font-medium text-[#334155] transition-colors hover:text-[#22409A]"
                  >
                    {item.label}
                    <span className="kw-trace" aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact Column */}
          <div className="md:col-span-4">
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
          </div>
        </div>

        <div
          data-embers="line"
          aria-hidden="true"
          className="mt-12 h-px w-full origin-left bg-gradient-to-r from-[#22409A]/35 via-[#CBD5E1] to-transparent"
        />

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 text-[12.5px] font-medium text-[#64748B]">
          <p>
            &copy; {new Date().getFullYear()} {siteInfo.brand}. All Rights Reserved.
          </p>

          <button
            type="button"
            onClick={() => onSelectSection?.('home')}
            className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 font-display text-[11.5px] font-bold text-[#0F172A] transition-colors hover:border-[#22409A] hover:text-[#22409A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A]"
          >
            Back to top
          </button>
        </div>
      </div>

      {/* Giant Architectural Watermark */}
      <div
        aria-hidden="true"
        className="font-display pointer-events-none select-none overflow-hidden pt-2 text-center font-extrabold uppercase leading-[0.82] tracking-[-0.045em] text-[#22409A]/[0.055]"
        style={{ fontSize: 'clamp(52px, 18.5vw, 290px)' }}
      >
        <div className="translate-y-[12%]">
          <span data-embers="body" className="block">
            {siteInfo.brand}
          </span>
        </div>
      </div>
    </footer>
  );
}
