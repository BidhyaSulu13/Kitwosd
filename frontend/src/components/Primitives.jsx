/** Clean horizontal right arrow for interactive links and buttons. */
export function ArrowRight({ className = 'h-4 w-4' }) {
  return (
    <svg
      viewBox="0 0 16 16"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 8h10M9 4l4 4-4 4" />
    </svg>
  );
}

/** Architectural V-notch SVG divider echoing the Hero envelope split. */
export function VNotchDivider({ fill = '#FFFFFF' }) {
  return (
    <svg
      viewBox="0 0 800 46"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="pointer-events-none absolute bottom-0 left-0 h-7 w-full"
    >
      <polygon points="0,0 400,42 800,0 800,46 0,46" fill={fill} />
      <polyline
        points="0,0 400,42 800,0"
        fill="none"
        stroke="#22409A"
        strokeOpacity="0.35"
        strokeWidth="1.5"
      />
    </svg>
  );
}

/**
 * Clean Embers-choreographed section header (01–06) with masked Plus Jakarta Sans
 * heading, optional description or action slot, and animated hairline divider.
 */
export function SectionHeader({
  index,
  eyebrow,
  headingId,
  title,
  accent,
  description,
  action,
  showRule = true,
  compact = false,
  ruleClassName = 'from-[#22409A]/40 via-[#CBD5E1] to-transparent',
}) {
  const titleMarkup = (
    <>
      <div className="overflow-hidden">
        <div data-embers="caption" className="inline-flex items-center gap-3">
          <span className="font-display text-[20px] font-bold tabular-nums leading-none tracking-[-0.02em] text-[#22409A]">
            {index}
          </span>
          <span className="border-l border-[#22409A]/35 pl-3 font-display text-[12px] font-bold uppercase tracking-[0.14em] text-[#22409A]">
            {eyebrow}
          </span>
        </div>
      </div>

      <h2
        id={headingId}
        className="font-display mt-3.5 overflow-hidden pb-1 font-bold tracking-[-0.032em] text-[#0F172A] sm:mt-4"
        style={{
          fontSize: compact ? 'clamp(1.75rem, 4.6vw, 2.85rem)' : 'clamp(1.85rem, 4.8vw, 3.1rem)',
          lineHeight: 1.08,
        }}
      >
        <span data-embers="title" className="block">
          {title}{' '}
          {accent && <span className="text-[#22409A]">{accent}</span>}
        </span>
      </h2>
    </>
  );

  if (compact) {
    return (
      <>
        {titleMarkup}
        {description && (
          <div className="mt-4 overflow-hidden">
            <p data-embers="body" className="text-[14.5px] leading-[1.65] text-[#475569]">
              {description}
            </p>
          </div>
        )}
      </>
    );
  }

  return (
    <>
      {action ? (
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>{titleMarkup}</div>
          {action}
        </div>
      ) : (
        <div className="grid items-end gap-6 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-8">{titleMarkup}</div>
          {description && (
            <div className="overflow-hidden lg:col-span-4">
              <p
                data-embers="body"
                className="border-l-2 border-[#22409A]/25 pl-4 text-[14.5px] leading-[1.62] text-[#475569]"
              >
                {description}
              </p>
            </div>
          )}
        </div>
      )}

      {showRule && (
        <div
          data-embers="line"
          aria-hidden="true"
          className={`mt-8 h-px w-full origin-left bg-gradient-to-r sm:mt-10 ${ruleClassName}`}
        />
      )}
    </>
  );
}
