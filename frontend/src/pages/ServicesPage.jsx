import { motion } from 'motion/react';
import { Link } from 'react-router-dom';
import { SERVICES, WHY_KITWOSD } from '../data/kitwosd';
import { ArrowRight } from '../components/Primitives';

export default function ServicesPage() {
  return (
    <div className="bg-white pt-[var(--header-h)] text-[#0F172A]">
      <section className="relative overflow-hidden border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-14 sm:px-6 sm:py-18 lg:px-10 lg:py-20">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-32 hidden h-96 w-96 rounded-full border border-[#22409A]/[0.07] lg:block"
        />
        <div className="relative mx-auto flex max-w-[1340px] flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
            className="max-w-3xl"
          >
            <p className="mb-4 font-service text-xs font-bold uppercase tracking-[0.16em] text-[#22409A]">
              Our services
            </p>
            <h1 className="font-service text-4xl font-semibold leading-[1.05] tracking-[-0.045em] text-[#0F172A] sm:text-5xl lg:text-7xl">
              What can we help
              <span className="text-[#22409A]"> you build?</span>
            </h1>
            <p className="mt-5 max-w-xl text-sm leading-6 text-[#64748B]">
              Choose a service to learn how we can help with your next project.
            </p>
          </motion.div>
        </div>
      </section>

      <section
        aria-label="All services"
        className="px-4 py-10 sm:px-6 sm:py-14 lg:px-10 lg:py-18"
      >
        <div className="mx-auto grid max-w-[1340px] gap-5 md:grid-cols-2 lg:grid-cols-3 lg:gap-6">
          {SERVICES.map((service, index) => (
            <motion.article
              key={service.id}
              initial={{ opacity: 0, y: 22 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.45, delay: index * 0.08 }}
              whileHover={{
                y: -8,
                scale: 1.015,
                transition: { type: 'spring', stiffness: 300, damping: 24 },
              }}
              whileTap={{ scale: 0.99 }}
              className="group"
            >
              <Link
                to={service.href}
                className="flex h-full flex-col overflow-hidden rounded-2xl border border-[#CBD5E1]/90 bg-white shadow-[0_20px_52px_-30px_rgba(15,23,42,0.28)] transition-[border-color,box-shadow] duration-300 hover:border-[#22409A]/45 hover:shadow-[0_28px_64px_-28px_rgba(34,64,154,0.24)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22409A] focus-visible:ring-offset-4"
              >
                <div className="relative aspect-[1.45] overflow-hidden bg-[#F1F5F9]">
                  <img
                    src={service.image}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0F172A]/45 via-transparent to-transparent"
                  />
                </div>

                <div className="flex flex-1 flex-col p-5 sm:p-6">
                  <p className="font-service text-[11px] font-bold uppercase tracking-[0.15em] text-[#22409A]">
                    {service.specValue}
                  </p>
                  <h2 className="font-service mt-2 text-2xl font-semibold tracking-[-0.035em] text-[#0F172A] transition-colors group-hover:text-[#22409A]">
                    {service.label}
                  </h2>
                  <p className="mt-3 flex-1 text-sm leading-6 text-[#64748B]">
                    {service.desc}
                  </p>
                  <span className="mt-6 flex items-center justify-between border-t border-[#E2E8F0] pt-4 font-service text-xs font-bold uppercase tracking-[0.09em] text-[#22409A]">
                    <span>View service details</span>
                    <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1.5" />
                  </span>
                </div>
              </Link>
            </motion.article>
          ))}
        </div>
      </section>

      <section
        aria-labelledby="why-kitwosd-heading"
        className="border-t border-[#E2E8F0] bg-[#F8FAFC] px-4 py-12 sm:px-6 sm:py-16 lg:px-10 lg:py-20"
      >
        <div className="mx-auto max-w-[1340px]">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.45 }}
            className="mb-9 max-w-2xl"
          >
            <p className="font-service text-xs font-bold uppercase tracking-[0.16em] text-[#22409A]">
              Good work, built together
            </p>
            <h2
              id="why-kitwosd-heading"
              className="font-service mt-2 text-3xl font-semibold tracking-[-0.04em] text-[#0F172A] sm:text-4xl"
            >
              Why choose Kitwosd?
            </h2>
            <p className="mt-3 text-sm leading-7 text-[#64748B]">
              Every project has its own needs. We bring the right mix of
              planning, skills, and follow-through to help you move from an idea
              to work you can keep building on.
            </p>
          </motion.div>

          <div className="grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {WHY_KITWOSD.map((reason, index) => (
              <motion.article
                key={reason.title}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.4, delay: index * 0.07 }}
                className="border-t border-[#BFDBFE] pt-5"
              >
                <h3 className="font-service text-lg font-semibold text-[#0F172A]">
                  {reason.title}
                </h3>
                <p className="mt-2.5 text-sm leading-7 text-[#64748B]">
                  {reason.description}
                </p>
              </motion.article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
