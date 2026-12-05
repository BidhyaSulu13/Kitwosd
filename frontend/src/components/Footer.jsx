import logo from '../assets/logo.png';
import { NAV_ITEMS, SITE_INFO } from '../data/kitwosd';
import { useEmbersReveal } from '../utils/embers';

/**
 * Daylight architectural Footer echoing the Hero's giant edge-to-edge "KITWOSD"
 * display typography in Royal Cobalt without breaking the bright page rhythm.
 */
export default function Footer({ siteInfo = SITE_INFO, navItems = NAV_ITEMS, onSelectSection }) {
  const footerRef = useEmbersReveal();

  return (
    <footer
      ref={footerRef}
      className="kw-embers-section relative overflow-hidden bg-white text-[#475569]"
    >
      <div className="h-[2px] w-full bg-gradient-to-r from-[#22409A] via-[#2563EB] to-[#0EA5E9]" />

      <div className="relative z-10 mx-auto max-w-[1340px] px-4 pb-8 pt-12 sm:px-6 sm:pb-10 sm:pt-16 lg:px-10">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 md:grid-cols-12 md:gap-10">
          {/* Brand Column */}
          <div className="sm:col-span-2 md:col-span-5">
            <a
              href="#home"
              onClick={(e) => {
                if (onSelectSection) e.preventDefault();
                onSelectSection?.('home');
              }}
              className="inline-flex items-center gap-3"
            >
              <img
                src={logo}
                alt={`${siteInfo.brand} logo`}
                className="h-12 w-12 rounded-full object-contain shadow-[0_4px_16px_rgba(15,23,42,0.12)]"
              />
              <span className="kw-stage-archivo text-[21px] font-semibold uppercase tracking-[-0.02em] text-[#0F172A]">
                {siteInfo.brand}
              </span>
            </a>

            <div className="mt-4 overflow-hidden">
              <p data-embers="body" className="max-w-[380px] text-[14px] leading-relaxed text-[#475569]">
                {siteInfo.brand} IT Support Center brings practical software engineering, digital
                growth, and industry-driven IT training together in Lalitpur, Nepal.
              </p>
            </div>
          </div>

          {/* Navigation Links */}
          <div className="md:col-span-3">
            <h3 className="kw-stage-archivo text-[12px] font-semibold uppercase tracking-[0.18em] text-[#22409A]">
              Navigation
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
                    className="font-medium text-[#334155] transition-colors hover:text-[#22409A]"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact Column */}
          <div className="md:col-span-4">
            <h3 className="kw-stage-archivo text-[12px] font-semibold uppercase tracking-[0.18em] text-[#22409A]">
              Lalitpur Desk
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

        {/* Bottom Copyright Row */}
        <div
          data-embers="line"
          aria-hidden="true"
          className="mt-12 h-px w-full origin-left bg-gradient-to-r from-[#22409A]/35 via-[#E2E8F0] to-transparent"
        />

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 text-[12.5px] font-medium text-[#64748B]">
          <p>
            &copy; {new Date().getFullYear()} {siteInfo.brand}. All Rights Reserved.
          </p>
          <span>IT Solutions &amp; Tech Academy · Lalitpur</span>
        </div>
      </div>

      {/* Giant Stretched Architectural Watermark mirroring the Hero word */}
      <div
        aria-hidden="true"
        className="kw-stage-archivo pointer-events-none select-none overflow-hidden pt-2 text-center font-semibold uppercase leading-[0.82] tracking-[-0.04em] text-[#22409A]/[0.06]"
        style={{ fontSize: 'clamp(52px, 18.5vw, 290px)', fontStretch: '125%' }}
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
