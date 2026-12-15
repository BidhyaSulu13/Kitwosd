import { Navigate, useParams } from 'react-router-dom';
import { useContentSnapshot } from '../admin/contentStore';
import Catalog from '../components/services/Grid';
import DetailBody from '../components/services/Details';
import DetailHero from '../components/services/Overview';
import Hero from '../components/services/Hero';
import { PaperGrainOverlay } from '../components/services/Effects';
import { SERVICES } from '../data/kitwosd';

/**
 * Services directory page composing the editorial hero, 3-col service grid, and Why Kitwosd section.
 */
export function ServicesPage() {
  return (
    <main className="relative bg-[#F8FAFC] pt-[var(--header-h)] text-[#0F172A]">
      <PaperGrainOverlay />
      <Hero />
      <Catalog />
    </main>
  );
}

/**
 * Service detail page composing the hero gallery carousel, offerings, FAQ, and sidebar.
 */
export function ServiceDetailPage() {
  const { serviceId } = useParams();
  const content = useContentSnapshot();
  const list = Array.isArray(content.services) && content.services.length ? content.services : SERVICES;
  const service = list.find(
    (item) =>
      item.id === serviceId ||
      item.slug === serviceId ||
      String(item.label || item.title || '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '') === String(serviceId).toLowerCase()
  );

  if (!service) {
    return <Navigate to="/services" replace />;
  }

  return (
    <main key={service.id} className="relative bg-white pt-[var(--header-h)] text-[#0F172A]">
      <PaperGrainOverlay />
      <DetailHero service={service} />
      <DetailBody service={service} />
    </main>
  );
}
