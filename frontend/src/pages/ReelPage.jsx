import { useEffect, useMemo, useState } from 'react';
import { useContentSnapshot } from '../admin/contentStore';

const IG_PROFILE_URL = 'https://www.instagram.com/edukit.educationalhub/';
const IG_PROFILE_EMBED = 'https://www.instagram.com/edukit.educationalhub/embed';

function getEmbedInfo(url) {
  if (!url) return null;
  const raw = String(url);
  const ig = raw.match(/instagram\.com\/(?:reel|p|tv)\/([A-Za-z0-9_-]+)/i);
  if (ig) return { type: 'iframe', src: `https://www.instagram.com/reel/${ig[1]}/embed` };

  const tt = raw.match(/tiktok\.com\/@[^/]+\/video\/(\d+)/i);
  if (tt) return { type: 'iframe', src: `https://www.tiktok.com/embed/v2/${tt[1]}` };

  const yt = raw.match(/(?:youtube\.com\/(?:shorts\/|watch\?v=)|youtu\.be\/)([A-Za-z0-9_-]{6,})/i);
  if (yt) return { type: 'iframe', src: `https://www.youtube.com/embed/${yt[1]}?autoplay=0&rel=0` };

  if (/\.(mp4|webm|mov)(\?|$)/i.test(raw)) return { type: 'video', src: raw };
  return null;
}

export default function ReelPage() {
  const { reels = [] } = useContentSnapshot();
  const [igReels, setIgReels] = useState([]);

  useEffect(() => {
    let active = true;
    fetch('/api/reels/instagram')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && Array.isArray(data?.reels)) {
          setIgReels(data.reels);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const allReels = useMemo(() => {
    const seen = new Set();
    return [...igReels, ...reels].filter((item) => {
      const key = item.videoUrl || item.url || item.id;
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [igReels, reels]);

  return (
    <main className="min-h-screen bg-[#F7F9FC] px-4 pb-12 pt-[calc(var(--header-h)+24px)] text-[#0F172A]">
      {allReels.length > 0 ? (
        <div className="mx-auto h-[calc(100svh-var(--header-h)-24px)] max-w-[420px] snap-y snap-mandatory space-y-6 overflow-y-auto pb-8 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
          {allReels.map((reel) => {
            const embed = getEmbedInfo(reel.videoUrl || reel.url);
            return (
              <article
                key={reel.id}
                className="relative flex h-[calc(100svh-var(--header-h)-36px)] w-full shrink-0 snap-center flex-col overflow-hidden rounded-[28px] border border-white/15 bg-black shadow-2xl"
              >
                {embed?.type === 'iframe' ? (
                  <iframe
                    src={embed.src}
                    title={reel.title || 'Reel'}
                    className="h-full w-full flex-1 border-0"
                    allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
                    allowFullScreen
                  />
                ) : embed?.type === 'video' ? (
                  <video
                    src={embed.src}
                    poster={reel.cover || reel.image}
                    controls
                    loop
                    playsInline
                    className="h-full w-full flex-1 object-cover"
                  />
                ) : (
                  <a
                    href={reel.videoUrl || reel.url || IG_PROFILE_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="relative block h-full w-full flex-1"
                  >
                    <img
                      src={reel.cover || reel.image || '/logo.png'}
                      alt={reel.title || 'Reel'}
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute inset-0 grid place-items-center bg-black/30">
                      <span className="grid h-16 w-16 place-items-center rounded-full bg-white/95 text-xl text-[#2449A3] shadow-xl">
                        ▶
                      </span>
                    </span>
                  </a>
                )}

                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-5 pt-14">
                  <span className="inline-block rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-blue-200 backdrop-blur-sm">
                    {reel.platform || 'Reel'}
                  </span>
                  <h2 className="mt-2 text-base font-bold leading-snug text-white">
                    {reel.title || reel.name}
                  </h2>
                  {reel.description && (
                    <p className="mt-1 line-clamp-2 text-xs text-slate-300">{reel.description}</p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="mx-auto max-w-[920px] space-y-6">
          <a
            href="https://www.facebook.com/edukittraining"
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between gap-4 rounded-3xl border border-[#E2E8F0] bg-white px-6 py-5 shadow-sm transition hover:-translate-y-0.5 hover:border-[#1877F2]/40 hover:shadow-md"
          >
            <div className="flex items-center gap-4">
              <div className="relative">
                <img src="/logo.png" alt="Edu-Kit Training Center" className="h-12 w-12 rounded-full object-cover ring-2 ring-slate-100" />
                <span className="absolute -bottom-0.5 -right-0.5 grid h-5 w-5 place-items-center rounded-full bg-[#1877F2] text-[11px] font-bold text-white ring-2 ring-white">
                  f
                </span>
              </div>
              <div>
                <h2 className="font-display text-base font-bold text-slate-900">Edu-Kit Training Center</h2>
                <p className="text-xs text-slate-500">facebook.com/edukittraining</p>
              </div>
            </div>
            <span className="shrink-0 rounded-full bg-[#1877F2] px-4 py-2 text-xs font-bold text-white">
              Visit Facebook →
            </span>
          </a>
          <div className="overflow-hidden rounded-3xl border border-[#E2E8F0] bg-white shadow-sm">
            <iframe
              src={IG_PROFILE_EMBED}
              title="Edukit Educational Hub Instagram"
              scrolling="no"
              className="h-[740px] w-full border-0"
              allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
              allowFullScreen
            />
          </div>
        </div>
      )}
    </main>
  );
}
