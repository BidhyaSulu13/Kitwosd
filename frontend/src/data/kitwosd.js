export const SITE_INFO = {
  brand: 'Kitwosd',
  logo: '/logo.png',
  address: 'Kitwosd IT Support Center, near NMB Bank, Lalitpur 44700',
  addressHover: 'Open Kitwosd Location in Google Maps',
  mapUrl: 'https://maps.google.com/?q=Kitwosd+IT+Support+Center+Lalitpur',
  email: 'info@kitwosd.com',
  phoneDisplay: '+977 9801095004',
  phoneHref: 'tel:+9779801095004',
};

export const ABOUT_SUMMARIES = {
  company:
    'Kitwosd IT Support Center partners closely with businesses across Nepal to deliver custom websites, mobile apps, and digital marketing that solve real problems.',
  edukit:
    'Edu-kit: The Educational Hub offers hands-on IT courses alongside resume building, interview preparation, and job placement support to help students launch real careers in tech.',
};

/** Studio & cohort photography used by Hero.jsx. */
export const MEDIA = {
  studioWide:
    'https://images.pexels.com/photos/6804068/pexels-photo-6804068.jpeg?auto=compress&cs=tinysrgb&w=1600',
  tableCollab:
    'https://images.pexels.com/photos/3183150/pexels-photo-3183150.jpeg?auto=compress&cs=tinysrgb&w=1600',
};

export const WHY_KITWOSD = [
  {
    title: 'Clear Planning & Scope',
    description:
      'We define milestones, timelines, and deliverables upfront so every project moves forward without guesswork.',
  },
  {
    title: 'Modern, Maintainable Code',
    description:
      'Clean architecture across React, Django, and Flutter keeps your product fast and easy to extend.',
  },
  {
    title: 'Direct Local Support',
    description:
      'Work directly with our Lalitpur team for transparent communication, revisions, and ongoing support.',
  },
];

export const SERVICES = [
  {
    id: 'web-development',
    label: 'Web Development',
    desc: 'Dynamic, responsive, user-friendly websites built from scratch or modernized for your brand.',
    specLabel: 'What we build',
    specValue: 'Custom & Responsive Web',
    aboutHeading: 'Websites built for speed and clarity',
    overview:
      'We design and engineer custom business websites, web portals, and full-stack applications tailored to your exact workflows.',
    tags: ['Custom Websites', 'Responsive UI', 'MERN & Django', 'E-Commerce'],
    highlights: ['Responsive across all screens', 'SEO-friendly markup', 'Clean admin & API workflows'],
    offerings: [
      { title: 'Custom Business Websites', description: 'Fast, brand-aligned sites built for clear conversion.' },
      { title: 'Full-Stack Web Apps', description: 'Interactive dashboards and portals powered by MERN or Django.' },
    ],
    whyChooseIntro:
      'Every site we ship balances clean visual craft with maintainable engineering.',
    whyChooseUs: [
      { title: 'Tailored to your brand', description: 'No rigid templates — every layout reflects your identity.' },
      { title: 'Performance & SEO ready', description: 'Structured for fast loading and search visibility.' },
    ],
    detailTags: ['React', 'Django', 'Responsive UI', 'REST APIs', 'E-Commerce'],
    note: 'We work closely with you to reflect your brand identity and deliver a fast experience across desktop, tablet, and mobile.',
    image:
      'https://kitwosd.com/storage/Gallery/serviceimage/bfeDHh6AEQaDFp96zWV7ilnXF2ggxbnj3JaHG6mG.jpg',
    href: '/services/web-development',
  },
  {
    id: 'digital-marketing',
    label: 'Digital Marketing',
    desc: 'Search engine optimization (SEO) and targeted PPC campaigns to reach customers and generate leads.',
    specLabel: 'Channels',
    specValue: 'SEO & Paid Search',
    aboutHeading: 'Measurable growth across search & social',
    overview:
      'We help businesses rank higher organically and run focused paid campaigns that turn local and regional searches into qualified inquiries.',
    tags: ['SEO', 'Google Ads', 'Social Media', 'Lead Generation'],
    highlights: ['Technical & on-page SEO', 'Targeted PPC campaigns', 'Transparent lead tracking'],
    offerings: [
      { title: 'Search Engine Optimization', description: 'Technical audits, keyword strategy, and on-page improvements.' },
      { title: 'Paid Search & Social Ads', description: 'Targeted Google and social campaigns focused on ROI.' },
    ],
    whyChooseIntro:
      'Data-driven execution focused on real customer inquiries rather than vanity metrics.',
    whyChooseUs: [
      { title: 'Local market insight', description: 'Campaigns tuned for audiences across Nepal and beyond.' },
      { title: 'Clear reporting', description: 'Regular updates on rankings, clicks, and conversions.' },
    ],
    detailTags: ['SEO', 'Google Ads', 'Social Media', 'Content Strategy', 'Analytics'],
    note: 'From ranking higher organically to managing targeted search ads, we help businesses of every size grow their online reach.',
    image:
      'https://kitwosd.com/storage/Gallery/serviceimage/bVaJskvgfvqXwUzhLnFo6T6xuGEPF7eBrJkiLi5I.jpg',
    href: '/services/digital-marketing',
  },
  {
    id: 'app-development',
    label: 'App Development',
    desc: 'User-friendly Android and iOS mobile apps built for startups and established businesses alike.',
    specLabel: 'Platforms',
    specValue: 'Android & iOS Apps',
    aboutHeading: 'Mobile products users enjoy every day',
    overview:
      'From initial wireframes to Play Store and App Store delivery, we craft reliable mobile apps powered by Flutter and clean APIs.',
    tags: ['Flutter', 'Android', 'iOS', 'REST APIs'],
    highlights: ['Cross-platform Flutter builds', 'Smooth native-feel UI', 'Reliable API integration'],
    offerings: [
      { title: 'Android & iOS Apps', description: 'Unified Flutter applications with consistent performance.' },
      { title: 'Backend & API Sync', description: 'Secure authentication, notifications, and live data sync.' },
    ],
    whyChooseIntro:
      'Practical mobile engineering focused on reliability, speed, and intuitive user flows.',
    whyChooseUs: [
      { title: 'Single codebase efficiency', description: 'Faster updates across Android and iOS together.' },
      { title: 'End-to-end delivery', description: 'From UI prototyping through testing and store release.' },
    ],
    detailTags: ['Flutter', 'Dart', 'Android', 'iOS', 'REST APIs'],
    note: 'Whether launching your first mobile app or upgrading an existing one, we combine thoughtful design with reliable engineering.',
    image:
      'https://kitwosd.com/storage/Gallery/serviceimage/OjZUb7ZsUQmyjaweAoeo8AyONE3l4SBXdzsqIB7T.jpg',
    href: '/services/app-development',
  },
];

export const COURSES = [
  {
    id: 'mern-stack',
    label: 'MERN Stack Development',
    duration: '3 Months',
    desc: 'Build full-stack web apps using JavaScript across MongoDB, Express.js, React.js, and Node.js.',
    specLabel: 'What you will learn',
    specValue: 'Full-Stack JavaScript',
    tags: ['MongoDB', 'Express.js', 'React.js', 'Node.js'],
    note: 'Master database design, backend APIs, and modern frontends using one language so you can build and deploy real-world apps.',
    image:
      'https://kitwosd.com/storage/Gallery/course/6ogAa7RXocj81CZZsgipPym26XbYT3Oki6acUoMg.jpg',
    href: '/courses/mern-stack',
  },
  {
    id: 'python-django',
    label: 'Web Development With Python & Django',
    duration: '3 Months',
    desc: 'Create scalable web applications with Django models, views, templates, authentication, and deployment.',
    specLabel: 'What you will learn',
    specValue: 'Backend & Full-Stack',
    tags: ['Python', 'Django', 'Authentication', 'Deployment'],
    note: 'Go from setting up Python to managing databases, integrating frontend templates, and shipping production Django apps.',
    image:
      'https://kitwosd.com/storage/Gallery/course/JBxuMe4HTO2CmDFnnVvcPifbKOwVcXAnuGZI4L5B.png',
    href: '/courses/python-django',
  },
  {
    id: 'web-frontend',
    label: 'Web Development Frontend',
    duration: '2 Months',
    desc: 'Learn HTML, CSS, JavaScript, Bootstrap, and React to build responsive sites and web apps.',
    specLabel: 'What you will learn',
    specValue: 'Frontend Engineering',
    tags: ['HTML', 'CSS', 'JavaScript', 'Bootstrap', 'React'],
    note: 'Start from core web fundamentals and finish with fully functional, responsive single-page applications ready to publish online.',
    image:
      'https://kitwosd.com/storage/Gallery/course/vQvibFNRpjMLhbUt66lTQsOA5tfgZuYAzjXukXCW.png',
    href: '/courses/web-frontend',
  },
  {
    id: 'flutter-training',
    label: 'Flutter Framework Training',
    duration: '2.5 Months',
    desc: 'Build cross-platform Android and iOS interfaces from a single Dart codebase with Google Flutter.',
    specLabel: 'What you will learn',
    specValue: 'Mobile Development',
    tags: ['Dart', 'Flutter SDK', 'Android', 'iOS'],
    note: 'Learn how to create smooth, reusable mobile interfaces and integrate Flutter cleanly into real mobile workflows.',
    image:
      'https://kitwosd.com/storage/Gallery/course/gZjplXf4hH28mWNZ8YrsJxZFRg4KUKT3DVtzE4Yn.png',
    href: '/courses/flutter-training',
  },
  {
    id: 'graphics-design',
    label: 'Graphics Design',
    duration: '2 Months',
    desc: 'Master Adobe Photoshop, Illustrator, InDesign, and Figma for branding, print layouts, and UI.',
    specLabel: 'What you will learn',
    specValue: 'Visual & Brand Design',
    tags: ['Photoshop', 'Illustrator', 'InDesign', 'Figma'],
    note: 'Build a strong foundation in color, typography, brand identity, and print/digital design from concept to finished portfolio pieces.',
    image:
      'https://kitwosd.com/storage/Gallery/course/dkthJwqIAMaqzCu2TFz4PyFWGZeR2tyffbmdG1bT.png',
    href: '/courses/graphics-design',
  },
  {
    id: 'digital-marketing-course',
    label: 'Digital Marketing',
    duration: '2 Months',
    desc: 'Hands-on training covering SEO, SEM, content marketing, social media, and e-commerce campaigns.',
    specLabel: 'What you will learn',
    specValue: 'Online Marketing',
    tags: ['SEO', 'SEM', 'Social Media', 'Content & Analytics'],
    note: 'Practice data-driven marketing strategies built for real campaigns and measurable business growth.',
    image:
      'https://kitwosd.com/storage/Gallery/course/o7zBsolPhH5iBefGhRn5emj3hTwPmSgKyK68wEMK.png',
    href: '/courses/digital-marketing-course',
  },
];

export const NAV_ITEMS = [
  { id: 'home', label: 'Home', href: '/' },
  {
    id: 'services',
    label: 'Services',
    href: '/services',
    panel: {
      heading: 'Services we provide',
      summary: 'Custom websites, digital marketing, and mobile apps tailored to your business goals.',
      items: SERVICES,
    },
  },
  {
    id: 'courses',
    label: 'Courses',
    href: '/courses',
    panel: {
      heading: 'Edu-kit IT Training',
      summary: 'Practical developer and design courses in Lalitpur with career and interview support.',
      items: COURSES,
    },
  },
  { id: 'blog', label: 'Blog', href: '/blog' },
  { id: 'contact', label: 'Contact', href: '/contact' },
  { id: 'about', label: 'About us', href: '/about' },
];

export const CLIENTS = [
  {
    id: 'ready2task',
    name: 'Ready2Task',
    url: 'https://ready2task.com/',
    logo: 'https://kitwosd.com/storage/Gallery/business/660145fb20888_1683873077Ready2Task(1).png',
  },
  {
    id: 'naya-naya-khabar',
    name: 'Naya Naya Khabar',
    url: 'https://nayanayakhabar.com/',
    logo: 'https://kitwosd.com/storage/Gallery/business/65f17941606f6_1683873147Ready2Task(2).png',
  },
  {
    id: 'sasto-bazar-nepal',
    name: 'Sasto Bazar Nepal',
    url: 'https://sastobazarnepal.com/',
    logo: 'https://kitwosd.com/storage/Gallery/business/65f1793846de5_1683872553Untitleddesign(5)%20(1).png',
  },
  {
    id: 'toronto-edu-consulting',
    name: 'Toronto Edu Consulting',
    url: 'https://torontoeduconsulting.com.np/',
    logo: 'https://kitwosd.com/storage/Gallery/business/65f1792e8140c_1683872449Untitleddesign(4).png',
  },
  {
    id: 'jagadguru-nepal',
    name: 'Jagadguru Nepal',
    url: 'https://jagadgurunepal.org.np/',
    logo: 'https://kitwosd.com/storage/Gallery/business/65f17925752c9_1683872362Untitleddesign(3).png',
  },
  {
    id: 'pd-engineerings',
    name: 'PD Engineerings',
    url: 'https://pdengineerings.com/',
    logo: 'https://kitwosd.com/storage/Gallery/business/65f1791c0fdec_1683871835Untitleddesign(1).png',
  },
];

export const TEAM_MEMBERS = [
  {
    id: 'aashish',
    name: 'Aashish Kumar Jha',
    role: 'Executive Director',
    skills: ['Leadership', 'Strategy', 'IT Consulting'],
    image:
      'https://kitwosd.com/storage/Gallery/members/B1VvHuj0oa9gFRfMr7KH2bbEoxTGAqxEk6mdASrW.jpg',
  },
  {
    id: 'nita',
    name: 'Nita Jha',
    role: 'Managing Director',
    skills: ['Operations', 'Edu-kit Hub', 'Client Success'],
    image:
      'https://kitwosd.com/storage/Gallery/members/iZQnMUJ4xBxlRx3czEw1ByCvPRGvaPwLkojdzfOX.jpg',
  },
  {
    id: 'bibek',
    name: 'Bibek Dhimal',
    role: 'Project Manager',
    skills: ['Delivery', 'Planning', 'Team Coordination'],
    image:
      'https://kitwosd.com/storage/Gallery/members/iJhHJaWyWE99bHpOYiYKLMfi9EGl0leza2cbWhf5.webp',
  },
  {
    id: 'sachin',
    name: 'Sachin Maharjan',
    role: 'Django Developer',
    skills: ['Python', 'Django', 'Backend APIs'],
    image:
      'https://kitwosd.com/storage/Gallery/members/l9zWmg7z01AXIExmPAm8tean5zs8Dmx5gH6K5yZK.webp',
  },
  {
    id: 'biplav',
    name: 'Biplav Sitaula',
    role: 'MERN Developer',
    skills: ['MongoDB', 'Express', 'React', 'Node.js'],
    image:
      'https://kitwosd.com/storage/Gallery/members/NgMMgAf74fmLbGMQcRTAmME4mgHdaLEj27MGc1zE.webp',
  },
  {
    id: 'dev',
    name: 'Dev Subedi',
    role: 'Flutter Developer',
    skills: ['Flutter', 'Dart', 'Android & iOS'],
    image:
      'https://kitwosd.com/storage/Gallery/members/tGsgpSESVW8Txqdo3P1cavyntCtCwNvAXNjM6C5c.webp',
  },
];

export const MILESTONES = [
  { id: 'exp', target: 6, suffix: '+', label: 'Years of experience' },
  { id: 'solved', target: 156, suffix: '', label: 'IT problems solved' },
  { id: 'clients', target: 106, suffix: '', label: 'Satisfied clients' },
  { id: 'team', target: 33, suffix: '', label: 'Pro team members' },
];

export const ARTICLES = [
  {
    id: 'why-every-business-needs-it',
    category: 'Business & IT',
    date: '12 August 2026',
    title: 'Why Every Business Needs an IT Company in Nepal',
    excerpt:
      'From startups and local retailers to growing enterprises, businesses across Nepal rely on websites, mobile apps, business software, and automation to work smarter and reach more customers.',
    body: [
      'Technology has become an essential part of modern business. From small startups and local retailers to large enterprises, businesses in Nepal are increasingly using websites, mobile applications, business software, cloud services, digital marketing, and automation to improve their operations and reach more customers.',
      'As competition continues to grow, simply having a good product or service is no longer enough. Businesses need the right technology to operate efficiently, provide better customer experiences, protect their data, and scale cleanly.',
      'Partnering with a dependable IT company in Nepal gives teams both the technical foundation and ongoing guidance to grow with confidence.',
    ],
    readTime: '4 min read',
    url: 'https://kitwosd.com/blogdetails/19',
    image:
      'https://kitwosd.com/storage/Gallery/blog/sBJsiiNDpbmrJoUs3Ba229FtvCqT6yLZoDcPtEun.png',
  },
  {
    id: 'it-company-in-nepal',
    category: 'Technology Partner',
    date: '07 July 2026',
    title: 'IT Company in Nepal – Your Trusted Technology Partner',
    excerpt:
      'As Nepal embraces digital transformation, choosing a reliable technical partner helps organizations turn ideas into websites, apps, and sustainable digital products.',
    body: [
      "As Nepal continues its digital transformation, businesses of every size are embracing technology to improve efficiency, reach more customers, and increase profitability. Whether you're a startup, educational institution, healthcare provider, retail business, or enterprise, partnering with the right IT company in Nepal shapes your digital journey.",
      'Kitwosd IT Support Center is dedicated to delivering innovative, reliable, and affordable technology solutions — helping organizations turn ideas into practical digital products across software development, web development, mobile apps, digital marketing, and IT consulting.',
    ],
    readTime: '3 min read',
    url: 'https://kitwosd.com/blogdetails/18',
    image:
      'https://kitwosd.com/storage/Gallery/blog/SLe1qpzAgpYDvsnHBLIvapUqjYYYWWtJdB7T39sA.png',
  },
];
