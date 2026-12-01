import {
  INITIAL_ABOUT,
  INITIAL_EDUCATION,
  INITIAL_PROJECTS,
  INITIAL_REVIEWS,
  INITIAL_SERVICES,
  INITIAL_SITE_IMAGES,
  INITIAL_SKILLS,
  INITIAL_SOCIAL_LINKS,
  INITIAL_TEAM_EXPERTS,
} from '../config/siteConfig';
import type {
  AboutSettings,
  AdminAuthStatus,
  ContactFormPayload,
  ContactMessageItem,
  ContactSubmissionResult,
  EducationItem,
  PortfolioDataBundle,
  ProjectItem,
  ReviewItem,
  ServiceItem,
  SiteImagesConfig,
  SkillItem,
  SocialLinkItem,
  TeamExpertItem,
} from '../types/portfolio';

declare global {
  interface Window {
    __DJANGO_INITIAL_DATA__?: Partial<PortfolioDataBundle>;
  }
}

function getCsrfToken(): string {
  const match = document.cookie.match(/(?:^|;\s*)csrftoken=([^;]+)/);
  if (match) return decodeURIComponent(match[1]);
  const meta = document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]');
  return meta?.content ?? '';
}

function buildAuthHeaders(authToken?: string | null): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-CSRFToken': getCsrfToken(),
    Accept: 'application/json',
  };
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }
  return headers;
}

export async function loadPortfolioBundle(
  authToken?: string | null
): Promise<PortfolioDataBundle> {
  // 1. Hydrate from Django SSR context if rendered inside Django template
  if (typeof window !== 'undefined' && window.__DJANGO_INITIAL_DATA__) {
    const injected = window.__DJANGO_INITIAL_DATA__;
    return {
      skills: injected.skills?.length ? injected.skills : INITIAL_SKILLS,
      projects: injected.projects ?? [],
      services: injected.services ?? INITIAL_SERVICES,
      teamExperts: injected.teamExperts ?? INITIAL_TEAM_EXPERTS,
      education: injected.education?.length ? injected.education : INITIAL_EDUCATION,
      about: injected.about ?? INITIAL_ABOUT,
      siteImages: injected.siteImages ?? INITIAL_SITE_IMAGES,
      socialLinks: injected.socialLinks ?? INITIAL_SOCIAL_LINKS,
      reviews: (injected.reviews ?? []).filter((r) => r.is_approved),
      whatsappNumber: injected.whatsappNumber || '',
      isDjangoConnected: true,
      isStaffAuthenticated: Boolean(injected.isStaffAuthenticated),
    };
  }

  // 2. Fetch live JSON from backend (/api/portfolio/)
  try {
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (authToken) {
      headers.Authorization = `Bearer ${authToken}`;
    }
    const response = await fetch('/api/portfolio/', {
      headers,
      credentials: 'same-origin',
    });
    const contentType = response.headers.get('content-type') || '';
    if (response.ok && contentType.includes('application/json')) {
      const json = (await response.json()) as Partial<PortfolioDataBundle>;
      return {
        skills: json.skills ?? [],
        projects: json.projects ?? [],
        services: json.services ?? INITIAL_SERVICES,
        teamExperts: json.teamExperts ?? INITIAL_TEAM_EXPERTS,
        education: json.education?.length ? json.education : INITIAL_EDUCATION,
        about: json.about ?? INITIAL_ABOUT,
        siteImages: json.siteImages ?? INITIAL_SITE_IMAGES,
        socialLinks: json.socialLinks ?? INITIAL_SOCIAL_LINKS,
        reviews: (json.reviews ?? []).filter((r) => r.is_approved),
        whatsappNumber: json.whatsappNumber || '',
        isDjangoConnected: true,
        isStaffAuthenticated: Boolean(json.isStaffAuthenticated),
      };
    }
  } catch {
    // Standalone static preview fallback
  }

  return {
    skills: INITIAL_SKILLS,
    projects: INITIAL_PROJECTS,
    services: INITIAL_SERVICES,
    teamExperts: INITIAL_TEAM_EXPERTS,
    education: INITIAL_EDUCATION,
    about: INITIAL_ABOUT,
    siteImages: INITIAL_SITE_IMAGES,
    socialLinks: INITIAL_SOCIAL_LINKS,
    reviews: INITIAL_REVIEWS,
    whatsappNumber: '',
    isDjangoConnected: false,
    isStaffAuthenticated: false,
  };
}

export async function submitContactMessage(
  payload: ContactFormPayload,
  isBackendConnected: boolean
): Promise<ContactSubmissionResult> {
  const errors: Partial<Record<keyof ContactFormPayload, string>> = {};
  if (!payload.name.trim()) errors.name = 'Please enter your name.';
  if (!payload.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) {
    errors.email = 'Please enter a valid email address.';
  }

  const rawWhatsapp = payload.whatsapp_number.trim();
  const whatsappDigits = rawWhatsapp.replace(/\D/g, '');
  const requiresWhatsapp =
    payload.preferred_contact === 'whatsapp' || payload.preferred_contact === 'both';

  if (requiresWhatsapp && !whatsappDigits) {
    errors.whatsapp_number = 'Please enter your WhatsApp number for WhatsApp replies.';
  } else if (whatsappDigits && (whatsappDigits.length < 7 || whatsappDigits.length > 15)) {
    errors.whatsapp_number = 'Please enter a valid WhatsApp number (7 to 15 digits).';
  }

  if (!payload.subject.trim()) errors.subject = 'Please enter a subject.';
  if (payload.message.trim().length < 10) {
    errors.message = 'Please enter a message of at least 10 characters.';
  }

  if (Object.keys(errors).length > 0) {
    return {
      ok: false,
      message: 'Please correct the highlighted fields below.',
      errors,
      source: isBackendConnected ? 'django' : 'preview',
    };
  }

  try {
    const response = await fetch('/api/contact/', {
      method: 'POST',
      headers: buildAuthHeaders(),
      credentials: 'same-origin',
      body: JSON.stringify(payload),
    });
    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return {
        ok: false,
        message: 'Backend server is not connected to save submissions.',
        source: 'preview',
      };
    }
    const data = await response.json();
    if (!response.ok) {
      return {
        ok: false,
        message: data.message || 'Unable to send message. Please check your entries.',
        errors: data.errors,
        source: 'django',
      };
    }
    return {
      ok: true,
      message: data.message || 'Thank you. Your message has been saved and delivered.',
      source: 'django',
    };
  } catch {
    return {
      ok: false,
      message: 'Could not reach the backend server. Please try again shortly.',
      source: isBackendConnected ? 'django' : 'preview',
    };
  }
}

export interface PublicReviewSubmissionPayload {
  author_name: string;
  role_or_company: string;
  project_name: string;
  quote: string;
  rating: number;
  avatar_url: string;
  project_image_url: string;
  live_url: string;
  instagram_url: string;
  youtube_url: string;
}

export async function uploadPublicReviewImage(
  file: File
): Promise<{ ok: boolean; url?: string; error?: string }> {
  if (!file.type.startsWith('image/')) {
    return { ok: false, error: 'Please select an image file (PNG, JPG, WEBP, GIF).' };
  }
  if (file.size > 4 * 1024 * 1024) {
    return { ok: false, error: 'Image size must be under 4 MB.' };
  }

  try {
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsDataURL(file);
    });

    const response = await fetch('/api/reviews/upload/', {
      method: 'POST',
      headers: buildAuthHeaders(),
      credentials: 'same-origin',
      body: JSON.stringify({ filename: file.name, dataUrl }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.url) {
      return { ok: false, error: data.error || 'Could not upload image.' };
    }
    return { ok: true, url: data.url };
  } catch {
    return { ok: false, error: 'Unable to upload image to server.' };
  }
}

export async function submitPublicReview(payload: PublicReviewSubmissionPayload): Promise<{
  ok: boolean;
  message: string;
  errors?: Partial<Record<keyof PublicReviewSubmissionPayload, string>>;
}> {
  const errors: Partial<Record<keyof PublicReviewSubmissionPayload, string>> = {};
  if (!payload.author_name.trim()) errors.author_name = 'Please enter your name.';
  if (payload.quote.trim().length < 5) {
    errors.quote = 'Please share at least a few words about your experience or service.';
  }
  if (Object.keys(errors).length > 0) {
    return {
      ok: false,
      message: 'Please correct the highlighted fields.',
      errors,
    };
  }

  try {
    const response = await fetch('/api/reviews/', {
      method: 'POST',
      headers: buildAuthHeaders(),
      credentials: 'same-origin',
      body: JSON.stringify(payload),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      return {
        ok: false,
        message: data.message || 'Unable to submit review. Please check your entries.',
        errors: data.errors,
      };
    }
    return {
      ok: true,
      message:
        data.message ||
        'Thank you! Your review has been submitted and will appear once checked and approved.',
    };
  } catch {
    return {
      ok: false,
      message: 'Could not reach the server. Please try again shortly.',
    };
  }
}

export async function fetchAdminAuthStatus(
  authToken?: string | null
): Promise<AdminAuthStatus> {
  try {
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (authToken) headers.Authorization = `Bearer ${authToken}`;
    const response = await fetch('/api/admin/auth/status/', {
      headers,
      credentials: 'same-origin',
    });
    if (response.ok) {
      return (await response.json()) as AdminAuthStatus;
    }
  } catch {
    // Fallback
  }
  return { configured: true, needsSetup: false, authenticated: false };
}

export async function setupAdminAccount(
  username: string,
  password: string
): Promise<{ ok: boolean; token?: string; username?: string; error?: string }> {
  try {
    const response = await fetch('/api/admin/auth/setup/', {
      method: 'POST',
      headers: buildAuthHeaders(),
      credentials: 'same-origin',
      body: JSON.stringify({ username, password }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      return { ok: false, error: data.error || 'Could not configure admin account.' };
    }
    return { ok: true, token: data.token, username: data.username };
  } catch {
    return { ok: false, error: 'Unable to reach admin setup endpoint.' };
  }
}

export async function loginAdminAccount(
  username: string,
  password: string
): Promise<{ ok: boolean; token?: string; username?: string; error?: string }> {
  try {
    const response = await fetch('/api/admin/auth/login/', {
      method: 'POST',
      headers: buildAuthHeaders(),
      credentials: 'same-origin',
      body: JSON.stringify({ username, password }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      return { ok: false, error: data.error || 'Invalid username or password.' };
    }
    return { ok: true, token: data.token, username: data.username };
  } catch {
    return { ok: false, error: 'Unable to reach admin login endpoint.' };
  }
}

export async function logoutAdminAccount(authToken?: string | null): Promise<void> {
  try {
    await fetch('/api/admin/auth/logout/', {
      method: 'POST',
      headers: buildAuthHeaders(authToken),
      credentials: 'same-origin',
    });
  } catch {
    // Best-effort token revocation
  }
}

export async function fetchAdminDashboard(authToken?: string | null): Promise<{
  ok: boolean;
  skills: SkillItem[];
  projects: ProjectItem[];
  services: ServiceItem[];
  teamExperts: TeamExpertItem[];
  education: EducationItem[];
  about: AboutSettings;
  siteImages: SiteImagesConfig;
  socialLinks: SocialLinkItem[];
  reviews: ReviewItem[];
  contactMessages: ContactMessageItem[];
  error?: string;
}> {
  try {
    const response = await fetch('/api/admin/dashboard/', {
      headers: buildAuthHeaders(authToken),
      credentials: 'same-origin',
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      return {
        ok: false,
        skills: [],
        projects: [],
        services: [],
        teamExperts: [],
        education: INITIAL_EDUCATION,
        about: INITIAL_ABOUT,
        siteImages: INITIAL_SITE_IMAGES,
        socialLinks: INITIAL_SOCIAL_LINKS,
        reviews: [],
        contactMessages: [],
        error: data.error || 'Authorized admin session required.',
      };
    }
    return {
      ok: true,
      skills: data.skills ?? [],
      projects: data.projects ?? [],
      services: data.services ?? [],
      teamExperts: data.teamExperts ?? [],
      education: data.education ?? INITIAL_EDUCATION,
      about: data.about ?? INITIAL_ABOUT,
      siteImages: data.siteImages ?? INITIAL_SITE_IMAGES,
      socialLinks: data.socialLinks ?? INITIAL_SOCIAL_LINKS,
      reviews: data.reviews ?? [],
      contactMessages: data.contactMessages ?? [],
    };
  } catch {
    return {
      ok: false,
      skills: [],
      projects: [],
      services: [],
      teamExperts: [],
      education: INITIAL_EDUCATION,
      about: INITIAL_ABOUT,
      siteImages: INITIAL_SITE_IMAGES,
      socialLinks: INITIAL_SOCIAL_LINKS,
      reviews: [],
      contactMessages: [],
      error: 'Unable to reach admin dashboard API.',
    };
  }
}

export async function syncStaffProject(
  action: 'create' | 'update' | 'delete',
  project: Partial<ProjectItem>,
  authToken?: string | null
): Promise<{ ok: boolean; project?: ProjectItem; error?: string }> {
  try {
    const endpoint =
      action === 'create' ? '/api/admin/projects/' : `/api/admin/projects/${project.id}/`;
    const method = action === 'create' ? 'POST' : action === 'update' ? 'PUT' : 'DELETE';
    const response = await fetch(endpoint, {
      method,
      headers: buildAuthHeaders(authToken),
      credentials: 'same-origin',
      body: action === 'delete' ? undefined : JSON.stringify(project),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      return { ok: false, error: data.error || 'Authorized admin session required.' };
    }
    return { ok: true, project: data.project };
  } catch {
    return { ok: false, error: 'Unable to reach Admin Projects API.' };
  }
}

export async function syncStaffSkill(
  action: 'create' | 'update' | 'delete',
  skill: Partial<SkillItem>,
  authToken?: string | null
): Promise<{ ok: boolean; skill?: SkillItem; error?: string }> {
  try {
    const endpoint =
      action === 'create' ? '/api/admin/skills/' : `/api/admin/skills/${skill.id}/`;
    const method = action === 'create' ? 'POST' : action === 'update' ? 'PUT' : 'DELETE';
    const response = await fetch(endpoint, {
      method,
      headers: buildAuthHeaders(authToken),
      credentials: 'same-origin',
      body: action === 'delete' ? undefined : JSON.stringify(skill),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      return { ok: false, error: data.error || 'Authorized admin session required.' };
    }
    return { ok: true, skill: data.skill };
  } catch {
    return { ok: false, error: 'Unable to reach Admin Skills API.' };
  }
}

export async function uploadAdminImage(
  file: File,
  authToken?: string | null
): Promise<{ ok: boolean; url?: string; error?: string }> {
  if (!file.type.startsWith('image/')) {
    return { ok: false, error: 'Please select an image file (PNG, JPG, WEBP, GIF).' };
  }
  if (file.size > 5 * 1024 * 1024) {
    return { ok: false, error: 'Image size must be under 5 MB.' };
  }

  try {
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsDataURL(file);
    });

    const response = await fetch('/api/admin/upload/', {
      method: 'POST',
      headers: buildAuthHeaders(authToken),
      credentials: 'same-origin',
      body: JSON.stringify({ filename: file.name, dataUrl }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.url) {
      return { ok: false, error: data.error || 'Could not upload image.' };
    }
    return { ok: true, url: data.url };
  } catch {
    return { ok: false, error: 'Unable to upload image to server.' };
  }
}

export async function syncStaffReview(
  action: 'create' | 'update' | 'toggle' | 'delete',
  review: Partial<ReviewItem>,
  authToken?: string | null
): Promise<{ ok: boolean; review?: ReviewItem; error?: string }> {
  try {
    const endpoint =
      action === 'create' ? '/api/admin/reviews/' : `/api/admin/reviews/${review.id}/`;
    const method =
      action === 'create'
        ? 'POST'
        : action === 'update'
          ? 'PUT'
          : action === 'toggle'
            ? 'PATCH'
            : 'DELETE';
    const response = await fetch(endpoint, {
      method,
      headers: buildAuthHeaders(authToken),
      credentials: 'same-origin',
      body:
        action === 'delete'
          ? undefined
          : action === 'toggle'
            ? JSON.stringify({ is_approved: review.is_approved })
            : JSON.stringify(review),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      return { ok: false, error: data.error || 'Authorized admin session required.' };
    }
    return { ok: true, review: data.review };
  } catch {
    return { ok: false, error: 'Unable to update review in Admin API.' };
  }
}

export async function syncStaffReviewApproval(
  review: ReviewItem,
  authToken?: string | null
): Promise<{ ok: boolean; review?: ReviewItem; error?: string }> {
  return syncStaffReview('toggle', review, authToken);
}

export async function syncStaffAbout(
  about: Partial<AboutSettings>,
  authToken?: string | null
): Promise<{ ok: boolean; about?: AboutSettings; error?: string }> {
  try {
    const response = await fetch('/api/admin/about/', {
      method: 'PUT',
      headers: buildAuthHeaders(authToken),
      credentials: 'same-origin',
      body: JSON.stringify(about),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      return { ok: false, error: data.error || 'Authorized admin session required.' };
    }
    return { ok: true, about: data.about };
  } catch {
    return { ok: false, error: 'Unable to update About details.' };
  }
}

export async function syncStaffSiteImages(
  siteImages: Partial<SiteImagesConfig>,
  authToken?: string | null
): Promise<{ ok: boolean; siteImages?: SiteImagesConfig; error?: string }> {
  try {
    const response = await fetch('/api/admin/site-images/', {
      method: 'PUT',
      headers: buildAuthHeaders(authToken),
      credentials: 'same-origin',
      body: JSON.stringify(siteImages),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      return { ok: false, error: data.error || 'Authorized admin session required.' };
    }
    return { ok: true, siteImages: data.siteImages };
  } catch {
    return { ok: false, error: 'Unable to update site images configuration.' };
  }
}

export async function syncStaffEducation(
  action: 'create' | 'update' | 'delete',
  education: Partial<EducationItem>,
  authToken?: string | null
): Promise<{ ok: boolean; education?: EducationItem; error?: string }> {
  try {
    const endpoint =
      action === 'create' ? '/api/admin/education/' : `/api/admin/education/${education.id}/`;
    const method = action === 'create' ? 'POST' : action === 'update' ? 'PUT' : 'DELETE';
    const response = await fetch(endpoint, {
      method,
      headers: buildAuthHeaders(authToken),
      credentials: 'same-origin',
      body: action === 'delete' ? undefined : JSON.stringify(education),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      return { ok: false, error: data.error || 'Authorized admin session required.' };
    }
    return { ok: true, education: data.education };
  } catch {
    return { ok: false, error: 'Unable to update Education details.' };
  }
}

export async function syncStaffService(
  action: 'create' | 'update' | 'delete',
  service: Partial<ServiceItem>,
  authToken?: string | null
): Promise<{ ok: boolean; service?: ServiceItem; error?: string }> {
  try {
    const endpoint =
      action === 'create' ? '/api/admin/services/' : `/api/admin/services/${service.id}/`;
    const method = action === 'create' ? 'POST' : action === 'update' ? 'PUT' : 'DELETE';
    const response = await fetch(endpoint, {
      method,
      headers: buildAuthHeaders(authToken),
      credentials: 'same-origin',
      body: action === 'delete' ? undefined : JSON.stringify(service),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      return { ok: false, error: data.error || 'Authorized admin session required.' };
    }
    return { ok: true, service: data.service };
  } catch {
    return { ok: false, error: 'Unable to reach Admin Services API.' };
  }
}

export async function syncStaffTeamExpert(
  action: 'create' | 'update' | 'delete',
  expert: Partial<TeamExpertItem>,
  authToken?: string | null
): Promise<{ ok: boolean; expert?: TeamExpertItem; error?: string }> {
  try {
    const endpoint =
      action === 'create' ? '/api/admin/experts/' : `/api/admin/experts/${expert.id}/`;
    const method = action === 'create' ? 'POST' : action === 'update' ? 'PUT' : 'DELETE';
    const response = await fetch(endpoint, {
      method,
      headers: buildAuthHeaders(authToken),
      credentials: 'same-origin',
      body: action === 'delete' ? undefined : JSON.stringify(expert),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      return { ok: false, error: data.error || 'Authorized admin session required.' };
    }
    return { ok: true, expert: data.expert };
  } catch {
    return { ok: false, error: 'Unable to reach Admin Team Experts API.' };
  }
}

export async function syncStaffSocialLink(
  action: 'create' | 'update' | 'delete',
  socialLink: Partial<SocialLinkItem>,
  authToken?: string | null
): Promise<{ ok: boolean; socialLink?: SocialLinkItem; error?: string }> {
  try {
    const endpoint =
      action === 'create'
        ? '/api/admin/social-links/'
        : `/api/admin/social-links/${socialLink.id}/`;
    const method = action === 'create' ? 'POST' : action === 'update' ? 'PUT' : 'DELETE';
    const response = await fetch(endpoint, {
      method,
      headers: buildAuthHeaders(authToken),
      credentials: 'same-origin',
      body: action === 'delete' ? undefined : JSON.stringify(socialLink),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      return { ok: false, error: data.error || 'Authorized admin session required.' };
    }
    return { ok: true, socialLink: data.socialLink };
  } catch {
    return { ok: false, error: 'Unable to reach Admin Social Links API.' };
  }
}

export async function syncStaffContact(
  action: 'toggleRead' | 'delete',
  contact: Partial<ContactMessageItem>,
  authToken?: string | null
): Promise<{ ok: boolean; contact?: ContactMessageItem; error?: string }> {
  try {
    const endpoint = `/api/admin/contacts/${contact.id}/`;
    const method = action === 'toggleRead' ? 'PATCH' : 'DELETE';
    const response = await fetch(endpoint, {
      method,
      headers: buildAuthHeaders(authToken),
      credentials: 'same-origin',
      body:
        action === 'delete'
          ? undefined
          : JSON.stringify({ is_read: contact.is_read }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      return { ok: false, error: data.error || 'Authorized admin session required.' };
    }
    return { ok: true, contact: data.contact };
  } catch {
    return { ok: false, error: 'Unable to update contact message.' };
  }
}

export async function downloadAdminProjectZip(
  authToken?: string | null
): Promise<{ ok: boolean; error?: string }> {
  try {
    const headers: Record<string, string> = {};
    if (authToken) {
      headers.Authorization = `Bearer ${authToken}`;
    }
    const response = await fetch('/api/admin/export-zip/', {
      method: 'GET',
      headers,
      credentials: 'same-origin',
    });
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      return { ok: false, error: data.error || 'Authorized admin session required.' };
    }
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'portfolio_important_files.zip';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    return { ok: true };
  } catch {
    return { ok: false, error: 'Unable to download project ZIP archive.' };
  }
}
