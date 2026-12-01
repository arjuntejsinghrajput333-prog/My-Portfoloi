import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AdminPage } from './components/AdminPage';
import { MenuDrawer } from './components/MenuDrawer';
import { ProjectDetailView } from './components/ProjectDetailView';
import { AboutSlide } from './components/slides/AboutSlide';
import { ContactSlide } from './components/slides/ContactSlide';
import { HomeSlide } from './components/slides/HomeSlide';
import { ProjectsSlide } from './components/slides/ProjectsSlide';
import { ReviewsSlide } from './components/slides/ReviewsSlide';
import { ServicesSlide } from './components/slides/ServicesSlide';
import { SkillsSlide } from './components/slides/SkillsSlide';
import { TopNavHeader } from './components/TopNavHeader';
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
  resolveSitePositionImages,
  SECTIONS,
} from './config/siteConfig';
import { loadPortfolioBundle } from './services/portfolioApi';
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
} from './types/portfolio';
import {
  applyAdminSeo,
  applyHomepageSeo,
  applyNotFoundSeo,
  applyProjectSeo,
  resolveProjectSlug,
} from './utils/seo';

function getInitialSectionFromHash(): SectionId {
  if (typeof window === 'undefined') return 'home';
  const hash = window.location.hash.replace('#', '').toLowerCase() as SectionId;
  return SECTIONS.some((s) => s.id === hash) ? hash : 'home';
}

function getProjectSlugFromPath(): string | null {
  if (typeof window === 'undefined') return null;
  const match = window.location.pathname.match(/^\/projects\/([^/]+)\/?$/i);
  return match ? decodeURIComponent(match[1]) : null;
}

function isAdminPath(): boolean {
  if (typeof window === 'undefined') return false;
  return /^\/admin@\/?$/i.test(window.location.pathname);
}

function isUnknownPath(): boolean {
  if (typeof window === 'undefined') return false;
  const path = window.location.pathname;
  if (path === '/' || path === '/index.html') return false;
  if (isAdminPath()) return false;
  return !/^\/projects\/[^/]+\/?$/i.test(path);
}

export default function App() {
  const [activeSection, setActiveSection] = useState<SectionId>(getInitialSectionFromHash);
  const [visitCounts, setVisitCounts] = useState<Record<SectionId, number>>({
    home: 1,
    about: 0,
    skills: 0,
    services: 0,
    projects: 0,
    reviews: 0,
    contact: 0,
  });

  const [skills, setSkills] = useState<SkillItem[]>(INITIAL_SKILLS);
  const [projects, setProjects] = useState<ProjectItem[]>(INITIAL_PROJECTS);
  const [services, setServices] = useState<ServiceItem[]>(INITIAL_SERVICES);
  const [teamExperts, setTeamExperts] = useState<TeamExpertItem[]>(INITIAL_TEAM_EXPERTS);
  const [education, setEducation] = useState<EducationItem[]>(INITIAL_EDUCATION);
  const [about, setAbout] = useState<AboutSettings>(INITIAL_ABOUT);
  const [siteImages, setSiteImages] = useState<SiteImagesConfig>(INITIAL_SITE_IMAGES);
  const [isMotionPlaying, setIsMotionPlaying] = useState<boolean>(INITIAL_SITE_IMAGES.auto_move);
  const [positionSteps, setPositionSteps] = useState({ home: 0, about: 0, contact: 0 });
  const [reviews, setReviews] = useState<ReviewItem[]>(INITIAL_REVIEWS);
  const [socialLinks, setSocialLinks] = useState<SocialLinkItem[]>(INITIAL_SOCIAL_LINKS);
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [isDjangoConnected, setIsDjangoConnected] = useState(false);

  const [activeProjectSlug, setActiveProjectSlug] = useState<string | null>(getProjectSlugFromPath);
  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(isAdminPath);
  const [isNotFoundRoute, setIsNotFoundRoute] = useState<boolean>(isUnknownPath);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [prefilledSubject, setPrefilledSubject] = useState('');

  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    let mounted = true;
    loadPortfolioBundle().then((bundle) => {
      if (!mounted) return;
      setSkills(bundle.skills);
      setProjects(bundle.projects);
      setServices(bundle.services);
      setTeamExperts(bundle.teamExperts ?? INITIAL_TEAM_EXPERTS);
      setEducation(bundle.education);
      setAbout(bundle.about);
      const nextSiteImages = bundle.siteImages ?? INITIAL_SITE_IMAGES;
      setSiteImages(nextSiteImages);
      setIsMotionPlaying(nextSiteImages.auto_move);
      setReviews(bundle.reviews);
      setSocialLinks(bundle.socialLinks ?? INITIAL_SOCIAL_LINKS);
      setWhatsappNumber(bundle.whatsappNumber || '');
      setIsDjangoConnected(bundle.isDjangoConnected);
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!isMotionPlaying || isAdminRoute || isNotFoundRoute || activeProjectSlug) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const clamp = (ms: number | undefined, fallback: number) =>
      Math.max(1200, Math.min(12000, Number(ms) || fallback));
    const homeMs = clamp(siteImages.home_speed_ms, siteImages.interval_ms || 3200);
    const aboutMs = clamp(siteImages.about_speed_ms, siteImages.interval_ms || 3800);
    const contactMs = clamp(siteImages.contact_speed_ms, siteImages.interval_ms || 4400);

    const homeTimer = window.setInterval(() => {
      setPositionSteps((prev) => ({ ...prev, home: prev.home + 1 }));
    }, homeMs);
    const aboutTimer = window.setInterval(() => {
      setPositionSteps((prev) => ({ ...prev, about: prev.about + 1 }));
    }, aboutMs);
    const contactTimer = window.setInterval(() => {
      setPositionSteps((prev) => ({ ...prev, contact: prev.contact + 1 }));
    }, contactMs);

    return () => {
      window.clearInterval(homeTimer);
      window.clearInterval(aboutTimer);
      window.clearInterval(contactTimer);
    };
  }, [
    isMotionPlaying,
    isAdminRoute,
    isNotFoundRoute,
    activeProjectSlug,
    siteImages.interval_ms,
    siteImages.home_speed_ms,
    siteImages.about_speed_ms,
    siteImages.contact_speed_ms,
  ]);

  const positionImages = useMemo(
    () => resolveSitePositionImages(siteImages, about.portrait_url, positionSteps, isMotionPlaying),
    [siteImages, about.portrait_url, positionSteps, isMotionPlaying]
  );

  const activeIndex = useMemo(
    () => Math.max(0, SECTIONS.findIndex((s) => s.id === activeSection)),
    [activeSection]
  );

  const approvedReviews = useMemo(
    () => reviews.filter((r) => r.is_approved),
    [reviews]
  );

  const activeProject = useMemo(() => {
    if (!activeProjectSlug) return null;
    return projects.find((p) => resolveProjectSlug(p) === activeProjectSlug) ?? null;
  }, [activeProjectSlug, projects]);

  const relatedProjects = useMemo(() => {
    if (!activeProject) return [];
    return projects.filter((p) => p.id !== activeProject.id).slice(0, 3);
  }, [activeProject, projects]);

  useEffect(() => {
    if (isAdminRoute) {
      applyAdminSeo();
      return;
    }
    if (isNotFoundRoute) {
      applyNotFoundSeo();
      return;
    }
    if (activeProjectSlug) {
      if (activeProject) {
        applyProjectSeo(activeProject);
      } else {
        applyNotFoundSeo();
      }
      return;
    }
    applyHomepageSeo(skills, socialLinks);
  }, [isAdminRoute, isNotFoundRoute, activeProjectSlug, activeProject, skills, socialLinks]);

  const navigateTo = useCallback((sectionId: SectionId, updateHistory = true) => {
    setIsAdminRoute(false);
    setIsNotFoundRoute(false);
    setActiveProjectSlug(null);
    setActiveSection(sectionId);
    setVisitCounts((prev) => ({
      ...prev,
      [sectionId]: prev[sectionId] + 1,
    }));

    if (updateHistory && typeof window !== 'undefined') {
      const targetUrl = sectionId === 'home' ? '/' : `/#${sectionId}`;
      if (`${window.location.pathname}${window.location.hash}` !== targetUrl) {
        window.history.pushState({ sectionId }, '', targetUrl);
      }
    }
  }, []);

  const openProjectPage = useCallback((slug: string, updateHistory = true) => {
    setIsAdminRoute(false);
    setIsNotFoundRoute(false);
    setActiveProjectSlug(slug);
    if (updateHistory && typeof window !== 'undefined') {
      const nextPath = `/projects/${slug}/`;
      if (window.location.pathname !== nextPath) {
        window.history.pushState({ projectSlug: slug }, '', nextPath);
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);


  useEffect(() => {
    const handlePopState = (e: PopStateEvent) => {
      if (isAdminPath()) {
        setActiveProjectSlug(null);
        setIsNotFoundRoute(false);
        setIsAdminRoute(true);
        return;
      }
      setIsAdminRoute(false);
      if (isUnknownPath()) {
        setActiveProjectSlug(null);
        setIsNotFoundRoute(true);
        return;
      }
      setIsNotFoundRoute(false);
      const pathSlug = getProjectSlugFromPath();
      if (pathSlug) {
        setActiveProjectSlug(pathSlug);
        return;
      }
      setActiveProjectSlug(null);
      const stateSection = e.state?.sectionId as SectionId | undefined;
      const target =
        stateSection && SECTIONS.some((s) => s.id === stateSection)
          ? stateSection
          : getInitialSectionFromHash();
      navigateTo(target, false);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [navigateTo]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isAdminRoute || isNotFoundRoute || activeProjectSlug || menuOpen) return;
      if (document.querySelector('[role="dialog"]')) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'ArrowRight' && activeIndex < SECTIONS.length - 1) {
        navigateTo(SECTIONS[activeIndex + 1].id);
      } else if (e.key === 'ArrowLeft' && activeIndex > 0) {
        navigateTo(SECTIONS[activeIndex - 1].id);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isAdminRoute, isNotFoundRoute, activeProjectSlug, activeIndex, menuOpen, navigateTo]);

  const handleInquireService = useCallback(
    (serviceTitle: string) => {
      setPrefilledSubject(serviceTitle);
      navigateTo('contact');
    },
    [navigateTo]
  );

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length !== 1) return;
    touchStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
    };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartRef.current || e.changedTouches.length !== 1) return;
    const dx = e.changedTouches[0].clientX - touchStartRef.current.x;
    const dy = e.changedTouches[0].clientY - touchStartRef.current.y;
    touchStartRef.current = null;

    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0 && activeIndex < SECTIONS.length - 1) {
        navigateTo(SECTIONS[activeIndex + 1].id);
      } else if (dx > 0 && activeIndex > 0) {
        navigateTo(SECTIONS[activeIndex - 1].id);
      }
    }
  };

  const handleAdminAuthChange = useCallback((token: string | null) => {
    setAdminToken(token);
  }, []);

  const handleSyncPortfolio = useCallback(
    (data: {
      skills: SkillItem[];
      projects: ProjectItem[];
      reviews: ReviewItem[];
      services?: ServiceItem[];
      teamExperts?: TeamExpertItem[];
      about?: AboutSettings;
      education?: EducationItem[];
      siteImages?: SiteImagesConfig;
      socialLinks?: SocialLinkItem[];
    }) => {
      setSkills(data.skills);
      setProjects(data.projects);
      setReviews(data.reviews);
      if (data.services !== undefined) setServices(data.services);
      if (data.teamExperts !== undefined) setTeamExperts(data.teamExperts);
      if (data.about) setAbout(data.about);
      if (data.education) setEducation(data.education);
      if (data.siteImages) {
        setSiteImages(data.siteImages);
        setIsMotionPlaying(data.siteImages.auto_move);
      }
      if (data.socialLinks !== undefined) setSocialLinks(data.socialLinks);
    },
    []
  );

  const handleGoHome = useCallback(() => navigateTo('home'), [navigateTo]);
  const handleOpenProject = useCallback((slug: string) => openProjectPage(slug), [openProjectPage]);

  if (isAdminRoute) {
    return (
      <AdminPage
        authToken={adminToken}
        onAuthChange={handleAdminAuthChange}
        onSyncPortfolio={handleSyncPortfolio}
        onBackToSite={handleGoHome}
        onOpenProject={handleOpenProject}
      />
    );
  }

  if (isNotFoundRoute) {
    return (
      <ProjectDetailView
        project={null}
        relatedProjects={[]}
        notFoundType="page"
        onBackToProjects={() => navigateTo('projects')}
        onGoHome={() => navigateTo('home')}
        onOpenProject={(slug) => openProjectPage(slug)}
      />
    );
  }

  if (activeProjectSlug) {
    return (
      <ProjectDetailView
        project={activeProject}
        relatedProjects={relatedProjects}
        notFoundType="project"
        onBackToProjects={() => navigateTo('projects')}
        onGoHome={() => navigateTo('home')}
        onOpenProject={(slug) => openProjectPage(slug)}
      />
    );
  }

  return (
    <div
      className="relative w-screen h-screen overflow-hidden bg-white text-[#1F2937] selection:bg-[#F97316] selection:text-white"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <TopNavHeader
        activeSection={activeSection}
        onSelectSection={(id) => navigateTo(id)}
        onOpenMenu={() => setMenuOpen(true)}
      />

      {/* 7-Slide Full-Screen Horizontal Track */}
      <main
        className="flex h-full w-[700vw] transition-transform duration-900 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
        style={{
          transform: `translate3d(-${activeIndex * 100}vw, 0, 0)`,
        }}
      >
        <HomeSlide
          isActive={activeSection === 'home'}
          visitKey={visitCounts.home}
          projects={projects}
          approvedReviews={approvedReviews}
          socialLinks={socialLinks}
          portraitUrl={positionImages.homeSrc}
          cutStyle={siteImages.cut_style}
          motionStep={positionSteps.home}
          speedMs={siteImages.home_speed_ms}
          isMotionPlaying={isMotionPlaying}
          onNavigate={(id) => navigateTo(id)}
          onOpenProject={(slug) => openProjectPage(slug)}
        />

        <AboutSlide
          isActive={activeSection === 'about'}
          visitKey={visitCounts.about}
          about={about}
          education={education}
          portraitUrl={positionImages.aboutSrc}
          cutStyle={siteImages.cut_style}
          motionStep={positionSteps.about}
          speedMs={siteImages.about_speed_ms}
          isMotionPlaying={isMotionPlaying}
          onNavigate={(id) => navigateTo(id)}
        />

        <SkillsSlide
          isActive={activeSection === 'skills'}
          visitKey={visitCounts.skills}
          skills={skills}
          onNavigate={(id) => navigateTo(id)}
        />

        <ServicesSlide
          isActive={activeSection === 'services'}
          visitKey={visitCounts.services}
          services={services}
          teamExperts={teamExperts}
          onInquireService={handleInquireService}
          onNavigate={(id) => navigateTo(id)}
        />

        <ProjectsSlide
          isActive={activeSection === 'projects'}
          visitKey={visitCounts.projects}
          projects={projects}
          onNavigate={(id) => navigateTo(id)}
          onOpenProject={(slug) => openProjectPage(slug)}
        />

        <ReviewsSlide
          isActive={activeSection === 'reviews'}
          approvedReviews={approvedReviews}
          onNavigate={(id) => navigateTo(id)}
        />

        <ContactSlide
          isActive={activeSection === 'contact'}
          visitKey={visitCounts.contact}
          prefilledSubject={prefilledSubject}
          isDjangoConnected={isDjangoConnected}
          whatsappNumber={whatsappNumber}
          socialLinks={socialLinks}
          showcaseImageUrl={positionImages.contactSrc}
          cutStyle={siteImages.cut_style}
          motionStep={positionSteps.contact}
          speedMs={siteImages.contact_speed_ms}
          isMotionPlaying={isMotionPlaying}
          onNavigate={(id) => navigateTo(id)}
        />
      </main>

      {/* Clean Light Slide Stepper Controls */}
      <div className="pointer-events-none fixed bottom-4 left-5 right-5 z-30 flex items-center justify-between">
        <div className="pointer-events-auto inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-mono tabular-nums bg-white/95 text-[#1F2937] border border-[#F97316]/20 shadow-xs backdrop-blur-xs">
          <span className="font-semibold text-[#EA580C]">
            {SECTIONS[activeIndex].indexLabel}
          </span>
          <span aria-hidden="true" className="text-[#CBD5E1]">/</span>
          <span className="text-[#64748B]">07</span>
          <span className="hidden sm:inline text-[#64748B]">
            · {SECTIONS[activeIndex].label}
          </span>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            disabled={activeIndex === 0}
            onClick={() => activeIndex > 0 && navigateTo(SECTIONS[activeIndex - 1].id)}
            aria-label="Previous section"
            className="w-9 h-9 rounded-full bg-white border border-[#E2E8F0] text-[#1F2937] hover:border-[#F97316] hover:text-[#EA580C] disabled:opacity-35 flex items-center justify-center shadow-xs transition-all cursor-pointer disabled:cursor-not-allowed"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={activeIndex === SECTIONS.length - 1}
            onClick={() =>
              activeIndex < SECTIONS.length - 1 &&
              navigateTo(SECTIONS[activeIndex + 1].id)
            }
            aria-label="Next section"
            className="w-9 h-9 rounded-full bg-white border border-[#E2E8F0] text-[#1F2937] hover:border-[#F97316] hover:text-[#EA580C] disabled:opacity-35 flex items-center justify-center shadow-xs transition-all cursor-pointer disabled:cursor-not-allowed"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <MenuDrawer
        isOpen={menuOpen}
        activeSection={activeSection}
        socialLinks={socialLinks}
        onClose={() => setMenuOpen(false)}
        onSelectSection={(id) => navigateTo(id)}
      />
    </div>
  );
}
