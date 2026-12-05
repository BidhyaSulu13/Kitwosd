export const SITE_INFO = {
  brand: 'Kitwosd',
  address: 'Near Nabil Bank, ललितपुर, Bagmati Province 44700',
  addressHover: 'Open Kitwosd Location in Google Maps',
  mapUrl: 'https://maps.google.com/?q=Kitwosd+IT+Support+Center+Lalitpur',
  email: 'info@kitwosd.com',
  phoneDisplay: '+977 9801095004',
  phoneHref: 'tel:+9779801095004',
  location: 'Near Nabil Bank, ललितपुर, Bagmati Province 44700',
};

/** Verified studio & cohort photography shared across Hero, Projects, and Articles. */
export const MEDIA = {
  studioWide:
    'https://images.pexels.com/photos/6804068/pexels-photo-6804068.jpeg?auto=compress&cs=tinysrgb&w=1600',
  tableCollab:
    'https://images.pexels.com/photos/3183150/pexels-photo-3183150.jpeg?auto=compress&cs=tinysrgb&w=1600',
  dualLaptops:
    'https://images.pexels.com/photos/4974912/pexels-photo-4974912.jpeg?auto=compress&cs=tinysrgb&w=1200',
  cohortLab:
    'https://images.pexels.com/photos/3182812/pexels-photo-3182812.jpeg?auto=compress&cs=tinysrgb&w=1200',
};

export const NAV_ITEMS = [
  { id: 'home', label: 'Home', href: '#home' },
  {
    id: 'services',
    label: 'Services',
    href: '#services',
    panel: {
      heading: 'Engineering & Digital Services',
      summary: 'Custom software, scalable web builds, and digital strategy delivered from Lalitpur.',
      items: [
        {
          id: 'web-dev',
          label: 'Web Development',
          desc: 'Custom websites, responsive UI, e-commerce & CMS platforms.',
          specLabel: 'Stack & Deliverables',
          specValue: 'Custom Web Platforms',
          tags: ['React', 'Laravel', 'E-Commerce', 'CMS'],
          note: 'Performance-tuned builds tailored to business workflows.',
          href: '#services',
        },
        {
          id: 'app-dev',
          label: 'App Development',
          desc: 'Android & iOS mobile products built for daily reliability.',
          specLabel: 'Platforms',
          specValue: 'Mobile Engineering',
          tags: ['Android', 'iOS', 'Flutter', 'REST APIs'],
          note: 'End-to-end architecture from design through store release.',
          href: '#services',
        },
        {
          id: 'digital-marketing',
          label: 'Digital Marketing',
          desc: 'Technical SEO, search campaigns & measurable growth.',
          specLabel: 'Channels',
          specValue: 'Search & Acquisition',
          tags: ['Technical SEO', 'SEM', 'Content', 'Analytics'],
          note: 'Clear reporting focused on qualified local & global reach.',
          href: '#services',
        },
        {
          id: 'cloud-support',
          label: 'Cloud & IT Support',
          desc: 'System automation, cloud setup & ongoing maintenance.',
          specLabel: 'Operations',
          specValue: 'Managed Infrastructure',
          tags: ['Cloud Setup', 'Automation', 'Monitoring', 'Support'],
          note: 'Proactive infrastructure monitoring and technical assistance.',
          href: '#services',
        },
      ],
    },
  },
  {
    id: 'courses',
    label: 'Courses',
    href: '#courses',
    panel: {
      heading: 'Professional IT Training',
      summary: 'Hands-on developer and design tracks guided by practicing engineers.',
      items: [
        {
          id: 'mern',
          label: 'MERN Stack',
          desc: 'Full-stack JavaScript apps from database design to deployment.',
          specLabel: 'Core Curriculum',
          specValue: 'Full-Stack JavaScript',
          tags: ['MongoDB', 'Express', 'React', 'Node.js'],
          note: 'Project-based mentorship building real full-stack applications.',
          href: '#courses',
        },
        {
          id: 'frontend',
          label: 'Frontend Web Development',
          desc: 'Semantic markup, modern styling & interactive React UIs.',
          specLabel: 'Core Curriculum',
          specValue: 'UI Engineering',
          tags: ['HTML5', 'Tailwind CSS', 'JavaScript', 'React'],
          note: 'Responsive layout craft and component-driven architecture.',
          href: '#courses',
        },
        {
          id: 'flutter',
          label: 'Flutter Framework',
          desc: 'Cross-platform mobile apps compiled from a single codebase.',
          specLabel: 'Core Curriculum',
          specValue: 'Cross-Platform Mobile',
          tags: ['Dart', 'Flutter UI', 'State Mgmt', 'APIs'],
          note: 'Build smooth Android and iOS interfaces with live device testing.',
          href: '#courses',
        },
        {
          id: 'design',
          label: 'Graphic Design',
          desc: 'Visual systems, brand identity & digital communication.',
          specLabel: 'Core Curriculum',
          specValue: 'Visual & Brand Craft',
          tags: ['Typography', 'Layout', 'Brand Systems', 'Print & Web'],
          note: 'Practical studio briefs for print, web, and social campaigns.',
          href: '#courses',
        },
        {
          id: 'marketing-track',
          label: 'Digital Marketing',
          desc: 'Search optimization, paid acquisition & campaign analytics.',
          specLabel: 'Core Curriculum',
          specValue: 'Growth & Analytics',
          tags: ['SEO', 'Paid Media', 'Copy', 'Conversion'],
          note: 'Real campaign workflows measured by conversion metrics.',
          href: '#courses',
        },
      ],
    },
  },
  { id: 'blog', label: 'Blog', href: '#blog' },
  { id: 'contact', label: 'Contact', href: '#contact' },
  { id: 'about', label: 'About us', href: '#about' },
];

export const CLIENTS = [
  { id: 'engineering', name: 'XEngineering', sector: 'Industrial Engineering' },
  { id: 'ready2task', name: 'Ready2Task', sector: 'Workforce Platforms' },
  { id: 'nepal-recycle', name: 'Nepal Recycle', sector: 'Sustainability Tech' },
  { id: 'sb', name: 'SB Holdings', sector: 'Enterprise Commerce' },
  { id: 'toronto', name: 'Toronto Study Hub', sector: 'Global Education' },
];

export const PROJECTS = [
  {
    id: 'nepal-recycle',
    category: 'Mobile & Web Platform',
    title: 'Nepal Recycle Mobile App & Web',
    summary:
      'End-to-end pickup scheduling mobile application paired with a logistics dispatch web dashboard built for urban recycling routes.',
    stack: ['Flutter', 'Laravel', 'REST APIs', 'Admin Web'],
    outcome: 'Live collection routing across Kathmandu Valley',
    image: MEDIA.tableCollab,
  },
  {
    id: 'arya-travels',
    category: 'Hospitality & Booking',
    title: 'Arya Travels Digital Portal',
    summary:
      'Custom tour discovery website and inquiry booking workflow engineered for fast international loading and search visibility.',
    stack: ['React', 'Laravel', 'Technical SEO', 'CMS'],
    outcome: 'Unified destination showcase & instant lead capture',
    image: MEDIA.dualLaptops,
  },
  {
    id: 'ready2task-ops',
    category: 'SaaS Workflow',
    title: 'Ready2Task Service Operations',
    summary:
      'Role-based client portal streamlining service requests, status updates, and automated notifications for distributed teams.',
    stack: ['React', 'Node.js', 'MongoDB', 'Cloud Ops'],
    outcome: 'Centralized client ticketing & SLA visibility',
    image: MEDIA.studioWide,
  },
  {
    id: 'kitwosd-lms',
    category: 'EdTech Portal',
    title: 'Kitwosd Cohort Workspace',
    summary:
      'Internal training tracker supporting project reviews, syllabus modules, and hands-on lab submissions across student cohorts.',
    stack: ['React', 'Express', 'MongoDB', 'Tailwind CSS'],
    outcome: 'Structured milestone tracking for academy learners',
    image: MEDIA.cohortLab,
  },
];

export const TEAM_MEMBERS = [
  {
    id: 'sachin',
    initials: 'SM',
    name: 'Sachin Maharjan',
    role: 'Backend Developer',
    focus: 'Laravel · Node.js · API Architecture',
    bio: 'Designs reliable server architectures, database schemas, and high-throughput business integrations.',
  },
  {
    id: 'biplov',
    initials: 'BS',
    name: 'Biplov Sitaula',
    role: 'Full-Stack Web Developer',
    focus: 'React · Next.js · UI Systems',
    bio: 'Leads responsive frontend engineering, motion choreography, and end-to-end production web builds.',
  },
  {
    id: 'dev',
    initials: 'DS',
    name: 'Dev Subedi',
    role: 'Flutter Developer',
    focus: 'Flutter · Dart · Android & iOS',
    bio: 'Builds smooth cross-platform mobile experiences from state architecture through store deployment.',
  },
];

export const MILESTONES = [
  { id: 'exp', target: 6, suffix: '+', label: 'Years of Experience' },
  { id: 'projects', target: 156, suffix: '', label: 'Projects Completed' },
  { id: 'clients', target: 106, suffix: '', label: 'Happy Clients' },
  { id: 'students', target: 33, suffix: '', label: 'Active Cohorts & Teams' },
];

export const ARTICLES = [
  {
    id: 'why-it-partner',
    category: 'Business Strategy',
    date: 'Tech Insights',
    title: 'Why Every Business Needs an IT Company in Nepal',
    excerpt:
      'Modernizing operations with custom web platforms, dependable IT support, and measurable digital reach gives local businesses an unfair compounding edge.',
    readTime: '4 min read',
    image: MEDIA.studioWide,
  },
  {
    id: 'web-mobile-scale',
    category: 'Engineering',
    date: 'Architecture',
    title: 'Shipping Fast Web & Mobile Products From Lalitpur',
    excerpt:
      'How choosing clean API boundaries and cross-platform Flutter + React stacks cuts launch timelines without sacrificing maintainability.',
    readTime: '5 min read',
    image: MEDIA.dualLaptops,
  },
  {
    id: 'career-cohorts',
    category: 'IT Academy',
    date: 'Careers',
    title: 'From Classroom Basics to Production Code Reviews',
    excerpt:
      'Why building real client-grade applications alongside practicing developers bridges the gap between tutorials and your first engineering role.',
    readTime: '3 min read',
    image: MEDIA.cohortLab,
  },
];
