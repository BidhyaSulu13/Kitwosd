import Articles from '../components/home/Articles';
import Clients from '../components/home/Clients';
import Courses from '../components/home/Courses';
import Hero from '../components/home/Hero';
import Newsletter from '../components/home/Newsletter';
import Services from '../components/home/Services';
import Team from '../components/home/Team';

/**
 * Full Kitwosd home landing page ordered in a bright daylight Royal Cobalt cadence.
 */
export default function HomePages({ onSelectSection }) {
  return (
    <main className="bg-[#F8FAFC] pt-[var(--header-h)]">
      <Hero onSelectSection={onSelectSection} />
      <Services />
      <Clients />
      <Team />
      <Courses />
      <Articles onSelectSection={onSelectSection} />
      <Newsletter />
    </main>
  );
}
