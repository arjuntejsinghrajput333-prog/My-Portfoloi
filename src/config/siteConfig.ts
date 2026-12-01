import type {
  AboutSettings,
  EducationItem,
  ProjectItem,
  ReviewItem,
  SectionId,
  ServiceItem,
  SiteImagesConfig,
  SkillItem,
  SocialLinkItem,
  TeamExpertItem,
} from '../types/portfolio';

export const SECTIONS: ReadonlyArray<{
  id: SectionId;
  label: string;
  indexLabel: string;
}> = [
  { id: 'home', label: 'Home', indexLabel: '01' },
  { id: 'about', label: 'About', indexLabel: '02' },
  { id: 'skills', label: 'Skills', indexLabel: '03' },
  { id: 'services', label: 'Services', indexLabel: '04' },
  { id: 'projects', label: 'Projects', indexLabel: '05' },
  { id: 'reviews', label: 'Reviews', indexLabel: '06' },
  { id: 'contact', label: 'Contact', indexLabel: '07' },
];

export const ARJUN_PROFILE = {
  fullName: 'Arjun Rajput',
  role: 'Data Science Student & Python Developer',
  email: 'arjuntejsinghrajput333@gmail.com',
  whatsappNumber: '+91 9876543210',
  githubUrl: 'https://github.com/arjuntejsinghrajput333-prog',
  linkedinUrl: '',
  instagramUrl: '',
  university: 'Mangalayatan University',
  partner: 'Frameboxx 2.0',
  degree: 'B.Voc in Data Science',
  intro:
    'Data Science Student & Python/Django Developer building clean web applications, relational SQL databases, and freelance solutions.',
} as const;

export const WHATSAPP_COUNTRY_CODES = [
  { code: '+91', label: 'IN (+91)' },
  { code: '+1', label: 'US (+1)' },
  { code: '+44', label: 'UK (+44)' },
  { code: '+971', label: 'UAE (+971)' },
  { code: '+61', label: 'AU (+61)' },
  { code: '+65', label: 'SG (+65)' },
] as const;

export function getPortraitUrl(): string {
  return '/assets/aistudio/Stylish_Portrait_with_Dream_Big_Typography-removebg-preview_dd950435.png';
}

export function getContactIllustrationUrl(): string {
  return '/assets/aistudio/download__1__96c0493c.png';
}

export const INITIAL_SKILLS: SkillItem[] = [
  { id: 1, name: 'Python', category: 'Programming', proficiency: 90, order: 1 },
  { id: 2, name: 'Django', category: 'Backend Framework', proficiency: 86, order: 2 },
  { id: 3, name: 'Data Science', category: 'Analytics', proficiency: 84, order: 3 },
  { id: 4, name: 'SQL', category: 'Database', proficiency: 85, order: 4 },
  { id: 5, name: 'Excel', category: 'Data Analysis', proficiency: 88, order: 5 },
  { id: 6, name: 'HTML', category: 'Frontend', proficiency: 92, order: 6 },
  { id: 7, name: 'CSS', category: 'Styling', proficiency: 88, order: 7 },
];

export const INITIAL_ABOUT: AboutSettings = {
  eyebrow: 'About Me',
  headline: 'Building Reliable Web & Data Solutions',
  bio: "I'm Arjun Rajput, a Data Science student and Python developer passionate about turning structured data and backend logic into clean, accessible web applications. My focus spans Python programming, relational SQL querying, Excel analytics, and full-stack Django development.",
  focus_areas: ['Python', 'Data Science', 'Excel', 'SQL', 'Django'],
  highlights: [],
  portrait_url: '/assets/aistudio/Stylish_Portrait_with_Dream_Big_Typography-removebg-preview_dd950435.png',
  bg_image_url: '',
};

export const INITIAL_SITE_IMAGES: SiteImagesConfig = {
  gallery: [],
  home_image: '',
  about_image: '',
  contact_image: '/assets/aistudio/download__1__96c0493c.png',
  auto_move: true,
  interval_ms: 3800,
  home_speed_ms: 3200,
  about_speed_ms: 3800,
  contact_speed_ms: 4400,
  cut_style: 'side-by-side',
};

export function resolveSitePositionImages(
  siteImages: SiteImagesConfig,
  aboutPortraitFallback: string,
  steps: number | { home: number; about: number; contact: number },
  isPlaying: boolean
): {
  homeSrc: string;
  aboutSrc: string;
  contactSrc: string;
  pool: string[];
} {
  const defaultHero = getPortraitUrl();
  const defaultContact = getContactIllustrationUrl();
  const baseHome = siteImages.home_image?.trim() || defaultHero;
  const baseAbout = siteImages.about_image?.trim() || aboutPortraitFallback?.trim() || defaultHero;
  const baseContact = siteImages.contact_image?.trim() || defaultContact;

  const uniqueGallery = Array.from(
    new Set(siteImages.gallery.map((u) => u.trim()).filter(Boolean))
  );

  const pool =
    uniqueGallery.length > 0
      ? uniqueGallery
      : Array.from(new Set([baseHome, baseAbout].filter(Boolean)));

  if (!isPlaying || pool.length <= 1) {
    return {
      homeSrc: uniqueGallery.length > 0 ? siteImages.home_image?.trim() || pool[0] : baseHome,
      aboutSrc: uniqueGallery.length > 0 ? siteImages.about_image?.trim() || pool[1 % pool.length] : baseAbout,
      contactSrc: baseContact,
      pool,
    };
  }

  const homeStep = typeof steps === 'number' ? steps : steps.home;
  const aboutStep = typeof steps === 'number' ? steps : steps.about;
  const len = pool.length;

  return {
    homeSrc: pool[homeStep % len],
    aboutSrc: pool[(aboutStep + 1) % len],
    contactSrc: baseContact,
    pool,
  };
}

export const INITIAL_EDUCATION: EducationItem[] = [
  {
    id: 1,
    degree: 'B.Voc in Data Science',
    institution: 'Mangalayatan University',
    program_partner: 'Through Frameboxx 2.0',
    period: 'Degree Program',
    description:
      'Studying Python programming, Data Science workflows, Excel data analysis, relational SQL databases, and full-stack Django web development.',
    image_url: '',
  },
];

export const INITIAL_SERVICES: ServiceItem[] = [
  {
    id: 1,
    title: 'Website Development',
    icon_name: 'Globe',
    description:
      'Responsive, fast-loading websites engineered with clean semantic markup and modern layouts across desktop and mobile.',
    technologies: ['HTML', 'CSS', 'JavaScript', 'Django'],
    order: 1,
  },
  {
    id: 2,
    title: 'Personal Portfolio Development',
    icon_name: 'UserCheck',
    description:
      'Tailored developer and creative portfolios showcasing projects, skills, education, and direct contact forms.',
    technologies: ['HTML', 'CSS', 'Django', 'SQL'],
    order: 2,
  },
  {
    id: 3,
    title: 'Business Website Development',
    icon_name: 'Building2',
    description:
      'Clear, trustworthy multi-page business websites designed to present services and capture client inquiries reliably.',
    technologies: ['Django', 'HTML', 'CSS', 'SQL'],
    order: 3,
  },
  {
    id: 4,
    title: 'Frontend Development',
    icon_name: 'LayoutTemplate',
    description:
      'Accessible, pixel-aligned interfaces built with CSS Grid, Flexbox, responsive breakpoints, and smooth transitions.',
    technologies: ['HTML5', 'CSS3', 'JavaScript'],
    order: 4,
  },
  {
    id: 5,
    title: 'Python & Django Development',
    icon_name: 'ServerCog',
    description:
      'Structured server-side applications using Python, Django ORM models, forms, authentication, and clean URL routing.',
    technologies: ['Python', 'Django', 'SQL'],
    order: 5,
  },
  {
    id: 6,
    title: 'Web Application Development',
    icon_name: 'AppWindow',
    description:
      'Interactive full-stack web tools integrating dynamic database records, filtering, and validated user workflows.',
    technologies: ['Python', 'Django', 'SQL', 'JavaScript'],
    order: 6,
  },
  {
    id: 7,
    title: 'Website Redesign',
    icon_name: 'RefreshCw',
    description:
      'Refreshing existing websites with improved readability, modern spacing, stronger color contrast, and mobile responsiveness.',
    technologies: ['CSS Grid', 'Flexbox', 'UI Design', 'Django'],
    order: 7,
  },
  {
    id: 8,
    title: 'Database Integration',
    icon_name: 'Database',
    description:
      'Relational database modeling, SQL queries, and connecting dynamic frontend views directly to Django ORM data.',
    technologies: ['SQL', 'Django ORM', 'Python', 'Excel'],
    order: 8,
  },
  {
    id: 9,
    title: 'Admin Dashboard Development',
    icon_name: 'ShieldCheck',
    description:
      'Configured Django Admin workflows to safely add, edit, delete, and moderate projects, skills, services, and reviews.',
    technologies: ['Django Admin', 'Python', 'SQL'],
    order: 9,
  },
];

export const INITIAL_PROJECTS: ProjectItem[] = [];
export const INITIAL_REVIEWS: ReviewItem[] = [];
export const INITIAL_TEAM_EXPERTS: TeamExpertItem[] = [];

export const INITIAL_SOCIAL_LINKS: SocialLinkItem[] = [
  {
    id: 1,
    label: 'GitHub',
    platform: 'github',
    url: ARJUN_PROFILE.githubUrl,
    order: 1,
    is_visible: true,
  },
  {
    id: 2,
    label: 'LinkedIn',
    platform: 'linkedin',
    url: ARJUN_PROFILE.linkedinUrl,
    order: 2,
    is_visible: true,
  },
  {
    id: 3,
    label: 'Instagram',
    platform: 'instagram',
    url: ARJUN_PROFILE.instagramUrl,
    order: 3,
    is_visible: true,
  },
];
