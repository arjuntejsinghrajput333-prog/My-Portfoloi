import {
  ArrowLeft,
  Award,
  Briefcase,
  Check,
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FolderGit2,
  Github,
  Globe,
  GraduationCap,
  ImagePlus,
  Instagram,
  Layers,
  Link2,
  Lock,
  LogOut,
  Mail,
  MessageCircle,
  MessageSquareQuote,
  Pause,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Shield,
  Sparkles,
  Star,
  Trash2,
  Unlink,
  Upload,
  User,
  Users,
  X,
  XCircle,
  Youtube,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type CSSProperties,
  type FormEvent,
} from 'react';
import {
  INITIAL_ABOUT,
  INITIAL_SITE_IMAGES,
  INITIAL_SOCIAL_LINKS,
  resolveSitePositionImages,
} from '../config/siteConfig';
import {
  downloadAdminProjectZip,
  fetchAdminAuthStatus,
  fetchAdminDashboard,
  loginAdminAccount,
  logoutAdminAccount,
  setupAdminAccount,
  syncStaffAbout,
  syncStaffContact,
  syncStaffEducation,
  syncStaffProject,
  syncStaffReview,
  syncStaffService,
  syncStaffSiteImages,
  syncStaffSkill,
  syncStaffSocialLink,
  syncStaffTeamExpert,
  uploadAdminImage,
} from '../services/portfolioApi';
import type {
  AboutSettings,
  AdminAuthStatus,
  ContactMessageItem,
  CutAnimationStyle,
  EducationItem,
  ProjectImageFit,
  ProjectItem,
  ProjectType,
  ReviewItem,
  ServiceIconName,
  ServiceItem,
  SiteImagesConfig,
  SkillItem,
  SocialLinkItem,
  SocialPlatformIcon,
  TeamExpertItem,
} from '../types/portfolio';
import { resolveProjectSlug } from '../utils/seo';
import { removeBackgroundToTransparentPng } from '../utils/imageTransparency';
import { BrandLogo } from './BrandLogo';
import { SocialIcon, isUsableSocialUrl } from './SocialIcon';

interface AdminPageProps {
  authToken: string | null;
  onAuthChange: (token: string | null) => void;
  onSyncPortfolio: (data: {
    skills: SkillItem[];
    projects: ProjectItem[];
    reviews: ReviewItem[];
    services?: ServiceItem[];
    teamExperts?: TeamExpertItem[];
    about?: AboutSettings;
    education?: EducationItem[];
    siteImages?: SiteImagesConfig;
    socialLinks?: SocialLinkItem[];
  }) => void;
  onBackToSite: () => void;
  onOpenProject: (slug: string) => void;
}

type DashboardTab =
  | 'projects'
  | 'skills'
  | 'services'
  | 'about'
  | 'siteImages'
  | 'reviews'
  | 'socialLinks'
  | 'contacts';

const SOCIAL_PLATFORM_OPTIONS: {
  value: SocialPlatformIcon;
  label: string;
  placeholder: string;
}[] = [
  { value: 'github', label: 'GitHub', placeholder: 'https://github.com/username' },
  { value: 'instagram', label: 'Instagram', placeholder: 'https://instagram.com/username' },
  { value: 'linkedin', label: 'LinkedIn', placeholder: 'https://linkedin.com/in/username' },
  { value: 'youtube', label: 'YouTube', placeholder: 'https://youtube.com/@channel' },
  { value: 'whatsapp', label: 'WhatsApp', placeholder: 'https://wa.me/91...' },
  { value: 'mail', label: 'Email', placeholder: 'mailto:you@example.com' },
  { value: 'globe', label: 'Website / Portfolio', placeholder: 'https://yourwebsite.com' },
  { value: 'link', label: 'More / Custom Link', placeholder: 'https://...' },
];

const SOCIAL_QUICK_PRESETS: {
  label: string;
  platform: SocialPlatformIcon;
  hint: string;
}[] = [
  { label: 'GitHub', platform: 'github', hint: 'https://github.com/...' },
  { label: 'Instagram', platform: 'instagram', hint: 'https://instagram.com/...' },
  { label: 'LinkedIn', platform: 'linkedin', hint: 'https://linkedin.com/in/...' },
  { label: 'YouTube', platform: 'youtube', hint: 'https://youtube.com/@...' },
  { label: 'WhatsApp', platform: 'whatsapp', hint: 'https://wa.me/...' },
  { label: 'Email', platform: 'mail', hint: 'mailto:...' },
  { label: 'Website', platform: 'globe', hint: 'https://...' },
  { label: 'More Link', platform: 'link', hint: 'https://...' },
];

const SERVICE_ICON_OPTIONS: { value: ServiceIconName; label: string }[] = [
  { value: 'Globe', label: 'Website / Globe' },
  { value: 'UserCheck', label: 'Portfolio / Personal' },
  { value: 'Building2', label: 'Business / Enterprise' },
  { value: 'LayoutTemplate', label: 'Landing Page / UI' },
  { value: 'ServerCog', label: 'Backend / API' },
  { value: 'AppWindow', label: 'Web App / Dashboard' },
  { value: 'RefreshCw', label: 'Redesign / Speed' },
  { value: 'Database', label: 'Database / SQL' },
  { value: 'ShieldCheck', label: 'Admin / Security' },
];

const CUT_STYLE_OPTIONS: { value: CutAnimationStyle; label: string; hint: string }[] = [
  {
    value: 'side-by-side',
    label: 'Side-by-Side (Left ↔ Right ↔ Left)',
    hint: 'Glides & cuts smoothly left to right to left',
  },
  { value: 'diagonal-cut', label: 'Diagonal Slice Cut', hint: 'Crisp angled geometric wipe' },
  { value: 'shutter-cut', label: 'Shutter Wipe Cut', hint: 'Smooth horizontal blade reveal' },
  { value: 'split-curtain', label: 'Center Split Curtain', hint: 'Opens cleanly from middle out' },
  { value: 'zoom-fade', label: 'Zoom Blur Cut', hint: 'Soft focus zoom transition' },
];

function getCutClass(style: CutAnimationStyle, step = 0): string {
  if (style === 'side-by-side') {
    return step % 2 === 0 ? 'anim-cut-side-ltr' : 'anim-cut-side-rtl';
  }
  if (style === 'shutter-cut') return 'anim-cut-shutter';
  if (style === 'split-curtain') return 'anim-cut-split';
  if (style === 'zoom-fade') return 'anim-cut-zoom';
  return 'anim-cut-diagonal';
}

export function AdminPage({
  authToken,
  onAuthChange,
  onSyncPortfolio,
  onBackToSite,
  onOpenProject,
}: AdminPageProps) {
  const [authStatus, setAuthStatus] = useState<AdminAuthStatus | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [authUsername, setAuthUsername] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authConfirmPassword, setAuthConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [tab, setTab] = useState<DashboardTab>('projects');
  const [loadingDashboard, setLoadingDashboard] = useState(false);
  const [downloadingZip, setDownloadingZip] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [skills, setSkills] = useState<SkillItem[]>([]);
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [teamExperts, setTeamExperts] = useState<TeamExpertItem[]>([]);
  const [education, setEducation] = useState<EducationItem[]>([]);
  const [aboutData, setAboutData] = useState<AboutSettings>(INITIAL_ABOUT);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [socialLinks, setSocialLinks] = useState<SocialLinkItem[]>([]);
  const [contactMessages, setContactMessages] = useState<ContactMessageItem[]>([]);

  // About Me form state
  const [aboutEyebrow, setAboutEyebrow] = useState(INITIAL_ABOUT.eyebrow);
  const [aboutHeadline, setAboutHeadline] = useState(INITIAL_ABOUT.headline);
  const [aboutBio, setAboutBio] = useState(INITIAL_ABOUT.bio);
  const [aboutFocusAreas, setAboutFocusAreas] = useState(INITIAL_ABOUT.focus_areas.join(', '));
  const [aboutHighlights, setAboutHighlights] = useState('');
  const [aboutPortraitUrl, setAboutPortraitUrl] = useState(INITIAL_ABOUT.portrait_url);
  const [aboutBgImageUrl, setAboutBgImageUrl] = useState(INITIAL_ABOUT.bg_image_url);

  // Education / About detail card form state
  const [editingEduId, setEditingEduId] = useState<number | null>(null);
  const [eduPeriod, setEduPeriod] = useState('Degree Program');
  const [eduPartner, setEduPartner] = useState('');
  const [eduDegree, setEduDegree] = useState('');
  const [eduInstitution, setEduInstitution] = useState('');
  const [eduDesc, setEduDesc] = useState('');
  const [eduImageUrl, setEduImageUrl] = useState('');

  // Project form state
  const [editingProjectId, setEditingProjectId] = useState<number | null>(null);
  const [projTitle, setProjTitle] = useState('');
  const [projType, setProjType] = useState<ProjectType>('personal');
  const [projClientName, setProjClientName] = useState('');
  const [projClientPhoto, setProjClientPhoto] = useState('');
  const [projDesc, setProjDesc] = useState('');
  const [projFeatures, setProjFeatures] = useState('');
  const [projTech, setProjTech] = useState('');
  const [projImage, setProjImage] = useState('');
  const [projGalleryImages, setProjGalleryImages] = useState<string[]>([]);
  const [projGalleryUrlInput, setProjGalleryUrlInput] = useState('');
  const [projImageFit, setProjImageFit] = useState<ProjectImageFit>('cover');
  const [projGithub, setProjGithub] = useState('');
  const [projLive, setProjLive] = useState('');
  const [projInstagram, setProjInstagram] = useState('');
  const [projYoutube, setProjYoutube] = useState('');
  const [projFeatured, setProjFeatured] = useState(false);
  const [projSeoTitle, setProjSeoTitle] = useState('');
  const [projSeoDesc, setProjSeoDesc] = useState('');
  const [uploadingField, setUploadingField] = useState<
    | null
    | 'projectImage'
    | 'galleryImage'
    | 'clientPhoto'
    | 'reviewAvatar'
    | 'reviewProjectImage'
    | 'aboutBgImage'
    | 'aboutPortrait'
    | 'eduCardImage'
    | 'siteGalleryImage'
    | 'siteHomeImage'
    | 'siteAboutImage'
    | 'siteContactImage'
    | 'serviceExpertImage'
    | 'teamExpertImage'
  >(null);

  // Site Images & 3-Position Cut Animation state
  const [siteGallery, setSiteGallery] = useState<string[]>(INITIAL_SITE_IMAGES.gallery);
  const [siteGalleryUrlInput, setSiteGalleryUrlInput] = useState('');
  const [siteHomeImage, setSiteHomeImage] = useState(INITIAL_SITE_IMAGES.home_image);
  const [siteAboutImage, setSiteAboutImage] = useState(INITIAL_SITE_IMAGES.about_image);
  const [siteContactImage, setSiteContactImage] = useState(INITIAL_SITE_IMAGES.contact_image);
  const [siteAutoMove, setSiteAutoMove] = useState<boolean>(INITIAL_SITE_IMAGES.auto_move);
  const [siteIntervalMs, setSiteIntervalMs] = useState<number>(INITIAL_SITE_IMAGES.interval_ms);
  const [siteHomeSpeedMs, setSiteHomeSpeedMs] = useState<number>(INITIAL_SITE_IMAGES.home_speed_ms);
  const [siteAboutSpeedMs, setSiteAboutSpeedMs] = useState<number>(
    INITIAL_SITE_IMAGES.about_speed_ms
  );
  const [siteContactSpeedMs, setSiteContactSpeedMs] = useState<number>(
    INITIAL_SITE_IMAGES.contact_speed_ms
  );
  const [siteCutStyle, setSiteCutStyle] = useState<CutAnimationStyle>(INITIAL_SITE_IMAGES.cut_style);
  const [sitePreviewSteps, setSitePreviewSteps] = useState({ home: 0, about: 0, contact: 0 });
  const [autoTransparentBg, setAutoTransparentBg] = useState(true);
  const [cleaningBgKey, setCleaningBgKey] = useState<string | null>(null);

  // Skill form state
  const [editingSkillId, setEditingSkillId] = useState<number | null>(null);
  const [skillName, setSkillName] = useState('');
  const [skillCategory, setSkillCategory] = useState('Programming');
  const [skillProficiency, setSkillProficiency] = useState(85);
  const [skillOrder, setSkillOrder] = useState(1);

  // Review form state
  const [editingReviewId, setEditingReviewId] = useState<number | null>(null);
  const [reviewAuthor, setReviewAuthor] = useState('');
  const [reviewRole, setReviewRole] = useState('');
  const [reviewProjectName, setReviewProjectName] = useState('');
  const [reviewAvatar, setReviewAvatar] = useState('');
  const [reviewProjectImage, setReviewProjectImage] = useState('');
  const [reviewLiveUrl, setReviewLiveUrl] = useState('');
  const [reviewInstagramUrl, setReviewInstagramUrl] = useState('');
  const [reviewYoutubeUrl, setReviewYoutubeUrl] = useState('');
  const [reviewQuote, setReviewQuote] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewApproved, setReviewApproved] = useState(true);

  // Service form state
  const [editingServiceId, setEditingServiceId] = useState<number | null>(null);
  const [svcTitle, setSvcTitle] = useState('');
  const [svcDesc, setSvcDesc] = useState('');
  const [svcIcon, setSvcIcon] = useState<ServiceIconName>('Globe');
  const [svcTech, setSvcTech] = useState('');
  const [svcOrder, setSvcOrder] = useState(1);
  const [svcExpertName, setSvcExpertName] = useState('');
  const [svcExpertRole, setSvcExpertRole] = useState('');
  const [svcExpertExp, setSvcExpertExp] = useState('');
  const [svcExpertImage, setSvcExpertImage] = useState('');

  // Team Member Expert form state
  const [editingExpertId, setEditingExpertId] = useState<number | null>(null);
  const [expName, setExpName] = useState('');
  const [expRole, setExpRole] = useState('');
  const [expExperience, setExpExperience] = useState('');
  const [expSpecialty, setExpSpecialty] = useState('');
  const [expImageUrl, setExpImageUrl] = useState('');
  const [expOrder, setExpOrder] = useState(1);

  // Social / Action Buttons & Links form state
  const [editingSocialId, setEditingSocialId] = useState<number | null>(null);
  const [socialLabel, setSocialLabel] = useState('');
  const [socialPlatform, setSocialPlatform] = useState<SocialPlatformIcon>('github');
  const [socialUrl, setSocialUrl] = useState('');
  const [socialOrder, setSocialOrder] = useState(1);
  const [socialVisible, setSocialVisible] = useState(true);

  const onAuthChangeRef = useRef(onAuthChange);
  const onSyncPortfolioRef = useRef(onSyncPortfolio);
  onAuthChangeRef.current = onAuthChange;
  onSyncPortfolioRef.current = onSyncPortfolio;
  const loadedTokenRef = useRef<string | null>(null);

  const loadDashboard = useCallback(async (token: string | null) => {
    setLoadingDashboard(true);
    const data = await fetchAdminDashboard(token);
    setLoadingDashboard(false);
    if (!data.ok) {
      loadedTokenRef.current = null;
      onAuthChangeRef.current(null);
      setAuthStatus((prev) => (prev ? { ...prev, authenticated: false } : prev));
      setFeedback({ type: 'err', text: data.error || 'Session expired. Please sign in again.' });
      return;
    }
    loadedTokenRef.current = token;
    setSkills(data.skills);
    setProjects(data.projects);
    setServices(data.services ?? []);
    setTeamExperts(data.teamExperts ?? []);
    setEducation(data.education);
    setAboutData(data.about);
    setAboutEyebrow(data.about.eyebrow);
    setAboutHeadline(data.about.headline);
    setAboutBio(data.about.bio);
    setAboutFocusAreas((data.about.focus_areas ?? []).join(', '));
    setAboutHighlights((data.about.highlights ?? []).join('\n'));
    setAboutPortraitUrl(data.about.portrait_url || '');
    setAboutBgImageUrl(data.about.bg_image_url || '');
    const loadedSiteImages = data.siteImages ?? INITIAL_SITE_IMAGES;
    setSiteGallery(loadedSiteImages.gallery ?? []);
    setSiteHomeImage(loadedSiteImages.home_image || '');
    setSiteAboutImage(loadedSiteImages.about_image || '');
    setSiteContactImage(loadedSiteImages.contact_image || '');
    setSiteAutoMove(Boolean(loadedSiteImages.auto_move));
    setSiteIntervalMs(loadedSiteImages.interval_ms || 3800);
    setSiteHomeSpeedMs(loadedSiteImages.home_speed_ms || loadedSiteImages.interval_ms || 3200);
    setSiteAboutSpeedMs(loadedSiteImages.about_speed_ms || loadedSiteImages.interval_ms || 3800);
    setSiteContactSpeedMs(loadedSiteImages.contact_speed_ms || loadedSiteImages.interval_ms || 4400);
    setSiteCutStyle(loadedSiteImages.cut_style || 'side-by-side');
    setReviews(data.reviews);
    const loadedSocialLinks = data.socialLinks ?? INITIAL_SOCIAL_LINKS;
    setSocialLinks(loadedSocialLinks);
    setSocialOrder(loadedSocialLinks.length + 1);
    setContactMessages(data.contactMessages);
    onSyncPortfolioRef.current({
      skills: data.skills,
      projects: data.projects,
      reviews: data.reviews.filter((r) => r.is_approved),
      services: data.services ?? [],
      teamExperts: data.teamExperts ?? [],
      about: data.about,
      education: data.education,
      siteImages: loadedSiteImages,
      socialLinks: loadedSocialLinks,
    });
  }, []);

  useEffect(() => {
    if (tab !== 'siteImages' || !siteAutoMove) return;
    const clamp = (ms: number, fallback: number) =>
      Math.max(1200, Math.min(12000, Number(ms) || fallback));
    const tHome = window.setInterval(() => {
      setSitePreviewSteps((prev) => ({ ...prev, home: prev.home + 1 }));
    }, clamp(siteHomeSpeedMs, 3200));
    const tAbout = window.setInterval(() => {
      setSitePreviewSteps((prev) => ({ ...prev, about: prev.about + 1 }));
    }, clamp(siteAboutSpeedMs, 3800));
    const tContact = window.setInterval(() => {
      setSitePreviewSteps((prev) => ({ ...prev, contact: prev.contact + 1 }));
    }, clamp(siteContactSpeedMs, 4400));
    return () => {
      window.clearInterval(tHome);
      window.clearInterval(tAbout);
      window.clearInterval(tContact);
    };
  }, [tab, siteAutoMove, siteHomeSpeedMs, siteAboutSpeedMs, siteContactSpeedMs]);

  const hasCheckedRef = useRef(false);

  useEffect(() => {
    let active = true;
    // Skip re-checking when we already loaded dashboard for this exact active token
    if (authToken && loadedTokenRef.current === authToken) {
      return;
    }
    if (!hasCheckedRef.current) {
      setCheckingAuth(true);
    }
    fetchAdminAuthStatus(authToken).then((status) => {
      if (!active) return;
      hasCheckedRef.current = true;
      setAuthStatus(status);
      setCheckingAuth(false);
      if (status.authenticated && authToken && loadedTokenRef.current !== authToken) {
        loadDashboard(authToken);
      }
    });
    return () => {
      active = false;
    };
  }, [authToken, loadDashboard]);

  const showNotice = (type: 'ok' | 'err', text: string) => {
    setFeedback({ type, text });
  };

  const handleSetupSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!authUsername.trim()) {
      setAuthError('Please enter an admin username.');
      return;
    }
    if (authPassword.length < 8) {
      setAuthError('Password must be at least 8 characters.');
      return;
    }
    if (authPassword !== authConfirmPassword) {
      setAuthError('Passwords do not match.');
      return;
    }
    setAuthSubmitting(true);
    const res = await setupAdminAccount(authUsername.trim(), authPassword);
    setAuthSubmitting(false);
    if (!res.ok || !res.token) {
      setAuthError(res.error || 'Could not claim admin access.');
      return;
    }
    setAuthPassword('');
    setAuthConfirmPassword('');
    loadedTokenRef.current = res.token;
    onAuthChangeRef.current(res.token);
    setAuthStatus({
      configured: true,
      needsSetup: false,
      authenticated: true,
      username: res.username,
    });
    await loadDashboard(res.token);
  };

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!authUsername.trim() || !authPassword) {
      setAuthError('Username and password are required.');
      return;
    }
    setAuthSubmitting(true);
    const res = await loginAdminAccount(authUsername.trim(), authPassword);
    setAuthSubmitting(false);
    if (!res.ok || !res.token) {
      setAuthError(res.error || 'Invalid username or password.');
      return;
    }
    setAuthPassword('');
    loadedTokenRef.current = res.token;
    onAuthChangeRef.current(res.token);
    setAuthStatus({
      configured: true,
      needsSetup: false,
      authenticated: true,
      username: res.username,
    });
    await loadDashboard(res.token);
  };

  const handleLogout = async () => {
    loadedTokenRef.current = null;
    await logoutAdminAccount(authToken);
    onAuthChangeRef.current(null);
    setAuthStatus((prev) =>
      prev ? { ...prev, authenticated: false, username: undefined } : prev
    );
    setFeedback(null);
  };

  const handleImageFileSelect = async (
    e: ChangeEvent<HTMLInputElement>,
    target:
      | 'projectImage'
      | 'galleryImage'
      | 'clientPhoto'
      | 'reviewAvatar'
      | 'reviewProjectImage'
      | 'aboutBgImage'
      | 'aboutPortrait'
      | 'eduCardImage'
      | 'siteGalleryImage'
      | 'siteHomeImage'
      | 'siteAboutImage'
      | 'siteContactImage'
      | 'serviceExpertImage'
      | 'teamExpertImage'
  ) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;

    const isPortraitTarget =
      target === 'aboutPortrait' ||
      target === 'siteGalleryImage' ||
      target === 'siteHomeImage' ||
      target === 'siteAboutImage' ||
      target === 'siteContactImage';

    const prepareUploadFile = async (rawFile: File): Promise<File> => {
      if (!isPortraitTarget || !autoTransparentBg) return rawFile;
      try {
        return await removeBackgroundToTransparentPng(rawFile);
      } catch {
        return rawFile;
      }
    };

    if (target === 'galleryImage' || target === 'siteGalleryImage') {
      setUploadingField(target);
      const uploadedUrls: string[] = [];
      for (const file of files.slice(0, 12)) {
        const processed = await prepareUploadFile(file);
        const res = await uploadAdminImage(processed, authToken);
        if (res.ok && res.url) {
          uploadedUrls.push(res.url);
        } else {
          showNotice('err', res.error || 'Could not upload one of the images.');
        }
      }
      setUploadingField(null);
      if (uploadedUrls.length > 0) {
        if (target === 'galleryImage') {
          setProjGalleryImages((prev) => Array.from(new Set([...prev, ...uploadedUrls])).slice(0, 10));
          showNotice('ok', `Added ${uploadedUrls.length} gallery image${uploadedUrls.length > 1 ? 's' : ''}.`);
        } else {
          setSiteGallery((prev) => Array.from(new Set([...prev, ...uploadedUrls])).slice(0, 12));
          showNotice(
            'ok',
            autoTransparentBg
              ? `Added ${uploadedUrls.length} transparent site photo${uploadedUrls.length > 1 ? 's' : ''}. Click Save to publish.`
              : `Added ${uploadedUrls.length} site image${uploadedUrls.length > 1 ? 's' : ''}. Click Save to publish.`
          );
        }
      }
      return;
    }

    const file = files[0];
    setUploadingField(target);
    const processed = await prepareUploadFile(file);
    const res = await uploadAdminImage(processed, authToken);
    setUploadingField(null);
    if (!res.ok || !res.url) {
      showNotice('err', res.error || 'Could not upload image.');
      return;
    }
    if (target === 'projectImage') setProjImage(res.url);
    if (target === 'clientPhoto') setProjClientPhoto(res.url);
    if (target === 'reviewAvatar') setReviewAvatar(res.url);
    if (target === 'reviewProjectImage') setReviewProjectImage(res.url);
    if (target === 'aboutBgImage') setAboutBgImageUrl(res.url);
    if (target === 'aboutPortrait') setAboutPortraitUrl(res.url);
    if (target === 'eduCardImage') setEduImageUrl(res.url);
    if (target === 'siteHomeImage') setSiteHomeImage(res.url);
    if (target === 'siteAboutImage') setSiteAboutImage(res.url);
    if (target === 'siteContactImage') setSiteContactImage(res.url);
    if (target === 'serviceExpertImage') setSvcExpertImage(res.url);
    if (target === 'teamExpertImage') setExpImageUrl(res.url);
    showNotice(
      'ok',
      isPortraitTarget && autoTransparentBg
        ? 'Image background removed & uploaded as transparent PNG.'
        : 'Image uploaded successfully.'
    );
  };

  const handleMakeTransparentUrl = async (
    key: string,
    currentUrl: string,
    applyUrl: (nextUrl: string) => void
  ) => {
    if (!currentUrl.trim()) return;
    setCleaningBgKey(key);
    try {
      const cleanedFile = await removeBackgroundToTransparentPng(currentUrl.trim());
      const res = await uploadAdminImage(cleanedFile, authToken);
      if (!res.ok || !res.url) {
        showNotice('err', res.error || 'Could not save transparent PNG.');
        return;
      }
      applyUrl(res.url);
      showNotice('ok', 'Background removed! Image converted to transparent PNG.');
    } catch {
      showNotice(
        'err',
        'Could not process external URL due to browser CORS — upload the photo file directly to remove background.'
      );
    } finally {
      setCleaningBgKey(null);
    }
  };

  const handleAddGalleryUrl = () => {
    const cleaned = projGalleryUrlInput.trim();
    if (!cleaned) return;
    setProjGalleryImages((prev) => Array.from(new Set([...prev, cleaned])).slice(0, 10));
    setProjGalleryUrlInput('');
  };

  const resetProjectForm = () => {
    setEditingProjectId(null);
    setProjTitle('');
    setProjType('personal');
    setProjClientName('');
    setProjClientPhoto('');
    setProjDesc('');
    setProjFeatures('');
    setProjTech('');
    setProjImage('');
    setProjGalleryImages([]);
    setProjGalleryUrlInput('');
    setProjImageFit('cover');
    setProjGithub('');
    setProjLive('');
    setProjInstagram('');
    setProjYoutube('');
    setProjFeatured(false);
    setProjSeoTitle('');
    setProjSeoDesc('');
  };

  const handleEditProject = (project: ProjectItem) => {
    setEditingProjectId(project.id);
    setProjTitle(project.title);
    setProjType(project.project_type === 'client' ? 'client' : 'personal');
    setProjClientName(project.client_name || '');
    setProjClientPhoto(project.client_photo_url || '');
    setProjDesc(project.description);
    setProjFeatures((project.features ?? []).join('\n'));
    setProjTech(project.technologies.join(', '));
    setProjImage(project.image_url);
    setProjGalleryImages(project.gallery_images ?? []);
    setProjGalleryUrlInput('');
    setProjImageFit(project.image_fit ?? 'cover');
    setProjGithub(project.github_url);
    setProjLive(project.live_url);
    setProjInstagram(project.instagram_url || '');
    setProjYoutube(project.youtube_url || '');
    setProjFeatured(project.featured);
    setProjSeoTitle(project.seo_title || '');
    setProjSeoDesc(project.seo_description || '');
  };

  const handleSaveProject = async (e: FormEvent) => {
    e.preventDefault();
    if (!projTitle.trim() || !projDesc.trim()) {
      showNotice('err', 'Project title and description are required.');
      return;
    }

    const techList = projTech
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const featureList = projFeatures
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);

    const payload: Partial<ProjectItem> = {
      id: editingProjectId ?? undefined,
      title: projTitle.trim(),
      project_type: projType,
      client_name: projType === 'client' ? projClientName.trim() : '',
      client_photo_url: projType === 'client' ? projClientPhoto.trim() : '',
      description: projDesc.trim(),
      features: featureList,
      technologies: techList.length > 0 ? techList : ['Python', 'Django'],
      image_url: projImage.trim(),
      gallery_images: projGalleryImages.map((u) => u.trim()).filter(Boolean),
      image_fit: projImageFit,
      github_url: projGithub.trim(),
      live_url: projLive.trim(),
      instagram_url: projInstagram.trim(),
      youtube_url: projYoutube.trim(),
      featured: projFeatured,
      seo_title: projSeoTitle.trim(),
      seo_description: projSeoDesc.trim(),
    };

    const res = await syncStaffProject(
      editingProjectId !== null ? 'update' : 'create',
      payload,
      authToken
    );
    if (!res.ok || !res.project) {
      showNotice('err', res.error || 'Could not save project.');
      return;
    }

    const nextProjects =
      editingProjectId !== null
        ? projects.map((p) => (p.id === res.project!.id ? res.project! : p))
        : [res.project, ...projects];

    setProjects(nextProjects);
    onSyncPortfolio({
      skills,
      projects: nextProjects,
      reviews: reviews.filter((r) => r.is_approved),
    });
    showNotice(
      'ok',
      editingProjectId !== null
        ? `Updated "${res.project.title}" and synced live portfolio + SEO.`
        : `Published "${res.project.title}" with live SEO page /projects/${resolveProjectSlug(res.project)}/.`
    );
    resetProjectForm();
  };

  const handleDeleteProject = async (project: ProjectItem) => {
    const res = await syncStaffProject('delete', project, authToken);
    if (!res.ok) {
      showNotice('err', res.error || 'Could not delete project.');
      return;
    }
    const nextProjects = projects.filter((p) => p.id !== project.id);
    setProjects(nextProjects);
    onSyncPortfolio({
      skills,
      projects: nextProjects,
      reviews: reviews.filter((r) => r.is_approved),
    });
    if (editingProjectId === project.id) resetProjectForm();
    showNotice('ok', `Deleted project "${project.title}".`);
  };

  const resetSkillForm = () => {
    setEditingSkillId(null);
    setSkillName('');
    setSkillCategory('Programming');
    setSkillProficiency(85);
    setSkillOrder(skills.length + 1);
  };

  const handleEditSkill = (skill: SkillItem) => {
    setEditingSkillId(skill.id);
    setSkillName(skill.name);
    setSkillCategory(skill.category);
    setSkillProficiency(skill.proficiency);
    setSkillOrder(skill.order);
  };

  const handleSaveSkill = async (e: FormEvent) => {
    e.preventDefault();
    if (!skillName.trim()) {
      showNotice('err', 'Skill name is required.');
      return;
    }

    const payload: Partial<SkillItem> = {
      id: editingSkillId ?? undefined,
      name: skillName.trim(),
      category: skillCategory.trim() || 'Technical Skill',
      proficiency: Math.min(100, Math.max(10, Number(skillProficiency) || 85)),
      order: Number(skillOrder) || skills.length + 1,
    };

    const res = await syncStaffSkill(
      editingSkillId !== null ? 'update' : 'create',
      payload,
      authToken
    );
    if (!res.ok || !res.skill) {
      showNotice('err', res.error || 'Could not save skill.');
      return;
    }

    const nextSkills =
      editingSkillId !== null
        ? skills.map((s) => (s.id === res.skill!.id ? res.skill! : s))
        : [...skills, res.skill];
    nextSkills.sort((a, b) => a.order - b.order || a.id - b.id);

    setSkills(nextSkills);
    onSyncPortfolio({
      skills: nextSkills,
      projects,
      reviews: reviews.filter((r) => r.is_approved),
    });
    showNotice(
      'ok',
      editingSkillId !== null
        ? `Updated skill "${res.skill.name}".`
        : `Added skill "${res.skill.name}" to your live portfolio.`
    );
    resetSkillForm();
  };

  const handleDeleteSkill = async (skill: SkillItem) => {
    const res = await syncStaffSkill('delete', skill, authToken);
    if (!res.ok) {
      showNotice('err', res.error || 'Could not delete skill.');
      return;
    }
    const nextSkills = skills.filter((s) => s.id !== skill.id);
    setSkills(nextSkills);
    onSyncPortfolio({
      skills: nextSkills,
      projects,
      reviews: reviews.filter((r) => r.is_approved),
    });
    if (editingSkillId === skill.id) resetSkillForm();
    showNotice('ok', `Removed skill "${skill.name}".`);
  };

  const resetReviewForm = () => {
    setEditingReviewId(null);
    setReviewAuthor('');
    setReviewRole('');
    setReviewProjectName('');
    setReviewAvatar('');
    setReviewProjectImage('');
    setReviewLiveUrl('');
    setReviewInstagramUrl('');
    setReviewYoutubeUrl('');
    setReviewQuote('');
    setReviewRating(5);
    setReviewApproved(true);
  };

  const handleEditReview = (review: ReviewItem) => {
    setEditingReviewId(review.id);
    setReviewAuthor(review.author_name);
    setReviewRole(review.role_or_company || '');
    setReviewProjectName(review.project_name || '');
    setReviewAvatar(review.avatar_url || '');
    setReviewProjectImage(review.project_image_url || '');
    setReviewLiveUrl(review.live_url || '');
    setReviewInstagramUrl(review.instagram_url || '');
    setReviewYoutubeUrl(review.youtube_url || '');
    setReviewQuote(review.quote);
    setReviewRating(review.rating);
    setReviewApproved(review.is_approved);
  };

  const handleSaveReview = async (e: FormEvent) => {
    e.preventDefault();
    if (!reviewAuthor.trim() || !reviewQuote.trim()) {
      showNotice('err', 'Client name and testimonial quote are required.');
      return;
    }
    const res = await syncStaffReview(
      editingReviewId !== null ? 'update' : 'create',
      {
        id: editingReviewId ?? undefined,
        author_name: reviewAuthor.trim(),
        role_or_company: reviewRole.trim(),
        project_name: reviewProjectName.trim(),
        avatar_url: reviewAvatar.trim(),
        project_image_url: reviewProjectImage.trim(),
        live_url: reviewLiveUrl.trim(),
        instagram_url: reviewInstagramUrl.trim(),
        youtube_url: reviewYoutubeUrl.trim(),
        quote: reviewQuote.trim(),
        rating: reviewRating,
        is_approved: reviewApproved,
      },
      authToken
    );
    if (!res.ok || !res.review) {
      showNotice('err', res.error || 'Could not save client review.');
      return;
    }
    const nextReviews =
      editingReviewId !== null
        ? reviews.map((r) => (r.id === res.review!.id ? res.review! : r))
        : [res.review, ...reviews];
    setReviews(nextReviews);
    onSyncPortfolio({
      skills,
      projects,
      reviews: nextReviews.filter((r) => r.is_approved),
    });
    showNotice(
      'ok',
      editingReviewId !== null
        ? `Updated review from ${res.review.author_name}.`
        : `Saved review from ${res.review.author_name}.`
    );
    resetReviewForm();
  };

  const handleToggleReview = async (review: ReviewItem) => {
    const res = await syncStaffReview(
      'toggle',
      { id: review.id, is_approved: !review.is_approved },
      authToken
    );
    if (!res.ok || !res.review) {
      showNotice('err', res.error || 'Could not update review.');
      return;
    }
    const nextReviews = reviews.map((r) => (r.id === res.review!.id ? res.review! : r));
    setReviews(nextReviews);
    onSyncPortfolio({
      skills,
      projects,
      reviews: nextReviews.filter((r) => r.is_approved),
    });
    showNotice(
      'ok',
      res.review.is_approved
        ? `Approved review by ${res.review.author_name}.`
        : `Hidden review by ${res.review.author_name}.`
    );
  };

  const handleDeleteReview = async (review: ReviewItem) => {
    const res = await syncStaffReview('delete', review, authToken);
    if (!res.ok) {
      showNotice('err', res.error || 'Could not delete review.');
      return;
    }
    const nextReviews = reviews.filter((r) => r.id !== review.id);
    setReviews(nextReviews);
    onSyncPortfolio({
      skills,
      projects,
      reviews: nextReviews.filter((r) => r.is_approved),
    });
    showNotice('ok', `Deleted review from ${review.author_name}.`);
  };

  const handleSaveAbout = async (e: FormEvent) => {
    e.preventDefault();
    if (!aboutHeadline.trim() || !aboutBio.trim()) {
      showNotice('err', 'About headline and detailed bio are required.');
      return;
    }
    const payload: AboutSettings = {
      eyebrow: aboutEyebrow.trim() || 'About Me',
      headline: aboutHeadline.trim(),
      bio: aboutBio.trim(),
      focus_areas: aboutFocusAreas
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      highlights: aboutHighlights
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean),
      portrait_url: aboutPortraitUrl.trim(),
      bg_image_url: aboutBgImageUrl.trim(),
    };
    const res = await syncStaffAbout(payload, authToken);
    if (!res.ok || !res.about) {
      showNotice('err', res.error || 'Could not save About Me details.');
      return;
    }
    setAboutData(res.about);
    onSyncPortfolio({
      skills,
      projects,
      reviews: reviews.filter((r) => r.is_approved),
      about: res.about,
      education,
    });
    showNotice('ok', 'Updated About Me details and right-side blurred background image.');
  };

  const resetEduForm = () => {
    setEditingEduId(null);
    setEduPeriod('Degree Program');
    setEduPartner('');
    setEduDegree('');
    setEduInstitution('');
    setEduDesc('');
    setEduImageUrl('');
  };

  const handleEditEducation = (edu: EducationItem) => {
    setEditingEduId(edu.id);
    setEduPeriod(edu.period || 'Degree Program');
    setEduPartner(edu.program_partner || '');
    setEduDegree(edu.degree || '');
    setEduInstitution(edu.institution || '');
    setEduDesc(edu.description || '');
    setEduImageUrl(edu.image_url || '');
  };

  const handleSaveEducation = async (e: FormEvent) => {
    e.preventDefault();
    if (!eduDegree.trim()) {
      showNotice('err', 'Card title / degree name is required.');
      return;
    }
    const res = await syncStaffEducation(
      editingEduId !== null ? 'update' : 'create',
      {
        id: editingEduId ?? undefined,
        period: eduPeriod.trim() || 'Education',
        program_partner: eduPartner.trim(),
        degree: eduDegree.trim(),
        institution: eduInstitution.trim(),
        description: eduDesc.trim(),
        image_url: eduImageUrl.trim(),
      },
      authToken
    );
    if (!res.ok || !res.education) {
      showNotice('err', res.error || 'Could not save education/detail card.');
      return;
    }
    const nextEducation =
      editingEduId !== null
        ? education.map((ed) => (ed.id === res.education!.id ? res.education! : ed))
        : [...education, res.education];
    setEducation(nextEducation);
    onSyncPortfolio({
      skills,
      projects,
      reviews: reviews.filter((r) => r.is_approved),
      about: aboutData,
      education: nextEducation,
    });
    showNotice(
      'ok',
      editingEduId !== null
        ? `Updated "${res.education.degree}" card.`
        : `Added "${res.education.degree}" card to About section.`
    );
    resetEduForm();
  };

  const handleDeleteEducation = async (edu: EducationItem) => {
    const res = await syncStaffEducation('delete', edu, authToken);
    if (!res.ok) {
      showNotice('err', res.error || 'Could not delete card.');
      return;
    }
    const nextEducation = education.filter((ed) => ed.id !== edu.id);
    setEducation(nextEducation);
    onSyncPortfolio({
      skills,
      projects,
      reviews: reviews.filter((r) => r.is_approved),
      about: aboutData,
      education: nextEducation,
    });
    if (editingEduId === edu.id) resetEduForm();
    showNotice('ok', `Removed "${edu.degree}" card.`);
  };

  const handleAddSiteGalleryUrl = () => {
    const cleaned = siteGalleryUrlInput.trim();
    if (!cleaned) return;
    setSiteGallery((prev) => Array.from(new Set([...prev, cleaned])).slice(0, 12));
    setSiteGalleryUrlInput('');
  };

  const buildCurrentSiteImagesPayload = (overrideAutoMove?: boolean): SiteImagesConfig => ({
    gallery: siteGallery.map((u) => u.trim()).filter(Boolean),
    home_image: siteHomeImage.trim(),
    about_image: siteAboutImage.trim(),
    contact_image: siteContactImage.trim(),
    auto_move: overrideAutoMove !== undefined ? overrideAutoMove : siteAutoMove,
    interval_ms: Math.max(1200, Math.min(12000, Number(siteIntervalMs) || 3800)),
    home_speed_ms: Math.max(1200, Math.min(12000, Number(siteHomeSpeedMs) || 3200)),
    about_speed_ms: Math.max(1200, Math.min(12000, Number(siteAboutSpeedMs) || 3800)),
    contact_speed_ms: Math.max(1200, Math.min(12000, Number(siteContactSpeedMs) || 4400)),
    cut_style: siteCutStyle,
  });

  const handleSaveSiteImages = async (e: FormEvent) => {
    e.preventDefault();
    const payload = buildCurrentSiteImagesPayload();
    const res = await syncStaffSiteImages(payload, authToken);
    if (!res.ok || !res.siteImages) {
      showNotice('err', res.error || 'Could not save site images configuration.');
      return;
    }
    setSiteGallery(res.siteImages.gallery);
    setSiteHomeImage(res.siteImages.home_image);
    setSiteAboutImage(res.siteImages.about_image);
    setSiteContactImage(res.siteImages.contact_image);
    setSiteAutoMove(res.siteImages.auto_move);
    setSiteIntervalMs(res.siteImages.interval_ms);
    setSiteHomeSpeedMs(res.siteImages.home_speed_ms || 3200);
    setSiteAboutSpeedMs(res.siteImages.about_speed_ms || 3800);
    setSiteContactSpeedMs(res.siteImages.contact_speed_ms || 4400);
    setSiteCutStyle(res.siteImages.cut_style);
    onSyncPortfolio({
      skills,
      projects,
      reviews: reviews.filter((r) => r.is_approved),
      about: aboutData,
      education,
      siteImages: res.siteImages,
    });
    showNotice('ok', 'Saved site images, per-image speeds & left-right-left animations.');
  };

  const handleToggleSiteAutoMove = async () => {
    const nextAutoMove = !siteAutoMove;
    setSiteAutoMove(nextAutoMove);
    if (nextAutoMove) {
      setSitePreviewSteps((prev) => ({
        home: prev.home + 1,
        about: prev.about + 1,
        contact: prev.contact + 1,
      }));
    }
    const payload = buildCurrentSiteImagesPayload(nextAutoMove);
    const res = await syncStaffSiteImages(payload, authToken);
    if (res.ok && res.siteImages) {
      onSyncPortfolio({
        skills,
        projects,
        reviews: reviews.filter((r) => r.is_approved),
        about: aboutData,
        education,
        siteImages: res.siteImages,
      });
      showNotice(
        'ok',
        nextAutoMove
          ? 'Started image motion & left-right-left animations across all 3 positions.'
          : 'Stopped image motion across all 3 positions.'
      );
    }
  };

  const resetServiceForm = () => {
    setEditingServiceId(null);
    setSvcTitle('');
    setSvcDesc('');
    setSvcIcon('Globe');
    setSvcTech('');
    setSvcOrder(services.length + 1);
    setSvcExpertName('');
    setSvcExpertRole('');
    setSvcExpertExp('');
    setSvcExpertImage('');
  };

  const handleEditService = (service: ServiceItem) => {
    setEditingServiceId(service.id);
    setSvcTitle(service.title);
    setSvcDesc(service.description);
    setSvcIcon(service.icon_name || 'Globe');
    setSvcTech((service.technologies ?? []).join(', '));
    setSvcOrder(service.order || 1);
    setSvcExpertName(service.expert_name || '');
    setSvcExpertRole(service.expert_role || '');
    setSvcExpertExp(service.expert_experience || '');
    setSvcExpertImage(service.expert_image_url || '');
  };

  const handleSaveService = async (e: FormEvent) => {
    e.preventDefault();
    if (!svcTitle.trim() || !svcDesc.trim()) {
      showNotice('err', 'Service title and description are required.');
      return;
    }

    const techList = svcTech
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const payload: Partial<ServiceItem> = {
      id: editingServiceId ?? undefined,
      title: svcTitle.trim(),
      description: svcDesc.trim(),
      icon_name: svcIcon,
      technologies: techList.length > 0 ? techList : ['Python', 'Django'],
      order: Number(svcOrder) || services.length + 1,
      expert_name: svcExpertName.trim(),
      expert_role: svcExpertRole.trim(),
      expert_experience: svcExpertExp.trim(),
      expert_image_url: svcExpertImage.trim(),
    };

    const res = await syncStaffService(
      editingServiceId !== null ? 'update' : 'create',
      payload,
      authToken
    );
    if (!res.ok || !res.service) {
      showNotice('err', res.error || 'Could not save service.');
      return;
    }

    const nextServices =
      editingServiceId !== null
        ? services.map((sv) => (sv.id === res.service!.id ? res.service! : sv))
        : [...services, res.service];
    nextServices.sort((a, b) => a.order - b.order || a.id - b.id);

    setServices(nextServices);
    onSyncPortfolio({
      skills,
      projects,
      reviews: reviews.filter((r) => r.is_approved),
      services: nextServices,
      teamExperts,
    });
    showNotice(
      'ok',
      editingServiceId !== null
        ? `Updated service "${res.service.title}".`
        : `Added service "${res.service.title}".`
    );
    resetServiceForm();
  };

  const handleDeleteService = async (service: ServiceItem) => {
    const res = await syncStaffService('delete', service, authToken);
    if (!res.ok) {
      showNotice('err', res.error || 'Could not remove service.');
      return;
    }
    const nextServices = services.filter((sv) => sv.id !== service.id);
    setServices(nextServices);
    onSyncPortfolio({
      skills,
      projects,
      reviews: reviews.filter((r) => r.is_approved),
      services: nextServices,
      teamExperts,
    });
    if (editingServiceId === service.id) resetServiceForm();
    showNotice('ok', `Removed service "${service.title}".`);
  };

  const handleRemoveAllServices = async () => {
    if (services.length === 0) return;
    let failed = 0;
    const remaining: ServiceItem[] = [];
    for (const sv of services) {
      const res = await syncStaffService('delete', sv, authToken);
      if (!res.ok) {
        failed += 1;
        remaining.push(sv);
      }
    }
    setServices(remaining);
    onSyncPortfolio({
      skills,
      projects,
      reviews: reviews.filter((r) => r.is_approved),
      services: remaining,
      teamExperts,
    });
    resetServiceForm();
    if (failed > 0) {
      showNotice('err', `Could not remove ${failed} service(s).`);
    } else {
      showNotice('ok', 'Removed all services from your portfolio.');
    }
  };

  const resetExpertForm = () => {
    setEditingExpertId(null);
    setExpName('');
    setExpRole('');
    setExpExperience('');
    setExpSpecialty('');
    setExpImageUrl('');
    setExpOrder(teamExperts.length + 1);
  };

  const handleEditExpert = (expert: TeamExpertItem) => {
    setEditingExpertId(expert.id);
    setExpName(expert.name);
    setExpRole(expert.role);
    setExpExperience(expert.experience || '');
    setExpSpecialty(expert.specialty || '');
    setExpImageUrl(expert.image_url || '');
    setExpOrder(expert.order || 1);
  };

  const handleSaveExpert = async (e: FormEvent) => {
    e.preventDefault();
    if (!expName.trim() || !expRole.trim()) {
      showNotice('err', 'Team member name and role are required.');
      return;
    }

    const payload: Partial<TeamExpertItem> = {
      id: editingExpertId ?? undefined,
      name: expName.trim(),
      role: expRole.trim(),
      experience: expExperience.trim(),
      specialty: expSpecialty.trim(),
      image_url: expImageUrl.trim(),
      order: Number(expOrder) || teamExperts.length + 1,
    };

    const res = await syncStaffTeamExpert(
      editingExpertId !== null ? 'update' : 'create',
      payload,
      authToken
    );
    if (!res.ok || !res.expert) {
      showNotice('err', res.error || 'Could not save team member expert.');
      return;
    }

    const nextExperts =
      editingExpertId !== null
        ? teamExperts.map((ex) => (ex.id === res.expert!.id ? res.expert! : ex))
        : [...teamExperts, res.expert];
    nextExperts.sort((a, b) => a.order - b.order || a.id - b.id);

    setTeamExperts(nextExperts);
    onSyncPortfolio({
      skills,
      projects,
      reviews: reviews.filter((r) => r.is_approved),
      services,
      teamExperts: nextExperts,
    });
    showNotice(
      'ok',
      editingExpertId !== null
        ? `Updated team expert "${res.expert.name}".`
        : `Added team expert "${res.expert.name}" to Services.`
    );
    resetExpertForm();
  };

  const handleDeleteExpert = async (expert: TeamExpertItem) => {
    const res = await syncStaffTeamExpert('delete', expert, authToken);
    if (!res.ok) {
      showNotice('err', res.error || 'Could not remove team member.');
      return;
    }
    const nextExperts = teamExperts.filter((ex) => ex.id !== expert.id);
    setTeamExperts(nextExperts);
    onSyncPortfolio({
      skills,
      projects,
      reviews: reviews.filter((r) => r.is_approved),
      services,
      teamExperts: nextExperts,
    });
    if (editingExpertId === expert.id) resetExpertForm();
    showNotice('ok', `Removed team expert "${expert.name}".`);
  };

  const handleToggleContactRead = async (msg: ContactMessageItem) => {
    const res = await syncStaffContact(
      'toggleRead',
      { id: msg.id, is_read: !msg.is_read },
      authToken
    );
    if (!res.ok || !res.contact) {
      showNotice('err', res.error || 'Could not update message status.');
      return;
    }
    setContactMessages((prev) =>
      prev.map((m) => (m.id === res.contact!.id ? res.contact! : m))
    );
  };

  const handleDeleteContact = async (msg: ContactMessageItem) => {
    const res = await syncStaffContact('delete', msg, authToken);
    if (!res.ok) {
      showNotice('err', res.error || 'Could not delete contact message.');
      return;
    }
    setContactMessages((prev) => prev.filter((m) => m.id !== msg.id));
    showNotice('ok', `Deleted contact submission from ${msg.name}.`);
  };

  const resetSocialForm = (nextLength = socialLinks.length) => {
    setEditingSocialId(null);
    setSocialLabel('');
    setSocialPlatform('github');
    setSocialUrl('');
    setSocialOrder(nextLength + 1);
    setSocialVisible(true);
  };

  const handleEditSocialLink = (item: SocialLinkItem) => {
    setEditingSocialId(item.id);
    setSocialLabel(item.label);
    setSocialPlatform(item.platform);
    setSocialUrl(item.url || '');
    setSocialOrder(item.order || 1);
    setSocialVisible(item.is_visible !== false);
  };

  const handleApplySocialPreset = (preset: { label: string; platform: SocialPlatformIcon }) => {
    if (!editingSocialId && !socialLabel.trim()) {
      setSocialLabel(preset.label);
    } else if (!editingSocialId) {
      const matchesExistingPreset = SOCIAL_QUICK_PRESETS.some(
        (p) => p.label.toLowerCase() === socialLabel.trim().toLowerCase()
      );
      if (matchesExistingPreset) {
        setSocialLabel(preset.label);
      }
    }
    setSocialPlatform(preset.platform);
  };

  const normalizeSocialUrlInput = (raw: string, platform: SocialPlatformIcon): string => {
    const trimmed = raw.trim();
    if (!trimmed) return '';
    if (/^(https?:\/\/|mailto:|tel:)/i.test(trimmed)) return trimmed;
    if (platform === 'mail' && trimmed.includes('@') && !trimmed.includes('/')) {
      return `mailto:${trimmed}`;
    }
    if (platform === 'whatsapp' && /^\+?[\d\s()-]{7,}$/.test(trimmed)) {
      const digits = trimmed.replace(/\D/g, '');
      return digits ? `https://wa.me/${digits}` : '';
    }
    return `https://${trimmed.replace(/^\/+/, '')}`;
  };

  const handleSaveSocialLink = async (e: FormEvent) => {
    e.preventDefault();
    if (!socialLabel.trim()) {
      showNotice('err', 'Button label is required (e.g. GitHub, Instagram, Portfolio).');
      return;
    }

    const normalizedUrl = normalizeSocialUrlInput(socialUrl, socialPlatform);
    const payload: Partial<SocialLinkItem> = {
      id: editingSocialId ?? undefined,
      label: socialLabel.trim(),
      platform: socialPlatform,
      url: normalizedUrl,
      order: Number(socialOrder) || socialLinks.length + 1,
      is_visible: socialVisible,
    };

    const res = await syncStaffSocialLink(
      editingSocialId !== null ? 'update' : 'create',
      payload,
      authToken
    );
    if (!res.ok || !res.socialLink) {
      showNotice('err', res.error || 'Could not save button link.');
      return;
    }

    const nextLinks =
      editingSocialId !== null
        ? socialLinks.map((item) => (item.id === res.socialLink!.id ? res.socialLink! : item))
        : [...socialLinks, res.socialLink];
    nextLinks.sort((a, b) => a.order - b.order || a.id - b.id);

    setSocialLinks(nextLinks);
    onSyncPortfolio({
      skills,
      projects,
      reviews: reviews.filter((r) => r.is_approved),
      socialLinks: nextLinks,
    });
    showNotice(
      'ok',
      editingSocialId !== null
        ? `Updated "${res.socialLink.label}" button.`
        : `Added "${res.socialLink.label}" button.`
    );
    resetSocialForm(nextLinks.length);
  };

  const handleRemoveSocialUrlOnly = async (item: SocialLinkItem) => {
    const res = await syncStaffSocialLink(
      'update',
      { ...item, url: '' },
      authToken
    );
    if (!res.ok || !res.socialLink) {
      showNotice('err', res.error || 'Could not remove link.');
      return;
    }

    const nextLinks = socialLinks.map((row) =>
      row.id === res.socialLink!.id ? res.socialLink! : row
    );
    setSocialLinks(nextLinks);
    if (editingSocialId === item.id) {
      setSocialUrl('');
    }
    onSyncPortfolio({
      skills,
      projects,
      reviews: reviews.filter((r) => r.is_approved),
      socialLinks: nextLinks,
    });
    showNotice('ok', `Removed link URL from "${item.label}" button.`);
  };

  const handleToggleSocialVisibility = async (item: SocialLinkItem) => {
    const res = await syncStaffSocialLink(
      'update',
      { ...item, is_visible: item.is_visible === false },
      authToken
    );
    if (!res.ok || !res.socialLink) {
      showNotice('err', res.error || 'Could not update button visibility.');
      return;
    }

    const nextLinks = socialLinks.map((row) =>
      row.id === res.socialLink!.id ? res.socialLink! : row
    );
    setSocialLinks(nextLinks);
    if (editingSocialId === item.id) {
      setSocialVisible(res.socialLink.is_visible);
    }
    onSyncPortfolio({
      skills,
      projects,
      reviews: reviews.filter((r) => r.is_approved),
      socialLinks: nextLinks,
    });
    showNotice(
      'ok',
      res.socialLink.is_visible
        ? `Showing "${item.label}" button on site.`
        : `Hid "${item.label}" button from site.`
    );
  };

  const handleDeleteSocialLink = async (item: SocialLinkItem) => {
    const res = await syncStaffSocialLink('delete', item, authToken);
    if (!res.ok) {
      showNotice('err', res.error || 'Could not delete button.');
      return;
    }

    const nextLinks = socialLinks.filter((row) => row.id !== item.id);
    setSocialLinks(nextLinks);
    if (editingSocialId === item.id) {
      resetSocialForm(nextLinks.length);
    }
    onSyncPortfolio({
      skills,
      projects,
      reviews: reviews.filter((r) => r.is_approved),
      socialLinks: nextLinks,
    });
    showNotice('ok', `Deleted "${item.label}" button and link.`);
  };

  const handleDownloadProjectZip = async () => {
    setDownloadingZip(true);
    const res = await downloadAdminProjectZip(authToken);
    setDownloadingZip(false);
    if (!res.ok) {
      showNotice('err', res.error || 'Could not download project ZIP.');
      return;
    }
    showNotice('ok', 'Downloaded portfolio_important_files.zip.');
  };

  const unreadCount = contactMessages.filter((m) => !m.is_read).length;
  const clientProjectsCount = projects.filter((p) => p.project_type === 'client').length;

  // Loading / Auth Gate
  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-[#FFF7ED] flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl border border-[#E2E8F0] px-8 py-6 text-sm font-medium text-[#64748B] shadow-xs">
          Checking admin session...
        </div>
      </div>
    );
  }

  if (!authToken || !authStatus?.authenticated) {
    const isSetupMode = Boolean(authStatus?.needsSetup);

    return (
      <div className="h-screen overflow-y-auto overflow-x-hidden bg-[#FFF7ED] text-[#1F2937] flex flex-col">
        <header className="bg-white border-b border-[#E2E8F0]">
          <div className="max-w-[1180px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onBackToSite();
              }}
              className="focus:outline-none"
            >
              <BrandLogo label="Portfolio" />
            </a>

            <button
              type="button"
              onClick={onBackToSite}
              className="inline-flex items-center gap-2 text-xs font-semibold text-[#EA580C] hover:text-[#1F2937] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Portfolio</span>
            </button>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center px-5 py-12">
          <div className="w-full max-w-md bg-white rounded-3xl border border-[#F97316]/20 p-7 sm:p-9 shadow-lg shadow-[#F97316]/5">
            <div className="w-12 h-12 rounded-2xl bg-[#FFF7ED] border border-[#F97316]/25 text-[#F97316] flex items-center justify-center">
              <Shield className="w-6 h-6" />
            </div>

            <span className="mt-5 block text-[11px] font-bold tracking-[0.16em] uppercase text-[#EA580C]">
              {isSetupMode ? 'First-Run Admin Setup' : 'Protected Route · /admin@'}
            </span>
            <h1 className="mt-1.5 text-2xl font-bold tracking-[-0.02em] text-[#1F2937]">
              {isSetupMode ? 'Claim Admin Dashboard' : 'Admin Dashboard Sign In'}
            </h1>
            <p className="mt-2 text-xs sm:text-sm text-[#64748B] leading-relaxed">
              {isSetupMode
                ? 'Set your server-hashed admin username and password once to lock and manage skills, projects, client work, live links, and contact messages.'
                : 'Sign in with your admin credentials to manage skills, projects, client projects, live links, reviews, and contact submissions.'}
            </p>

            <form
              onSubmit={isSetupMode ? handleSetupSubmit : handleLoginSubmit}
              className="mt-6 space-y-4"
            >
              <div>
                <label
                  htmlFor="admin-username"
                  className="block text-xs font-semibold text-[#1F2937]"
                >
                  Username
                </label>
                <input
                  id="admin-username"
                  type="text"
                  autoComplete="username"
                  value={authUsername}
                  onChange={(e) => setAuthUsername(e.target.value)}
                  placeholder="Username"
                  className="mt-1.5 w-full px-4 py-3 rounded-xl bg-[#FFF7ED]/60 border border-[#E2E8F0] focus:border-[#F97316] focus:bg-white focus:outline-none text-sm text-[#1F2937]"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="block text-xs font-semibold text-[#1F2937]"
                >
                  Password
                </label>
                <div className="mt-1.5 relative">
                  <input
                    id="admin-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={isSetupMode ? 'new-password' : 'current-password'}
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    placeholder={isSetupMode ? 'Minimum 8 characters' : 'Enter password'}
                    className="w-full px-4 py-3 pr-11 rounded-xl bg-[#FFF7ED]/60 border border-[#E2E8F0] focus:border-[#F97316] focus:bg-white focus:outline-none text-sm text-[#1F2937]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#1F2937] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {isSetupMode && (
                <div>
                  <label
                    htmlFor="admin-confirm-password"
                    className="block text-xs font-semibold text-[#1F2937]"
                  >
                    Confirm Password
                  </label>
                  <input
                    id="admin-confirm-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={authConfirmPassword}
                    onChange={(e) => setAuthConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="mt-1.5 w-full px-4 py-3 rounded-xl bg-[#FFF7ED]/60 border border-[#E2E8F0] focus:border-[#F97316] focus:bg-white focus:outline-none text-sm text-[#1F2937]"
                  />
                </div>
              )}

              {authError && (
                <p role="alert" className="text-xs font-medium text-[#DC2626]">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-[#F97316] hover:bg-[#EA580C] disabled:opacity-60 text-white text-xs font-bold tracking-[0.06em] uppercase shadow-sm shadow-[#F97316]/25 transition-colors cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>
                  {authSubmitting
                    ? 'Verifying...'
                    : isSetupMode
                      ? 'Save Credentials & Enter Dashboard'
                      : 'Sign In to Dashboard'}
                </span>
              </button>
            </form>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="h-screen overflow-y-auto overflow-x-hidden bg-[#FFF7ED]/50 text-[#1F2937] flex flex-col">
      {/* Top Admin Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#E2E8F0]">
        <div className="max-w-[1320px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onBackToSite();
              }}
              className="focus:outline-none"
            >
              <BrandLogo label="Portfolio" />
            </a>
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFF7ED] border border-[#F97316]/25 text-[11px] font-semibold text-[#EA580C]">
              <Shield className="w-3 h-3" />
              <span>Admin · {authStatus.username || 'Staff'}</span>
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleDownloadProjectZip}
              disabled={downloadingZip}
              title="Download all important project files as ZIP"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-[#E2E8F0] hover:border-[#F97316] disabled:opacity-60 text-xs font-semibold text-[#1F2937] transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#F97316]" />
              <span className="hidden sm:inline">
                {downloadingZip ? 'Zipping...' : 'Export ZIP'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => loadDashboard(authToken)}
              disabled={loadingDashboard}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-[#E2E8F0] hover:border-[#F97316] text-xs font-semibold text-[#1F2937] transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingDashboard ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <button
              type="button"
              onClick={onBackToSite}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#FFF7ED] border border-[#F97316]/25 hover:border-[#F97316] text-xs font-semibold text-[#EA580C] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Live Site</span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#1F2937] hover:bg-[#EA580C] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1320px] w-full mx-auto px-5 sm:px-8 py-8 space-y-6">
        {/* Overview Metric Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#64748B]">Projects &amp; Client Work</span>
              <FolderGit2 className="w-4 h-4 text-[#F97316]" />
            </div>
            <p className="mt-2 text-2xl font-bold text-[#1F2937] tabular-nums">{projects.length}</p>
            <p className="mt-0.5 text-[11px] text-[#64748B]">
              {clientProjectsCount} client · {projects.length - clientProjectsCount} personal
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#64748B]">Technical Skills</span>
              <Sparkles className="w-4 h-4 text-[#F97316]" />
            </div>
            <p className="mt-2 text-2xl font-bold text-[#1F2937] tabular-nums">{skills.length}</p>
            <p className="mt-0.5 text-[11px] text-[#64748B]">Synced with Skills &amp; JSON-LD</p>
          </div>

          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#64748B]">Client Reviews</span>
              <MessageSquareQuote className="w-4 h-4 text-[#F97316]" />
            </div>
            <p className="mt-2 text-2xl font-bold text-[#1F2937] tabular-nums">{reviews.length}</p>
            <p className="mt-0.5 text-[11px] text-[#64748B]">
              {reviews.filter((r) => r.is_approved).length} approved public
            </p>
          </div>

          <button
            type="button"
            onClick={() => setTab('contacts')}
            className="text-left bg-white rounded-2xl border border-[#E2E8F0] hover:border-[#F97316] p-5 shadow-xs transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#64748B]">Contact Inbox</span>
              <Mail className="w-4 h-4 text-[#F97316]" />
            </div>
            <p className="mt-2 text-2xl font-bold text-[#1F2937] tabular-nums">
              {contactMessages.length}
            </p>
            <p className="mt-0.5 text-[11px] font-semibold text-[#EA580C]">
              {unreadCount > 0 ? `${unreadCount} unread message(s)` : 'All messages read'}
            </p>
          </button>
        </div>

        {/* Navigation Tabs + Status Feedback */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-white border border-[#E2E8F0] rounded-2xl shadow-xs">
            {(
              [
                { id: 'projects', label: `Projects & Live Links (${projects.length})` },
                { id: 'skills', label: `Skills (${skills.length})` },
                {
                  id: 'services',
                  label: `Services & Team (${services.length} · ${teamExperts.length})`,
                },
                { id: 'about', label: `About Me (${education.length})` },
                { id: 'siteImages', label: `Site Images (${siteGallery.length})` },
                { id: 'reviews', label: `Client Reviews (${reviews.length})` },
                { id: 'socialLinks', label: `Buttons & Links (${socialLinks.length})` },
                {
                  id: 'contacts',
                  label:
                    unreadCount > 0
                      ? `Contact Form (${unreadCount} new)`
                      : `Contact Form (${contactMessages.length})`,
                },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  setFeedback(null);
                }}
                className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  tab === item.id
                    ? 'bg-[#F97316] text-white shadow-xs'
                    : 'text-[#64748B] hover:text-[#1F2937]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {feedback && (
            <span
              className={`px-4 py-2 rounded-full text-xs font-semibold ${
                feedback.type === 'ok'
                  ? 'bg-[#DCFCE7] text-[#15803D]'
                  : 'bg-[#FEE2E2] text-[#DC2626]'
              }`}
            >
              {feedback.text}
            </span>
          )}
        </div>

        {/* TAB 1: PROJECTS, CLIENT PROJECTS & LIVE LINKS */}
        {tab === 'projects' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <form
              onSubmit={handleSaveProject}
              className="lg:col-span-5 bg-white rounded-3xl border border-[#E2E8F0] p-6 space-y-4 shadow-xs"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[#1F2937]">
                  {editingProjectId !== null ? 'Edit Project' : 'Push New Project'}
                </h2>
                <span className="text-[11px] font-semibold text-[#EA580C]">Auto SEO Page</span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { value: 'personal', label: 'Personal Project', icon: Layers },
                    { value: 'client', label: 'Client Project', icon: Briefcase },
                  ] as const
                ).map((option) => {
                  const Icon = option.icon;
                  const active = projType === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setProjType(option.value)}
                      className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#F97316] border-[#F97316] text-white'
                          : 'bg-[#FFF7ED]/60 border-[#E2E8F0] text-[#1F2937] hover:border-[#F97316]/50'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{option.label}</span>
                    </button>
                  );
                })}
              </div>

              {projType === 'client' && (
                <div className="rounded-2xl border border-[#F97316]/25 bg-[#FFF7ED]/50 p-3.5 space-y-3">
                  <span className="block text-[11px] font-bold uppercase tracking-[0.12em] text-[#EA580C]">
                    Client Details &amp; Photo
                  </span>
                  <input
                    type="text"
                    value={projClientName}
                    onChange={(e) => setProjClientName(e.target.value)}
                    placeholder="Client / Company name (optional)"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#E2E8F0] text-sm text-[#1F2937] focus:outline-none focus:border-[#F97316]"
                  />

                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        {projClientPhoto ? (
                          <img
                            src={projClientPhoto}
                            alt="Client preview"
                            className="w-14 h-16 rounded-xl object-cover border border-[#F97316]/30 bg-white shrink-0"
                          />
                        ) : (
                          <div className="w-14 h-16 rounded-xl bg-white border border-[#E2E8F0] text-[#EA580C] flex items-center justify-center shrink-0">
                            <User className="w-5 h-5" />
                          </div>
                        )}
                        <span className="text-xs font-semibold text-[#1F2937]">
                          Client Photo (Rectangle)
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-[#F97316]/30 hover:border-[#F97316] text-[11px] font-semibold text-[#EA580C] cursor-pointer">
                          <Upload className="w-3 h-3" />
                          <span>
                            {uploadingField === 'clientPhoto' ? 'Uploading...' : 'Upload Photo'}
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleImageFileSelect(e, 'clientPhoto')}
                            className="hidden"
                          />
                        </label>
                        {projClientPhoto && (
                          <button
                            type="button"
                            onClick={() => setProjClientPhoto('')}
                            aria-label="Remove client photo"
                            className="p-1.5 rounded-full bg-white border border-[#E2E8F0] text-[#64748B] hover:text-[#DC2626] cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                    <input
                      type="text"
                      value={projClientPhoto}
                      onChange={(e) => setProjClientPhoto(e.target.value)}
                      placeholder="Or paste Client Photo URL (https://...)"
                      className="w-full px-3 py-2 rounded-xl bg-white border border-[#E2E8F0] text-xs text-[#1F2937] focus:outline-none focus:border-[#F97316]"
                    />
                  </div>
                </div>
              )}

              <input
                type="text"
                value={projTitle}
                onChange={(e) => setProjTitle(e.target.value)}
                placeholder="Project title *"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF7ED]/60 border border-[#E2E8F0] text-sm text-[#1F2937] focus:outline-none focus:border-[#F97316]"
              />

              <textarea
                rows={3}
                value={projDesc}
                onChange={(e) => setProjDesc(e.target.value)}
                placeholder="Project description *"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF7ED]/60 border border-[#E2E8F0] text-sm text-[#1F2937] focus:outline-none focus:border-[#F97316] resize-none"
              />

              <textarea
                rows={2}
                value={projFeatures}
                onChange={(e) => setProjFeatures(e.target.value)}
                placeholder="Key features (one per line)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF7ED]/60 border border-[#E2E8F0] text-sm text-[#1F2937] focus:outline-none focus:border-[#F97316] resize-none"
              />

              <input
                type="text"
                value={projTech}
                onChange={(e) => setProjTech(e.target.value)}
                placeholder="Technologies (Python, Django, SQL, React)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF7ED]/60 border border-[#E2E8F0] text-sm text-[#1F2937] focus:outline-none focus:border-[#F97316]"
              />

              {/* Project Image Options: Cover, Fit Mode & Extra Gallery */}
              <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFF7ED]/40 p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1F2937]">
                    <ImagePlus className="w-3.5 h-3.5 text-[#F97316]" />
                    <span>Project Cover Image</span>
                  </span>
                  <div className="flex items-center gap-1.5">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-[#F97316]/30 hover:border-[#F97316] text-[11px] font-semibold text-[#EA580C] cursor-pointer">
                      <Upload className="w-3 h-3" />
                      <span>
                        {uploadingField === 'projectImage' ? 'Uploading...' : 'Upload Image'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleImageFileSelect(e, 'projectImage')}
                        className="hidden"
                      />
                    </label>
                    {projImage && (
                      <button
                        type="button"
                        onClick={() => setProjImage('')}
                        aria-label="Remove project image"
                        className="p-1.5 rounded-full bg-white border border-[#E2E8F0] text-[#64748B] hover:text-[#DC2626] cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>

                {projImage && (
                  <img
                    src={projImage}
                    alt="Project preview"
                    className={`w-full h-36 rounded-xl border border-[#E2E8F0] bg-white ${
                      projImageFit === 'contain'
                        ? 'object-contain p-1.5'
                        : projImageFit === 'top'
                        ? 'object-cover object-top'
                        : 'object-cover object-center'
                    }`}
                  />
                )}

                <input
                  type="text"
                  value={projImage}
                  onChange={(e) => setProjImage(e.target.value)}
                  placeholder="Or paste Project Image URL (https://...)"
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#E2E8F0] text-xs text-[#1F2937] focus:outline-none focus:border-[#F97316]"
                />

                {/* Display Fit Options */}
                <div className="pt-1 space-y-1.5">
                  <span className="block text-[11px] font-bold uppercase tracking-[0.1em] text-[#64748B]">
                    Image Display Option
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { value: 'cover', label: 'Fill Box' },
                        { value: 'contain', label: 'Full Image' },
                        { value: 'top', label: 'Top Focus' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setProjImageFit(opt.value)}
                        className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                          projImageFit === opt.value
                            ? 'bg-[#F97316] border-[#F97316] text-white'
                            : 'bg-white border-[#E2E8F0] text-[#1F2937] hover:border-[#F97316]/50'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Extra Project Gallery Images */}
                <div className="pt-2 border-t border-[#E2E8F0]/80 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#64748B]">
                      Extra Project Images ({projGalleryImages.length})
                    </span>
                    <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-[#F97316]/30 hover:border-[#F97316] text-[11px] font-semibold text-[#EA580C] cursor-pointer">
                      <Plus className="w-3 h-3" />
                      <span>
                        {uploadingField === 'galleryImage' ? 'Uploading...' : 'Add Photos'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={(e) => handleImageFileSelect(e, 'galleryImage')}
                        className="hidden"
                      />
                    </label>
                  </div>

                  {projGalleryImages.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {projGalleryImages.map((url, idx) => (
                        <div
                          key={`${url}-${idx}`}
                          className="relative group w-16 h-12 rounded-lg overflow-hidden border border-[#E2E8F0] bg-white"
                        >
                          <img
                            src={url}
                            alt={`Gallery ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setProjGalleryImages((prev) => prev.filter((_, i) => i !== idx))
                            }
                            aria-label={`Remove gallery image ${idx + 1}`}
                            className="absolute top-0.5 right-0.5 p-0.5 rounded-full bg-black/65 text-white hover:bg-[#DC2626] cursor-pointer"
                          >
                            <X className="w-2.5 h-2.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={projGalleryUrlInput}
                      onChange={(e) => setProjGalleryUrlInput(e.target.value)}
                      placeholder="Paste extra image URL..."
                      className="flex-1 px-3 py-1.5 rounded-lg bg-white border border-[#E2E8F0] text-xs text-[#1F2937] focus:outline-none focus:border-[#F97316]"
                    />
                    <button
                      type="button"
                      onClick={handleAddGalleryUrl}
                      className="px-3 py-1.5 rounded-lg bg-[#FFF7ED] border border-[#F97316]/30 text-[11px] font-semibold text-[#EA580C] hover:bg-[#F97316] hover:text-white transition-colors cursor-pointer"
                    >
                      Add
                    </button>
                  </div>
                </div>
              </div>

              {/* Project & Client Social / Live Links */}
              <div className="space-y-2.5">
                <div className="relative">
                  <input
                    type="url"
                    value={projLive}
                    onChange={(e) => setProjLive(e.target.value)}
                    placeholder={
                      projType === 'client'
                        ? 'Client Live Link URL (https://...)'
                        : 'Live Link URL (https://...)'
                    }
                    className="w-full px-3.5 py-2.5 pr-9 rounded-xl bg-[#FFF7ED]/60 border border-[#E2E8F0] text-sm text-[#1F2937] focus:outline-none focus:border-[#F97316]"
                  />
                  {projLive && (
                    <button
                      type="button"
                      onClick={() => setProjLive('')}
                      aria-label="Remove live link"
                      title="Remove live link"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-[#64748B] hover:text-[#DC2626] hover:bg-[#FEE2E2] transition-colors cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="relative">
                  <input
                    type="url"
                    value={projInstagram}
                    onChange={(e) => setProjInstagram(e.target.value)}
                    placeholder="Instagram Link URL (https://instagram.com/...)"
                    className="w-full px-3.5 py-2.5 pr-9 rounded-xl bg-[#FFF7ED]/60 border border-[#E2E8F0] text-sm text-[#1F2937] focus:outline-none focus:border-[#F97316]"
                  />
                  {projInstagram && (
                    <button
                      type="button"
                      onClick={() => setProjInstagram('')}
                      aria-label="Remove Instagram link"
                      title="Remove Instagram link"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-[#64748B] hover:text-[#DC2626] hover:bg-[#FEE2E2] transition-colors cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="relative">
                  <input
                    type="url"
                    value={projYoutube}
                    onChange={(e) => setProjYoutube(e.target.value)}
                    placeholder="YouTube Link URL (https://youtube.com/...)"
                    className="w-full px-3.5 py-2.5 pr-9 rounded-xl bg-[#FFF7ED]/60 border border-[#E2E8F0] text-sm text-[#1F2937] focus:outline-none focus:border-[#F97316]"
                  />
                  {projYoutube && (
                    <button
                      type="button"
                      onClick={() => setProjYoutube('')}
                      aria-label="Remove YouTube link"
                      title="Remove YouTube link"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-[#64748B] hover:text-[#DC2626] hover:bg-[#FEE2E2] transition-colors cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="relative">
                  <input
                    type="url"
                    value={projGithub}
                    onChange={(e) => setProjGithub(e.target.value)}
                    placeholder="GitHub Repository URL (https://...)"
                    className="w-full px-3.5 py-2.5 pr-9 rounded-xl bg-[#FFF7ED]/60 border border-[#E2E8F0] text-sm text-[#1F2937] focus:outline-none focus:border-[#F97316]"
                  />
                  {projGithub && (
                    <button
                      type="button"
                      onClick={() => setProjGithub('')}
                      aria-label="Remove GitHub link"
                      title="Remove GitHub link"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-[#64748B] hover:text-[#DC2626] hover:bg-[#FEE2E2] transition-colors cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <details className="rounded-xl border border-[#E2E8F0] p-3 text-xs">
                <summary className="font-semibold text-[#64748B] cursor-pointer">
                  Optional SEO Meta Overrides
                </summary>
                <div className="mt-3 space-y-2.5">
                  <input
                    type="text"
                    value={projSeoTitle}
                    onChange={(e) => setProjSeoTitle(e.target.value)}
                    placeholder="Custom SEO <title>"
                    className="w-full px-3 py-2 rounded-lg bg-[#FFF7ED]/60 border border-[#E2E8F0] text-xs text-[#1F2937] focus:outline-none focus:border-[#F97316]"
                  />
                  <textarea
                    rows={2}
                    value={projSeoDesc}
                    onChange={(e) => setProjSeoDesc(e.target.value)}
                    placeholder="Custom SEO meta description"
                    className="w-full px-3 py-2 rounded-lg bg-[#FFF7ED]/60 border border-[#E2E8F0] text-xs text-[#1F2937] focus:outline-none focus:border-[#F97316] resize-none"
                  />
                </div>
              </details>

              <label className="flex items-center gap-2 text-xs font-medium text-[#1F2937] cursor-pointer">
                <input
                  type="checkbox"
                  checked={projFeatured}
                  onChange={(e) => setProjFeatured(e.target.checked)}
                  className="accent-[#F97316]"
                />
                <span>Feature this project first</span>
              </label>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{editingProjectId !== null ? 'Update Project' : 'Publish Project'}</span>
                </button>
                {editingProjectId !== null && (
                  <button
                    type="button"
                    onClick={resetProjectForm}
                    className="px-4 py-2.5 rounded-full border border-[#E2E8F0] text-xs font-semibold text-[#64748B] cursor-pointer"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>

            <div className="lg:col-span-7 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[#1F2937]">
                  Published Projects ({projects.length})
                </h2>
              </div>

              {projects.length === 0 ? (
                <div className="bg-white rounded-3xl border border-[#E2E8F0] p-10 text-center">
                  <FolderGit2 className="w-8 h-8 text-[#F97316] mx-auto" />
                  <p className="mt-3 text-sm font-semibold text-[#1F2937]">
                    No projects published yet
                  </p>
                  <p className="mt-1 text-xs text-[#64748B]">
                    Use the form on the left to push your personal or client projects with images,
                    client photos, live links, Instagram, and YouTube.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {projects.map((p) => {
                    const slug = resolveProjectSlug(p);
                    return (
                      <div
                        key={p.id}
                        className="bg-white rounded-2xl border border-[#E2E8F0] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4 shadow-xs"
                      >
                        <div className="flex items-start gap-3.5 min-w-0">
                          {p.image_url ? (
                            <img
                              src={p.image_url}
                              alt={p.title}
                              className="w-16 h-14 rounded-xl object-cover border border-[#E2E8F0] shrink-0 bg-[#FFF7ED]"
                            />
                          ) : (
                            <div className="w-16 h-14 rounded-xl bg-[#FFF7ED] border border-[#F97316]/20 text-[#EA580C] flex items-center justify-center shrink-0">
                              <FolderGit2 className="w-5 h-5" />
                            </div>
                          )}

                          <div className="space-y-1.5 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-bold text-[#1F2937]">{p.title}</span>
                              {p.project_type === 'client' && p.client_photo_url && (
                                <img
                                  src={p.client_photo_url}
                                  alt={p.client_name || 'Client'}
                                  className="w-9 h-11 rounded-lg object-cover border border-[#F97316]/30"
                                />
                              )}
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                                  p.project_type === 'client'
                                    ? 'bg-[#FFF7ED] text-[#EA580C] border border-[#F97316]/30'
                                    : 'bg-[#F1F5F9] text-[#475569]'
                                }`}
                              >
                                {p.project_type === 'client'
                                  ? p.client_name
                                    ? `Client · ${p.client_name}`
                                    : 'Client Project'
                                  : 'Personal'}
                              </span>
                              {p.featured && (
                                <span className="px-2 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-[10px] font-semibold">
                                  Featured
                                </span>
                              )}
                              {(p.gallery_images?.length ?? 0) > 0 && (
                                <span className="px-2 py-0.5 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] text-[#64748B] text-[10px] font-semibold">
                                  +{p.gallery_images!.length} photos
                                </span>
                              )}
                            </div>

                            <p className="text-xs text-[#64748B] line-clamp-2 leading-relaxed">
                              {p.description}
                            </p>

                            <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                              <button
                                type="button"
                                onClick={() => onOpenProject(slug)}
                                className="inline-flex items-center gap-1 text-[#EA580C] font-semibold hover:underline cursor-pointer"
                              >
                                <span>/projects/{slug}/</span>
                              </button>
                              {p.live_url && (
                                <a
                                  href={p.live_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFF7ED] text-[#EA580C] font-semibold hover:bg-[#F97316] hover:text-white transition-colors"
                                >
                                  <ExternalLink className="w-3 h-3" />
                                  <span>Live</span>
                                </a>
                              )}
                              {p.instagram_url && (
                                <a
                                  href={p.instagram_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] text-[#1F2937] font-semibold hover:border-[#F97316]"
                                >
                                  <Instagram className="w-3 h-3 text-[#EA580C]" />
                                  <span>Instagram</span>
                                </a>
                              )}
                              {p.youtube_url && (
                                <a
                                  href={p.youtube_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] text-[#1F2937] font-semibold hover:border-[#F97316]"
                                >
                                  <Youtube className="w-3 h-3 text-[#DC2626]" />
                                  <span>YouTube</span>
                                </a>
                              )}
                              {p.github_url && (
                                <a
                                  href={p.github_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] text-[#1F2937] font-semibold hover:border-[#F97316]"
                                >
                                  <Github className="w-3 h-3 text-[#F97316]" />
                                  <span>GitHub</span>
                                </a>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleEditProject(p)}
                            aria-label={`Edit ${p.title}`}
                            className="p-2 rounded-lg bg-[#FFF7ED] text-[#EA580C] hover:bg-[#F97316] hover:text-white transition-colors cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProject(p)}
                            aria-label={`Delete ${p.title}`}
                            className="p-2 rounded-lg bg-[#FEF2F2] text-[#DC2626] hover:bg-[#DC2626] hover:text-white transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: SKILLS */}
        {tab === 'skills' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <form
              onSubmit={handleSaveSkill}
              className="lg:col-span-5 bg-white rounded-3xl border border-[#E2E8F0] p-6 space-y-4 shadow-xs"
            >
              <h2 className="text-base font-bold text-[#1F2937]">
                {editingSkillId !== null ? 'Edit Skill' : 'Push New Skill'}
              </h2>
              <input
                type="text"
                value={skillName}
                onChange={(e) => setSkillName(e.target.value)}
                placeholder="Skill name (e.g. FastAPI, Power BI) *"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF7ED]/60 border border-[#E2E8F0] text-sm text-[#1F2937] focus:outline-none focus:border-[#F97316]"
              />
              <input
                type="text"
                value={skillCategory}
                onChange={(e) => setSkillCategory(e.target.value)}
                placeholder="Category (e.g. Programming, Data Science)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF7ED]/60 border border-[#E2E8F0] text-sm text-[#1F2937] focus:outline-none focus:border-[#F97316]"
              />
              <div>
                <div className="flex items-center justify-between text-xs font-medium text-[#64748B] mb-1">
                  <span>Proficiency</span>
                  <span className="font-mono font-bold text-[#EA580C] tabular-nums">
                    {skillProficiency}%
                  </span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={100}
                  value={skillProficiency}
                  onChange={(e) => setSkillProficiency(Number(e.target.value))}
                  className="w-full accent-[#F97316]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1">
                  Display Order
                </label>
                <input
                  type="number"
                  min={1}
                  value={skillOrder}
                  onChange={(e) => setSkillOrder(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF7ED]/60 border border-[#E2E8F0] text-sm text-[#1F2937] focus:outline-none focus:border-[#F97316]"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{editingSkillId !== null ? 'Update Skill' : 'Add Skill'}</span>
                </button>
                {editingSkillId !== null && (
                  <button
                    type="button"
                    onClick={resetSkillForm}
                    className="px-4 py-2.5 rounded-full border border-[#E2E8F0] text-xs font-semibold text-[#64748B] cursor-pointer"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>

            <div className="lg:col-span-7 bg-white rounded-3xl border border-[#E2E8F0] divide-y divide-[#E2E8F0] overflow-hidden shadow-xs">
              {skills.map((skill) => (
                <div
                  key={skill.id}
                  className="px-5 py-3.5 flex items-center justify-between gap-4"
                >
                  <div>
                    <span className="text-sm font-semibold text-[#1F2937]">{skill.name}</span>
                    <span className="mx-2 text-[#CBD5E1]">·</span>
                    <span className="text-xs text-[#64748B]">{skill.category}</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-xs font-bold text-[#EA580C] tabular-nums">
                      {skill.proficiency}%
                    </span>
                    <button
                      type="button"
                      onClick={() => handleEditSkill(skill)}
                      aria-label={`Edit ${skill.name}`}
                      className="p-1.5 rounded-lg bg-[#FFF7ED] text-[#EA580C] hover:bg-[#F97316] hover:text-white transition-colors cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteSkill(skill)}
                      aria-label={`Delete ${skill.name}`}
                      className="p-1.5 rounded-lg bg-[#FEF2F2] text-[#DC2626] hover:bg-[#DC2626] hover:text-white transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 2.5: SERVICES (ADD / EDIT / REMOVE) & TEAM MEMBER EXPERTS */}
        {tab === 'services' && (
          <div className="space-y-10">
            {/* Part 1: Services Management */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <form
                onSubmit={handleSaveService}
                className="lg:col-span-5 bg-white rounded-3xl border border-[#E2E8F0] p-6 space-y-4 shadow-xs"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-[#1F2937]">
                    {editingServiceId !== null ? 'Edit Service' : 'Add Service'}
                  </h2>
                  <span className="text-[11px] font-semibold text-[#EA580C]">
                    Services Slide
                  </span>
                </div>

                <input
                  type="text"
                  value={svcTitle}
                  onChange={(e) => setSvcTitle(e.target.value)}
                  placeholder="Service Title (e.g. Custom Web Development) *"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF7ED]/60 border border-[#E2E8F0] text-sm text-[#1F2937] focus:outline-none focus:border-[#F97316]"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#64748B] mb-1">
                      Icon Style
                    </label>
                    <select
                      value={svcIcon}
                      onChange={(e) => setSvcIcon(e.target.value as ServiceIconName)}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#FFF7ED]/60 border border-[#E2E8F0] text-xs font-semibold text-[#1F2937] focus:outline-none focus:border-[#F97316]"
                    >
                      {SERVICE_ICON_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-[#64748B] mb-1">
                      Display Order
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={svcOrder}
                      onChange={(e) => setSvcOrder(Number(e.target.value))}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#FFF7ED]/60 border border-[#E2E8F0] text-sm text-[#1F2937] focus:outline-none focus:border-[#F97316]"
                    />
                  </div>
                </div>

                <textarea
                  rows={3}
                  value={svcDesc}
                  onChange={(e) => setSvcDesc(e.target.value)}
                  placeholder="Service description *"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF7ED]/60 border border-[#E2E8F0] text-sm text-[#1F2937] focus:outline-none focus:border-[#F97316] resize-none"
                />

                <input
                  type="text"
                  value={svcTech}
                  onChange={(e) => setSvcTech(e.target.value)}
                  placeholder="Technologies (comma-separated, e.g. Python, Django, SQL)"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF7ED]/60 border border-[#E2E8F0] text-sm text-[#1F2937] focus:outline-none focus:border-[#F97316]"
                />

                {/* Optional Lead / Assigned Team Expert on this Service */}
                <div className="rounded-2xl border border-[#F97316]/25 bg-[#FFF7ED]/45 p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1F2937]">
                      <Award className="w-3.5 h-3.5 text-[#F97316]" />
                      <span>Assigned Service Expert (optional)</span>
                    </span>
                    {teamExperts.length > 0 && (
                      <select
                        value=""
                        onChange={(e) => {
                          const picked = teamExperts.find(
                            (ex) => ex.id === Number(e.target.value)
                          );
                          if (!picked) return;
                          setSvcExpertName(picked.name);
                          setSvcExpertRole(picked.role);
                          setSvcExpertExp(picked.experience || '');
                          setSvcExpertImage(picked.image_url || '');
                        }}
                        className="px-2.5 py-1 rounded-lg bg-white border border-[#F97316]/30 text-[11px] font-semibold text-[#EA580C] focus:outline-none"
                      >
                        <option value="">Fill from Team Member...</option>
                        {teamExperts.map((ex) => (
                          <option key={ex.id} value={ex.id}>
                            {ex.name} ({ex.role})
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={svcExpertName}
                      onChange={(e) => setSvcExpertName(e.target.value)}
                      placeholder="Expert Name"
                      className="w-full px-3 py-2 rounded-xl bg-white border border-[#E2E8F0] text-xs text-[#1F2937] focus:outline-none focus:border-[#F97316]"
                    />
                    <input
                      type="text"
                      value={svcExpertExp}
                      onChange={(e) => setSvcExpertExp(e.target.value)}
                      placeholder="Experience (e.g. 4+ Years Exp)"
                      className="w-full px-3 py-2 rounded-xl bg-white border border-[#E2E8F0] text-xs text-[#1F2937] focus:outline-none focus:border-[#F97316]"
                    />
                  </div>

                  <input
                    type="text"
                    value={svcExpertRole}
                    onChange={(e) => setSvcExpertRole(e.target.value)}
                    placeholder="Expert Title / Role (e.g. Senior Django Specialist)"
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#E2E8F0] text-xs text-[#1F2937] focus:outline-none focus:border-[#F97316]"
                  />

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <div className="flex items-center gap-2.5">
                      {svcExpertImage ? (
                        <img
                          src={svcExpertImage}
                          alt="Expert preview"
                          className="w-10 h-11 rounded-lg object-cover border border-[#F97316]/30 bg-white shrink-0"
                        />
                      ) : (
                        <div className="w-10 h-11 rounded-lg bg-white border border-[#E2E8F0] text-[#EA580C] flex items-center justify-center shrink-0">
                          <User className="w-4 h-4" />
                        </div>
                      )}
                      <span className="text-[11px] font-semibold text-[#64748B]">Expert Photo</span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {svcExpertImage && (
                        <button
                          type="button"
                          disabled={cleaningBgKey === 'serviceExpertImage'}
                          onClick={() =>
                            handleMakeTransparentUrl(
                              'serviceExpertImage',
                              svcExpertImage,
                              setSvcExpertImage
                            )
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-[#F97316]/30 hover:border-[#F97316] text-[11px] font-semibold text-[#EA580C] cursor-pointer disabled:opacity-50"
                        >
                          <Sparkles className="w-3 h-3" />
                          <span>
                            {cleaningBgKey === 'serviceExpertImage' ? 'Cleaning...' : 'Transparent BG'}
                          </span>
                        </button>
                      )}
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-[#F97316]/30 hover:border-[#F97316] text-[11px] font-semibold text-[#EA580C] cursor-pointer">
                        <Upload className="w-3 h-3" />
                        <span>
                          {uploadingField === 'serviceExpertImage' ? 'Uploading...' : 'Upload'}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleImageFileSelect(e, 'serviceExpertImage')}
                          className="hidden"
                        />
                      </label>
                      {svcExpertImage && (
                        <button
                          type="button"
                          onClick={() => setSvcExpertImage('')}
                          aria-label="Remove expert photo"
                          className="p-1.5 rounded-full bg-white border border-[#E2E8F0] text-[#64748B] hover:text-[#DC2626] cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>

                  <input
                    type="text"
                    value={svcExpertImage}
                    onChange={(e) => setSvcExpertImage(e.target.value)}
                    placeholder="Or paste Expert Image URL"
                    className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#E2E8F0] text-xs text-[#1F2937] focus:outline-none focus:border-[#F97316]"
                  />
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{editingServiceId !== null ? 'Update Service' : 'Add Service'}</span>
                  </button>
                  {editingServiceId !== null && (
                    <button
                      type="button"
                      onClick={resetServiceForm}
                      className="px-4 py-2.5 rounded-full border border-[#E2E8F0] text-xs font-semibold text-[#64748B] cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>

              <div className="lg:col-span-7 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-bold text-[#1F2937]">
                    Active Services ({services.length})
                  </h2>
                  {services.length > 0 && (
                    <button
                      type="button"
                      onClick={handleRemoveAllServices}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FEF2F2] border border-[#DC2626]/25 hover:bg-[#DC2626] text-[#DC2626] hover:text-white text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove All Services</span>
                    </button>
                  )}
                </div>

                {services.length === 0 ? (
                  <div className="bg-white rounded-3xl border border-[#E2E8F0] p-10 text-center">
                    <Briefcase className="w-8 h-8 text-[#F97316] mx-auto" />
                    <p className="mt-3 text-sm font-semibold text-[#1F2937]">
                      No services listed right now
                    </p>
                    <p className="mt-1 text-xs text-[#64748B]">
                      All default service cards were removed. Add a service anytime on the left or
                      showcase your Team Member Experts below.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {services.map((service) => (
                      <div
                        key={service.id}
                        className="bg-white rounded-2xl border border-[#E2E8F0] p-4 sm:p-5 flex items-start justify-between gap-4 shadow-xs"
                      >
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="px-2 py-0.5 rounded-full bg-[#FFF7ED] border border-[#F97316]/25 text-[10px] font-bold text-[#EA580C]">
                              #{service.order} · {service.icon_name}
                            </span>
                            <h3 className="text-sm font-bold text-[#1F2937]">{service.title}</h3>
                            {service.expert_experience && (
                              <span className="px-2 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-[10px] font-semibold">
                                {service.expert_experience}
                              </span>
                            )}
                          </div>

                          <p className="text-xs text-[#64748B] line-clamp-2 leading-relaxed">
                            {service.description}
                          </p>

                          <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px] text-[#64748B]">
                            <span>{service.technologies.join(' · ')}</span>
                          </div>

                          {(service.expert_name || service.expert_image_url) && (
                            <div className="mt-2 inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-[#FFF7ED]/70 border border-[#F97316]/20">
                              {service.expert_image_url ? (
                                <img
                                  src={service.expert_image_url}
                                  alt={service.expert_name || 'Expert'}
                                  className="w-7 h-7 rounded-md object-cover border border-[#F97316]/30 bg-white"
                                />
                              ) : (
                                <User className="w-4 h-4 text-[#EA580C]" />
                              )}
                              <span className="text-xs font-semibold text-[#1F2937]">
                                {service.expert_name}
                              </span>
                              {service.expert_role && (
                                <span className="text-[11px] text-[#64748B]">
                                  · {service.expert_role}
                                </span>
                              )}
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleEditService(service)}
                            aria-label={`Edit ${service.title}`}
                            className="p-2 rounded-lg bg-[#FFF7ED] text-[#EA580C] hover:bg-[#F97316] hover:text-white transition-colors cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteService(service)}
                            aria-label={`Remove ${service.title}`}
                            className="p-2 rounded-lg bg-[#FEF2F2] text-[#DC2626] hover:bg-[#DC2626] hover:text-white transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Part 2: Team Member Experts (Image + Name + Role + Experience) */}
            <div className="pt-8 border-t border-[#E2E8F0] grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <form
                onSubmit={handleSaveExpert}
                className="lg:col-span-5 bg-white rounded-3xl border border-[#E2E8F0] p-6 space-y-4 shadow-xs"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-[#1F2937]">
                    {editingExpertId !== null
                      ? 'Edit Team Member Expert'
                      : 'Add Team Member Expert'}
                  </h2>
                  <Users className="w-4 h-4 text-[#F97316]" />
                </div>

                {/* Team Member Photo Upload */}
                <div className="rounded-2xl border border-[#F97316]/25 bg-[#FFF7ED]/45 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      {expImageUrl ? (
                        <img
                          src={expImageUrl}
                          alt="Team expert preview"
                          className="w-14 h-16 rounded-xl object-cover border border-[#F97316]/30 bg-white shrink-0"
                        />
                      ) : (
                        <div className="w-14 h-16 rounded-xl bg-white border border-[#E2E8F0] text-[#EA580C] flex items-center justify-center shrink-0">
                          <User className="w-5 h-5" />
                        </div>
                      )}
                      <div>
                        <span className="block text-xs font-semibold text-[#1F2937]">
                          Team Member Photo
                        </span>
                        <span className="block text-[11px] text-[#64748B]">
                          Shown on Services &amp; Team grid
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {expImageUrl && (
                        <button
                          type="button"
                          disabled={cleaningBgKey === 'teamExpertImage'}
                          onClick={() =>
                            handleMakeTransparentUrl(
                              'teamExpertImage',
                              expImageUrl,
                              setExpImageUrl
                            )
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-white border border-[#F97316]/30 hover:border-[#F97316] text-[11px] font-semibold text-[#EA580C] cursor-pointer disabled:opacity-50"
                        >
                          <Sparkles className="w-3 h-3" />
                          <span>
                            {cleaningBgKey === 'teamExpertImage' ? 'Cleaning...' : 'Transparent BG'}
                          </span>
                        </button>
                      )}
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-[#F97316]/30 hover:border-[#F97316] text-[11px] font-semibold text-[#EA580C] cursor-pointer">
                        <Upload className="w-3 h-3" />
                        <span>
                          {uploadingField === 'teamExpertImage' ? 'Uploading...' : 'Upload Photo'}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleImageFileSelect(e, 'teamExpertImage')}
                          className="hidden"
                        />
                      </label>
                      {expImageUrl && (
                        <button
                          type="button"
                          onClick={() => setExpImageUrl('')}
                          aria-label="Remove team member photo"
                          className="p-1.5 rounded-full bg-white border border-[#E2E8F0] text-[#64748B] hover:text-[#DC2626] cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>

                  <input
                    type="text"
                    value={expImageUrl}
                    onChange={(e) => setExpImageUrl(e.target.value)}
                    placeholder="Or paste Team Member Photo URL (https://...)"
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#E2E8F0] text-xs text-[#1F2937] focus:outline-none focus:border-[#F97316]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={expName}
                    onChange={(e) => setExpName(e.target.value)}
                    placeholder="Team Member Name *"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF7ED]/60 border border-[#E2E8F0] text-sm text-[#1F2937] focus:outline-none focus:border-[#F97316]"
                  />
                  <input
                    type="text"
                    value={expExperience}
                    onChange={(e) => setExpExperience(e.target.value)}
                    placeholder="Experience (e.g. 5+ Years Exp)"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF7ED]/60 border border-[#E2E8F0] text-sm text-[#1F2937] focus:outline-none focus:border-[#F97316]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    value={expRole}
                    onChange={(e) => setExpRole(e.target.value)}
                    placeholder="Role / Expert Title *"
                    className="sm:col-span-2 w-full px-3.5 py-2.5 rounded-xl bg-[#FFF7ED]/60 border border-[#E2E8F0] text-sm text-[#1F2937] focus:outline-none focus:border-[#F97316]"
                  />
                  <input
                    type="number"
                    min={1}
                    value={expOrder}
                    onChange={(e) => setExpOrder(Number(e.target.value))}
                    placeholder="Order"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF7ED]/60 border border-[#E2E8F0] text-sm text-[#1F2937] focus:outline-none focus:border-[#F97316]"
                  />
                </div>

                <textarea
                  rows={2}
                  value={expSpecialty}
                  onChange={(e) => setExpSpecialty(e.target.value)}
                  placeholder="Expertise / Specialty (e.g. Django APIs, PostgreSQL optimization, UI Design)"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF7ED]/60 border border-[#E2E8F0] text-sm text-[#1F2937] focus:outline-none focus:border-[#F97316] resize-none"
                />

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>
                      {editingExpertId !== null ? 'Update Team Member' : 'Add Team Expert'}
                    </span>
                  </button>
                  {editingExpertId !== null && (
                    <button
                      type="button"
                      onClick={resetExpertForm}
                      className="px-4 py-2.5 rounded-full border border-[#E2E8F0] text-xs font-semibold text-[#64748B] cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>

              <div className="lg:col-span-7 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-[#1F2937]">
                    Team Members &amp; Experts ({teamExperts.length})
                  </h2>
                </div>

                {teamExperts.length === 0 ? (
                  <div className="bg-white rounded-3xl border border-[#E2E8F0] p-10 text-center">
                    <Users className="w-8 h-8 text-[#F97316] mx-auto" />
                    <p className="mt-3 text-sm font-semibold text-[#1F2937]">
                      No team member experts added yet
                    </p>
                    <p className="mt-1 text-xs text-[#64748B]">
                      Upload a team member photo, role, and years of experience on the left to
                      display them on your Services page.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {teamExperts.map((member) => (
                      <div
                        key={member.id}
                        className="bg-white rounded-2xl border border-[#E2E8F0] overflow-hidden shadow-xs flex flex-col"
                      >
                        <div className="relative h-40 bg-gradient-to-br from-[#FFF7ED] to-[#FFEDD5] flex items-center justify-center">
                          {member.image_url ? (
                            <img
                              src={member.image_url}
                              alt={member.name}
                              className="w-full h-full object-cover object-top"
                            />
                          ) : (
                            <span className="text-2xl font-extrabold text-[#EA580C]">
                              {member.name.slice(0, 2).toUpperCase()}
                            </span>
                          )}
                          {member.experience && (
                            <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/95 border border-[#F97316]/25 text-[11px] font-bold text-[#EA580C]">
                              <Award className="w-3 h-3" />
                              <span>{member.experience}</span>
                            </span>
                          )}
                        </div>

                        <div className="p-4 flex-1 flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <h3 className="text-sm font-bold text-[#1F2937] truncate">
                              {member.name}
                            </h3>
                            <p className="text-xs font-semibold text-[#EA580C] truncate">
                              {member.role}
                            </p>
                            {member.specialty && (
                              <p className="mt-1.5 text-xs text-[#64748B] line-clamp-2">
                                {member.specialty}
                              </p>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleEditExpert(member)}
                              aria-label={`Edit ${member.name}`}
                              className="p-2 rounded-lg bg-[#FFF7ED] text-[#EA580C] hover:bg-[#F97316] hover:text-white transition-colors cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteExpert(member)}
                              aria-label={`Remove ${member.name}`}
                              className="p-2 rounded-lg bg-[#FEF2F2] text-[#DC2626] hover:bg-[#DC2626] hover:text-white transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: CLIENT REVIEWS */}
        {tab === 'reviews' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <form
              onSubmit={handleSaveReview}
              className="lg:col-span-5 bg-white rounded-3xl border border-[#E2E8F0] p-6 space-y-4 shadow-xs"
            >
              <h2 className="text-base font-bold text-[#1F2937]">
                {editingReviewId !== null ? 'Edit Client Review' : 'Add Client Review'}
              </h2>
              <input
                type="text"
                value={reviewAuthor}
                onChange={(e) => setReviewAuthor(e.target.value)}
                placeholder="Client name *"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF7ED]/60 border border-[#E2E8F0] text-sm text-[#1F2937] focus:outline-none focus:border-[#F97316]"
              />
              <input
                type="text"
                value={reviewRole}
                onChange={(e) => setReviewRole(e.target.value)}
                placeholder="Company / Role"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF7ED]/60 border border-[#E2E8F0] text-sm text-[#1F2937] focus:outline-none focus:border-[#F97316]"
              />
              <input
                type="text"
                value={reviewProjectName}
                onChange={(e) => setReviewProjectName(e.target.value)}
                placeholder="Their Project Name (optional)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF7ED]/60 border border-[#E2E8F0] text-sm text-[#1F2937] focus:outline-none focus:border-[#F97316]"
              />

              {/* Client Photo Upload & URL (Rectangular) */}
              <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFF7ED]/40 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {reviewAvatar ? (
                      <img
                        src={reviewAvatar}
                        alt="Client photo preview"
                        className="w-14 h-16 rounded-xl object-cover border border-[#F97316]/30 bg-white shrink-0"
                      />
                    ) : (
                      <div className="w-14 h-16 rounded-xl bg-white border border-[#E2E8F0] text-[#EA580C] flex items-center justify-center shrink-0">
                        <User className="w-5 h-5" />
                      </div>
                    )}
                    <span className="text-xs font-semibold text-[#1F2937]">
                      Client Photo (Rectangle)
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-[#F97316]/30 hover:border-[#F97316] text-[11px] font-semibold text-[#EA580C] cursor-pointer">
                      <Upload className="w-3 h-3" />
                      <span>
                        {uploadingField === 'reviewAvatar' ? 'Uploading...' : 'Upload Photo'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleImageFileSelect(e, 'reviewAvatar')}
                        className="hidden"
                      />
                    </label>
                    {reviewAvatar && (
                      <button
                        type="button"
                        onClick={() => setReviewAvatar('')}
                        aria-label="Remove client photo"
                        className="p-1.5 rounded-full bg-white border border-[#E2E8F0] text-[#64748B] hover:text-[#DC2626] cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
                <input
                  type="text"
                  value={reviewAvatar}
                  onChange={(e) => setReviewAvatar(e.target.value)}
                  placeholder="Or paste Client Photo URL (https://...)"
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#E2E8F0] text-xs text-[#1F2937] focus:outline-none focus:border-[#F97316]"
                />
              </div>

              {/* Client's Project Image Option */}
              <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFF7ED]/40 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1F2937]">
                    <ImagePlus className="w-3.5 h-3.5 text-[#F97316]" />
                    <span>Their Project Image (optional)</span>
                  </span>
                  <div className="flex items-center gap-1.5">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-[#F97316]/30 hover:border-[#F97316] text-[11px] font-semibold text-[#EA580C] cursor-pointer">
                      <Upload className="w-3 h-3" />
                      <span>
                        {uploadingField === 'reviewProjectImage'
                          ? 'Uploading...'
                          : 'Upload Project'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleImageFileSelect(e, 'reviewProjectImage')}
                        className="hidden"
                      />
                    </label>
                    {reviewProjectImage && (
                      <button
                        type="button"
                        onClick={() => setReviewProjectImage('')}
                        aria-label="Remove client project image"
                        className="p-1.5 rounded-full bg-white border border-[#E2E8F0] text-[#64748B] hover:text-[#DC2626] cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
                {reviewProjectImage && (
                  <img
                    src={reviewProjectImage}
                    alt="Client project preview"
                    className="w-full h-28 rounded-xl object-cover border border-[#E2E8F0] bg-white"
                  />
                )}
                <input
                  type="text"
                  value={reviewProjectImage}
                  onChange={(e) => setReviewProjectImage(e.target.value)}
                  placeholder="Or paste Their Project Image URL (https://...)"
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#E2E8F0] text-xs text-[#1F2937] focus:outline-none focus:border-[#F97316]"
                />
              </div>

              <input
                type="url"
                value={reviewLiveUrl}
                onChange={(e) => setReviewLiveUrl(e.target.value)}
                placeholder="Client Live Link URL (https://...)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF7ED]/60 border border-[#E2E8F0] text-sm text-[#1F2937] focus:outline-none focus:border-[#F97316]"
              />
              <input
                type="url"
                value={reviewInstagramUrl}
                onChange={(e) => setReviewInstagramUrl(e.target.value)}
                placeholder="Client Instagram Link URL (https://instagram.com/...)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF7ED]/60 border border-[#E2E8F0] text-sm text-[#1F2937] focus:outline-none focus:border-[#F97316]"
              />
              <input
                type="url"
                value={reviewYoutubeUrl}
                onChange={(e) => setReviewYoutubeUrl(e.target.value)}
                placeholder="Client YouTube Link URL (https://youtube.com/...)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF7ED]/60 border border-[#E2E8F0] text-sm text-[#1F2937] focus:outline-none focus:border-[#F97316]"
              />

              <textarea
                rows={3}
                value={reviewQuote}
                onChange={(e) => setReviewQuote(e.target.value)}
                placeholder="Client feedback / testimonial *"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF7ED]/60 border border-[#E2E8F0] text-sm text-[#1F2937] focus:outline-none focus:border-[#F97316] resize-none"
              />
              <div className="flex items-center justify-between gap-4">
                <label className="text-xs font-medium text-[#64748B]">
                  Rating
                  <select
                    value={reviewRating}
                    onChange={(e) => setReviewRating(Number(e.target.value))}
                    className="ml-2 px-2.5 py-1.5 rounded-lg bg-[#FFF7ED]/60 border border-[#E2E8F0] text-xs font-semibold text-[#1F2937]"
                  >
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>
                        {n} Star{n > 1 ? 's' : ''}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex items-center gap-2 text-xs font-medium text-[#1F2937] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={reviewApproved}
                    onChange={(e) => setReviewApproved(e.target.checked)}
                    className="accent-[#F97316]"
                  />
                  <span>Publish immediately</span>
                </label>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>
                    {editingReviewId !== null ? 'Update Review' : 'Save Client Review'}
                  </span>
                </button>
                {editingReviewId !== null && (
                  <button
                    type="button"
                    onClick={resetReviewForm}
                    className="px-4 py-2.5 rounded-full border border-[#E2E8F0] text-xs font-semibold text-[#64748B] cursor-pointer"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>

            <div className="lg:col-span-7 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold text-[#1F2937]">
                  Client Reviews ({reviews.length})
                </h2>
                {reviews.some((r) => !r.is_approved) && (
                  <span className="px-3 py-1 rounded-full bg-[#FFF7ED] border border-[#F97316]/35 text-[11px] font-bold text-[#EA580C]">
                    {reviews.filter((r) => !r.is_approved).length} Pending Your Check
                  </span>
                )}
              </div>

              {reviews.length === 0 ? (
                <div className="bg-white rounded-3xl border border-[#E2E8F0] p-10 text-center">
                  <MessageSquareQuote className="w-8 h-8 text-[#F97316] mx-auto" />
                  <p className="mt-3 text-sm font-semibold text-[#1F2937]">
                    No client reviews added yet
                  </p>
                </div>
              ) : (
                reviews.map((review) => (
                  <div
                    key={review.id}
                    className={`bg-white rounded-2xl border p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4 shadow-xs ${
                      review.is_approved ? 'border-[#E2E8F0]' : 'border-[#F97316] bg-[#FFF7ED]/30'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-4 flex-1 min-w-0">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          {!review.is_approved && (
                            <span className="px-2 py-0.5 rounded-full bg-[#F97316] text-white text-[10px] font-bold uppercase tracking-wide">
                              Pending Check
                            </span>
                          )}
                          <span className="font-bold text-[#1F2937]">{review.author_name}</span>
                          {review.role_or_company && (
                            <>
                              <span className="text-[#CBD5E1]">·</span>
                              <span className="text-[#64748B]">{review.role_or_company}</span>
                            </>
                          )}
                          {review.project_name && (
                            <>
                              <span className="text-[#CBD5E1]">·</span>
                              <span className="text-[#EA580C] font-semibold">
                                {review.project_name}
                              </span>
                            </>
                          )}
                          <span className="inline-flex items-center gap-0.5 text-[#F97316] ml-1">
                            <Star className="w-3 h-3 fill-[#F97316]" />
                            <span className="font-semibold">{review.rating}</span>
                          </span>
                        </div>
                        <p className="mt-1.5 text-sm text-[#1F2937] leading-relaxed">
                          &ldquo;{review.quote}&rdquo;
                        </p>
                        {(review.project_image_url ||
                          review.live_url ||
                          review.instagram_url ||
                          review.youtube_url) && (
                          <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs">
                            {review.project_image_url && (
                              <img
                                src={review.project_image_url}
                                alt={review.project_name || 'Client project'}
                                className="w-16 h-11 rounded-lg object-cover border border-[#E2E8F0] bg-[#FFF7ED]"
                              />
                            )}
                            {review.live_url && (
                              <a
                                href={review.live_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFF7ED] text-[#EA580C] font-semibold hover:bg-[#F97316] hover:text-white transition-colors"
                              >
                                <ExternalLink className="w-3 h-3" />
                                <span>Live</span>
                              </a>
                            )}
                            {review.instagram_url && (
                              <a
                                href={review.instagram_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] text-[#1F2937] font-semibold hover:border-[#F97316]"
                              >
                                <Instagram className="w-3 h-3 text-[#EA580C]" />
                                <span>Instagram</span>
                              </a>
                            )}
                            {review.youtube_url && (
                              <a
                                href={review.youtube_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] text-[#1F2937] font-semibold hover:border-[#F97316]"
                              >
                                <Youtube className="w-3 h-3 text-[#DC2626]" />
                                <span>YouTube</span>
                              </a>
                            )}
                          </div>
                        )}
                      </div>

                      {review.avatar_url ? (
                        <img
                          src={review.avatar_url}
                          alt={review.author_name}
                          className="w-14 h-16 rounded-xl object-cover border border-[#F97316]/30 shrink-0 bg-[#FFF7ED]"
                        />
                      ) : (
                        <div className="w-14 h-16 rounded-xl bg-[#FFF7ED] border border-[#F97316]/25 text-[#EA580C] text-xs font-bold flex items-center justify-center shrink-0">
                          {review.author_name.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleToggleReview(review)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                          review.is_approved
                            ? 'bg-[#DCFCE7] text-[#15803D]'
                            : 'bg-[#FFF7ED] text-[#EA580C] border border-[#F97316]/30'
                        }`}
                      >
                        {review.is_approved ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Approved</span>
                          </>
                        ) : (
                          <>
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Approve</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleEditReview(review)}
                        aria-label={`Edit review from ${review.author_name}`}
                        className="p-2 rounded-lg bg-[#FFF7ED] text-[#EA580C] hover:bg-[#F97316] hover:text-white transition-colors cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteReview(review)}
                        aria-label={`Delete review from ${review.author_name}`}
                        className="p-2 rounded-lg bg-[#FEF2F2] text-[#DC2626] hover:bg-[#DC2626] hover:text-white transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 3.5: ABOUT ME DETAILS, RIGHT-SIDE BLURRED IMAGE & EDUCATION CARDS */}
        {tab === 'about' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Column: Edit About Me Detail Bio + Right-Side Blurred Background Image */}
            <form
              onSubmit={handleSaveAbout}
              className="lg:col-span-6 bg-white rounded-3xl border border-[#E2E8F0] p-6 space-y-4 shadow-xs"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[#1F2937]">
                  About Me Details &amp; Blurred Right Image
                </h2>
                <span className="text-[11px] font-semibold text-[#EA580C]">Live About Slide</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-[#64748B] mb-1">
                    Section Label
                  </label>
                  <input
                    type="text"
                    value={aboutEyebrow}
                    onChange={(e) => setAboutEyebrow(e.target.value)}
                    placeholder="About Me"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF7ED]/60 border border-[#E2E8F0] text-sm text-[#1F2937] focus:outline-none focus:border-[#F97316]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#64748B] mb-1">
                    Core Focus Tags (comma separated)
                  </label>
                  <input
                    type="text"
                    value={aboutFocusAreas}
                    onChange={(e) => setAboutFocusAreas(e.target.value)}
                    placeholder="Python, Data Science, Excel, SQL, Django"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF7ED]/60 border border-[#E2E8F0] text-sm text-[#1F2937] focus:outline-none focus:border-[#F97316]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#64748B] mb-1">
                  Main Headline *
                </label>
                <input
                  type="text"
                  value={aboutHeadline}
                  onChange={(e) => setAboutHeadline(e.target.value)}
                  placeholder="Building Reliable Web & Data Solutions"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF7ED]/60 border border-[#E2E8F0] text-sm text-[#1F2937] focus:outline-none focus:border-[#F97316]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#64748B] mb-1">
                  Detailed About Me Bio *
                </label>
                <textarea
                  rows={4}
                  value={aboutBio}
                  onChange={(e) => setAboutBio(e.target.value)}
                  placeholder="Write detailed info about yourself, your journey, and your work..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF7ED]/60 border border-[#E2E8F0] text-sm text-[#1F2937] focus:outline-none focus:border-[#F97316] resize-y"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#64748B] mb-1">
                  Key Highlights About Me (one per line, optional)
                </label>
                <textarea
                  rows={3}
                  value={aboutHighlights}
                  onChange={(e) => setAboutHighlights(e.target.value)}
                  placeholder={'Full-Stack Python & Django Developer\nRelational SQL & Data Analytics\nFast Responsive Websites'}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF7ED]/60 border border-[#E2E8F0] text-sm text-[#1F2937] focus:outline-none focus:border-[#F97316] resize-none"
                />
              </div>

              {/* Blurred Image Behind Text (Right Side) */}
              <div className="rounded-2xl border border-[#F97316]/25 bg-[#FFF7ED]/45 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1F2937]">
                    <ImagePlus className="w-3.5 h-3.5 text-[#F97316]" />
                    <span>Blurred Image Behind Text (Right Side)</span>
                  </span>
                  <div className="flex items-center gap-1.5">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-[#F97316]/30 hover:border-[#F97316] text-[11px] font-semibold text-[#EA580C] cursor-pointer">
                      <Upload className="w-3 h-3" />
                      <span>
                        {uploadingField === 'aboutBgImage' ? 'Uploading...' : 'Upload Image'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleImageFileSelect(e, 'aboutBgImage')}
                        className="hidden"
                      />
                    </label>
                    {aboutBgImageUrl && (
                      <button
                        type="button"
                        onClick={() => setAboutBgImageUrl('')}
                        aria-label="Remove blurred background image"
                        className="p-1.5 rounded-full bg-white border border-[#E2E8F0] text-[#64748B] hover:text-[#DC2626] cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>

                {aboutBgImageUrl && (
                  <div className="relative overflow-hidden rounded-xl border border-[#E2E8F0] bg-white p-3.5">
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 right-0 w-1/2 overflow-hidden"
                    >
                      <img
                        src={aboutBgImageUrl}
                        alt="Blurred right-side preview"
                        className="w-full h-full object-cover blur-[6px] opacity-35 scale-110"
                      />
                      <div className="absolute inset-0 bg-gradient-to-r from-white via-white/75 to-white/25" />
                    </div>
                    <div className="relative z-10">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#EA580C]">
                        Preview (Blurred Right Behind Text)
                      </p>
                      <p className="text-xs font-semibold text-[#1F2937] mt-0.5 truncate">
                        {aboutHeadline || 'Building Reliable Web & Data Solutions'}
                      </p>
                    </div>
                  </div>
                )}

                <input
                  type="text"
                  value={aboutBgImageUrl}
                  onChange={(e) => setAboutBgImageUrl(e.target.value)}
                  placeholder="Or paste Blurred Background Image URL (https://...)"
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#E2E8F0] text-xs text-[#1F2937] focus:outline-none focus:border-[#F97316]"
                />
              </div>

              {/* About Portrait Image */}
              <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFF7ED]/40 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    {aboutPortraitUrl ? (
                      <img
                        src={aboutPortraitUrl}
                        alt="About portrait preview"
                        className="w-10 h-12 rounded-lg object-cover border border-[#F97316]/30 bg-white"
                      />
                    ) : (
                      <div className="w-10 h-12 rounded-lg bg-white border border-[#E2E8F0] text-[#EA580C] flex items-center justify-center">
                        <User className="w-4 h-4" />
                      </div>
                    )}
                    <span className="text-xs font-semibold text-[#1F2937]">
                      Right Framed Portrait Photo
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {aboutPortraitUrl && (
                      <button
                        type="button"
                        disabled={cleaningBgKey === 'aboutPortrait'}
                        onClick={() =>
                          handleMakeTransparentUrl('aboutPortrait', aboutPortraitUrl, setAboutPortraitUrl)
                        }
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white border border-[#F97316]/30 hover:border-[#F97316] text-[11px] font-semibold text-[#EA580C] cursor-pointer disabled:opacity-50"
                      >
                        <Sparkles className="w-3 h-3" />
                        <span>
                          {cleaningBgKey === 'aboutPortrait' ? 'Cleaning...' : 'Transparent BG'}
                        </span>
                      </button>
                    )}
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-[#F97316]/30 hover:border-[#F97316] text-[11px] font-semibold text-[#EA580C] cursor-pointer">
                      <Upload className="w-3 h-3" />
                      <span>{uploadingField === 'aboutPortrait' ? 'Uploading...' : 'Upload Photo'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleImageFileSelect(e, 'aboutPortrait')}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
                <input
                  type="text"
                  value={aboutPortraitUrl}
                  onChange={(e) => setAboutPortraitUrl(e.target.value)}
                  placeholder="Or paste Portrait URL"
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#E2E8F0] text-xs text-[#1F2937] focus:outline-none focus:border-[#F97316]"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-full bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-bold uppercase tracking-wider shadow-sm transition-colors cursor-pointer"
              >
                Save About Me Details
              </button>
            </form>

            {/* Right Column: Education & Detail Cards (with Card Right-Side Blurred Image) */}
            <div className="lg:col-span-6 space-y-6">
              <form
                onSubmit={handleSaveEducation}
                className="bg-white rounded-3xl border border-[#E2E8F0] p-6 space-y-4 shadow-xs"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-[#1F2937]">
                    {editingEduId !== null
                      ? 'Edit Degree / About Detail Card'
                      : 'Add Degree / About Detail Card'}
                  </h2>
                  <GraduationCap className="w-4 h-4 text-[#F97316]" />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={eduPeriod}
                    onChange={(e) => setEduPeriod(e.target.value)}
                    placeholder="Label (e.g. Degree Program, Experience)"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF7ED]/60 border border-[#E2E8F0] text-sm text-[#1F2937] focus:outline-none focus:border-[#F97316]"
                  />
                  <input
                    type="text"
                    value={eduPartner}
                    onChange={(e) => setEduPartner(e.target.value)}
                    placeholder="Sub-tag (e.g. Through Frameboxx 2.0)"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF7ED]/60 border border-[#E2E8F0] text-sm text-[#1F2937] focus:outline-none focus:border-[#F97316]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={eduDegree}
                    onChange={(e) => setEduDegree(e.target.value)}
                    placeholder="Title / Degree (e.g. B.Voc in Data Science) *"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF7ED]/60 border border-[#E2E8F0] text-sm text-[#1F2937] focus:outline-none focus:border-[#F97316]"
                  />
                  <input
                    type="text"
                    value={eduInstitution}
                    onChange={(e) => setEduInstitution(e.target.value)}
                    placeholder="Institution / Organization"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF7ED]/60 border border-[#E2E8F0] text-sm text-[#1F2937] focus:outline-none focus:border-[#F97316]"
                  />
                </div>

                <textarea
                  rows={3}
                  value={eduDesc}
                  onChange={(e) => setEduDesc(e.target.value)}
                  placeholder="Card detail description..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF7ED]/60 border border-[#E2E8F0] text-sm text-[#1F2937] focus:outline-none focus:border-[#F97316] resize-none"
                />

                {/* Card Blurred Right-Side Image */}
                <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFF7ED]/40 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1F2937]">
                      <ImagePlus className="w-3.5 h-3.5 text-[#F97316]" />
                      <span>Card Right-Side Blurred Image (Behind Text)</span>
                    </span>
                    <div className="flex items-center gap-1.5">
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-[#F97316]/30 hover:border-[#F97316] text-[11px] font-semibold text-[#EA580C] cursor-pointer">
                        <Upload className="w-3 h-3" />
                        <span>
                          {uploadingField === 'eduCardImage' ? 'Uploading...' : 'Upload Image'}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleImageFileSelect(e, 'eduCardImage')}
                          className="hidden"
                        />
                      </label>
                      {eduImageUrl && (
                        <button
                          type="button"
                          onClick={() => setEduImageUrl('')}
                          aria-label="Remove card image"
                          className="p-1.5 rounded-full bg-white border border-[#E2E8F0] text-[#64748B] hover:text-[#DC2626] cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                  <input
                    type="text"
                    value={eduImageUrl}
                    onChange={(e) => setEduImageUrl(e.target.value)}
                    placeholder="Or paste Card Background Image URL (https://...)"
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#E2E8F0] text-xs text-[#1F2937] focus:outline-none focus:border-[#F97316]"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    className="flex-1 py-3 rounded-full bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-bold uppercase tracking-wider shadow-sm transition-colors cursor-pointer"
                  >
                    {editingEduId !== null ? 'Update Card' : 'Add Detail Card'}
                  </button>
                  {editingEduId !== null && (
                    <button
                      type="button"
                      onClick={resetEduForm}
                      className="px-4 py-3 rounded-full bg-[#FFF7ED] border border-[#E2E8F0] text-xs font-semibold text-[#1F2937] cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>

              <div className="space-y-3">
                <h3 className="text-sm font-bold text-[#1F2937]">
                  About Section Cards ({education.length})
                </h3>
                {education.map((edu) => (
                  <div
                    key={edu.id}
                    className="relative overflow-hidden bg-white rounded-2xl border border-[#E2E8F0] p-5 flex items-start justify-between gap-4 shadow-xs"
                  >
                    {(edu.image_url || aboutBgImageUrl) && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-0 right-0 w-1/2 sm:w-2/5 overflow-hidden"
                      >
                        <img
                          src={edu.image_url || aboutBgImageUrl}
                          alt=""
                          className="w-full h-full object-cover blur-[6px] opacity-30 scale-110"
                        />
                        <div className="absolute inset-0 bg-gradient-to-r from-white via-white/75 to-white/25" />
                      </div>
                    )}

                    <div className="relative z-10 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                        <span className="text-[#EA580C] uppercase">{edu.period}</span>
                        {edu.program_partner && (
                          <span className="text-[#64748B]">· {edu.program_partner}</span>
                        )}
                      </div>
                      <h4 className="mt-1 text-sm font-bold text-[#1F2937]">
                        {edu.degree}
                        {edu.institution ? ` — ${edu.institution}` : ''}
                      </h4>
                      {edu.description && (
                        <p className="mt-1 text-xs text-[#64748B] line-clamp-2">
                          {edu.description}
                        </p>
                      )}
                    </div>

                    <div className="relative z-10 flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleEditEducation(edu)}
                        aria-label={`Edit ${edu.degree}`}
                        className="p-2 rounded-lg bg-[#FFF7ED] text-[#EA580C] hover:bg-[#F97316] hover:text-white transition-colors cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteEducation(edu)}
                        aria-label={`Delete ${edu.degree}`}
                        className="p-2 rounded-lg bg-[#FEF2F2] text-[#DC2626] hover:bg-[#DC2626] hover:text-white transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3.8: SITE IMAGES (3 POSITIONS + LEFT-RIGHT-LEFT ANIMATIONS + PER-IMAGE SPEED + START / STOP) */}
        {tab === 'siteImages' && (() => {
          const draftConfig = buildCurrentSiteImagesPayload();
          const previewPositions = resolveSitePositionImages(
            draftConfig,
            aboutPortraitUrl,
            sitePreviewSteps,
            siteAutoMove
          );
          const triggerTestCut = () =>
            setSitePreviewSteps((prev) => ({
              home: prev.home + 1,
              about: prev.about + 1,
              contact: prev.contact + 1,
            }));

          return (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <form
                onSubmit={handleSaveSiteImages}
                className="lg:col-span-6 bg-white rounded-3xl border border-[#E2E8F0] p-6 space-y-5 shadow-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-[#1F2937]">
                      Site Images &amp; Side-by-Side Motion
                    </h2>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      Control Start/Stop, Left ↔ Right ↔ Left motion, and individual speed per image position.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleToggleSiteAutoMove}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider shadow-xs transition-all cursor-pointer ${
                      siteAutoMove
                        ? 'bg-[#15803D] hover:bg-[#166534] text-white'
                        : 'bg-[#DC2626] hover:bg-[#B91C1C] text-white'
                    }`}
                  >
                    {siteAutoMove ? (
                      <>
                        <Pause className="w-3.5 h-3.5" />
                        <span>Stop Motion</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5" />
                        <span>Start Motion</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Cut Animation Style Controls */}
                <div className="rounded-2xl border border-[#F97316]/25 bg-[#FFF7ED]/45 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#1F2937]">
                      Animation Style (Left ↔ Right ↔ Left &amp; Cuts)
                    </span>
                    <button
                      type="button"
                      onClick={triggerTestCut}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white border border-[#F97316]/30 hover:border-[#F97316] text-[11px] font-semibold text-[#EA580C] cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>Test Motion Now</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {CUT_STYLE_OPTIONS.map((opt) => {
                      const active = siteCutStyle === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => {
                            setSiteCutStyle(opt.value);
                            triggerTestCut();
                          }}
                          className={`text-left px-3.5 py-2.5 rounded-xl border transition-all cursor-pointer ${
                            active
                              ? 'bg-[#F97316] border-[#F97316] text-white shadow-xs'
                              : 'bg-white border-[#E2E8F0] hover:border-[#F97316]/50 text-[#1F2937]'
                          }`}
                        >
                          <span className="block text-xs font-bold">{opt.label}</span>
                          <span
                            className={`block text-[10px] mt-0.5 ${
                              active ? 'text-white/90' : 'text-[#64748B]'
                            }`}
                          >
                            {opt.hint}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Multi-Image Rotation Pool (Moves across Position 1, 2, 3) */}
                <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFF7ED]/35 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1F2937]">
                        <ImagePlus className="w-3.5 h-3.5 text-[#F97316]" />
                        <span>Rotating Site Photo Gallery ({siteGallery.length})</span>
                      </span>
                      <p className="text-[11px] text-[#64748B] mt-0.5">
                        Upload multiple photos to cycle left ↔ right ↔ left across all 3 positions.
                      </p>
                    </div>
                    <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#F97316] hover:bg-[#EA580C] text-white text-[11px] font-semibold cursor-pointer shadow-xs">
                      <Upload className="w-3 h-3" />
                      <span>
                        {uploadingField === 'siteGalleryImage' ? 'Uploading...' : 'Add Photos'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={(e) => handleImageFileSelect(e, 'siteGalleryImage')}
                        className="hidden"
                      />
                    </label>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <label className="inline-flex items-center gap-2 text-xs font-medium text-[#1F2937] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={autoTransparentBg}
                        onChange={(e) => setAutoTransparentBg(e.target.checked)}
                        className="accent-[#F97316]"
                      />
                      <span>Auto remove backside background on upload (Transparent PNG)</span>
                    </label>
                  </div>

                  {siteGallery.length > 0 && (
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                      {siteGallery.map((imgUrl, idx) => (
                        <div
                          key={`${imgUrl}-${idx}`}
                          className="relative group rounded-xl overflow-hidden border border-[#E2E8F0] bg-[#FFF7ED]/50 aspect-square"
                        >
                          <img
                            src={imgUrl}
                            alt={`Site gallery ${idx + 1}`}
                            className="w-full h-full object-contain bg-transparent"
                          />
                          <button
                            type="button"
                            disabled={cleaningBgKey === `gal-${idx}`}
                            onClick={() =>
                              handleMakeTransparentUrl(`gal-${idx}`, imgUrl, (nextUrl) =>
                                setSiteGallery((prev) =>
                                  prev.map((item, i) => (i === idx ? nextUrl : item))
                                )
                              )
                            }
                            title="Remove background & make transparent"
                            aria-label={`Make site gallery image ${idx + 1} transparent`}
                            className="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded-full bg-white/95 text-[#EA580C] text-[10px] font-bold shadow-xs hover:bg-[#F97316] hover:text-white transition-colors cursor-pointer"
                          >
                            {cleaningBgKey === `gal-${idx}` ? '...' : 'Transparent'}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setSiteGallery((prev) => prev.filter((_, i) => i !== idx))
                            }
                            aria-label={`Remove site gallery image ${idx + 1}`}
                            className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-white/95 text-[#DC2626] flex items-center justify-center shadow-xs hover:bg-[#DC2626] hover:text-white transition-colors cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={siteGalleryUrlInput}
                      onChange={(e) => setSiteGalleryUrlInput(e.target.value)}
                      placeholder="Or paste Image URL to add to rotation..."
                      className="flex-1 px-3 py-2 rounded-xl bg-white border border-[#E2E8F0] text-xs text-[#1F2937] focus:outline-none focus:border-[#F97316]"
                    />
                    <button
                      type="button"
                      onClick={handleAddSiteGalleryUrl}
                      className="px-4 py-2 rounded-xl bg-[#FFF7ED] border border-[#F97316]/30 hover:border-[#F97316] text-xs font-semibold text-[#EA580C] cursor-pointer"
                    >
                      Add URL
                    </button>
                  </div>
                </div>

                {/* Each Position Photo & Individual Speed Control */}
                <div className="space-y-3">
                  <p className="text-xs font-bold text-[#1F2937]">
                    Each Position Photo &amp; Individual Speed (Left ↔ Right ↔ Left)
                  </p>

                  {[
                    {
                      label: 'Position 1 · Home Hero Portrait',
                      value: siteHomeImage,
                      setter: setSiteHomeImage,
                      uploadTarget: 'siteHomeImage' as const,
                      speed: siteHomeSpeedMs,
                      setSpeed: setSiteHomeSpeedMs,
                    },
                    {
                      label: 'Position 2 · About Framed Portrait',
                      value: siteAboutImage,
                      setter: setSiteAboutImage,
                      uploadTarget: 'siteAboutImage' as const,
                      speed: siteAboutSpeedMs,
                      setSpeed: setSiteAboutSpeedMs,
                    },
                    {
                      label: 'Position 3 · Contact Orange Card Box',
                      value: siteContactImage,
                      setter: setSiteContactImage,
                      uploadTarget: 'siteContactImage' as const,
                      speed: siteContactSpeedMs,
                      setSpeed: setSiteContactSpeedMs,
                    },
                  ].map((pos) => (
                    <div
                      key={pos.uploadTarget}
                      className="rounded-xl border border-[#E2E8F0] bg-[#FFF7ED]/25 p-3.5 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#1F2937]">{pos.label}</span>
                        <div className="flex items-center gap-1.5">
                          {pos.value && (
                            <button
                              type="button"
                              disabled={cleaningBgKey === pos.uploadTarget}
                              onClick={() =>
                                handleMakeTransparentUrl(pos.uploadTarget, pos.value, pos.setter)
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-[#F97316]/30 hover:border-[#F97316] text-[11px] font-semibold text-[#EA580C] cursor-pointer disabled:opacity-50"
                            >
                              <Sparkles className="w-3 h-3" />
                              <span>
                                {cleaningBgKey === pos.uploadTarget ? 'Cleaning...' : 'Transparent BG'}
                              </span>
                            </button>
                          )}
                          <label className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#F97316]/30 hover:border-[#F97316] text-[11px] font-semibold text-[#EA580C] cursor-pointer">
                            <Upload className="w-3 h-3" />
                            <span>
                              {uploadingField === pos.uploadTarget ? 'Uploading...' : 'Upload'}
                            </span>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleImageFileSelect(e, pos.uploadTarget)}
                              className="hidden"
                            />
                          </label>
                          {pos.value && (
                            <button
                              type="button"
                              onClick={() => pos.setter('')}
                              aria-label={`Clear ${pos.label}`}
                              className="p-1 rounded-full bg-white border border-[#E2E8F0] text-[#64748B] hover:text-[#DC2626] cursor-pointer"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>

                      <input
                        type="text"
                        value={pos.value}
                        onChange={(e) => pos.setter(e.target.value)}
                        placeholder="Optional specific photo URL..."
                        className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#E2E8F0] text-xs text-[#1F2937] focus:outline-none focus:border-[#F97316]"
                      />

                      <div className="pt-1">
                        <div className="flex items-center justify-between text-[11px] font-medium text-[#64748B] mb-1">
                          <span>Image Speed</span>
                          <span className="font-mono font-bold text-[#EA580C] tabular-nums">
                            {(pos.speed / 1000).toFixed(1)}s
                          </span>
                        </div>
                        <input
                          type="range"
                          min={1200}
                          max={10000}
                          step={200}
                          value={pos.speed}
                          onChange={(e) => pos.setSpeed(Number(e.target.value))}
                          className="w-full accent-[#F97316]"
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  type="submit"
                  className="w-full py-3 rounded-full bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-bold uppercase tracking-wider shadow-sm transition-colors cursor-pointer"
                >
                  Save Site Images &amp; Speeds
                </button>
              </form>

              {/* Right Column: Live Side-by-Side 3-Position Preview + Admin Start/Stop */}
              <div className="lg:col-span-6 space-y-4">
                <div className="bg-white rounded-3xl border border-[#E2E8F0] p-6 space-y-4 shadow-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-[#1F2937]">
                        Live Side-by-Side 3-Position Preview
                      </h3>
                      <p className="text-xs text-[#64748B]">
                        Each image moves left ↔ right ↔ left at its own speed ({siteCutStyle}).
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleToggleSiteAutoMove}
                      className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                        siteAutoMove
                          ? 'bg-[#DCFCE7] text-[#15803D] border border-[#15803D]/25'
                          : 'bg-[#FEE2E2] text-[#DC2626] border border-[#DC2626]/25'
                      }`}
                    >
                      {siteAutoMove ? (
                        <>
                          <Pause className="w-3.5 h-3.5" />
                          <span>Stop</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5" />
                          <span>Start</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-3 sm:gap-4">
                    {[
                      {
                        title: '1. Home Hero',
                        src: previewPositions.homeSrc,
                        step: sitePreviewSteps.home,
                        speed: siteHomeSpeedMs,
                        bg: 'bg-gradient-to-br from-[#FB923C] to-[#EA580C]',
                      },
                      {
                        title: '2. About Frame',
                        src: previewPositions.aboutSrc,
                        step: sitePreviewSteps.about,
                        speed: siteAboutSpeedMs,
                        bg: 'bg-[#FFF7ED] border border-[#F97316]/25',
                      },
                      {
                        title: '3. Contact Card',
                        src: previewPositions.contactSrc,
                        step: sitePreviewSteps.contact,
                        speed: siteContactSpeedMs,
                        bg: 'bg-gradient-to-br from-[#F97316] to-[#C2410C]',
                      },
                    ].map((slot) => {
                      const slotCutClass = slot.step > 0 ? getCutClass(siteCutStyle, slot.step) : '';
                      const slotGlideStyle = { '--glide-duration': `${slot.speed}ms` } as CSSProperties;
                      return (
                        <div key={slot.title} className="space-y-2">
                          <div
                            className={`relative h-44 rounded-2xl overflow-hidden flex items-end justify-center p-2 ${slot.bg}`}
                          >
                            <div
                              style={slotGlideStyle}
                              className={`w-full h-full flex items-end justify-center ${
                                siteAutoMove ? 'anim-side-glide' : ''
                              }`}
                            >
                              <img
                                key={`${slot.title}-${slot.src}-${slot.step}`}
                                src={slot.src}
                                alt={slot.title}
                                className={`${slotCutClass} w-full h-full object-contain object-bottom select-none`}
                              />
                            </div>
                          </div>
                          <div className="text-center">
                            <p className="text-xs font-bold text-[#1F2937]">{slot.title}</p>
                            <p className="text-[10px] font-mono text-[#EA580C]">
                              {(slot.speed / 1000).toFixed(1)}s · L↔R↔L
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* TAB 7: SOCIAL, GITHUB, INSTAGRAM & MORE BUTTONS */}
        {tab === 'socialLinks' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <form
              onSubmit={handleSaveSocialLink}
              className="lg:col-span-5 bg-white rounded-3xl border border-[#E2E8F0] p-6 space-y-4 shadow-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-[#1F2937]">
                    {editingSocialId !== null
                      ? 'Replace / Edit Button & Link'
                      : 'Add Button & Link'}
                  </h2>
                  <p className="mt-0.5 text-[11px] text-[#64748B]">
                    Controls GitHub, Instagram, LinkedIn &amp; extra buttons on Home, Menu &amp; Contact
                  </p>
                </div>
                <Link2 className="w-4 h-4 text-[#F97316] shrink-0" />
              </div>

              <div>
                <span className="block text-[11px] font-semibold text-[#64748B] mb-2">
                  Quick Select Button Type
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {SOCIAL_QUICK_PRESETS.map((preset) => {
                    const active = socialPlatform === preset.platform;
                    return (
                      <button
                        key={preset.platform}
                        type="button"
                        onClick={() => handleApplySocialPreset(preset)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#F97316] text-white border-[#F97316]'
                            : 'bg-[#FFF7ED]/70 text-[#1F2937] border-[#E2E8F0] hover:border-[#F97316]'
                        }`}
                      >
                        <SocialIcon platform={preset.platform} className="w-3.5 h-3.5" />
                        <span>{preset.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <label
                    htmlFor="social-btn-label"
                    className="block text-xs font-semibold text-[#1F2937] mb-1"
                  >
                    Button Label *
                  </label>
                  <input
                    id="social-btn-label"
                    type="text"
                    value={socialLabel}
                    onChange={(e) => setSocialLabel(e.target.value)}
                    placeholder="e.g. GitHub, Instagram, Portfolio, YouTube"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF7ED]/60 border border-[#E2E8F0] text-sm text-[#1F2937] focus:outline-none focus:border-[#F97316]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="social-btn-platform"
                      className="block text-xs font-semibold text-[#1F2937] mb-1"
                    >
                      Icon Style
                    </label>
                    <select
                      id="social-btn-platform"
                      value={socialPlatform}
                      onChange={(e) => setSocialPlatform(e.target.value as SocialPlatformIcon)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF7ED]/60 border border-[#E2E8F0] text-sm text-[#1F2937] focus:outline-none focus:border-[#F97316]"
                    >
                      {SOCIAL_PLATFORM_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="social-btn-order"
                      className="block text-xs font-semibold text-[#1F2937] mb-1"
                    >
                      Display Order
                    </label>
                    <input
                      id="social-btn-order"
                      type="number"
                      min={1}
                      value={socialOrder}
                      onChange={(e) => setSocialOrder(Number(e.target.value) || 1)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF7ED]/60 border border-[#E2E8F0] text-sm text-[#1F2937] focus:outline-none focus:border-[#F97316]"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label
                      htmlFor="social-btn-url"
                      className="block text-xs font-semibold text-[#1F2937]"
                    >
                      Link URL (leave blank to keep button without link)
                    </label>
                    {socialUrl && (
                      <button
                        type="button"
                        onClick={() => setSocialUrl('')}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#DC2626] hover:underline cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                        <span>Clear Link</span>
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <input
                      id="social-btn-url"
                      type="text"
                      value={socialUrl}
                      onChange={(e) => setSocialUrl(e.target.value)}
                      placeholder={
                        SOCIAL_PLATFORM_OPTIONS.find((o) => o.value === socialPlatform)
                          ?.placeholder || 'https://...'
                      }
                      className="w-full px-3.5 py-2.5 pr-9 rounded-xl bg-[#FFF7ED]/60 border border-[#E2E8F0] text-sm text-[#1F2937] focus:outline-none focus:border-[#F97316]"
                    />
                    {socialUrl && (
                      <button
                        type="button"
                        onClick={() => setSocialUrl('')}
                        aria-label="Clear link URL"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-[#64748B] hover:text-[#DC2626] hover:bg-[#FEE2E2] transition-colors cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <label className="flex items-center gap-2 text-xs font-medium text-[#1F2937] cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={socialVisible}
                    onChange={(e) => setSocialVisible(e.target.checked)}
                    className="accent-[#F97316]"
                  />
                  <span>Show this button on live portfolio</span>
                </label>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="submit"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-bold tracking-[0.06em] uppercase transition-colors cursor-pointer"
                >
                  {editingSocialId !== null ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Replace / Update Button</span>
                    </>
                  ) : (
                    <>
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Button &amp; Link</span>
                    </>
                  )}
                </button>
                {editingSocialId !== null && (
                  <button
                    type="button"
                    onClick={() => resetSocialForm()}
                    className="px-4 py-3 rounded-full bg-[#FFF7ED] border border-[#E2E8F0] text-xs font-semibold text-[#64748B] hover:text-[#1F2937] cursor-pointer"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>

            <div className="lg:col-span-7 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 bg-white rounded-2xl border border-[#E2E8F0] px-5 py-3.5 shadow-xs">
                <div>
                  <h3 className="text-sm font-bold text-[#1F2937]">
                    Active Buttons ({socialLinks.length})
                  </h3>
                  <p className="text-[11px] text-[#64748B]">
                    Edit to replace a URL, Remove Link to unlink, Hide, or Delete a button completely.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#EA580C]">
                  <Globe className="w-3.5 h-3.5" />
                  <span>{socialLinks.filter((l) => l.is_visible !== false).length} visible</span>
                </span>
              </div>

              {socialLinks.length === 0 ? (
                <div className="bg-white rounded-3xl border border-[#E2E8F0] p-10 text-center shadow-xs">
                  <Link2 className="w-8 h-8 text-[#F97316] mx-auto" />
                  <p className="mt-3 text-sm font-semibold text-[#1F2937]">
                    No social or custom buttons configured
                  </p>
                  <p className="mt-1 text-xs text-[#64748B]">
                    Use the form on the left to add GitHub, Instagram, LinkedIn, or any custom button.
                  </p>
                </div>
              ) : (
                socialLinks.map((item) => {
                  const hasLink = Boolean(item.url && item.url.trim());
                  const usableLink = isUsableSocialUrl(item.url || '');
                  return (
                    <div
                      key={item.id}
                      className={`bg-white rounded-2xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs transition-colors ${
                        item.is_visible !== false
                          ? 'border-[#E2E8F0]'
                          : 'border-[#E2E8F0] bg-[#FFF7ED]/30 opacity-80'
                      }`}
                    >
                      <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                        <div className="w-11 h-11 rounded-full bg-[#FFF7ED] border border-[#F97316]/30 text-[#EA580C] flex items-center justify-center shrink-0">
                          <SocialIcon platform={item.platform} className="w-5 h-5" />
                        </div>

                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="text-sm font-bold text-[#1F2937]">{item.label}</h4>
                            <span className="px-2 py-0.5 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] text-[10px] font-mono text-[#64748B] uppercase">
                              #{item.order} · {item.platform}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                item.is_visible !== false
                                  ? 'bg-[#DCFCE7] text-[#15803D]'
                                  : 'bg-[#F1F5F9] text-[#64748B]'
                              }`}
                            >
                              {item.is_visible !== false ? 'Visible' : 'Hidden'}
                            </span>
                          </div>

                          {hasLink ? (
                            <div className="flex items-center gap-1.5 text-xs text-[#EA580C] truncate">
                              {usableLink ? (
                                <a
                                  href={item.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 hover:underline truncate max-w-[320px]"
                                >
                                  <span className="truncate">{item.url}</span>
                                  <ExternalLink className="w-3 h-3 shrink-0" />
                                </a>
                              ) : (
                                <span className="text-[#64748B] truncate">{item.url}</span>
                              )}
                            </div>
                          ) : (
                            <p className="text-[11px] font-medium text-[#94A3B8]">
                              No link set (button appears unlinked)
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleEditSocialLink(item)}
                          title="Replace or edit button & link"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FFF7ED] border border-[#F97316]/25 text-[11px] font-semibold text-[#EA580C] hover:bg-[#F97316] hover:text-white transition-colors cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Replace</span>
                        </button>

                        {hasLink && (
                          <button
                            type="button"
                            onClick={() => handleRemoveSocialUrlOnly(item)}
                            title="Remove URL only (keep button)"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FEF3C7] text-[11px] font-semibold text-[#B45309] hover:bg-[#F59E0B] hover:text-white transition-colors cursor-pointer"
                          >
                            <Unlink className="w-3.5 h-3.5" />
                            <span>Remove Link</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => handleToggleSocialVisibility(item)}
                          title={item.is_visible !== false ? 'Hide button' : 'Show button'}
                          className="p-2 rounded-lg bg-[#FFF7ED] text-[#EA580C] hover:bg-[#F97316] hover:text-white transition-colors cursor-pointer"
                        >
                          {item.is_visible !== false ? (
                            <Eye className="w-4 h-4" />
                          ) : (
                            <EyeOff className="w-4 h-4" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeleteSocialLink(item)}
                          aria-label={`Delete ${item.label} button`}
                          title="Delete button and link"
                          className="p-2 rounded-lg bg-[#FEF2F2] text-[#DC2626] hover:bg-[#DC2626] hover:text-white transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* TAB 8: CONTACT FORM SUBMISSIONS */}
        {tab === 'contacts' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#1F2937]">
                Contact Form Submissions ({contactMessages.length})
              </h2>
              <span className="text-xs text-[#64748B]">
                Messages sent from the portfolio Contact section appear here automatically
              </span>
            </div>

            {contactMessages.length === 0 ? (
              <div className="bg-white rounded-3xl border border-[#E2E8F0] p-12 text-center shadow-xs">
                <Mail className="w-9 h-9 text-[#F97316] mx-auto" />
                <p className="mt-3 text-sm font-semibold text-[#1F2937]">
                  No contact submissions yet
                </p>
                <p className="mt-1 text-xs text-[#64748B]">
                  When a client fills out the Contact form (Name, Email, WhatsApp, Subject, Message),
                  every detail will show up right here.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {contactMessages.map((msg) => {
                  const waDigits = msg.whatsapp_number.replace(/\D/g, '');
                  const dateLabel = new Date(msg.created_at).toLocaleString();
                  return (
                    <article
                      key={msg.id}
                      className={`bg-white rounded-2xl border p-5 sm:p-6 shadow-xs transition-colors ${
                        msg.is_read ? 'border-[#E2E8F0]' : 'border-[#F97316] bg-[#FFF7ED]/30'
                      }`}
                    >
                      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center gap-2.5">
                            {!msg.is_read && (
                              <span className="px-2 py-0.5 rounded-full bg-[#F97316] text-white text-[10px] font-bold uppercase tracking-wide">
                                New
                              </span>
                            )}
                            <h3 className="text-base font-bold text-[#1F2937]">{msg.subject}</h3>
                            <span className="px-2.5 py-0.5 rounded-full bg-[#FFF7ED] border border-[#F97316]/25 text-[11px] font-semibold text-[#EA580C] uppercase">
                              Reply via {msg.preferred_contact}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#64748B]">
                            <span className="font-semibold text-[#1F2937]">{msg.name}</span>
                            <a
                              href={`mailto:${msg.email}`}
                              className="inline-flex items-center gap-1 text-[#EA580C] hover:underline font-medium"
                            >
                              <Mail className="w-3.5 h-3.5" />
                              <span>{msg.email}</span>
                            </a>
                            {msg.whatsapp_number && waDigits && (
                              <a
                                href={`https://wa.me/${waDigits}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[#15803D] hover:underline font-semibold"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                                <span>{msg.whatsapp_number}</span>
                              </a>
                            )}
                            <span>{dateLabel}</span>
                          </div>

                          <p className="pt-2 text-sm text-[#1F2937] whitespace-pre-wrap leading-relaxed">
                            {msg.message}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleToggleContactRead(msg)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#FFF7ED] border border-[#F97316]/25 hover:border-[#F97316] text-xs font-semibold text-[#EA580C] transition-colors cursor-pointer"
                          >
                            {msg.is_read ? (
                              <>
                                <Mail className="w-3.5 h-3.5" />
                                <span>Mark Unread</span>
                              </>
                            ) : (
                              <>
                                <Check className="w-3.5 h-3.5" />
                                <span>Mark Read</span>
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteContact(msg)}
                            aria-label={`Delete message from ${msg.name}`}
                            className="p-2 rounded-lg bg-[#FEF2F2] text-[#DC2626] hover:bg-[#DC2626] hover:text-white transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
