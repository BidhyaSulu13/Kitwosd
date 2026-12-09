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
      </section>
    </main>
  );
}
