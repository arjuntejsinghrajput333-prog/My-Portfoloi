import 'dotenv/config';
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';

type ProjectType = 'personal' | 'client';
type ProjectImageFit = 'cover' | 'contain' | 'top';
type PreferredContactMethod = 'email' | 'whatsapp' | 'both';

interface SkillRecord {
  id: number;
  name: string;
  category: string;
  proficiency: number;
  order: number;
}

interface ProjectRecord {
  id: number;
  title: string;
  slug: string;
  project_type: ProjectType;
  client_name: string;
  client_photo_url: string;
  description: string;
  features: string[];
  technologies: string[];
  image_url: string;
  gallery_images: string[];
  image_fit: ProjectImageFit;
  github_url: string;
  live_url: string;
  instagram_url: string;
  youtube_url: string;
  featured: boolean;
  seo_title: string;
  seo_description: string;
  created_at: string;
  updated_at: string;
}

interface ServiceRecord {
  id: number;
  title: string;
  description: string;
  icon_name: string;
  technologies: string[];
  order: number;
  expert_name?: string;
  expert_role?: string;
  expert_experience?: string;
  expert_image_url?: string;
}

interface TeamExpertRecord {
  id: number;
  name: string;
  role: string;
  experience: string;
  specialty: string;
  image_url: string;
  order: number;
}

interface EducationRecord {
  id: number;
  degree: string;
  institution: string;
  program_partner: string;
  period: string;
  description: string;
  image_url?: string;
}

interface AboutSettingsRecord {
  eyebrow: string;
  headline: string;
  bio: string;
  focus_areas: string[];
  highlights: string[];
  portrait_url: string;
  bg_image_url: string;
}

type CutAnimationStyle =
  | 'side-by-side'
  | 'diagonal-cut'
  | 'shutter-cut'
  | 'split-curtain'
  | 'zoom-fade';

interface SiteImagesRecord {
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

type SocialPlatformIcon =
  | 'github'
  | 'instagram'
  | 'linkedin'
  | 'youtube'
  | 'whatsapp'
  | 'mail'
  | 'globe'
  | 'link';

interface SocialLinkRecord {
  id: number;
  label: string;
  platform: SocialPlatformIcon;
  url: string;
  order: number;
  is_visible: boolean;
}

interface ReviewRecord {
  id: number;
  author_name: string;
  role_or_company: string;
  project_name: string;
  project_image_url: string;
  quote: string;
  rating: number;
  avatar_url: string;
  live_url: string;
  instagram_url: string;
  youtube_url: string;
  is_approved: boolean;
  created_at: string;
}

interface ContactMessageRecord {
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

interface AdminCredentialRecord {
  username: string;
  salt: string;
  passwordHash: string;
  updatedAt: string;
}

interface PortfolioDatabase {
  skills: SkillRecord[];
  projects: ProjectRecord[];
  services: ServiceRecord[];
  teamExperts: TeamExpertRecord[];
  education: EducationRecord[];
  about: AboutSettingsRecord;
  siteImages: SiteImagesRecord;
  socialLinks: SocialLinkRecord[];
  reviews: ReviewRecord[];
  contactMessages: ContactMessageRecord[];
  adminAuth: AdminCredentialRecord | null;
}

interface SessionPayload {
  jti: string;
  sub: string;
  iat: number;
  exp: number;
}

function resolvePort(): number {
  const portFlagIndex = process.argv.indexOf('--port');
  if (portFlagIndex !== -1 && process.argv[portFlagIndex + 1]) {
    const parsedFlag = Number(process.argv[portFlagIndex + 1]);
    if (Number.isFinite(parsedFlag) && parsedFlag > 0) return parsedFlag;
  }
  const envPort = Number(process.env.PORT);
  return Number.isFinite(envPort) && envPort > 0 ? envPort : 3000;
}

const PORT = resolvePort();
const DATA_DIR = path.resolve(process.cwd(), 'data');
const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');
const DB_FILE = path.resolve(DATA_DIR, 'portfolio-db.json');
const SESSION_SECRET =
  process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000;

const revokedTokenIds = new Set<string>();
const failedLoginBuckets = new Map<string, { count: number; resetAt: number }>();
const publicReviewBuckets = new Map<string, { count: number; resetAt: number }>();
const publicUploadBuckets = new Map<string, { count: number; resetAt: number }>();

function checkBucketRateLimit(
  bucket: Map<string, { count: number; resetAt: number }>,
  ip: string,
  maxRequests: number,
  windowMs: number
): boolean {
  const now = Date.now();
  const entry = bucket.get(ip);
  if (!entry || entry.resetAt <= now) {
    bucket.set(ip, { count: 1, resetAt: now + windowMs });
    return false;
  }
  entry.count += 1;
  return entry.count > maxRequests;
}

const DEFAULT_SKILLS: SkillRecord[] = [
  { id: 1, name: 'Python', category: 'Programming', proficiency: 90, order: 1 },
  { id: 2, name: 'Django', category: 'Backend Framework', proficiency: 86, order: 2 },
  { id: 3, name: 'Data Science', category: 'Analytics', proficiency: 84, order: 3 },
  { id: 4, name: 'SQL', category: 'Database', proficiency: 85, order: 4 },
  { id: 5, name: 'Excel', category: 'Data Analysis', proficiency: 88, order: 5 },
  { id: 6, name: 'HTML', category: 'Frontend', proficiency: 92, order: 6 },
  { id: 7, name: 'CSS', category: 'Styling', proficiency: 88, order: 7 },
];

const DEFAULT_ABOUT: AboutSettingsRecord = {
  eyebrow: 'About Me',
  headline: 'Building Reliable Web & Data Solutions',
  bio: "I'm Arjun Rajput, a Data Science student and Python developer passionate about turning structured data and backend logic into clean, accessible web applications. My focus spans Python programming, relational SQL querying, Excel analytics, and full-stack Django development.",
  focus_areas: ['Python', 'Data Science', 'Excel', 'SQL', 'Django'],
  highlights: [],
  portrait_url: '/assets/aistudio/Stylish_Portrait_with_Dream_Big_Typography-removebg-preview_dd950435.png',
  bg_image_url: '',
};

const DEFAULT_SITE_IMAGES: SiteImagesRecord = {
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

const DEFAULT_EDUCATION: EducationRecord[] = [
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

const DEFAULT_SERVICES: ServiceRecord[] = [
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

const DEFAULT_SOCIAL_LINKS: SocialLinkRecord[] = [
  {
    id: 1,
    label: 'GitHub',
    platform: 'github',
    url: 'https://github.com/arjuntejsinghrajput333-prog',
    order: 1,
    is_visible: true,
  },
  {
    id: 2,
    label: 'LinkedIn',
    platform: 'linkedin',
    url: '',
    order: 2,
    is_visible: true,
  },
  {
    id: 3,
    label: 'Instagram',
    platform: 'instagram',
    url: '',
    order: 3,
    is_visible: true,
  },
];

function normalizeSocialPlatform(raw: unknown): SocialPlatformIcon {
  if (
    raw === 'github' ||
    raw === 'instagram' ||
    raw === 'linkedin' ||
    raw === 'youtube' ||
    raw === 'whatsapp' ||
    raw === 'mail' ||
    raw === 'globe' ||
    raw === 'link'
  ) {
    return raw;
  }
  return 'link';
}

function sanitizeSocialUrl(raw: unknown): { valid: boolean; value: string } {
  if (typeof raw !== 'string') return { valid: true, value: '' };
  const trimmed = raw.trim();
  if (!trimmed) return { valid: true, value: '' };
  if (/^mailto:[^\s@]+@[^\s@]+\.[^\s@]+$/i.test(trimmed)) {
    return { valid: true, value: trimmed };
  }
  if (/^tel:[+\d\s()-]{6,25}$/i.test(trimmed)) {
    return { valid: true, value: trimmed };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return { valid: true, value: trimmed };
    }
    return { valid: false, value: '' };
  } catch {
    return { valid: false, value: '' };
  }
}

function normalizeCutStyle(raw: unknown): CutAnimationStyle {
  if (
    raw === 'side-by-side' ||
    raw === 'diagonal-cut' ||
    raw === 'shutter-cut' ||
    raw === 'split-curtain' ||
    raw === 'zoom-fade'
  ) {
    return raw;
  }
  return 'side-by-side';
}

function clampSpeedMs(raw: unknown, fallback: number): number {
  const num = Number(raw);
  if (Number.isFinite(num) && num >= 1200) {
    return Math.min(12000, num);
  }
  return fallback;
}

function createEmptyDb(): PortfolioDatabase {
  return {
    skills: DEFAULT_SKILLS.map((s) => ({ ...s })),
    projects: [],
    services: DEFAULT_SERVICES.map((sv) => ({ ...sv })),
    teamExperts: [],
    education: DEFAULT_EDUCATION.map((ed) => ({ ...ed })),
    about: { ...DEFAULT_ABOUT, focus_areas: [...DEFAULT_ABOUT.focus_areas], highlights: [...DEFAULT_ABOUT.highlights] },
    siteImages: { ...DEFAULT_SITE_IMAGES, gallery: [] },
    socialLinks: DEFAULT_SOCIAL_LINKS.map((sl) => ({ ...sl })),
    reviews: [],
    contactMessages: [],
    adminAuth: null,
  };
}

function readDb(): PortfolioDatabase {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const initial = createEmptyDb();
    writeDb(initial);
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<PortfolioDatabase>;
    const defaults = createEmptyDb();
    const parsedAbout = (parsed.about ?? {}) as Partial<AboutSettingsRecord>;
    const about: AboutSettingsRecord = {
      eyebrow: typeof parsedAbout.eyebrow === 'string' && parsedAbout.eyebrow.trim()
        ? parsedAbout.eyebrow
        : defaults.about.eyebrow,
      headline: typeof parsedAbout.headline === 'string' && parsedAbout.headline.trim()
        ? parsedAbout.headline
        : defaults.about.headline,
      bio: typeof parsedAbout.bio === 'string' && parsedAbout.bio.trim()
        ? parsedAbout.bio
        : defaults.about.bio,
      focus_areas: Array.isArray(parsedAbout.focus_areas)
        ? parsedAbout.focus_areas
        : defaults.about.focus_areas,
      highlights: Array.isArray(parsedAbout.highlights)
        ? parsedAbout.highlights
        : defaults.about.highlights,
      portrait_url: typeof parsedAbout.portrait_url === 'string' && parsedAbout.portrait_url.trim()
        ? parsedAbout.portrait_url
        : defaults.about.portrait_url,
      bg_image_url: typeof parsedAbout.bg_image_url === 'string'
        ? parsedAbout.bg_image_url
        : '',
    };
    const parsedSiteImages = (parsed.siteImages ?? {}) as Partial<SiteImagesRecord>;
    const fallbackInterval = clampSpeedMs(parsedSiteImages.interval_ms, DEFAULT_SITE_IMAGES.interval_ms);
    const siteImages: SiteImagesRecord = {
      gallery: Array.isArray(parsedSiteImages.gallery)
        ? parsedSiteImages.gallery.filter((u): u is string => typeof u === 'string' && Boolean(u.trim()))
        : [],
      home_image: typeof parsedSiteImages.home_image === 'string' ? parsedSiteImages.home_image : '',
      about_image: typeof parsedSiteImages.about_image === 'string' ? parsedSiteImages.about_image : '',
      contact_image: typeof parsedSiteImages.contact_image === 'string' ? parsedSiteImages.contact_image : '',
      auto_move:
        typeof parsedSiteImages.auto_move === 'boolean'
          ? parsedSiteImages.auto_move
          : DEFAULT_SITE_IMAGES.auto_move,
      interval_ms: fallbackInterval,
      home_speed_ms: clampSpeedMs(parsedSiteImages.home_speed_ms, fallbackInterval),
      about_speed_ms: clampSpeedMs(parsedSiteImages.about_speed_ms, fallbackInterval),
      contact_speed_ms: clampSpeedMs(parsedSiteImages.contact_speed_ms, fallbackInterval),
      cut_style: normalizeCutStyle(parsedSiteImages.cut_style),
    };
    return {
      skills: Array.isArray(parsed.skills) ? parsed.skills : defaults.skills,
      projects: Array.isArray(parsed.projects) ? parsed.projects : [],
      services:
        'services' in parsed && Array.isArray(parsed.services)
          ? parsed.services
          : defaults.services,
      teamExperts: Array.isArray(parsed.teamExperts) ? parsed.teamExperts : [],
      education:
        Array.isArray(parsed.education) && parsed.education.length > 0
          ? parsed.education
          : defaults.education,
      about,
      siteImages,
      socialLinks:
        'socialLinks' in parsed && Array.isArray(parsed.socialLinks)
          ? parsed.socialLinks
          : defaults.socialLinks,
      reviews: Array.isArray(parsed.reviews) ? parsed.reviews : [],
      contactMessages: Array.isArray(parsed.contactMessages) ? parsed.contactMessages : [],
      adminAuth:
        parsed.adminAuth &&
        typeof parsed.adminAuth.username === 'string' &&
        typeof parsed.adminAuth.passwordHash === 'string' &&
        typeof parsed.adminAuth.salt === 'string'
          ? parsed.adminAuth
          : null,
    };
  } catch {
    const reset = createEmptyDb();
    writeDb(reset);
    return reset;
  }
}

function writeDb(db: PortfolioDatabase): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tmpFile, DB_FILE);
}

function nextId(items: { id: number }[]): number {
  return items.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1;
}

function slugifyTitle(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function ensureUniqueSlug(
  requestedSlug: string,
  title: string,
  projects: ProjectRecord[],
  excludeId?: number
): string {
  const base = slugifyTitle(requestedSlug || title) || 'project';
  let candidate = base;
  let counter = 2;
  while (
    projects.some((p) => p.slug === candidate && (excludeId === undefined || p.id !== excludeId))
  ) {
    candidate = `${base}-${counter}`;
    counter += 1;
  }
  return candidate;
}

function sanitizeUrl(raw: unknown, allowRelative = false): { valid: boolean; value: string } {
  if (typeof raw !== 'string') return { valid: true, value: '' };
  const trimmed = raw.trim();
  if (!trimmed) return { valid: true, value: '' };
  if (allowRelative && trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return { valid: true, value: trimmed };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return { valid: true, value: trimmed };
    }
    return { valid: false, value: '' };
  } catch {
    return { valid: false, value: '' };
  }
}

function sanitizeGalleryImages(raw: unknown): { valid: boolean; values: string[] } {
  if (!Array.isArray(raw)) return { valid: true, values: [] };
  const cleaned: string[] = [];
  for (const item of raw.slice(0, 10)) {
    const check = sanitizeUrl(item, true);
    if (!check.valid) return { valid: false, values: [] };
    if (check.value && !cleaned.includes(check.value)) {
      cleaned.push(check.value);
    }
  }
  return { valid: true, values: cleaned };
}

function normalizeImageFit(raw: unknown): ProjectImageFit {
  if (raw === 'contain' || raw === 'top') return raw;
  return 'cover';
}

function sha256Buffer(input: string): Buffer {
  return crypto.createHash('sha256').update(input, 'utf-8').digest();
}

function safeEqualStrings(a: string, b: string): boolean {
  return crypto.timingSafeEqual(sha256Buffer(a), sha256Buffer(b));
}

function hashPassword(password: string, saltHex?: string): { salt: string; passwordHash: string } {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const passwordHash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, passwordHash };
}

function verifyScryptPassword(password: string, salt: string, storedHex: string): boolean {
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const stored = Buffer.from(storedHex, 'hex');
    if (derived.length !== stored.length) return false;
    return crypto.timingSafeEqual(derived, stored);
  } catch {
    return false;
  }
}

function signSessionToken(username: string): string {
  const now = Date.now();
  const payload: SessionPayload = {
    jti: crypto.randomBytes(16).toString('hex'),
    sub: username,
    iat: now,
    exp: now + TOKEN_TTL_MS,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');
  return `${payloadB64}.${sig}`;
}

function verifyBearerToken(req: Request): SessionPayload | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, providedSig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');

  const sigA = Buffer.from(providedSig, 'utf-8');
  const sigB = Buffer.from(expectedSig, 'utf-8');
  if (sigA.length !== sigB.length || !crypto.timingSafeEqual(sigA, sigB)) {
    return null;
  }

  try {
    const decoded = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf-8')
    ) as SessionPayload;
    if (!decoded.jti || !decoded.sub || typeof decoded.exp !== 'number') return null;
    if (decoded.exp < Date.now()) return null;
    if (revokedTokenIds.has(decoded.jti)) return null;
    return decoded;
  } catch {
    return null;
  }
}

function hasEnvAdminConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.trim().length > 0);
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const session = verifyBearerToken(req);
  if (!session) {
    res.status(401).json({ error: 'Authorized admin sign-in required.' });
    return;
  }
  (req as Request & { adminSession?: SessionPayload }).adminSession = session;
  next();
}

function getClientIp(req: Request): string {
  return req.ip || req.socket.remoteAddress || 'unknown';
}

function isLoginRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = failedLoginBuckets.get(ip);
  if (!entry) return false;
  if (entry.resetAt <= now) {
    failedLoginBuckets.delete(ip);
    return false;
  }
  return entry.count >= 12;
}

function recordFailedLogin(ip: string): void {
  const now = Date.now();
  const entry = failedLoginBuckets.get(ip);
  if (!entry || entry.resetAt <= now) {
    failedLoginBuckets.set(ip, { count: 1, resetAt: now + 5 * 60 * 1000 });
  } else {
    entry.count += 1;
  }
}

function resolveRequestOrigin(req: Request): string {
  const configured = process.env.APP_URL?.trim().replace(/\/+$/, '');
  if (configured && configured !== 'MY_APP_URL') {
    return configured;
  }
  const host = req.get('host') || `localhost:${PORT}`;
  const proto = req.headers['x-forwarded-proto']?.toString().split(',')[0] || req.protocol || 'http';
  const hostname = host.split(':')[0].toLowerCase();
  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    return `${proto}://${host}`;
  }
  return `https://${host}`;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }

  // Safe image upload endpoint (authenticated admin only)
  app.post(
    '/api/admin/upload/',
    express.json({ limit: '8mb' }),
    requireAdmin,
    (req: Request, res: Response) => {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const dataUrl = typeof body.dataUrl === 'string' ? body.dataUrl.trim() : '';
      const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp|gif);base64,([A-Za-z0-9+/=]+)$/i);
      if (!match) {
        res.status(400).json({
          error: 'Please upload a valid PNG, JPG, WEBP, or GIF image.',
        });
        return;
      }

      const rawExt = match[1].toLowerCase();
      const ext = rawExt === 'jpeg' ? 'jpg' : rawExt;
      const buffer = Buffer.from(match[2], 'base64');
      if (buffer.length === 0 || buffer.length > 5 * 1024 * 1024) {
        res.status(400).json({
          error: 'Image file size must be under 5 MB.',
        });
        return;
      }

      const filename = `${crypto.randomUUID()}.${ext}`;
      const targetPath = path.resolve(UPLOADS_DIR, filename);
      fs.writeFileSync(targetPath, buffer);
      res.status(201).json({ ok: true, url: `/uploads/${filename}` });
    }
  );

  // Rate-limited public image upload endpoint for Customer Review submissions (client photo & project image)
  app.post(
    '/api/reviews/upload/',
    express.json({ limit: '6mb' }),
    (req: Request, res: Response) => {
      const ip = getClientIp(req);
      if (checkBucketRateLimit(publicUploadBuckets, ip, 15, 15 * 60 * 1000)) {
        res.status(429).json({
          error: 'Too many image uploads from this IP. Please wait a few minutes.',
        });
        return;
      }

      const body = (req.body ?? {}) as Record<string, unknown>;
      const dataUrl = typeof body.dataUrl === 'string' ? body.dataUrl.trim() : '';
      const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp|gif);base64,([A-Za-z0-9+/=]+)$/i);
      if (!match) {
        res.status(400).json({
          error: 'Please upload a valid PNG, JPG, WEBP, or GIF image.',
        });
        return;
      }

      const rawExt = match[1].toLowerCase();
      const ext = rawExt === 'jpeg' ? 'jpg' : rawExt;
      const buffer = Buffer.from(match[2], 'base64');
      if (buffer.length === 0 || buffer.length > 4 * 1024 * 1024) {
        res.status(400).json({
          error: 'Image file size must be under 4 MB.',
        });
        return;
      }

      const filename = `${crypto.randomUUID()}.${ext}`;
      const targetPath = path.resolve(UPLOADS_DIR, filename);
      fs.writeFileSync(targetPath, buffer);
      res.status(201).json({ ok: true, url: `/uploads/${filename}` });
    }
  );

  // Serve uploaded images safely
  app.get('/uploads/:filename', (req: Request, res: Response) => {
    const safeName = path.basename(String(req.params.filename || ''));
    if (!/^[a-zA-Z0-9_-]+\.(png|jpg|webp|gif)$/i.test(safeName)) {
      res.status(404).end();
      return;
    }
    const filePath = path.resolve(UPLOADS_DIR, safeName);
    if (!fs.existsSync(filePath)) {
      res.status(404).end();
      return;
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.sendFile(filePath);
  });

  app.use(express.json({ limit: '1mb' }));

  // Public Portfolio API
  app.get('/api/portfolio/', (req: Request, res: Response) => {
    const db = readDb();
    const session = verifyBearerToken(req);
    const sortedSkills = [...db.skills].sort((a, b) => a.order - b.order || a.id - b.id);
    const sortedProjects = [...db.projects].sort(
      (a, b) => Number(b.featured) - Number(a.featured) || b.id - a.id
    );
    const visibleReviews = db.reviews.filter((r) => r.is_approved);

    const sortedServices = [...db.services].sort((a, b) => a.order - b.order || a.id - b.id);
    const sortedExperts = [...db.teamExperts].sort((a, b) => a.order - b.order || a.id - b.id);
    const sortedSocialLinks = [...db.socialLinks].sort((a, b) => a.order - b.order || a.id - b.id);

    res.json({
      skills: sortedSkills,
      projects: sortedProjects,
      services: sortedServices,
      teamExperts: sortedExperts,
      education: db.education,
      about: db.about,
      siteImages: db.siteImages,
      socialLinks: sortedSocialLinks,
      reviews: visibleReviews,
      whatsappNumber: process.env.PORTFOLIO_WHATSAPP_NUMBER?.trim() || '',
      isDjangoConnected: true,
      isStaffAuthenticated: Boolean(session),
    });
  });

  // Public Contact Form Submission -> Persists to server DB so Admin can review it
  app.post('/api/contact/', (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim() : '';
    const whatsapp_number =
      typeof body.whatsapp_number === 'string' ? body.whatsapp_number.trim() : '';
    const preferredRaw =
      typeof body.preferred_contact === 'string' ? body.preferred_contact.trim() : 'email';
    const preferred_contact: PreferredContactMethod =
      preferredRaw === 'whatsapp' || preferredRaw === 'both' ? preferredRaw : 'email';
    const subject = typeof body.subject === 'string' ? body.subject.trim() : '';
    const message = typeof body.message === 'string' ? body.message.trim() : '';

    const errors: Record<string, string> = {};
    if (!name) errors.name = 'Please enter your name.';
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = 'Please enter a valid email address.';
    }
    const digits = whatsapp_number.replace(/\D/g, '');
    if ((preferred_contact === 'whatsapp' || preferred_contact === 'both') && !digits) {
      errors.whatsapp_number = 'Please enter your WhatsApp number for WhatsApp replies.';
    } else if (digits && (digits.length < 7 || digits.length > 15)) {
      errors.whatsapp_number = 'Please enter a valid WhatsApp number (7 to 15 digits).';
    }
    if (!subject) errors.subject = 'Please enter a subject.';
    if (message.length < 10) {
      errors.message = 'Please enter a message of at least 10 characters.';
    }

    if (Object.keys(errors).length > 0) {
      res.status(400).json({
        ok: false,
        message: 'Please correct the highlighted fields.',
        errors,
      });
      return;
    }

    const db = readDb();
    const record: ContactMessageRecord = {
      id: nextId(db.contactMessages),
      name: name.slice(0, 120),
      email: email.slice(0, 180),
      whatsapp_number: whatsapp_number.slice(0, 25),
      preferred_contact,
      subject: subject.slice(0, 200),
      message: message.slice(0, 5000),
      created_at: new Date().toISOString(),
      is_read: false,
    };
    db.contactMessages.unshift(record);
    writeDb(db);

    res.status(201).json({
      ok: true,
      message: 'Thank you! Your message has been saved and delivered to the admin inbox.',
    });
  });

  // Public Customer Review Submission -> Always saved as pending (is_approved=false) for Admin check/edit/approve/delete
  app.post('/api/reviews/', (req: Request, res: Response) => {
    const ip = getClientIp(req);
    if (checkBucketRateLimit(publicReviewBuckets, ip, 10, 15 * 60 * 1000)) {
      res.status(429).json({
        ok: false,
        message: 'Too many review submissions. Please wait a few minutes and try again.',
      });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const author_name = typeof body.author_name === 'string' ? body.author_name.trim() : '';
    const role_or_company =
      typeof body.role_or_company === 'string' ? body.role_or_company.trim() : '';
    const project_name = typeof body.project_name === 'string' ? body.project_name.trim() : '';
    const quote = typeof body.quote === 'string' ? body.quote.trim() : '';
    const rating = Math.min(5, Math.max(1, Number(body.rating) || 5));

    const errors: Record<string, string> = {};
    if (!author_name) errors.author_name = 'Please enter your name.';
    if (quote.length < 5) {
      errors.quote = 'Please write at least 5 characters about your experience or service.';
    }

    const avatarCheck = sanitizeUrl(body.avatar_url, true);
    const projectImageCheck = sanitizeUrl(body.project_image_url, true);
    const liveCheck = sanitizeUrl(body.live_url, false);
    const instagramCheck = sanitizeUrl(body.instagram_url, false);
    const youtubeCheck = sanitizeUrl(body.youtube_url, false);

    if (!avatarCheck.valid) errors.avatar_url = 'Client photo URL must be valid (http/https or uploaded).';
    if (!projectImageCheck.valid) errors.project_image_url = 'Project image URL must be valid (http/https or uploaded).';
    if (!liveCheck.valid) errors.live_url = 'Live link must start with http:// or https://.';
    if (!instagramCheck.valid) errors.instagram_url = 'Instagram link must start with http:// or https://.';
    if (!youtubeCheck.valid) errors.youtube_url = 'YouTube link must start with http:// or https://.';

    if (Object.keys(errors).length > 0) {
      res.status(400).json({
        ok: false,
        message: 'Please correct the highlighted fields.',
        errors,
      });
      return;
    }

    const db = readDb();
    const review: ReviewRecord = {
      id: nextId(db.reviews),
      author_name: author_name.slice(0, 120),
      role_or_company: role_or_company.slice(0, 160),
      project_name: project_name.slice(0, 160),
      project_image_url: projectImageCheck.value,
      quote: quote.slice(0, 2000),
      rating,
      avatar_url: avatarCheck.value,
      live_url: liveCheck.value,
      instagram_url: instagramCheck.value,
      youtube_url: youtubeCheck.value,
      is_approved: false,
      created_at: new Date().toISOString().slice(0, 10),
    };

    db.reviews.unshift(review);
    writeDb(db);
    res.status(201).json({
      ok: true,
      message: 'Thank you! Your review has been submitted and will appear once checked and approved.',
    });
  });

  // Admin Auth Status
  app.get('/api/admin/auth/status/', (req: Request, res: Response) => {
    const db = readDb();
    const envConfigured = hasEnvAdminConfigured();
    const configured = envConfigured || Boolean(db.adminAuth);
    const session = verifyBearerToken(req);

    res.json({
      configured,
      needsSetup: !configured,
      authenticated: Boolean(session),
      username: session?.sub,
    });
  });

  // One-time Admin First-Run Claim/Setup (only when no env passcode & no stored hash exist)
  app.post('/api/admin/auth/setup/', (req: Request, res: Response) => {
    const db = readDb();
    if (hasEnvAdminConfigured() || db.adminAuth) {
      res.status(409).json({
        ok: false,
        error: 'Admin credentials are already configured on the server.',
      });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const username = typeof body.username === 'string' ? body.username.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (username.length < 2 || username.length > 60) {
      res.status(400).json({ ok: false, error: 'Username must be between 2 and 60 characters.' });
      return;
    }
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ ok: false, error: 'Password must be at least 8 characters.' });
      return;
    }

    const { salt, passwordHash } = hashPassword(password);
    db.adminAuth = {
      username,
      salt,
      passwordHash,
      updatedAt: new Date().toISOString(),
    };
    writeDb(db);

    const token = signSessionToken(username);
    res.status(201).json({ ok: true, token, username });
  });

  // Admin Login
  app.post('/api/admin/auth/login/', (req: Request, res: Response) => {
    const ip = getClientIp(req);
    if (isLoginRateLimited(ip)) {
      res.status(429).json({
        ok: false,
        error: 'Too many failed login attempts. Please wait 5 minutes and try again.',
      });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const username = typeof body.username === 'string' ? body.username.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!username || !password) {
      res.status(400).json({ ok: false, error: 'Username and password are required.' });
      return;
    }

    const db = readDb();
    const envPass = process.env.ADMIN_PASSWORD?.trim();
    const envUser = process.env.ADMIN_USERNAME?.trim();

    let isValid = false;
    if (envPass) {
      const userMatches = envUser ? safeEqualStrings(username, envUser) : true;
      const passMatches = safeEqualStrings(password, envPass);
      isValid = userMatches && passMatches;
    } else if (db.adminAuth) {
      const userMatches = safeEqualStrings(username, db.adminAuth.username);
      const passMatches = verifyScryptPassword(
        password,
        db.adminAuth.salt,
        db.adminAuth.passwordHash
      );
      isValid = userMatches && passMatches;
    } else {
      res.status(400).json({
        ok: false,
        error: 'Admin setup is not complete yet. Please complete first-run setup.',
      });
      return;
    }

    if (!isValid) {
      recordFailedLogin(ip);
      res.status(401).json({ ok: false, error: 'Invalid username or password.' });
      return;
    }

    failedLoginBuckets.delete(ip);
    const token = signSessionToken(username);
    res.json({ ok: true, token, username });
  });

  // Admin Logout
  app.post('/api/admin/auth/logout/', (req: Request, res: Response) => {
    const session = verifyBearerToken(req);
    if (session) {
      revokedTokenIds.add(session.jti);
    }
    res.json({ ok: true });
  });

  // Protected Admin Dashboard Bundle (all skills, projects, reviews including unapproved, contact messages)
  app.get('/api/admin/dashboard/', requireAdmin, (_req: Request, res: Response) => {
    const db = readDb();
    res.json({
      skills: [...db.skills].sort((a, b) => a.order - b.order || a.id - b.id),
      projects: [...db.projects].sort(
        (a, b) => Number(b.featured) - Number(a.featured) || b.id - a.id
      ),
      services: [...db.services].sort((a, b) => a.order - b.order || a.id - b.id),
      teamExperts: [...db.teamExperts].sort((a, b) => a.order - b.order || a.id - b.id),
      education: [...db.education],
      about: db.about,
      siteImages: db.siteImages,
      socialLinks: [...db.socialLinks].sort((a, b) => a.order - b.order || a.id - b.id),
      reviews: [...db.reviews].sort((a, b) => b.id - a.id),
      contactMessages: [...db.contactMessages].sort((a, b) => b.id - a.id),
    });
  });

  // Admin Projects CRUD
  app.post('/api/admin/projects/', requireAdmin, (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const description = typeof body.description === 'string' ? body.description.trim() : '';

    if (!title || !description) {
      res.status(400).json({ error: 'Project title and description are required.' });
      return;
    }

    const imageCheck = sanitizeUrl(body.image_url, true);
    const galleryCheck = sanitizeGalleryImages(body.gallery_images);
    const clientPhotoCheck = sanitizeUrl(body.client_photo_url, true);
    const githubCheck = sanitizeUrl(body.github_url, false);
    const liveCheck = sanitizeUrl(body.live_url, false);
    const instagramCheck = sanitizeUrl(body.instagram_url, false);
    const youtubeCheck = sanitizeUrl(body.youtube_url, false);
    if (
      !imageCheck.valid ||
      !galleryCheck.valid ||
      !clientPhotoCheck.valid ||
      !githubCheck.valid ||
      !liveCheck.valid ||
      !instagramCheck.valid ||
      !youtubeCheck.valid
    ) {
      res.status(400).json({
        error: 'Project links and external image URLs must use http:// or https://.',
      });
      return;
    }

    const db = readDb();
    const today = new Date().toISOString().slice(0, 10);
    const rawTechs = body.technologies;
    const technologies = Array.isArray(rawTechs)
      ? rawTechs.map((t) => String(t).trim()).filter(Boolean)
      : typeof rawTechs === 'string'
        ? rawTechs
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean)
        : [];
    const rawFeatures = body.features;
    const features = Array.isArray(rawFeatures)
      ? rawFeatures.map((f) => String(f).trim()).filter(Boolean)
      : typeof rawFeatures === 'string'
        ? rawFeatures
            .split(/\r?\n/)
            .map((f) => f.trim())
            .filter(Boolean)
        : [];

    const projectType: ProjectType = body.project_type === 'client' ? 'client' : 'personal';
    const clientName =
      typeof body.client_name === 'string' ? body.client_name.trim().slice(0, 120) : '';

    const requestedSlug = typeof body.slug === 'string' ? body.slug.trim() : '';
    const project: ProjectRecord = {
      id: nextId(db.projects),
      title: title.slice(0, 200),
      slug: ensureUniqueSlug(requestedSlug, title, db.projects),
      project_type: projectType,
      client_name: projectType === 'client' ? clientName : '',
      client_photo_url: projectType === 'client' ? clientPhotoCheck.value : '',
      description,
      features,
      technologies: technologies.length > 0 ? technologies : ['Python', 'Django'],
      image_url: imageCheck.value,
      gallery_images: galleryCheck.values,
      image_fit: normalizeImageFit(body.image_fit),
      github_url: githubCheck.value,
      live_url: liveCheck.value,
      instagram_url: instagramCheck.value,
      youtube_url: youtubeCheck.value,
      featured: Boolean(body.featured),
      seo_title: typeof body.seo_title === 'string' ? body.seo_title.trim().slice(0, 160) : '',
      seo_description:
        typeof body.seo_description === 'string' ? body.seo_description.trim().slice(0, 300) : '',
      created_at: today,
      updated_at: today,
    };

    db.projects.unshift(project);
    writeDb(db);
    res.status(201).json({ ok: true, project });
  });

  app.put('/api/admin/projects/:pk/', requireAdmin, (req: Request, res: Response) => {
    const id = Number(req.params.pk);
    const db = readDb();
    const index = db.projects.findIndex((p) => p.id === id);
    if (index === -1) {
      res.status(404).json({ error: 'Project not found.' });
      return;
    }

    const existing = db.projects[index];
    const body = (req.body ?? {}) as Record<string, unknown>;
    const title = typeof body.title === 'string' ? body.title.trim() : existing.title;
    const description =
      typeof body.description === 'string' ? body.description.trim() : existing.description;

    if (!title || !description) {
      res.status(400).json({ error: 'Project title and description are required.' });
      return;
    }

    const imageCheck =
      'image_url' in body ? sanitizeUrl(body.image_url, true) : { valid: true, value: existing.image_url };
    const galleryCheck =
      'gallery_images' in body
        ? sanitizeGalleryImages(body.gallery_images)
        : { valid: true, values: existing.gallery_images || [] };
    const clientPhotoCheck =
      'client_photo_url' in body
        ? sanitizeUrl(body.client_photo_url, true)
        : { valid: true, value: existing.client_photo_url || '' };
    const githubCheck =
      'github_url' in body ? sanitizeUrl(body.github_url, false) : { valid: true, value: existing.github_url };
    const liveCheck =
      'live_url' in body ? sanitizeUrl(body.live_url, false) : { valid: true, value: existing.live_url };
    const instagramCheck =
      'instagram_url' in body
        ? sanitizeUrl(body.instagram_url, false)
        : { valid: true, value: existing.instagram_url || '' };
    const youtubeCheck =
      'youtube_url' in body
        ? sanitizeUrl(body.youtube_url, false)
        : { valid: true, value: existing.youtube_url || '' };

    if (
      !imageCheck.valid ||
      !galleryCheck.valid ||
      !clientPhotoCheck.valid ||
      !githubCheck.valid ||
      !liveCheck.valid ||
      !instagramCheck.valid ||
      !youtubeCheck.valid
    ) {
      res.status(400).json({
        error: 'Project links and external image URLs must use http:// or https://.',
      });
      return;
    }

    const rawTechs = body.technologies;
    const technologies =
      rawTechs === undefined
        ? existing.technologies
        : Array.isArray(rawTechs)
          ? rawTechs.map((t) => String(t).trim()).filter(Boolean)
          : typeof rawTechs === 'string'
            ? rawTechs
                .split(',')
                .map((t) => t.trim())
                .filter(Boolean)
            : existing.technologies;

    const rawFeatures = body.features;
    const features =
      rawFeatures === undefined
        ? existing.features
        : Array.isArray(rawFeatures)
          ? rawFeatures.map((f) => String(f).trim()).filter(Boolean)
          : typeof rawFeatures === 'string'
            ? rawFeatures
                .split(/\r?\n/)
                .map((f) => f.trim())
                .filter(Boolean)
            : existing.features;

    const projectType: ProjectType =
      body.project_type === 'client'
        ? 'client'
        : body.project_type === 'personal'
          ? 'personal'
          : existing.project_type;
    const clientName =
      typeof body.client_name === 'string'
        ? body.client_name.trim().slice(0, 120)
        : existing.client_name;

    const requestedSlug =
      typeof body.slug === 'string' && body.slug.trim() ? body.slug.trim() : existing.slug;

    const updated: ProjectRecord = {
      ...existing,
      title: title.slice(0, 200),
      slug: ensureUniqueSlug(requestedSlug, title, db.projects, id),
      project_type: projectType,
      client_name: projectType === 'client' ? clientName : '',
      client_photo_url: projectType === 'client' ? clientPhotoCheck.value : '',
      description,
      features,
      technologies: technologies.length > 0 ? technologies : ['Python', 'Django'],
      image_url: imageCheck.value,
      gallery_images: galleryCheck.values,
      image_fit:
        'image_fit' in body ? normalizeImageFit(body.image_fit) : existing.image_fit || 'cover',
      github_url: githubCheck.value,
      live_url: liveCheck.value,
      instagram_url: instagramCheck.value,
      youtube_url: youtubeCheck.value,
      featured: 'featured' in body ? Boolean(body.featured) : existing.featured,
      seo_title:
        typeof body.seo_title === 'string'
          ? body.seo_title.trim().slice(0, 160)
          : existing.seo_title,
      seo_description:
        typeof body.seo_description === 'string'
          ? body.seo_description.trim().slice(0, 300)
          : existing.seo_description,
      updated_at: new Date().toISOString().slice(0, 10),
    };

    db.projects[index] = updated;
    writeDb(db);
    res.json({ ok: true, project: updated });
  });

  app.delete('/api/admin/projects/:pk/', requireAdmin, (req: Request, res: Response) => {
    const id = Number(req.params.pk);
    const db = readDb();
    const before = db.projects.length;
    db.projects = db.projects.filter((p) => p.id !== id);
    if (db.projects.length === before) {
      res.status(404).json({ error: 'Project not found.' });
      return;
    }
    writeDb(db);
    res.json({ ok: true });
  });

  // Admin Skills CRUD
  app.post('/api/admin/skills/', requireAdmin, (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const category =
      typeof body.category === 'string' && body.category.trim()
        ? body.category.trim()
        : 'Technical Skill';
    const proficiency = Math.min(100, Math.max(10, Number(body.proficiency) || 85));

    if (!name) {
      res.status(400).json({ error: 'Skill name is required.' });
      return;
    }

    const db = readDb();
    const order =
      Number.isFinite(Number(body.order)) && Number(body.order) > 0
        ? Number(body.order)
        : db.skills.length + 1;

    const skill: SkillRecord = {
      id: nextId(db.skills),
      name: name.slice(0, 100),
      category: category.slice(0, 100),
      proficiency,
      order,
    };
    db.skills.push(skill);
    writeDb(db);
    res.status(201).json({ ok: true, skill });
  });

  app.put('/api/admin/skills/:pk/', requireAdmin, (req: Request, res: Response) => {
    const id = Number(req.params.pk);
    const db = readDb();
    const index = db.skills.findIndex((s) => s.id === id);
    if (index === -1) {
      res.status(404).json({ error: 'Skill not found.' });
      return;
    }

    const existing = db.skills[index];
    const body = (req.body ?? {}) as Record<string, unknown>;
    const name = typeof body.name === 'string' ? body.name.trim() : existing.name;
    if (!name) {
      res.status(400).json({ error: 'Skill name is required.' });
      return;
    }

    const updated: SkillRecord = {
      ...existing,
      name: name.slice(0, 100),
      category:
        typeof body.category === 'string' && body.category.trim()
          ? body.category.trim().slice(0, 100)
          : existing.category,
      proficiency:
        body.proficiency !== undefined
          ? Math.min(100, Math.max(10, Number(body.proficiency) || existing.proficiency))
          : existing.proficiency,
      order:
        body.order !== undefined && Number.isFinite(Number(body.order))
          ? Math.max(0, Number(body.order))
          : existing.order,
    };

    db.skills[index] = updated;
    writeDb(db);
    res.json({ ok: true, skill: updated });
  });

  app.delete('/api/admin/skills/:pk/', requireAdmin, (req: Request, res: Response) => {
    const id = Number(req.params.pk);
    const db = readDb();
    const before = db.skills.length;
    db.skills = db.skills.filter((s) => s.id !== id);
    if (db.skills.length === before) {
      res.status(404).json({ error: 'Skill not found.' });
      return;
    }
    writeDb(db);
    res.json({ ok: true });
  });

  // Admin Services CRUD (with optional assigned Team Expert details & image)
  app.post('/api/admin/services/', requireAdmin, (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const description = typeof body.description === 'string' ? body.description.trim() : '';
    const icon_name =
      typeof body.icon_name === 'string' && body.icon_name.trim()
        ? body.icon_name.trim()
        : 'Globe';

    if (!title || !description) {
      res.status(400).json({ error: 'Service title and description are required.' });
      return;
    }

    const expertImgCheck = sanitizeUrl(body.expert_image_url, true);
    if (!expertImgCheck.valid) {
      res.status(400).json({ error: 'Expert photo URL must be valid (http/https or uploaded).' });
      return;
    }

    const rawTechs = body.technologies;
    const technologies = Array.isArray(rawTechs)
      ? rawTechs.map((t) => String(t).trim()).filter(Boolean)
      : typeof rawTechs === 'string'
        ? rawTechs
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean)
        : [];

    const db = readDb();
    const order =
      Number.isFinite(Number(body.order)) && Number(body.order) > 0
        ? Number(body.order)
        : db.services.length + 1;

    const service: ServiceRecord = {
      id: nextId(db.services),
      title: title.slice(0, 140),
      description: description.slice(0, 1000),
      icon_name,
      technologies: technologies.length > 0 ? technologies : ['Python', 'Django'],
      order,
      expert_name: typeof body.expert_name === 'string' ? body.expert_name.trim().slice(0, 120) : '',
      expert_role: typeof body.expert_role === 'string' ? body.expert_role.trim().slice(0, 120) : '',
      expert_experience:
        typeof body.expert_experience === 'string'
          ? body.expert_experience.trim().slice(0, 100)
          : '',
      expert_image_url: expertImgCheck.value,
    };

    db.services.push(service);
    writeDb(db);
    res.status(201).json({ ok: true, service });
  });

  app.put('/api/admin/services/:pk/', requireAdmin, (req: Request, res: Response) => {
    const id = Number(req.params.pk);
    const db = readDb();
    const index = db.services.findIndex((sv) => sv.id === id);
    if (index === -1) {
      res.status(404).json({ error: 'Service not found.' });
      return;
    }

    const existing = db.services[index];
    const body = (req.body ?? {}) as Record<string, unknown>;
    const title = typeof body.title === 'string' ? body.title.trim() : existing.title;
    const description =
      typeof body.description === 'string' ? body.description.trim() : existing.description;

    if (!title || !description) {
      res.status(400).json({ error: 'Service title and description are required.' });
      return;
    }

    const expertImgCheck =
      'expert_image_url' in body
        ? sanitizeUrl(body.expert_image_url, true)
        : { valid: true, value: existing.expert_image_url || '' };
    if (!expertImgCheck.valid) {
      res.status(400).json({ error: 'Expert photo URL must be valid (http/https or uploaded).' });
      return;
    }

    const rawTechs = body.technologies;
    const technologies =
      rawTechs === undefined
        ? existing.technologies
        : Array.isArray(rawTechs)
          ? rawTechs.map((t) => String(t).trim()).filter(Boolean)
          : typeof rawTechs === 'string'
            ? rawTechs
                .split(',')
                .map((t) => t.trim())
                .filter(Boolean)
            : existing.technologies;

    const updated: ServiceRecord = {
      ...existing,
      title: title.slice(0, 140),
      description: description.slice(0, 1000),
      icon_name:
        typeof body.icon_name === 'string' && body.icon_name.trim()
          ? body.icon_name.trim()
          : existing.icon_name,
      technologies: technologies.length > 0 ? technologies : ['Python', 'Django'],
      order:
        body.order !== undefined && Number.isFinite(Number(body.order))
          ? Math.max(0, Number(body.order))
          : existing.order,
      expert_name:
        typeof body.expert_name === 'string'
          ? body.expert_name.trim().slice(0, 120)
          : existing.expert_name || '',
      expert_role:
        typeof body.expert_role === 'string'
          ? body.expert_role.trim().slice(0, 120)
          : existing.expert_role || '',
      expert_experience:
        typeof body.expert_experience === 'string'
          ? body.expert_experience.trim().slice(0, 100)
          : existing.expert_experience || '',
      expert_image_url: expertImgCheck.value,
    };

    db.services[index] = updated;
    writeDb(db);
    res.json({ ok: true, service: updated });
  });

  app.delete('/api/admin/services/:pk/', requireAdmin, (req: Request, res: Response) => {
    const id = Number(req.params.pk);
    const db = readDb();
    const before = db.services.length;
    db.services = db.services.filter((sv) => sv.id !== id);
    if (db.services.length === before) {
      res.status(404).json({ error: 'Service not found.' });
      return;
    }
    writeDb(db);
    res.json({ ok: true });
  });

  // Admin Team Member Experts CRUD
  app.post('/api/admin/experts/', requireAdmin, (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const role = typeof body.role === 'string' ? body.role.trim() : '';
    const experience = typeof body.experience === 'string' ? body.experience.trim() : '';
    const specialty = typeof body.specialty === 'string' ? body.specialty.trim() : '';

    if (!name || !role) {
      res.status(400).json({ error: 'Team member name and role are required.' });
      return;
    }

    const imgCheck = sanitizeUrl(body.image_url, true);
    if (!imgCheck.valid) {
      res.status(400).json({ error: 'Team member photo URL must be valid (http/https or uploaded).' });
      return;
    }

    const db = readDb();
    const order =
      Number.isFinite(Number(body.order)) && Number(body.order) > 0
        ? Number(body.order)
        : db.teamExperts.length + 1;

    const expert: TeamExpertRecord = {
      id: nextId(db.teamExperts),
      name: name.slice(0, 120),
      role: role.slice(0, 140),
      experience: experience.slice(0, 100),
      specialty: specialty.slice(0, 200),
      image_url: imgCheck.value,
      order,
    };

    db.teamExperts.push(expert);
    writeDb(db);
    res.status(201).json({ ok: true, expert });
  });

  app.put('/api/admin/experts/:pk/', requireAdmin, (req: Request, res: Response) => {
    const id = Number(req.params.pk);
    const db = readDb();
    const index = db.teamExperts.findIndex((ex) => ex.id === id);
    if (index === -1) {
      res.status(404).json({ error: 'Team expert not found.' });
      return;
    }

    const existing = db.teamExperts[index];
    const body = (req.body ?? {}) as Record<string, unknown>;
    const name = typeof body.name === 'string' ? body.name.trim() : existing.name;
    const role = typeof body.role === 'string' ? body.role.trim() : existing.role;
    if (!name || !role) {
      res.status(400).json({ error: 'Team member name and role are required.' });
      return;
    }

    const imgCheck =
      'image_url' in body
        ? sanitizeUrl(body.image_url, true)
        : { valid: true, value: existing.image_url || '' };
    if (!imgCheck.valid) {
      res.status(400).json({ error: 'Team member photo URL must be valid (http/https or uploaded).' });
      return;
    }

    const updated: TeamExpertRecord = {
      ...existing,
      name: name.slice(0, 120),
      role: role.slice(0, 140),
      experience:
        typeof body.experience === 'string'
          ? body.experience.trim().slice(0, 100)
          : existing.experience,
      specialty:
        typeof body.specialty === 'string'
          ? body.specialty.trim().slice(0, 200)
          : existing.specialty,
      image_url: imgCheck.value,
      order:
        body.order !== undefined && Number.isFinite(Number(body.order))
          ? Math.max(0, Number(body.order))
          : existing.order,
    };

    db.teamExperts[index] = updated;
    writeDb(db);
    res.json({ ok: true, expert: updated });
  });

  app.delete('/api/admin/experts/:pk/', requireAdmin, (req: Request, res: Response) => {
    const id = Number(req.params.pk);
    const db = readDb();
    const before = db.teamExperts.length;
    db.teamExperts = db.teamExperts.filter((ex) => ex.id !== id);
    if (db.teamExperts.length === before) {
      res.status(404).json({ error: 'Team expert not found.' });
      return;
    }
    writeDb(db);
    res.json({ ok: true });
  });

  // Admin About Me Settings Update
  app.put('/api/admin/about/', requireAdmin, (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const db = readDb();
    const eyebrow =
      typeof body.eyebrow === 'string' && body.eyebrow.trim()
        ? body.eyebrow.trim().slice(0, 80)
        : db.about.eyebrow;
    const headline =
      typeof body.headline === 'string' ? body.headline.trim().slice(0, 200) : db.about.headline;
    const bio = typeof body.bio === 'string' ? body.bio.trim().slice(0, 4000) : db.about.bio;

    if (!headline || !bio) {
      res.status(400).json({ error: 'About headline and detail bio are required.' });
      return;
    }

    const portraitCheck =
      'portrait_url' in body
        ? sanitizeUrl(body.portrait_url, true)
        : { valid: true, value: db.about.portrait_url };
    const bgCheck =
      'bg_image_url' in body
        ? sanitizeUrl(body.bg_image_url, true)
        : { valid: true, value: db.about.bg_image_url };

    if (!portraitCheck.valid || !bgCheck.valid) {
      res.status(400).json({
        error: 'Portrait and background image URLs must be valid (http/https or uploaded).',
      });
      return;
    }

    const rawFocus = body.focus_areas;
    const focus_areas =
      rawFocus === undefined
        ? db.about.focus_areas
        : Array.isArray(rawFocus)
          ? rawFocus.map((item) => String(item).trim()).filter(Boolean).slice(0, 20)
          : typeof rawFocus === 'string'
            ? rawFocus
                .split(',')
                .map((item) => item.trim())
                .filter(Boolean)
                .slice(0, 20)
            : db.about.focus_areas;

    const rawHighlights = body.highlights;
    const highlights =
      rawHighlights === undefined
        ? db.about.highlights
        : Array.isArray(rawHighlights)
          ? rawHighlights.map((item) => String(item).trim()).filter(Boolean).slice(0, 20)
          : typeof rawHighlights === 'string'
            ? rawHighlights
                .split(/\r?\n/)
                .map((item) => item.trim())
                .filter(Boolean)
                .slice(0, 20)
            : db.about.highlights;

    db.about = {
      eyebrow,
      headline,
      bio,
      focus_areas,
      highlights,
      portrait_url: portraitCheck.value || DEFAULT_ABOUT.portrait_url,
      bg_image_url: bgCheck.value,
    };

    writeDb(db);
    res.json({ ok: true, about: db.about });
  });

  // Admin Education / About Detail Cards CRUD
  app.post('/api/admin/education/', requireAdmin, (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const degree = typeof body.degree === 'string' ? body.degree.trim() : '';
    const institution = typeof body.institution === 'string' ? body.institution.trim() : '';
    const program_partner =
      typeof body.program_partner === 'string' ? body.program_partner.trim() : '';
    const period = typeof body.period === 'string' ? body.period.trim() : 'Degree Program';
    const description = typeof body.description === 'string' ? body.description.trim() : '';

    if (!degree) {
      res.status(400).json({ error: 'Title / Degree name is required.' });
      return;
    }

    const imgCheck = sanitizeUrl(body.image_url, true);
    if (!imgCheck.valid) {
      res.status(400).json({ error: 'Card image URL must be valid (http/https or uploaded).' });
      return;
    }

    const db = readDb();
    const record: EducationRecord = {
      id: nextId(db.education),
      degree: degree.slice(0, 180),
      institution: institution.slice(0, 180),
      program_partner: program_partner.slice(0, 140),
      period: (period || 'Education').slice(0, 80),
      description: description.slice(0, 2000),
      image_url: imgCheck.value,
    };

    db.education.push(record);
    writeDb(db);
    res.status(201).json({ ok: true, education: record });
  });

  app.put('/api/admin/education/:pk/', requireAdmin, (req: Request, res: Response) => {
    const id = Number(req.params.pk);
    const db = readDb();
    const index = db.education.findIndex((ed) => ed.id === id);
    if (index === -1) {
      res.status(404).json({ error: 'Education detail card not found.' });
      return;
    }

    const existing = db.education[index];
    const body = (req.body ?? {}) as Record<string, unknown>;
    const degree = typeof body.degree === 'string' ? body.degree.trim() : existing.degree;
    if (!degree) {
      res.status(400).json({ error: 'Title / Degree name is required.' });
      return;
    }

    const imgCheck =
      'image_url' in body
        ? sanitizeUrl(body.image_url, true)
        : { valid: true, value: existing.image_url || '' };
    if (!imgCheck.valid) {
      res.status(400).json({ error: 'Card image URL must be valid (http/https or uploaded).' });
      return;
    }

    const updated: EducationRecord = {
      ...existing,
      degree: degree.slice(0, 180),
      institution:
        typeof body.institution === 'string'
          ? body.institution.trim().slice(0, 180)
          : existing.institution,
      program_partner:
        typeof body.program_partner === 'string'
          ? body.program_partner.trim().slice(0, 140)
          : existing.program_partner,
      period:
        typeof body.period === 'string'
          ? (body.period.trim() || 'Education').slice(0, 80)
          : existing.period,
      description:
        typeof body.description === 'string'
          ? body.description.trim().slice(0, 2000)
          : existing.description,
      image_url: imgCheck.value,
    };

    db.education[index] = updated;
    writeDb(db);
    res.json({ ok: true, education: updated });
  });

  app.delete('/api/admin/education/:pk/', requireAdmin, (req: Request, res: Response) => {
    const id = Number(req.params.pk);
    const db = readDb();
    const before = db.education.length;
    db.education = db.education.filter((ed) => ed.id !== id);
    if (db.education.length === before) {
      res.status(404).json({ error: 'Education detail card not found.' });
      return;
    }
    writeDb(db);
    res.json({ ok: true });
  });

  // Admin Site Images & 3-Position Cut Animation Config
  app.put('/api/admin/site-images/', requireAdmin, (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const db = readDb();

    const galleryCheck =
      'gallery' in body
        ? sanitizeGalleryImages(body.gallery)
        : { valid: true, values: db.siteImages.gallery };
    const homeCheck =
      'home_image' in body
        ? sanitizeUrl(body.home_image, true)
        : { valid: true, value: db.siteImages.home_image };
    const aboutCheck =
      'about_image' in body
        ? sanitizeUrl(body.about_image, true)
        : { valid: true, value: db.siteImages.about_image };
    const contactCheck =
      'contact_image' in body
        ? sanitizeUrl(body.contact_image, true)
        : { valid: true, value: db.siteImages.contact_image };

    if (!galleryCheck.valid || !homeCheck.valid || !aboutCheck.valid || !contactCheck.valid) {
      res.status(400).json({
        error: 'Site image URLs must be valid (http/https or uploaded).',
      });
      return;
    }

    const interval_ms = clampSpeedMs(body.interval_ms, db.siteImages.interval_ms);
    const home_speed_ms =
      'home_speed_ms' in body
        ? clampSpeedMs(body.home_speed_ms, db.siteImages.home_speed_ms)
        : db.siteImages.home_speed_ms;
    const about_speed_ms =
      'about_speed_ms' in body
        ? clampSpeedMs(body.about_speed_ms, db.siteImages.about_speed_ms)
        : db.siteImages.about_speed_ms;
    const contact_speed_ms =
      'contact_speed_ms' in body
        ? clampSpeedMs(body.contact_speed_ms, db.siteImages.contact_speed_ms)
        : db.siteImages.contact_speed_ms;

    db.siteImages = {
      gallery: galleryCheck.values,
      home_image: homeCheck.value,
      about_image: aboutCheck.value,
      contact_image: contactCheck.value,
      auto_move:
        'auto_move' in body ? Boolean(body.auto_move) : db.siteImages.auto_move,
      interval_ms,
      home_speed_ms,
      about_speed_ms,
      contact_speed_ms,
      cut_style:
        'cut_style' in body
          ? normalizeCutStyle(body.cut_style)
          : db.siteImages.cut_style,
    };

    writeDb(db);
    res.json({ ok: true, siteImages: db.siteImages });
  });

  // Admin Social & More Buttons CRUD (Add / Replace Link / Remove Link / Delete Button)
  app.post('/api/admin/social-links/', requireAdmin, (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const label = typeof body.label === 'string' ? body.label.trim() : '';
    if (!label) {
      res.status(400).json({ error: 'Button label is required.' });
      return;
    }

    const urlCheck = sanitizeSocialUrl(body.url);
    if (!urlCheck.valid) {
      res.status(400).json({
        error: 'Link URL must start with https://, http://, mailto:, or tel: (or leave empty).',
      });
      return;
    }

    const db = readDb();
    const order =
      Number.isFinite(Number(body.order)) && Number(body.order) > 0
        ? Number(body.order)
        : db.socialLinks.length + 1;

    const socialLink: SocialLinkRecord = {
      id: nextId(db.socialLinks),
      label: label.slice(0, 60),
      platform: normalizeSocialPlatform(body.platform),
      url: urlCheck.value,
      order,
      is_visible: body.is_visible === undefined ? true : Boolean(body.is_visible),
    };

    db.socialLinks.push(socialLink);
    writeDb(db);
    res.status(201).json({ ok: true, socialLink });
  });

  app.put('/api/admin/social-links/:pk/', requireAdmin, (req: Request, res: Response) => {
    const id = Number(req.params.pk);
    const db = readDb();
    const index = db.socialLinks.findIndex((sl) => sl.id === id);
    if (index === -1) {
      res.status(404).json({ error: 'Social button not found.' });
      return;
    }

    const existing = db.socialLinks[index];
    const body = (req.body ?? {}) as Record<string, unknown>;
    const label = typeof body.label === 'string' ? body.label.trim() : existing.label;
    if (!label) {
      res.status(400).json({ error: 'Button label is required.' });
      return;
    }

    const urlCheck =
      'url' in body ? sanitizeSocialUrl(body.url) : { valid: true, value: existing.url };
    if (!urlCheck.valid) {
      res.status(400).json({
        error: 'Link URL must start with https://, http://, mailto:, or tel: (or leave empty).',
      });
      return;
    }

    const updated: SocialLinkRecord = {
      ...existing,
      label: label.slice(0, 60),
      platform:
        'platform' in body ? normalizeSocialPlatform(body.platform) : existing.platform,
      url: urlCheck.value,
      order:
        body.order !== undefined && Number.isFinite(Number(body.order))
          ? Math.max(0, Number(body.order))
          : existing.order,
      is_visible:
        'is_visible' in body ? Boolean(body.is_visible) : existing.is_visible,
    };

    db.socialLinks[index] = updated;
    writeDb(db);
    res.json({ ok: true, socialLink: updated });
  });

  app.delete('/api/admin/social-links/:pk/', requireAdmin, (req: Request, res: Response) => {
    const id = Number(req.params.pk);
    const db = readDb();
    const before = db.socialLinks.length;
    db.socialLinks = db.socialLinks.filter((sl) => sl.id !== id);
    if (db.socialLinks.length === before) {
      res.status(404).json({ error: 'Social button not found.' });
      return;
    }
    writeDb(db);
    res.json({ ok: true });
  });

  // Admin Reviews Create / Update / Approve Toggle / Delete
  app.post('/api/admin/reviews/', requireAdmin, (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const author_name = typeof body.author_name === 'string' ? body.author_name.trim() : '';
    const role_or_company =
      typeof body.role_or_company === 'string' ? body.role_or_company.trim() : '';
    const project_name =
      typeof body.project_name === 'string' ? body.project_name.trim() : '';
    const quote = typeof body.quote === 'string' ? body.quote.trim() : '';
    const rating = Math.min(5, Math.max(1, Number(body.rating) || 5));

    if (!author_name || !quote) {
      res.status(400).json({ error: 'Client name and review quote are required.' });
      return;
    }

    const avatarCheck = sanitizeUrl(body.avatar_url, true);
    const projectImageCheck = sanitizeUrl(body.project_image_url, true);
    const liveCheck = sanitizeUrl(body.live_url, false);
    const instagramCheck = sanitizeUrl(body.instagram_url, false);
    const youtubeCheck = sanitizeUrl(body.youtube_url, false);
    if (
      !avatarCheck.valid ||
      !projectImageCheck.valid ||
      !liveCheck.valid ||
      !instagramCheck.valid ||
      !youtubeCheck.valid
    ) {
      res.status(400).json({
        error: 'Client photo and social/live links must use valid URLs.',
      });
      return;
    }

    const db = readDb();
    const review: ReviewRecord = {
      id: nextId(db.reviews),
      author_name: author_name.slice(0, 120),
      role_or_company: role_or_company.slice(0, 160),
      project_name: project_name.slice(0, 160),
      project_image_url: projectImageCheck.value,
      quote: quote.slice(0, 2000),
      rating,
      avatar_url: avatarCheck.value,
      live_url: liveCheck.value,
      instagram_url: instagramCheck.value,
      youtube_url: youtubeCheck.value,
      is_approved: body.is_approved === undefined ? true : Boolean(body.is_approved),
      created_at: new Date().toISOString().slice(0, 10),
    };

    db.reviews.unshift(review);
    writeDb(db);
    res.status(201).json({ ok: true, review });
  });

  app.put('/api/admin/reviews/:pk/', requireAdmin, (req: Request, res: Response) => {
    const id = Number(req.params.pk);
    const db = readDb();
    const index = db.reviews.findIndex((r) => r.id === id);
    if (index === -1) {
      res.status(404).json({ error: 'Review not found.' });
      return;
    }

    const existing = db.reviews[index];
    const body = (req.body ?? {}) as Record<string, unknown>;
    const author_name =
      typeof body.author_name === 'string' ? body.author_name.trim() : existing.author_name;
    const quote = typeof body.quote === 'string' ? body.quote.trim() : existing.quote;
    if (!author_name || !quote) {
      res.status(400).json({ error: 'Client name and review quote are required.' });
      return;
    }

    const avatarCheck =
      'avatar_url' in body
        ? sanitizeUrl(body.avatar_url, true)
        : { valid: true, value: existing.avatar_url || '' };
    const projectImageCheck =
      'project_image_url' in body
        ? sanitizeUrl(body.project_image_url, true)
        : { valid: true, value: existing.project_image_url || '' };
    const liveCheck =
      'live_url' in body
        ? sanitizeUrl(body.live_url, false)
        : { valid: true, value: existing.live_url || '' };
    const instagramCheck =
      'instagram_url' in body
        ? sanitizeUrl(body.instagram_url, false)
        : { valid: true, value: existing.instagram_url || '' };
    const youtubeCheck =
      'youtube_url' in body
        ? sanitizeUrl(body.youtube_url, false)
        : { valid: true, value: existing.youtube_url || '' };

    if (
      !avatarCheck.valid ||
      !projectImageCheck.valid ||
      !liveCheck.valid ||
      !instagramCheck.valid ||
      !youtubeCheck.valid
    ) {
      res.status(400).json({
        error: 'Client photo and social/live links must use valid URLs.',
      });
      return;
    }

    const updated: ReviewRecord = {
      ...existing,
      author_name: author_name.slice(0, 120),
      role_or_company:
        typeof body.role_or_company === 'string'
          ? body.role_or_company.trim().slice(0, 160)
          : existing.role_or_company,
      project_name:
        typeof body.project_name === 'string'
          ? body.project_name.trim().slice(0, 160)
          : existing.project_name || '',
      project_image_url: projectImageCheck.value,
      quote: quote.slice(0, 2000),
      rating:
        body.rating !== undefined
          ? Math.min(5, Math.max(1, Number(body.rating) || existing.rating))
          : existing.rating,
      avatar_url: avatarCheck.value,
      live_url: liveCheck.value,
      instagram_url: instagramCheck.value,
      youtube_url: youtubeCheck.value,
      is_approved:
        'is_approved' in body ? Boolean(body.is_approved) : existing.is_approved,
    };

    db.reviews[index] = updated;
    writeDb(db);
    res.json({ ok: true, review: updated });
  });

  app.patch('/api/admin/reviews/:pk/', requireAdmin, (req: Request, res: Response) => {
    const id = Number(req.params.pk);
    const db = readDb();
    const review = db.reviews.find((r) => r.id === id);
    if (!review) {
      res.status(404).json({ error: 'Review not found.' });
      return;
    }
    const body = (req.body ?? {}) as Record<string, unknown>;
    review.is_approved =
      'is_approved' in body ? Boolean(body.is_approved) : !review.is_approved;
    writeDb(db);
    res.json({ ok: true, review });
  });

  app.delete('/api/admin/reviews/:pk/', requireAdmin, (req: Request, res: Response) => {
    const id = Number(req.params.pk);
    const db = readDb();
    const before = db.reviews.length;
    db.reviews = db.reviews.filter((r) => r.id !== id);
    if (db.reviews.length === before) {
      res.status(404).json({ error: 'Review not found.' });
      return;
    }
    writeDb(db);
    res.json({ ok: true });
  });

  // Admin Contact Messages Inbox (Read/Unread + Delete)
  app.patch('/api/admin/contacts/:pk/', requireAdmin, (req: Request, res: Response) => {
    const id = Number(req.params.pk);
    const db = readDb();
    const contact = db.contactMessages.find((c) => c.id === id);
    if (!contact) {
      res.status(404).json({ error: 'Contact submission not found.' });
      return;
    }
    const body = (req.body ?? {}) as Record<string, unknown>;
    contact.is_read = 'is_read' in body ? Boolean(body.is_read) : !contact.is_read;
    writeDb(db);
    res.json({ ok: true, contact });
  });

  app.delete('/api/admin/contacts/:pk/', requireAdmin, (req: Request, res: Response) => {
    const id = Number(req.params.pk);
    const db = readDb();
    const before = db.contactMessages.length;
    db.contactMessages = db.contactMessages.filter((c) => c.id !== id);
    if (db.contactMessages.length === before) {
      res.status(404).json({ error: 'Contact submission not found.' });
      return;
    }
    writeDb(db);
    res.json({ ok: true });
  });

  // Admin Export All Important Project Files as ZIP (excludes secrets, node_modules, dist)
  app.get('/api/admin/export-zip/', requireAdmin, (_req: Request, res: Response) => {
    try {
      const rootDir = process.cwd();
      const zipOutPath = path.join(rootDir, 'portfolio_important_files.zip');
      const db = readDb();
      const sanitizedDb = { ...db, adminAuth: undefined };

      const pyScript = [
        'import json, os, sys, zipfile',
        'root, out_zip, db_json = sys.argv[1], sys.argv[2], sys.argv[3]',
        'root_files = ["index.html", "package.json", "tsconfig.json", "vite.config.ts", "metadata.json", "server.ts", ".env.example", ".gitignore"]',
        'dirs = ["src", "public", "django_integration", os.path.join("data", "uploads")]',
        'with zipfile.ZipFile(out_zip, "w", compression=zipfile.ZIP_DEFLATED) as zf:',
        '    for rf in root_files:',
        '        fp = os.path.join(root, rf)',
        '        if os.path.isfile(fp):',
        '            zf.write(fp, rf)',
        '    for d in dirs:',
        '        dp = os.path.join(root, d)',
        '        if not os.path.isdir(dp):',
        '            continue',
        '        for dirpath, dirnames, filenames in os.walk(dp):',
        '            dirnames[:] = [dn for dn in dirnames if dn not in ("__pycache__", "node_modules", "dist", ".git")]',
        '            for fn in filenames:',
        '                if fn.endswith((".pyc", ".zip")):',
        '                    continue',
        '                full = os.path.join(dirpath, fn)',
        '                rel = os.path.relpath(full, root)',
        '                zf.write(full, rel)',
        '    zf.writestr("data/portfolio-data-backup.json", db_json)',
      ].join('\n');

      execFileSync(
        'python3',
        ['-c', pyScript, rootDir, zipOutPath, JSON.stringify(sanitizedDb, null, 2)],
        { timeout: 25000 }
      );

      res.download(zipOutPath, 'portfolio_important_files.zip');
    } catch {
      res.status(500).json({ error: 'Could not generate project ZIP archive.' });
    }
  });

  // Dynamic SEO Sitemap & Robots.txt
  app.get('/sitemap.xml', (req: Request, res: Response) => {
    const origin = resolveRequestOrigin(req);
    const db = readDb();
    const lines = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      '  <url>',
      `    <loc>${escapeXml(`${origin}/`)}</loc>`,
      '    <changefreq>weekly</changefreq>',
      '    <priority>1.0</priority>',
      '  </url>',
    ];

    for (const project of db.projects) {
      if (!project.slug) continue;
      lines.push('  <url>');
      lines.push(`    <loc>${escapeXml(`${origin}/projects/${project.slug}/`)}</loc>`);
      const lastmod = project.updated_at || project.created_at;
      if (lastmod) {
        lines.push(`    <lastmod>${escapeXml(lastmod)}</lastmod>`);
      }
      lines.push('    <changefreq>monthly</changefreq>');
      lines.push('    <priority>0.8</priority>');
      lines.push('  </url>');
    }

    lines.push('</urlset>');
    res.type('application/xml; charset=utf-8').send(lines.join('\n'));
  });

  app.get('/robots.txt', (req: Request, res: Response) => {
    const origin = resolveRequestOrigin(req);
    const lines = [
      'User-agent: *',
      'Allow: /',
      'Disallow: /admin/',
      'Disallow: /admin@',
      'Disallow: /api/',
      'Disallow: /accounts/',
      'Disallow: /login/',
      '',
      `Sitemap: ${origin}/sitemap.xml`,
    ];
    res.type('text/plain; charset=utf-8').send(lines.join('\n'));
  });

  // Mount Vite middleware in development (initialized concurrently so port 3000 binds immediately)
  if (process.env.NODE_ENV !== 'production') {
    const vitePromise = import('vite').then(({ createServer: createViteServer }) =>
      createViteServer({
        server: {
          middlewareMode: true,
          hmr: process.env.DISABLE_HMR === 'true' ? false : undefined,
        },
        appType: 'spa',
      })
    );
    vitePromise.catch((err) => {
      console.error('Failed to initialize Vite dev middleware:', err);
    });
    app.use(async (req: Request, res: Response, next: NextFunction) => {
      try {
        const vite = await vitePromise;
        vite.middlewares(req, res, next);
      } catch (err) {
        next(err);
      }
    });
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir, { index: false }));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Portfolio full-stack server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
