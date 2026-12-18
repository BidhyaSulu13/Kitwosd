import * as React from 'react';
import gsap from 'gsap';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import { useGSAP } from '@gsap/react';
import { MailCheck, RotateCw } from 'lucide-react';
import { useEmbersReveal } from '../../utils/embers';

gsap.registerPlugin(useGSAP, MotionPathPlugin);

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PAD = 160;
const COLORS = ['#38BDF8', '#7DD3FC', '#BAE6FD', '#60A5FA', '#ffffff'];
const GRADIENT = 'linear-gradient(110deg,#ffffff 0%,#e0f2fe 45%,#bae6fd 70%,#ffffff 100%)';

async function subscribeEmail(email) {
  const response = await fetch('/api/newsletter/subscribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.error || 'Could not subscribe right now.');
  }
}

export default function Newsletter({
  title = 'Get the latest IT updates & course alerts',
  resendSeconds = 30,
}) {
  const sectionRef = useEmbersReveal();
  const uid = React.useId();
  const root = React.useRef(null);
  const card = React.useRef(null);
  const wrap = React.useRef(null);
  const btn = React.useRef(null);
  const cv = React.useRef(null);
  const parts = React.useRef([]);
  const raf = React.useRef(0);
  const alive = React.useRef(true);
  const bob = React.useRef(null);

  const [email, setEmail] = React.useState('');
  const [phase, setPhase] = React.useState('idle');
  const [msg, setMsg] = React.useState('');
  const [left, setLeft] = React.useState(0);
  const [resending, setResending] = React.useState(false);

  const still = () =>
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  React.useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      cancelAnimationFrame(raf.current);
    };
  }, []);

  React.useEffect(() => {
    if (left <= 0) return undefined;
    const id = setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => clearTimeout(id);
  }, [left]);

  const { contextSafe } = useGSAP({ scope: root });

  /* ---------- tiny canvas particle engine (additive glow) ---------- */
  const loop = () => {
    const c = cv.current;
    if (!c) return;
    const g = c.getContext('2d');
    if (!g) return;
    const dpr = window.devicePixelRatio || 1;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, c.width, c.height);
    g.globalCompositeOperation = 'lighter';
    parts.current = parts.current.filter((p) => p.life < p.max);
    for (const p of parts.current) {
      p.life += 1;
      p.vy += 0.045;
      p.vx *= 0.985;
      p.vy *= 0.985;
      p.x += p.vx;
      p.y += p.vy;
      const t = 1 - p.life / p.max;
      g.globalAlpha = Math.max(0, t) * 0.9;
      const grd = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 3.2);
      grd.addColorStop(0, p.c);
      grd.addColorStop(1, 'transparent');
      g.fillStyle = grd;
      g.beginPath();
      g.arc(p.x, p.y, p.r * 3.2 * (0.4 + t * 0.6), 0, 6.283);
      g.fill();
    }
    raf.current = parts.current.length ? requestAnimationFrame(loop) : 0;
  };

  const spawn = (x, y, n, speed, spread = 6.283, dir = 0) => {
    for (let i = 0; i < n; i += 1) {
      const a = dir + (Math.random() - 0.5) * spread;
      const s = speed * (0.3 + Math.random());
      parts.current.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        life: 0,
        max: 30 + Math.random() * 40,
        r: 1.2 + Math.random() * 2.2,
        c: COLORS[(Math.random() * COLORS.length) | 0],
      });
    }
    if (!raf.current) raf.current = requestAnimationFrame(loop);
  };

  const centerOf = (el) => {
    if (!el || !cv.current) return { x: 0, y: 0 };
    const r = el.getBoundingClientRect();
    const c = cv.current.getBoundingClientRect();
    return { x: r.left + r.width / 2 - c.left, y: r.top + r.height / 2 - c.top };
  };

  React.useEffect(() => {
    const c = cv.current;
    const k = card.current;
    if (!c || !k) return undefined;
    const size = () => {
      const dpr = window.devicePixelRatio || 1;
      const w = k.offsetWidth + PAD * 2;
      const h = k.offsetHeight + PAD * 2;
      c.width = w * dpr;
      c.height = h * dpr;
      c.style.width = `${w}px`;
      c.style.height = `${h}px`;
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(k);
    return () => ro.disconnect();
  }, []);

  /* ---------- ambient button shimmer only (keep banner stationary) ---------- */
  useGSAP(
    () => {
      if (still()) return undefined;
      gsap.to(btn.current, {
        backgroundPosition: '200% 0',
        duration: 5,
        ease: 'none',
        repeat: -1,
      });
      return undefined;
    },
    { scope: root }
  );

  /* ---------- step 1: button melts into a seal, envelope draws itself ---------- */
  const toEnvelope = () =>
    contextSafe(() => {
    const b = btn.current;
    const fast = still();
    if (!b) return gsap.timeline();
    gsap.set(b, { width: b.offsetWidth });
    gsap.killTweensOf(b, 'backgroundPosition');
    const tl = gsap.timeline();
    tl.to('.es-label', { opacity: 0, y: fast ? 0 : -8, duration: 0.15 });
    if (fast) {
      tl.set(b, { width: 56 }).to('.es-env', { opacity: 1, duration: 0.2 });
    } else {
      tl.to(b, { width: 56, duration: 0.55, ease: 'elastic.out(1,0.7)' }, 0.05)
        .set('.es-env', { opacity: 1 }, 0.3)
        .fromTo(
          '.es-env .draw',
          { strokeDashoffset: 1 },
          { strokeDashoffset: 0, duration: 0.6, ease: 'power2.out', stagger: 0.12 },
          0.3
        )
        .fromTo(
          '.es-flap',
          { scaleY: 1 },
          { scaleY: -1, svgOrigin: '12 7', duration: 0.35, ease: 'back.out(2)' },
          0.75
        );
    }
    if (!fast) {
      bob.current = gsap.to('.es-env', {
        y: -2.5,
        rotation: 3,
        duration: 0.55,
        ease: 'sine.inOut',
        yoyo: true,
        repeat: -1,
        delay: 1.2,
      });
    }
    gsap.to('.es-field', { opacity: 0.5, duration: 0.25 });
    return tl;
  })();

  /* ---------- step 2: fold, launch on a curve with a particle trail, flash, check ---------- */
  const toDone = () =>
    contextSafe(() => {
    bob.current?.kill();
    const fast = still();
    const tl = gsap.timeline();
    const checkIn = () =>
      tl
        .set('.es-check', { opacity: 1 })
        .fromTo(
          '.es-check path',
          { strokeDashoffset: 1 },
          { strokeDashoffset: 0, duration: 0.5, ease: 'power3.out', immediateRender: false }
        );

    if (fast) {
      tl.to('.es-env', { opacity: 0, duration: 0.15 });
      checkIn();
    } else {
      const flyEl = () => root.current?.querySelector('.es-fly');
      tl.to('.es-env', { y: 0, rotation: 0, duration: 0.1 })
        .to('.es-flap', { scaleY: 1, svgOrigin: '12 7', duration: 0.25, ease: 'power2.in' })
        .to('.es-env', { scaleX: 0.62, scaleY: 0.82, duration: 0.22, ease: 'power2.inOut' })
        .to('.es-env', { scale: 1.25, duration: 0.14, ease: 'power2.out' })
        .set('.es-env', { opacity: 0 })
        .set('.es-fly', { opacity: 1, x: 0, y: 0, rotation: -20, scale: 1 })
        .to('.es-fly', {
          duration: 1.15,
          ease: 'power2.inOut',
          motionPath: {
            path: [
              { x: 0, y: 0 },
              { x: -70, y: -90 },
              { x: 40, y: -210 },
              { x: 150, y: -250 },
            ],
            curviness: 1.6,
            autoRotate: 90,
          },
          scale: 0.45,
          onUpdate() {
            const el = flyEl();
            if (el) {
              const c = centerOf(el);
              spawn(c.x, c.y, 3, 1.1);
            }
          },
        })
        .to(
          '.es-fly svg',
          { rotation: 360, duration: 1.15, ease: 'power1.in', transformOrigin: '50% 50%' },
          '<'
        )
        .set('.es-fly', { opacity: 0 })
        .add(() => {
          const el = flyEl();
          if (el) {
            const c = centerOf(el);
            spawn(c.x, c.y, 70, 4.6);
            spawn(c.x, c.y, 24, 2);
          }
        })
        .fromTo(
          '.es-flash',
          { opacity: 0.95, scale: 0.2 },
          { opacity: 0, scale: 1.6, duration: 0.7, ease: 'power2.out', immediateRender: false },
          '<'
        );

      checkIn();
      tl.add(() => {
        if (btn.current) {
          const c = centerOf(btn.current);
          spawn(c.x, c.y, 36, 3.2);
        }
      }, '<0.1')
        .fromTo(
          btn.current,
          { scale: 1 },
          { scale: 1.14, duration: 0.15, yoyo: true, repeat: 1, ease: 'power1.inOut' },
          '<'
        )
        .fromTo(
          '.es-ring',
          { scale: 1, opacity: 0.7 },
          { scale: 2.6, opacity: 0, duration: 0.9, stagger: 0.16, ease: 'power2.out', immediateRender: false },
          '<'
        );
    }

    tl.fromTo(
      '.es-panel',
      { height: 0, opacity: 0 },
      { height: 'auto', opacity: 1, duration: fast ? 0.2 : 0.55, ease: 'power3.out' },
      fast ? 0 : '-=0.5'
    );
    return tl;
  })();

  const toIdle = (withShake) =>
    contextSafe(() => {
    bob.current?.kill();
    const fast = still();
    const tl = gsap.timeline({
      onComplete: () => {
        gsap.set(btn.current, { clearProps: 'width,scale' });
        gsap.set('.es-env,.es-check,.es-label,.es-field,.es-fly', { clearProps: 'all' });
        gsap.set('.es-env .draw,.es-check path', { strokeDashoffset: 1 });
        if (!fast) {
          gsap.to(btn.current, {
            backgroundPosition: '200% 0',
            duration: 5,
            ease: 'none',
            repeat: -1,
          });
        }
      },
    });
    tl.to('.es-env,.es-check', { opacity: 0, duration: 0.15 })
      .to('.es-panel', { height: 0, opacity: 0, duration: fast ? 0.01 : 0.3 }, 0)
      .to(
        btn.current,
        {
          width: wrap.current?.offsetWidth || '100%',
          duration: fast ? 0.01 : 0.5,
          ease: 'elastic.out(1,0.8)',
        },
        0.1
      )
      .to('.es-label', { opacity: 1, y: 0, duration: 0.2 }, fast ? 0 : 0.4);
    if (withShake && !fast) {
      tl.fromTo(wrap.current, { x: 0 }, { keyframes: { x: [-9, 9, -6, 6, 0] }, duration: 0.45 }, 0.1);
    }
    return tl;
  })();

  const shakeField = () =>
    contextSafe(() => {
      if (!still()) {
        gsap.fromTo('.es-field', { x: 0 }, { keyframes: { x: [-9, 9, -6, 6, 0] }, duration: 0.45 });
      }
    })();

  const submit = async (e) => {
    e.preventDefault();
    if (phase === 'sending' || phase === 'sent') return;
    if (!EMAIL.test(email.trim())) {
      setMsg(email.trim() ? "That doesn't look like an email yet." : 'Add your email first.');
      shakeField();
      return;
    }
    setMsg('');
    setPhase('sending');
    const intro = toEnvelope();
    try {
      await subscribeEmail(email.trim());
      await intro;
      if (!alive.current) return;
      setPhase('sent');
      setLeft(resendSeconds);
      toDone();
    } catch {
      await intro;
      if (!alive.current) return;
      setPhase('error');
      setMsg("We couldn't reach the server. Your address is still here, try again.");
      toIdle(true);
    }
  };

  const resend = async () => {
    if (left > 0 || resending) return;
    setResending(true);
    try {
      await subscribeEmail(email.trim());
      setLeft(resendSeconds);
    } finally {
      if (alive.current) setResending(false);
    }
  };

  const reset = () => {
    setPhase('idle');
    setLeft(0);
    toIdle(false);
  };

  const sent = phase === 'sent';

  return (
    <section
      id="newsletter"
      ref={sectionRef}
      aria-labelledby="newsletter-heading"
      className="kw-embers-section relative overflow-hidden border-t border-[#E2E8F0] bg-[#F8FAFC] py-10 sm:py-12 lg:py-14"
    >
      <div className="mx-auto max-w-[1340px] px-4 sm:px-6 lg:px-10">
        <div ref={root} className="relative" style={{ perspective: 1200 }}>
          <div
            aria-hidden="true"
            className="es-halo pointer-events-none absolute -inset-2 rounded-[2rem] bg-[conic-gradient(from_200deg,#22409A,#38BDF8,#60A5FA,#22409A)] opacity-30 blur-2xl"
          />
          <form
            ref={card}
            onSubmit={submit}
            noValidate
            aria-label={title}
            className="relative overflow-hidden rounded-3xl bg-[#22409A] px-6 py-10 text-white shadow-[0_24px_60px_-24px_rgba(34,64,154,0.45)] sm:px-10 sm:py-12 lg:flex lg:items-center lg:justify-between lg:gap-12 lg:px-14"
            style={{ '--mx': '50%', '--my': '0%', transformStyle: 'preserve-3d' }}
          >
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl">
              <div className="es-blob-a absolute -right-16 -top-20 h-64 w-64 rounded-full bg-[#38BDF8]/25 blur-3xl" />
              <div className="es-blob-b absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-white/12 blur-3xl" />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'radial-gradient(280px circle at var(--mx) var(--my), rgba(125, 211, 252, 0.16), transparent 70%)',
                }}
              />
            </div>
            <div
              aria-hidden="true"
              className="es-flash pointer-events-none absolute left-1/2 top-1/2 size-[28rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,#ffffff_0%,#7dd3fc_25%,transparent_65%)] opacity-0 mix-blend-plus-lighter"
            />

            <div className="relative max-w-xl" style={{ transform: 'translateZ(20px)' }}>
              <div className="flex items-center gap-2.5">
                <span className="h-[1.5px] w-6 bg-[#38BDF8]" aria-hidden="true" />
                <span className="font-display text-[11px] font-bold uppercase tracking-[0.18em] text-[#BAE6FD]">
                  Newsletter · Stay Updated
                </span>
              </div>
              <h2
                id="newsletter-heading"
                className="font-display mt-3 text-2xl font-bold tracking-[-0.025em] text-white sm:text-3xl lg:text-[34px] lg:leading-[1.15]"
              >
                Get the latest IT updates &amp;{' '}
                <span className="text-[#7DD3FC]">course alerts.</span>
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-blue-100/90 sm:text-[15px]">
                Subscribe to receive upcoming Edu-kit cohort dates, practical tech articles, and workshop invites directly in your inbox.
              </p>
            </div>

            <div className="relative mt-7 w-full max-w-md lg:mt-0" style={{ transform: 'translateZ(24px)' }}>
              <div className="es-field">
                <label htmlFor={`${uid}-e`} className="sr-only">
                  Email address
                </label>
                <input
                  id={`${uid}-e`}
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  placeholder="Enter your email address"
                  value={email}
                  readOnly={phase === 'sending' || sent}
                  aria-invalid={!!msg && !sent}
                  aria-describedby={`${uid}-m`}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (msg) setMsg('');
                  }}
                  className="block min-h-12 w-full rounded-xl border border-white/25 bg-white/12 px-4 py-3 text-sm text-white outline-none backdrop-blur-sm transition-shadow placeholder:text-blue-100/70 focus:border-white focus:bg-white/18 focus:shadow-[0_0_0_4px_rgba(125,211,252,0.22)]"
                />
                <p id={`${uid}-m`} role={msg ? 'alert' : undefined} className="mt-1.5 min-h-4 text-xs font-medium text-amber-200">
                  {msg}
                </p>
              </div>

              <div ref={wrap} className="relative mt-1 flex justify-center">
                <button
                  ref={btn}
                  type="submit"
                  disabled={phase === 'sending'}
                  aria-busy={phase === 'sending'}
                  aria-label={sent ? 'Subscribed' : phase === 'sending' ? 'Sending your request' : 'Subscribe'}
                  style={{ background: GRADIENT, backgroundSize: '250% 100%' }}
                  className="relative grid h-12 min-h-11 w-full cursor-pointer place-items-center rounded-full font-display text-sm font-bold text-[#22409A] shadow-[0_12px_28px_-8px_rgba(15,23,42,0.35)] outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                >
                  <span className="es-label">Subscribe</span>
                  <svg
                    className="es-env pointer-events-none absolute opacity-0"
                    width="30"
                    height="30"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <rect
                      className="draw"
                      x="3"
                      y="7"
                      width="18"
                      height="12"
                      rx="2.2"
                      pathLength={1}
                      strokeDasharray={1}
                      strokeDashoffset={1}
                    />
                    <polyline
                      className="es-flap draw"
                      points="3.4,7.6 12,13.6 20.6,7.6"
                      pathLength={1}
                      strokeDasharray={1}
                      strokeDashoffset={1}
                    />
                  </svg>
                  <svg
                    className="es-check pointer-events-none absolute opacity-0"
                    width="28"
                    height="28"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M6 12.5l4 4 8-9" pathLength={1} strokeDasharray={1} strokeDashoffset={1} />
                  </svg>
                  {[0, 1].map((i) => (
                    <span
                      key={i}
                      aria-hidden="true"
                      className="es-ring pointer-events-none absolute size-12 rounded-full border-2 border-[#7DD3FC] opacity-0"
                    />
                  ))}
                </button>
                <span aria-hidden="true" className="es-fly pointer-events-none absolute left-1/2 top-1/2 -ml-4 -mt-4 opacity-0">
                  <svg
                    width="32"
                    height="32"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#22409A"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{ filter: 'drop-shadow(0 0 8px #7DD3FC)' }}
                  >
                    <rect x="3" y="7" width="18" height="12" rx="2.2" fill="#ffffff" />
                    <polyline points="3.4,7.6 12,13.6 20.6,7.6" />
                  </svg>
                </span>
              </div>

              <div className="es-panel overflow-hidden opacity-0" style={{ height: 0 }} aria-live="polite" role="status">
                {sent && (
                  <div className="mt-4 rounded-xl border border-white/20 bg-white/10 p-4 backdrop-blur-sm">
                    <p className="flex items-center gap-2 text-sm font-semibold text-white">
                      <MailCheck className="size-4 text-[#7DD3FC]" aria-hidden="true" /> Check your inbox
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-blue-100/90">
                      We&apos;ll send upcoming Kitwosd event updates to <span className="font-semibold text-white">{email}</span>.
                    </p>
                    <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1">
                      <button
                        type="button"
                        onClick={resend}
                        disabled={left > 0 || resending}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg py-1 text-xs font-semibold text-[#7DD3FC] outline-none disabled:cursor-not-allowed disabled:text-blue-200/60"
                      >
                        {left > 0 ? (
                          <>
                            <svg viewBox="0 0 16 16" className="size-3.5 -rotate-90" aria-hidden="true">
                              <circle cx="8" cy="8" r="6" fill="none" strokeWidth="2" className="stroke-white/25" />
                              <circle
                                cx="8"
                                cy="8"
                                r="6"
                                fill="none"
                                strokeWidth="2"
                                stroke="currentColor"
                                strokeLinecap="round"
                                pathLength={1}
                                strokeDasharray={1}
                                strokeDashoffset={1 - left / resendSeconds}
                                className="transition-[stroke-dashoffset] duration-1000 ease-linear"
                              />
                            </svg>
                            Send again in {left}s
                          </>
                        ) : resending ? (
                          <>
                            <RotateCw className="size-3.5 animate-spin motion-reduce:animate-none" aria-hidden="true" />
                            Sending
                          </>
                        ) : (
                          <>
                            <RotateCw className="size-3.5" aria-hidden="true" />
                            Send it again
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={reset}
                        className="inline-flex cursor-pointer items-center rounded-lg py-1 text-xs text-blue-100/80 underline-offset-4 outline-none hover:text-white hover:underline"
                      >
                        Wrong address?
                      </button>
                    </div>
                  </div>
                )}
              </div>
              <p className="mt-3 text-[11.5px] text-blue-100/70">No spam. Unsubscribe anytime.</p>
            </div>
          </form>
          <canvas ref={cv} aria-hidden="true" className="pointer-events-none absolute z-10" style={{ left: -PAD, top: -PAD }} />
        </div>
      </div>
    </section>
  );
}
