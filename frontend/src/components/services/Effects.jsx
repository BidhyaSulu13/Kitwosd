import { PAPER_GRAIN_URI } from '../../utils/pageTransitions';

/** Subtle fixed paper grain texture overlay across Services & Courses pages. */
export function PaperGrainOverlay({ sheet = false }) {
  return (
    <div
      aria-hidden="true"
      className={
        sheet
          ? 'pointer-events-none absolute inset-0 z-[2] bg-repeat bg-[length:220px_220px] opacity-20 mix-blend-multiply'
          : 'pointer-events-none fixed inset-0 z-[45] bg-repeat bg-[length:220px_220px] opacity-[0.14] mix-blend-multiply'
      }
      style={{ backgroundImage: PAPER_GRAIN_URI }}
    />
  );
}

/** Floating OPEN ring cursor shown over interactive cards on fine-pointer devices. */
export function OpenCursorRing({ cursorRef }) {
  return (
    <div
      ref={cursorRef}
      aria-hidden="true"
      className="group/cursor pointer-events-none fixed left-0 top-0 z-[140] -ml-[21px] -mt-[21px] hidden h-[42px] w-[42px] will-change-transform md:block [@media(pointer:coarse),(hover:none)]:!hidden"
    >
      <div className="relative flex h-full w-full scale-0 items-center justify-center transition-transform duration-200 ease-[cubic-bezier(0.2,0.8,0.2,1)] group-[.is-active]/cursor:scale-100">
        <span className="absolute inset-0 scale-75 rounded-full border-[1.5px] border-[#141414] bg-transparent transition-[transform,background-color,border-color] duration-500 ease-[cubic-bezier(0.2,0.8,0.2,1)] group-[.is-open]/cursor:scale-[1.28] group-[.is-open]/cursor:border-[#22409A] group-[.is-open]/cursor:bg-[#22409A]" />
        <span className="absolute h-1.5 w-1.5 scale-100 rounded-full bg-[#141414] transition-[transform,background-color] duration-400 ease-[cubic-bezier(0.2,0.8,0.2,1)] group-[.is-open]/cursor:scale-0" />
        <span className="relative z-[2] inline-flex h-3.5 items-center justify-center overflow-hidden [&_span]:font-service [&_span]:translate-y-[120%] [&_span]:text-[9px] [&_span]:font-semibold [&_span]:leading-none [&_span]:tracking-[0.14em] [&_span]:text-white [&_span]:transition-transform [&_span]:duration-350 [&_span]:ease-[cubic-bezier(0.2,0.8,0.2,1)] group-[.is-open]/cursor:[&_span]:translate-y-0">
          <span>OPEN</span>
        </span>
      </div>
    </div>
  );
}

/** Shared 3D perspective card shell with floor shadow and dynamic tilt shading. */
export function TiltCardShell({
  shadowRef,
  surfaceRef,
  roundedClass = 'rounded-2xl',
  className = '',
  onPointerEnter,
  onPointerMove,
  onPointerLeave,
  children,
  ...props
}) {
  return (
    <div className={`relative [perspective:1200px] ${className}`} {...props}>
      <div
        ref={shadowRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-[6%] -bottom-4 h-7 origin-center bg-[radial-gradient(50%_50%_at_50%_40%,rgba(20,24,40,0.22),rgba(20,24,40,0.08)_55%,transparent_74%)] will-change-transform"
      />
      <div
        ref={surfaceRef}
        onPointerEnter={onPointerEnter}
        onPointerMove={onPointerMove}
        onPointerLeave={onPointerLeave}
        className={`relative origin-center [transform-style:preserve-3d] will-change-transform [--shade:0] after:pointer-events-none after:absolute after:inset-0 after:z-[5] after:rounded-[inherit] after:bg-[#0f172a] after:opacity-[var(--shade)] after:content-[''] ${roundedClass}`}
      >
        {children}
      </div>
    </div>
  );
}
