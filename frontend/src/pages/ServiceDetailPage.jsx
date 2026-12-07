import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { SERVICES, SITE_INFO } from '../data/kitwosd';

function ServiceCarousel({ service }) {
  const images = service.gallery?.length ? service.gallery : [service.image];
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const imageCount = images.length;

  useEffect(() => {
    if (paused || imageCount < 2) return undefined;

    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % imageCount);
    }, 5000);

    return () => window.clearInterval(timer);
  }, [imageCount, paused]);

  return (
    <div
      role="region"
      aria-label={`${service.label} gallery`}
      aria-roledescription="carousel"
      aria-live="off"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative aspect-[1.4] overflow-hidden rounded-2xl border border-[#CBD5E1]/80 bg-[#E2E8F0] shadow-[0_28px_64px_-32px_rgba(15,23,42,0.3)]"
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.img
          key={images[activeIndex]}
          src={images[activeIndex]}
          alt={`${service.label} project example ${activeIndex + 1}`}
          initial={{ opacity: 0, scale: 1.025 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.55 }}
          className="absolute inset-0 h-full w-full object-cover"
        />
      </AnimatePresence>
    </div>
  );
}

export default function ServiceDetailPage() {
  const { serviceId } = useParams();
  const service = SERVICES.find((item) => item.id === serviceId);

  if (!service) {
    return <Navigate to="/services" replace />;
  }

  const contactHref = `mailto:${SITE_INFO.email}?subject=${encodeURIComponent(
    `Let's discuss ${service.label}`
  )}`;

  return (
    <div className="bg-white pt-[var(--header-h)] text-[#0F172A]">
      <section className="border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-8 sm:px-6 sm:py-12 lg:px-10 lg:py-14">
        <div className="mx-auto max-w-[1340px]">
          <Link
            to="/services"
            className="font-service text-xs font-bold uppercase tracking-[0.1em] text-[#64748B] transition-colors hover:text-[#22409A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A]"
          >
            Back to all services
          </Link>

          <div className="mt-7 grid items-center gap-8 lg:grid-cols-[1fr_0.92fr] lg:gap-14">
            <motion.div
              key={service.id}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <p className="font-display text-xs font-bold uppercase tracking-[0.16em] text-[#22409A]">
                {service.specLabel}
              </p>
              <h1 className="font-service mt-3 text-4xl font-semibold leading-[1.05] tracking-[-0.045em] text-[#0F172A] sm:text-5xl lg:text-6xl">
                {service.label}
              </h1>
              <p className="font-display mt-5 max-w-xl text-base font-medium leading-7 text-[#334155] sm:text-lg">
                {service.desc}
              </p>
              <h2 className="font-service mt-5 text-lg font-semibold text-[#0F172A]">
                {service.aboutHeading}
              </h2>
              <p className="font-sans mt-2 max-w-xl text-[15px] leading-7 text-[#475569]">
                {service.overview}
              </p>
              <div className="mt-4 border-l-2 border-[#93C5FD] pl-4">
                <p className="font-display text-[11px] font-semibold uppercase tracking-[0.1em] text-[#1E3A8A]">
                  What to expect
                </p>
                <p className="font-sans mt-1.5 text-sm leading-6 text-[#475569]">
                  {service.note}
                </p>
              </div>
              <div className="mt-5">
                <p className="font-display text-[11px] font-semibold uppercase tracking-[0.1em] text-[#1E3A8A]">
                  Highlights
                </p>
                <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-2">
                  {service.highlights.map((highlight) => (
                    <li
                      key={highlight}
                      className="font-sans inline-flex items-center gap-2 text-sm leading-6 text-[#475569]"
                    >
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#3B82F6]"
                      />
                      {highlight}
                    </li>
                  ))}
                </ul>
              </div>
              {service.id === 'it-training' ? (
                <Link
                  to="/courses"
                  className="mt-5 inline-flex items-center rounded-xl bg-[#22409A] px-5 py-3 font-service text-sm font-bold text-white transition-colors hover:bg-[#2563EB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A] focus-visible:ring-offset-2"
                >
                  Explore our courses
                </Link>
              ) : (
                <a
                  href={contactHref}
                  className="mt-5 inline-flex items-center rounded-xl bg-[#22409A] px-5 py-3 font-service text-sm font-bold text-white transition-colors hover:bg-[#2563EB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A] focus-visible:ring-offset-2"
                >
                  {service.id === 'it-consultation'
                    ? 'Discuss your IT needs'
                    : 'Discuss your project'}
                </a>
              )}
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, delay: 0.08 }}
              whileHover={{ y: -3, transition: { duration: 0.25 } }}
            >
              <ServiceCarousel key={service.id} service={service} />
            </motion.div>
          </div>
        </div>
      </section>

      <section className="px-4 py-12 sm:px-6 sm:py-16 lg:px-10 lg:py-20">
        <div className="mx-auto grid max-w-[1340px] items-start gap-8 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-12">
          <article className="space-y-14 sm:space-y-16">
            <motion.section
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.1 }}
              transition={{ duration: 0.45 }}
              aria-labelledby="service-includes-heading"
            >
              <div className="mb-7">
                <p className="font-service text-xs font-bold uppercase tracking-[0.16em] text-[#22409A]">
                  What we can help with
                </p>
                <h2
                  id="service-includes-heading"
                  className="font-service mt-2 text-3xl font-semibold tracking-[-0.04em] text-[#0F172A] sm:text-4xl"
                >
                  Services included
                </h2>
                <p className="mt-3 max-w-2xl text-sm leading-6 text-[#64748B]">
                  We’ll shape the work around what you need. Here are the areas
                  we can help you with.
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {service.offerings.map((offering, index) => (
                  <motion.article
                    key={offering.title}
                    initial={{ opacity: 0, y: 14 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{
                      duration: 0.35,
                      delay: (index % 2) * 0.07,
                    }}
                    whileHover={{ y: -3, transition: { duration: 0.2 } }}
                    className="rounded-xl border border-[#E2E8F0] bg-white p-5 transition-colors duration-200 hover:border-[#93C5FD] hover:bg-[#EFF6FF]/70 sm:p-6"
                  >
                    <h3 className="font-service text-base font-semibold leading-6 text-[#0F172A]">
                      {offering.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-6 text-[#64748B]">
                      {offering.description}
                    </p>
                  </motion.article>
                ))}
              </div>
            </motion.section>

            <motion.section
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.1 }}
              transition={{ duration: 0.45 }}
              aria-labelledby="why-kitwosd-heading"
            >
              <div className="mb-7">
                <p className="font-service text-xs font-bold uppercase tracking-[0.16em] text-[#22409A]">
                  A process shaped around the work
                </p>
                <h2
                  id="why-kitwosd-heading"
                  className="font-service mt-2 text-3xl font-semibold tracking-[-0.04em] text-[#0F172A] sm:text-4xl"
                >
                  Why choose Kitwosd for {service.label}?
                </h2>
                <p className="mt-3 max-w-3xl text-sm leading-7 text-[#64748B]">
                  {service.whyChooseIntro}
                </p>
              </div>
              <div className="divide-y divide-[#E2E8F0] border-y border-[#E2E8F0]">
                {service.whyChooseUs.map((reason, index) => (
                  <details
                    key={reason.title}
                    open={index === 0}
                    className="group py-4"
                  >
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-5 rounded-sm text-[#0F172A] transition-colors hover:text-[#22409A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A] [&::-webkit-details-marker]:hidden">
                      <span className="font-service text-base font-semibold leading-6">
                        {reason.title}
                      </span>
                      <svg
                        viewBox="0 0 20 20"
                        aria-hidden="true"
                        className="h-4 w-4 shrink-0 text-[#22409A] transition-transform duration-200 group-open:rotate-180"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="m5 7.5 5 5 5-5" />
                      </svg>
                    </summary>
                    <p className="font-sans mt-3 max-w-3xl pr-8 text-sm leading-7 text-[#64748B]">
                      {reason.description}
                    </p>
                  </details>
                ))}
              </div>
            </motion.section>
          </article>

          <motion.aside
            initial={{ opacity: 0, x: 14 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.45, delay: 0.12 }}
            className="space-y-5 lg:sticky lg:top-32"
          >
            <section className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 sm:p-6">
              <h2 className="font-service text-lg font-semibold text-[#0F172A]">
                Top services
              </h2>
              <div className="mt-3 h-px w-10 bg-[#22409A]" />
              <nav aria-label="Top services" className="mt-4 space-y-1">
                {SERVICES.map((item) => (
                  <Link
                    key={item.id}
                    to={item.href}
                    aria-current={item.id === service.id ? 'page' : undefined}
                    className={`block rounded-lg px-3 py-2.5 text-sm transition-colors duration-200 hover:bg-[#DBEAFE] hover:text-[#1E3A8A] ${
                      item.id === service.id
                        ? 'bg-[#EFF6FF] font-medium text-[#22409A]'
                        : 'text-[#64748B]'
                    }`}
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
            </section>

            <section className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 sm:p-6">
              <h2 className="font-service text-lg font-semibold text-[#0F172A]">
                Tags
              </h2>
              <div className="mt-3 h-px w-10 bg-[#22409A]" />
              <div className="mt-4 flex flex-wrap gap-2">
                {service.detailTags.map((tag) => (
                  <span
                    key={tag}
                    className="font-display rounded-md border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-medium text-[#475569] transition-colors duration-200 hover:border-[#BFDBFE] hover:bg-[#DBEAFE] hover:text-[#1E3A8A]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </section>
          </motion.aside>
        </div>
      </section>
    </div>
  );
}
