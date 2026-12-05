/** Architectural up-right arrow shared across CTAs and cards. */
export function UpRightArrow({ className = 'h-3.5 w-3.5' }) {
  return (
    <svg
      viewBox="0 0 26 26"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      aria-hidden="true"
    >
      <path d="M3 23 L23 3 M8 3 L23 3 L23 18" />
    </svg>
  );
}

/** Architectural 4-corner bracket frame accents matching the Navbar shell. */
export function CornerBrackets({ className = '!opacity-70', topOnly = false }) {
  return (
    <>
      <span className={`kw-corner kw-corner-tl ${className}`} aria-hidden="true" />
      <span className={`kw-corner kw-corner-tr ${className}`} aria-hidden="true" />
      {!topOnly && (
        <>
          <span className={`kw-corner kw-corner-bl ${className}`} aria-hidden="true" />
          <span className={`kw-corner kw-corner-br ${className}`} aria-hidden="true" />
        </>
      )}
    </>
  );
}

/**
 * Shared Embers-choreographed section index header (01–06) with masked top-down
 * Archivo heading, optional masked side description/action, and animated hairline.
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
  ruleClassName = 'from-[#22409A]/40 via-[#E2E8F0] to-transparent',
}) {
  const titleMarkup = (
    <>
      <div className="overflow-hidden">
        <div data-embers="caption" className="inline-flex items-center gap-3.5">
          <span className="kw-stage-archivo text-[26px] font-light leading-none text-[#22409A]">
            {index}
          </span>
          <span className="border-l border-[#22409A]/35 pl-3 font-display text-[11.5px] font-bold uppercase tracking-[0.2em] text-[#22409A]">
            {eyebrow}
          </span>
        </div>
      </div>

      <h2
        id={headingId}
        className="kw-stage-archivo mt-3.5 overflow-hidden pb-1 font-normal uppercase tracking-[-0.02em] text-[#0F172A] sm:mt-4"
        style={{
          fontSize: compact ? 'clamp(1.65rem, 5.2vw, 2.95rem)' : 'clamp(1.7rem, 5.4vw, 3.1rem)',
          lineHeight: 1.08,
          fontStretch: '96%',
        }}
      >
        <span data-embers="title" className="block">
          {title}{' '}
          {accent && <span className="font-semibold text-[#22409A]">{accent}</span>}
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
            <p data-embers="body" className="text-[14.5px] leading-[1.6] text-[#475569]">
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
        <div className="grid items-end gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8">{titleMarkup}</div>
          {description && (
            <div className="overflow-hidden lg:col-span-4">
              <p data-embers="body" className="text-[14.5px] leading-[1.58] text-[#475569]">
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
          className={`mt-7 h-px w-full origin-left bg-gradient-to-r sm:mt-10 ${ruleClassName}`}
        />
      )}
    </>
  );
}
