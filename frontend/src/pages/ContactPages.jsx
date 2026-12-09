import ContactForm from '../components/contact/ContactForm';
import StudioPanel from '../components/contact/StudioPanel';

/**
 * Contact page composing the dithered studio testimonial panel and contact form.
 */
export function ContactPage() {
  return (
    <main className="min-h-screen bg-[#F8FAFC] pt-[var(--header-h)] text-[#0F172A]">
      <section className="mx-auto max-w-[1340px] px-4 py-8 sm:px-6 sm:py-12 lg:px-10 lg:py-14">
        <div className="grid overflow-hidden rounded-2xl border border-[#CBD5E1]/90 bg-white shadow-[0_28px_70px_-32px_rgba(15,23,42,0.18)] lg:grid-cols-12">
          <StudioPanel />
          <ContactForm />
        </div>
import { motion } from 'motion/react';
import ContactForm from '../components/contact/ContactForm';
import StudioPanel from '../components/contact/StudioPanel';

const PANEL_EASE = [0.16, 1, 0.3, 1];

/**
 * Contact page composing the animated dithered studio panel and contact form.
 */
export function ContactPage() {
  return (
    <main className="h-[100svh] overflow-hidden bg-[#F8FAFC] pt-[var(--header-h)] text-[#0F172A]">
      <section className="mx-auto flex h-full max-w-[1340px] items-center px-4 py-3 sm:px-6 sm:py-5 lg:px-10 lg:py-6">
        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.99 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.55, ease: PANEL_EASE }}
          className="grid h-full max-h-[760px] w-full grid-rows-[auto_1fr] overflow-hidden rounded-2xl border border-[#CBD5E1]/90 bg-white shadow-[0_28px_70px_-32px_rgba(15,23,42,0.18)] lg:grid-cols-12 lg:grid-rows-1"
        >
          <StudioPanel />
          <ContactForm />
        </motion.div>
      </section>
    </main>
  );
}
