import { MEDIA } from './kitwosd.js';

export const EVENTS = [
  {
    id: 'web-foundations',
    status: 'upcoming',
    format: 'Workshop',
    title: 'Build Your First Web Portfolio',
    description:
      'A practical workshop to shape your first project into a polished, shareable portfolio.',
    date: '16 January 2027 · 10:00 AM',
    startDate: '2027-01-16',
    endDate: '2027-01-16',
    time: '10:00 AM',
    location: 'Lalitpur · In person',
    image: MEDIA.dualLaptops,
    imageAlt: 'Learners working together around a laptop',
    action: 'Register interest',
    href: '/contact',
  },
  {
    id: 'creative-code-lab',
    status: 'ongoing',
    format: 'Workshop',
    title: 'Digital Skills Studio',
    description:
      'An active, guided learning sprint covering useful digital tools and practical web skills.',
    date: '08–20 December 2026 · In progress',
    startDate: '2026-12-08',
    endDate: '2026-12-20',
    location: 'Kitwosd · Lalitpur',
    image: MEDIA.cohortLab,
    imageAlt: 'A group collaborating during a learning session',
    action: 'Explore courses',
    href: '/courses',
  },
  {
    id: 'digital-confidence',
    status: 'completed',
    format: 'Webinar',
    title: 'Digital Confidence: Everyday Tools',
    description:
      'A sample webinar highlight about choosing useful digital tools and building confident habits.',
    date: '21 November 2026',
    location: 'Online',
    image: MEDIA.studioWide,
    imageAlt: 'A team sharing ideas in a workshop setting',
    action: 'See photo highlights',
    href: '#event-gallery',
  },
  {
    id: 'designing-first-screen',
    status: 'completed',
    format: 'Workshop',
    title: 'Designing for the First Screen',
    description:
      'A sample hands-on session about clear layouts, useful interfaces, and thoughtful design.',
    date: '26 September 2026',
    startDate: '2026-09-26',
    endDate: '2026-09-26',
    location: 'Lalitpur · In person',
    image: MEDIA.tableCollab,
    imageAlt: 'Colleagues discussing ideas around a table',
    action: 'See photo highlights',
    href: '#event-gallery',
  },
  {
    id: 'portfolio-sprint',
    status: 'completed',
    format: 'Workshop',
    title: 'Portfolio Sprint',
    description:
      'A sample workshop highlight focused on shaping project work into a clear portfolio story.',
    date: '14 June 2026',
    startDate: '2026-06-14',
    endDate: '2026-06-14',
    location: 'Kitwosd · Lalitpur',
    image: MEDIA.cohortLab,
    imageAlt: 'Learners collaborating at a shared workspace',
    action: 'See photo highlights',
    href: '#event-gallery',
  },
];

export const EVENT_PHOTOS = [
  {
    id: 'ideas-in-motion',
    title: 'Ideas in motion',
    category: 'Workshop moments',
    image: MEDIA.studioWide,
    imageAlt: 'A team exchanging ideas during a collaborative session',
  },
  {
    id: 'learning-together',
    title: 'Learning together',
    category: 'Learning moments',
    image: MEDIA.cohortLab,
    imageAlt: 'Learners sharing a workspace',
  },
  {
    id: 'shared-perspective',
    title: 'A shared perspective',
    category: 'Community moments',
    image: MEDIA.tableCollab,
    imageAlt: 'Colleagues discussing ideas around a table',
  },
  {
    id: 'hands-on-learning',
    title: 'Hands-on learning',
    category: 'Workshop moments',
    image: MEDIA.dualLaptops,
    imageAlt: 'Learners working through a practical activity',
  },
];

export const EVENT_GALLERIES = {
  'designing-first-screen': ['shared-perspective', 'hands-on-learning'],
  'portfolio-sprint': ['learning-together', 'ideas-in-motion'],
};
