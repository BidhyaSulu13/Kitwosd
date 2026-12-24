import { useEffect, useMemo, useRef } from 'react';
import { CLIENTS } from '../../data/kitwosd';
import { useContentSnapshot } from '../../admin/contentStore';
import { prefersReducedMotion } from '../../utils/embers';

const CLIENT_PALETTES = [
  { bg: '#DCE8FA', glow: '#7BA8F0', ink: '#003B8E' },
  { bg: '#E0F0FF', glow: '#3871C1', ink: '#1D4ED8' },
  { bg: '#FAF0D4', glow: '#F2CB66', ink: '#7A5200' },
  { bg: '#F8E2E5', glow: '#EE8C96', ink: '#9E1117' },
  { bg: '#FBE8DC', glow: '#F49D6E', ink: '#5C260E' },
  { bg: '#DDE6F7', glow: '#7DA4E8', ink: '#1A3A7A' },
];

const BAND = 0.8827;

function extractDomain(url = '') {
  try {
    return new URL(url).hostname.replace(/^www\./i, '');
  } catch {
    return String(url || '').replace(/^https?:\/\/(www\.)?/i, '').split('/')[0];
  }
}

function buildClientThemes(list) {
  const source = Array.isArray(list) && list.length ? list : CLIENTS;
  return source.map((client, i) => {
    const palette = CLIENT_PALETTES[i % CLIENT_PALETTES.length];
    return {
      ...client,
      displayName: client.displayName || client.name || `Client ${i + 1}`,
      sector: client.sector || client.category || 'Client Partner',
      domain: client.domain || extractDomain(client.url || ''),
      bg: client.bg || palette.bg,
      glow: client.glow || palette.glow,
      ink: client.ink || palette.ink,
      logoScale: Number(client.logoScale) || 72,
      logoBlend: client.logoBlend || 'multiply',
    };
  });
}

// Circular rotating client logo carousel with drag support and auto-advance.
export default function Clients() {
  const content = useContentSnapshot();
  const CLIENT_THEMES = useMemo(() => buildClientThemes(content.clients), [content.clients]);
  const N = Math.max(1, CLIENT_THEMES.length);
  const STEP = 60;

  const sectionRef = useRef(null);
  const stageRef = useRef(null);
  const ringRef = useRef(null);
  const ringShadowRef = useRef(null);
  const titleRef = useRef(null);
  const eyebrowRef = useRef(null);
  const flavourRef = useRef(null);
  const domainRef = useRef(null);
  const buyRef = useRef(null);
  const progressBarRef = useRef(null);
  const glowRef = useRef(null);
  const bowlRefs = useRef([]);
  const shadowRefs = useRef([]);

  const stateRef = useRef({
    targetP: 0,
    p: 0,
    holdElapsed: 0,
    metrics: null,
    lastShownIdx: -1,
    hovered: false,
  });

  const dragRef = useRef(null);

  const handlePointerDown = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (e.target.closest('a')) return;
    dragRef.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      startTarget: stateRef.current.targetP,
      moved: false,
    };
    stateRef.current.hovered = true;
  };

  const handlePointerMove = (e) => {
    const drag = dragRef.current;
    if (!drag || drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    if (!drag.moved) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      if (Math.abs(dy) > Math.abs(dx)) {
        dragRef.current = null;
        stateRef.current.hovered = false;
        return;
      }
      drag.moved = true;
      e.currentTarget.setPointerCapture?.(e.pointerId);
    }
    stateRef.current.targetP = drag.startTarget - dx / 180;
    stateRef.current.holdElapsed = 0;
  };

  const handlePointerEnd = (e) => {
    const drag = dragRef.current;
    if (!drag || drag.id !== e.pointerId) return;
    dragRef.current = null;
    stateRef.current.hovered = false;
    if (!drag.moved) return;
    const dx = e.clientX - drag.x;
    if (Math.abs(dx) > 36) {
      stateRef.current.targetP = Math.round(drag.startTarget + (dx < 0 ? 1 : -1));
    } else {
      stateRef.current.targetP = Math.round(stateRef.current.targetP);
    }
    stateRef.current.holdElapsed = 0;
  };

  useEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage) return undefined;

    const computeLayout = () => {
      const w = section.clientWidth || window.innerWidth;
      const isPortrait = w < 768;
      const stageW = isPortrait ? 390 : 1440;
      const stageH = isPortrait ? 500 : 560;
      const u = isPortrait ? Math.min(w / 390, 1.15) : Math.min(w / 1440, 1);

      const R = isPortrait ? 158 : 318;
      const big = isPortrait ? 188 : 316;
      const small = isPortrait ? 112 : 194;
      const bowlY = isPortrait ? 206 : 298;
      const cx = stageW / 2;
      const cy = bowlY - R;
      const D = (2 * R) / BAND;

      stage.style.width = `${stageW * u}px`;
      stage.style.height = `${stageH * u}px`;
      section.style.height = `${stageH * u}px`;

      const ringEl = ringRef.current;
      const ringShEl = ringShadowRef.current;
      const ri = ((D / 2) * (354 / 462.5)) * u;
      const ro = (D / 2) * u;
      if (ringEl) {
        ringEl.style.width = `${D * u}px`;
        ringEl.style.height = `${D * u}px`;
        const mask = `radial-gradient(circle closest-side, transparent ${Math.max(0, ri - 1).toFixed(1)}px, #000 ${(ri + 0.5).toFixed(1)}px, #000 ${Math.max(0, ro - 1.5).toFixed(1)}px, transparent ${ro.toFixed(1)}px)`;
        ringEl.style.maskImage = mask;
        ringEl.style.webkitMaskImage = mask;
      }
      if (ringShEl) {
        ringShEl.style.width = `${D * u}px`;
        ringShEl.style.height = `${D * u}px`;
        ringShEl.style.transform = `translate3d(${(cx - D / 2) * u}px, ${(cy - D / 2 + 12) * u}px, 0)`;
        ringShEl.style.background = `radial-gradient(circle closest-side, transparent ${Math.max(0, ri - 12 * u).toFixed(1)}px, rgba(15,12,32,0.16) ${(ri + 6 * u).toFixed(1)}px, rgba(15,12,32,0.16) ${Math.max(0, ro - 4 * u).toFixed(1)}px, transparent ${(ro + 16 * u).toFixed(1)}px)`;
      }

      const titleEl = titleRef.current;
      const eyeEl = eyebrowRef.current;
      const flavEl = flavourRef.current;
      const domEl = domainRef.current;
      const buyEl = buyRef.current;

      if (titleEl) {
        titleEl.style.fontSize = `${Math.max(20, (isPortrait ? 22 : 34) * u).toFixed(2)}px`;
        titleEl.style.left = `${(isPortrait ? 20 : 64) * u}px`;
        titleEl.style.top = `${(isPortrait ? 22 : 40) * u}px`;
        titleEl.style.transform = 'none';
      }

      if (eyeEl) {
        eyeEl.style.left = isPortrait ? '50%' : `${106 * u}px`;
        eyeEl.style.top = isPortrait ? `${314 * u}px` : `${286 * u}px`;
        eyeEl.style.transform = isPortrait ? 'translateX(-50%)' : 'none';
        eyeEl.style.fontSize = `${Math.max(9, (isPortrait ? 10 : 12) * u)}px`;
        eyeEl.style.gap = `${(isPortrait ? 10 : 14) * u}px`;
      }

      if (flavEl) {
        flavEl.style.left = isPortrait ? '0' : `${126 * u}px`;
        flavEl.style.right = isPortrait ? '0' : 'auto';
        flavEl.style.textAlign = isPortrait ? 'center' : 'left';
        flavEl.style.top = isPortrait ? `${338 * u}px` : `${314 * u}px`;
        flavEl.style.fontSize = `${Math.max(15, (isPortrait ? 20 : 28) * u)}px`;
      }

      if (domEl) {
        domEl.style.left = isPortrait ? '0' : `${126 * u}px`;
        domEl.style.right = isPortrait ? '0' : 'auto';
        domEl.style.textAlign = isPortrait ? 'center' : 'left';
        domEl.style.top = isPortrait ? `${388 * u}px` : `${384 * u}px`;
        domEl.style.fontSize = `${Math.max(10, (isPortrait ? 11 : 12.5) * u)}px`;
      }

      if (buyEl) {
        buyEl.style.left = isPortrait ? '50%' : `${126 * u}px`;
        buyEl.style.top = isPortrait ? `${414 * u}px` : `${412 * u}px`;
        buyEl.style.transform = isPortrait ? 'translateX(-50%)' : 'none';
        buyEl.style.width = `${(isPortrait ? 142 : 160) * u}px`;
        buyEl.style.height = `${(isPortrait ? 38 : 44) * u}px`;
        buyEl.style.fontSize = `${Math.max(10, (isPortrait ? 11 : 12.5) * u)}px`;
      }

      stateRef.current.metrics = { u, R, big, small, cx, cy, D, isPortrait };
    };

    computeLayout();
    const fontsReady = document.fonts?.ready || Promise.resolve();
    fontsReady.then(computeLayout);

    const ro = new ResizeObserver(computeLayout);
    ro.observe(section);

    let inView = true;
    const io = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    io.observe(section);

    let lastNow = performance.now();
    let rafId = null;

    const tick = (now) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000));
      lastNow = now;

      const st = stateRef.current;
      const reduced = prefersReducedMotion();
      const HOLD_SEC = reduced ? 2.2 : 1.4;

      if (inView && !document.hidden && !st.hovered) {
        st.holdElapsed += dt;
        if (st.holdElapsed >= HOLD_SEC) {
          st.holdElapsed = 0;
          st.targetP += 1;
        }
      }

      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${Math.min(1, st.holdElapsed / HOLD_SEC).toFixed(3)})`;
      }

      // Smoothly ease current rotation toward the target index
      if (reduced) {
        st.p = st.targetP;
      } else {
        st.p += (st.targetP - st.p) * (1 - Math.exp(-18 * dt));
        if (Math.abs(st.targetP - st.p) < 0.0002) st.p = st.targetP;
      }

      const m = st.metrics;
      if (m) {
        // Wrap position periodically so values don't grow indefinitely
        if (st.p > N * 10) {
          st.p -= N * 10;
          st.targetP -= N * 10;
        }

        const activeIdx = ((Math.round(st.p) % N) + N) % N;
        if (activeIdx !== st.lastShownIdx) {
          st.lastShownIdx = activeIdx;
          const theme = CLIENT_THEMES[activeIdx];
          section.style.backgroundColor = theme.bg;
          section.style.setProperty('--bg', theme.bg);
          section.style.setProperty('--ink', theme.ink);
          if (glowRef.current) {
            glowRef.current.style.backgroundColor = theme.glow;
          }
          if (flavourRef.current) {
            flavourRef.current.innerHTML = theme.displayName.replace('\n', '<br />');
          }
          if (domainRef.current) {
            domainRef.current.textContent = `${theme.sector} · ${theme.domain}`;
          }
          if (buyRef.current) {
            buyRef.current.href = theme.url;
            buyRef.current.setAttribute('aria-label', `Visit ${theme.name}`);
          }
        }

        // Fade text slightly while rotating between clients
        const distFromSnap = Math.abs(st.p - Math.round(st.p));
        const copyOpacity = reduced ? 1 : Math.max(0.15, 1 - distFromSnap * 1.9);
        if (flavourRef.current) flavourRef.current.style.opacity = copyOpacity.toFixed(3);
        if (domainRef.current) domainRef.current.style.opacity = (copyOpacity * 0.78).toFixed(3);

        if (ringRef.current) {
          ringRef.current.style.transform = `translate3d(${(m.cx - m.D / 2) * m.u}px, ${(m.cy - m.D / 2) * m.u}px, 0) rotate(${(st.p * STEP).toFixed(3)}deg)`;
        }

        // Position each client medallion around the circular track
        for (let i = 0; i < N; i++) {
          let diff = (((i - st.p) % N) + N) % N;
          if (diff >= N / 2) diff -= N;
          const ad = Math.abs(diff);

          const angleRad = ((90 - diff * STEP) * Math.PI) / 180;
          const x = m.cx + m.R * Math.cos(angleRad);
          const y = m.cy + m.R * Math.sin(angleRad);
          const scale = Math.max(
            0.42,
            ad <= 1 ? 1 + (m.small / m.big - 1) * ad : m.small / m.big - (ad - 1) * 0.08
          );
          const zIdx = 4 + Math.round(100 - ad * 20);
          const edgeFade = ad <= 2.1 ? 1 : Math.max(0, 1 - (ad - 2.1) / 0.5);
          const hidden = y < -m.big * 0.6 || edgeFade <= 0.01;
          const opacityStr = hidden ? '0' : edgeFade.toFixed(3);

          const bowlEl = bowlRefs.current[i];
          const shEl = shadowRefs.current[i];

          if (bowlEl) {
            const size = m.big * m.u;
            bowlEl.style.width = `${size.toFixed(1)}px`;
            bowlEl.style.height = `${size.toFixed(1)}px`;
            bowlEl.style.zIndex = String(zIdx);
            bowlEl.style.opacity = opacityStr;
            bowlEl.style.pointerEvents = hidden ? 'none' : 'auto';
            bowlEl.style.transform =
              ad < 0.002
                ? `translate3d(${Math.round(x * m.u - size / 2)}px, ${Math.round(y * m.u - size / 2)}px, 0)`
                : `translate3d(${(x * m.u - size / 2).toFixed(2)}px, ${(y * m.u - size / 2).toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
          }

          if (shEl) {
            const shSize = m.big * 1.16 * m.u;
            shEl.style.width = `${shSize.toFixed(1)}px`;
            shEl.style.height = `${shSize.toFixed(1)}px`;
            shEl.style.zIndex = String(zIdx - 1);
            shEl.style.opacity = opacityStr;
            shEl.style.transform = `translate3d(${(x * m.u - shSize / 2).toFixed(2)}px, ${(y * m.u - shSize / 2 + 0.06 * m.big * scale * m.u).toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
          }
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
    };
  }, [CLIENT_THEMES, N, STEP]);

  return (
    <section
      id="clients"
      ref={sectionRef}
      aria-label="Our Clients"
      onMouseEnter={() => {
        stateRef.current.hovered = true;
      }}
      onMouseLeave={() => {
        stateRef.current.hovered = false;
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      className="relative w-full cursor-grab select-none overflow-hidden border-b border-black/10 transition-[background-color] duration-300 ease-out active:cursor-grabbing"
      style={{
        backgroundColor: CLIENT_THEMES[0].bg,
        '--bg': CLIENT_THEMES[0].bg,
        '--ink': CLIENT_THEMES[0].ink,
        touchAction: 'pan-y',
      }}
    >
      <div
        ref={glowRef}
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-[44%] h-[420px] w-[min(86vw,640px)] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-55 blur-3xl transition-[background-color] duration-300 ease-out"
        style={{ backgroundColor: CLIENT_THEMES[0].glow }}
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-45"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='28' viewBox='0 0 120 28'%3E%3Cpath d='M0 14 C 15 4, 30 4, 45 14 S 75 24, 90 14 S 112 6, 120 14' fill='none' stroke='rgba(30,20,50,0.15)' stroke-width='1.1'/%3E%3C/svg%3E\")",
          backgroundSize: '120px 28px',
        }}
      />

      <div
        ref={stageRef}
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
      >
        <div
          ref={ringShadowRef}
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 rounded-full"
        />

        {/* Rotating background ring */}
        <div
          ref={ringRef}
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 rounded-full will-change-transform"
          style={{
            background:
              'conic-gradient(from 25deg, #FBF9F5, #EAE4D9, #FFFFFF, #E5DFD3, #FAF7F2, #ECE6DA, #FBF9F5)',
          }}
        >
          <svg viewBox="0 0 400 400" className="h-full w-full opacity-25">
            <circle
              cx="200"
              cy="200"
              r="188"
              fill="none"
              stroke="#1E293B"
              strokeWidth="0.6"
              strokeDasharray="1.5 9.5"
            />
            <circle
              cx="200"
              cy="200"
              r="160"
              fill="none"
              stroke="#1E293B"
              strokeWidth="0.6"
              strokeDasharray="1 7"
            />
          </svg>
        </div>

        <h2
          ref={titleRef}
          className="font-display pointer-events-none absolute z-[6] whitespace-nowrap font-bold leading-none tracking-[-0.025em] transition-colors duration-500"
          style={{ color: 'var(--ink)' }}
        >
          Our Clients
        </h2>

        {/* Client logo medallions */}
        {CLIENT_THEMES.map((client, i) => (
          <div key={client.id} className="contents">
            <div
              ref={(el) => {
                shadowRefs.current[i] = el;
              }}
              aria-hidden="true"
              className="pointer-events-none absolute left-0 top-0 origin-center rounded-full will-change-transform"
              style={{
                background:
                  'radial-gradient(circle, rgba(20,12,38,0.32) 0%, rgba(20,12,38,0.13) 48%, transparent 70%)',
              }}
            />
            <button
              ref={(el) => {
                bowlRefs.current[i] = el;
              }}
              type="button"
              onClick={() => {
                const st = stateRef.current;
                const cur = ((Math.round(st.targetP) % N) + N) % N;
                if (cur !== i) {
                  let diff = i - cur;
                  if (diff > N / 2) diff -= N;
                  if (diff < -N / 2) diff += N;
                  st.targetP = Math.round(st.targetP) + diff;
                  st.holdElapsed = 0;
                }
              }}
              aria-label={`Show ${client.name}`}
              className="group absolute left-0 top-0 flex origin-center cursor-pointer items-center justify-center rounded-full p-[5px] shadow-[0_18px_38px_-14px_rgba(15,23,42,0.28)] will-change-transform focus-visible:outline-none sm:p-[7px]"
              style={{
                background:
                  'linear-gradient(135deg, #FFFFFF 0%, #E2E8F0 45%, #F8FAFC 75%, #CBD5E1 100%)',
              }}
            >
              <span
                className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-full border border-black/10 p-6 sm:p-9"
                style={{
                  background:
                    'radial-gradient(circle at 28% 24%, #FFFFFF 0%, #F8FAFC 58%, #E8EEF5 100%)',
                  boxShadow:
                    'inset 0 6px 14px rgba(15,23,42,0.08), inset 0 -4px 10px rgba(255,255,255,0.9)',
                }}
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-[6px] rounded-full border border-dashed opacity-20"
                  style={{ borderColor: client.ink }}
                />
                <img
                  src={client.logo}
                  alt={client.name}
                  draggable="false"
                  className={`relative z-10 rounded-xl object-contain transition-transform duration-300 group-hover:scale-105 ${
                    client.logoBlend === 'normal' ? '' : 'mix-blend-multiply'
                  }`}
                  style={{
                    maxWidth: `${client.logoScale}%`,
                    maxHeight: `${Math.round(client.logoScale * 0.88)}%`,
                  }}
                />
              </span>
            </button>
          </div>
        ))}

        {/* Active client details */}
        <div
          ref={eyebrowRef}
          className="font-display pointer-events-none absolute z-[6] flex items-center font-semibold uppercase tracking-[0.34em] transition-colors duration-500"
          style={{ color: 'var(--ink)' }}
        >
          <span className="inline-block h-[1.5px] w-9 bg-current sm:w-14" aria-hidden="true" />
          <span>PARTNERS</span>
          <span className="-ml-1 inline-block h-[1.5px] w-9 bg-current sm:w-14" aria-hidden="true" />
        </div>

        <p
          ref={flavourRef}
          className="font-display pointer-events-none absolute z-[6] font-bold leading-[1.06] tracking-[-0.025em] transition-colors duration-500"
          style={{ color: 'var(--ink)' }}
        >
          {CLIENT_THEMES[0].displayName.split('\n').map((line, idx) => (
            <span key={idx} className="block">
              {line}
            </span>
          ))}
        </p>

        <div
          ref={domainRef}
          className="pointer-events-none absolute z-[6] font-medium tracking-[-0.01em] transition-colors duration-500"
          style={{ color: 'var(--ink)' }}
        >
          {CLIENT_THEMES[0].sector} · {CLIENT_THEMES[0].domain}
        </div>

        <a
          ref={buyRef}
          href={CLIENT_THEMES[0].url}
          target="_blank"
          rel="noreferrer"
          className="font-display group absolute z-[6] flex items-center justify-center gap-2 overflow-hidden rounded-full border-2 font-semibold uppercase tracking-[0.14em] transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-md"
          style={{
            borderColor: 'var(--ink)',
            color: 'var(--ink)',
          }}
        >
          <span>VISIT SITE</span>
          <span
            aria-hidden="true"
            className="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          >
            ↗
          </span>
          <span
            ref={progressBarRef}
            aria-hidden="true"
            className="absolute bottom-0 left-0 h-[2px] w-full origin-left opacity-45"
            style={{ backgroundColor: 'currentColor', transform: 'scaleX(0)' }}
          />
        </a>
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10"
        style={{
          background:
            'radial-gradient(ellipse 75% 70% at 50% 45%, transparent 55%, rgba(20,10,40,0.18) 100%)',
        }}
      />
    </section>
  );
}
