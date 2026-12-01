export type SectionId =
  | 'home'
  | 'about'
  | 'skills'
  | 'services'
  | 'projects'
  | 'reviews'
  | 'contact';

export interface SkillItem {
  id: number;
  name: string;
  category: string;
  proficiency: number;
  order: number;
}

export type ProjectType = 'personal' | 'client';
export type ProjectImageFit = 'cover' | 'contain' | 'top';

export interface ProjectItem {
  id: number;
  title: string;
  slug?: string;
  project_type?: ProjectType;
  client_name?: string;
  client_photo_url?: string;
  description: string;
  features?: string[];
  technologies: string[];
  image_url: string;
  gallery_images?: string[];
  image_fit?: ProjectImageFit;
  github_url: string;
  live_url: string;
  instagram_url?: string;
  youtube_url?: string;
  featured: boolean;
  seo_title?: string;
  seo_description?: string;
  created_at: string;
  updated_at?: string;
}

export interface EducationItem {
  id: number;
  degree: string;
  institution: string;
  program_partner: string;
  period: string;
  description: string;
  image_url?: string;
}

export interface AboutSettings {
  eyebrow: string;
  headline: string;
  bio: string;
  focus_areas: string[];
  highlights: string[];
  portrait_url: string;
  bg_image_url: string;
}

export type CutAnimationStyle =
  | 'side-by-side'
  | 'diagonal-cut'
  | 'shutter-cut'
  | 'split-curtain'
  | 'zoom-fade';

export interface SiteImagesConfig {
  gallery: string[];
  home_image: string;
  about_image: string;
  contact_image: string;
  auto_move: boolean;
  interval_ms: number;
  home_speed_ms: number;
  about_speed_ms: number;
  contact_speed_ms: number;
  cut_style: CutAnimationStyle;
}

export interface ReviewItem {
  id: number;
  author_name: string;
  role_or_company: string;
  project_name?: string;
  project_image_url?: string;
  quote: string;
  rating: number;
  avatar_url: string;
  live_url?: string;
  instagram_url?: string;
  youtube_url?: string;
  is_approved: boolean;
  created_at: string;
}

export type ServiceIconName =
  | 'Globe'
  | 'UserCheck'
  | 'Building2'
  | 'LayoutTemplate'
  | 'ServerCog'
  | 'AppWindow'
  | 'RefreshCw'
  | 'Database'
  | 'ShieldCheck';

export interface ServiceItem {
  id: number;
  title: string;
  description: string;
  icon_name: ServiceIconName;
  technologies: string[];
  order: number;
  expert_name?: string;
  expert_role?: string;
  expert_experience?: string;
  expert_image_url?: string;
}

export interface TeamExpertItem {
  id: number;
  name: string;
  role: string;
  experience: string;
  specialty?: string;
  image_url: string;
  order: number;
}

export type PreferredContactMethod = 'email' | 'whatsapp' | 'both';

export interface ContactFormPayload {
  name: string;
  email: string;
  whatsapp_number: string;
  preferred_contact: PreferredContactMethod;
  subject: string;
  message: string;
}

export interface ContactSubmissionResult {
  ok: boolean;
  message: string;
  errors?: Partial<Record<keyof ContactFormPayload, string>>;
  source: 'django' | 'preview';
}

export interface ContactMessageItem {
  id: number;
  name: string;
  email: string;
  whatsapp_number: string;
  preferred_contact: PreferredContactMethod;
  subject: string;
  message: string;
  created_at: string;
  is_read: boolean;
}

export interface AdminAuthStatus {
  configured: boolean;
  needsSetup: boolean;
  authenticated: boolean;
  username?: string;
}

export type SocialPlatformIcon =
  | 'github'
  | 'instagram'
  | 'linkedin'
  | 'youtube'
  | 'whatsapp'
  | 'mail'
  | 'globe'
  | 'link';

export interface SocialLinkItem {
  id: number;
  label: string;
  platform: SocialPlatformIcon;
  url: string;
  order: number;
  is_visible: boolean;
}

export interface PortfolioDataBundle {
  skills: SkillItem[];
  projects: ProjectItem[];
  services: ServiceItem[];
  teamExperts: TeamExpertItem[];
  education: EducationItem[];
  about: AboutSettings;
  siteImages: SiteImagesConfig;
  socialLinks: SocialLinkItem[];
  reviews: ReviewItem[];
  whatsappNumber?: string;
  portraitUrl?: string;
  isDjangoConnected: boolean;
  isStaffAuthenticated: boolean;
}
