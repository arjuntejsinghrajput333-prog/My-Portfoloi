import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Code2,
  Database,
  FolderGit2,
} from 'lucide-react';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type WheelEvent,
} from 'react';
import { getPortraitUrl, INITIAL_SOCIAL_LINKS } from '../../config/siteConfig';
import type {
  CutAnimationStyle,
  ProjectItem,
  ReviewItem,
  SectionId,
  SocialLinkItem,
  SocialPlatformIcon,
} from '../../types/portfolio';
import { resolveProjectSlug } from '../../utils/seo';
import { isExternalHttpUrl, isUsableSocialUrl, SocialIcon } from '../SocialIcon';

interface HomeSlideProps {
  isActive: boolean;
  visitKey: number;
  projects: ProjectItem[];
  approvedReviews: ReviewItem[];
  socialLinks?: SocialLinkItem[];
  portraitUrl?: string;
  cutStyle?: CutAnimationStyle;
  motionStep?: number;
  speedMs?: number;
  isMotionPlaying?: boolean;
  onNavigate: (sectionId: SectionId) => void;
  onOpenProject: (slug: string) => void;
}

function getDesktopSocialStyle(platform: SocialPlatformIcon): string {
  if (platform === 'instagram') return 'border-[#EA580C] bg-[#F97316] text-white';
  if (platform === 'github') return 'border-[#EA580C] bg-white text-[#1F2937]';
  if (platform === 'youtube') return 'border-[#EA580C] bg-white text-[#DC2626]';
  if (platform === 'whatsapp') return 'border-[#EA580C] bg-white text-[#15803D]';
  return 'border-[#EA580C] bg-white text-[#F97316]';
}

function getMobileSocialStyle(platform: SocialPlatformIcon): string {
  if (platform === 'instagram') return 'border-white bg-[#F97316] text-white';
  if (platform === 'youtube') return 'border-white bg-[#FFF7ED] text-[#DC2626]';
  if (platform === 'whatsapp') return 'border-white bg-[#FFF7ED] text-[#15803D]';
  return 'border-white bg-[#FFF7ED] text-[#F97316]';
}

function getCutAnimClass(style: CutAnimationStyle = 'side-by-side', step = 0): string {
  if (style === 'side-by-side') {
    return step % 2 === 0 ? 'anim-cut-side-ltr' : 'anim-cut-side-rtl';
  }
  if (style === 'shutter-cut') return 'anim-cut-shutter';
  if (style === 'split-curtain') return 'anim-cut-split';
  if (style === 'zoom-fade') return 'anim-cut-zoom';
  return 'anim-cut-diagonal';
}

type SpotlightEntry =
  | { kind: 'review'; key: string; review: ReviewItem }
  | { kind: 'project'; key: string; project: ProjectItem; slug: string }
  | {
      kind: 'highlight';
      key: string;
      badge: string;
      quote: string;
      author: string;
      subtitle: string;
      ctaLabel: string;
      target: SectionId;
    };

const HERO_MARQUEE_ROLES = [
  'Data Scientist',
  'Freelancer',
  'Web Developer',
  'Data Scientist',
  'Freelancer',
  'Web Developer',
] as const;

export function HomeSlide({
  isActive,
  visitKey,
  projects,
  approvedReviews,
  socialLinks = INITIAL_SOCIAL_LINKS,
  portraitUrl,
  cutStyle = 'side-by-side',
  motionStep = 0,
  speedMs = 3200,
  isMotionPlaying = true,
  onNavigate,
  onOpenProject,
}: HomeSlideProps) {
  const visibleSocialLinks = useMemo(
    () =>
      [...socialLinks]
        .filter((item) => item.is_visible !== false)
        .sort((a, b) => a.order - b.order || a.id - b.id),
    [socialLinks]
  );
  const portraitSrc = portraitUrl?.trim() || getPortraitUrl();
  const cutAnimClass =
    motionStep > 0 ? getCutAnimClass(cutStyle, motionStep) : 'anim-profile-up';
  const glideStyle = { '--glide-duration': `${speedMs}ms` } as CSSProperties;
  const glideClass = isMotionPlaying ? 'anim-side-glide' : '';
  const [spotlightIndex, setSpotlightIndex] = useState(0);
  const [isSpotlightPaused, setIsSpotlightPaused] = useState(false);
  const lastWheelAtRef = useRef(0);

  const spotlightItems = useMemo<SpotlightEntry[]>(() => {
    const items: SpotlightEntry[] = [];
    const maxLen = Math.max(approvedReviews.length, projects.length);
    for (let i = 0; i < maxLen; i++) {
      if (i < projects.length) {
        const project = projects[i];
        items.push({
          kind: 'project',
          key: `proj-${project.id}`,
          project,
          slug: resolveProjectSlug(project),
        });
      }
      if (i < approvedReviews.length) {
        const review = approvedReviews[i];
        items.push({
          kind: 'review',
          key: `rev-${review.id}`,
          review,
        });
      }
    }

    if (items.length === 0) {
      items.push(
        {
          kind: 'highlight',
          key: 'hl-arch',
          badge: 'Architecture',
          quote:
            'Building Python, Django, SQL & Data Science web solutions with clean architecture.',
          author: 'ARJUN RAJPUT',
          subtitle: 'Python & Django Dev',
          ctaLabel: 'Services →',
          target: 'services',
        },
        {
          kind: 'highlight',
          key: 'hl-proj',
          badge: 'Portfolio Work',
          quote:
            'Full-stack web apps, custom dashboards, and data-driven interfaces crafted for real clients.',
          author: 'B.VOC DATA SCIENCE',
          subtitle: 'Projects & Case Studies',
          ctaLabel: 'Projects →',
          target: 'projects',
        }
      );
    }

    return items;
  }, [approvedReviews, projects]);

  const safeIndex = spotlightIndex % spotlightItems.length;
  const currentSpotlight = spotlightItems[safeIndex];

  useEffect(() => {
    if (spotlightIndex >= spotlightItems.length) {
      setSpotlightIndex(0);
    }
  }, [spotlightIndex, spotlightItems.length]);

  useEffect(() => {
    if (!isActive || isSpotlightPaused || spotlightItems.length <= 1) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const timer = window.setInterval(() => {
      setSpotlightIndex((prev) => (prev + 1) % spotlightItems.length);
    }, 4200);
    return () => window.clearInterval(timer);
  }, [isActive, isSpotlightPaused, spotlightItems.length]);

  const handleSpotlightStep = (dir: 1 | -1) => {
    if (spotlightItems.length <= 1) return;
    setSpotlightIndex((prev) => (prev + dir + spotlightItems.length) % spotlightItems.length);
  };

  const handleSpotlightWheel = (e: WheelEvent<HTMLDivElement>) => {
    if (spotlightItems.length <= 1) return;
    if (Math.abs(e.deltaY) < 8 && Math.abs(e.deltaX) < 8) return;
    const now = Date.now();
    if (now - lastWheelAtRef.current < 320) return;
    lastWheelAtRef.current = now;
    const delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    handleSpotlightStep(delta > 0 ? 1 : -1);
  };

  return (
    <section
      aria-label="Home"
      className="relative w-screen h-full shrink-0 overflow-hidden bg-[#EA580C] flex flex-col"
    >
      {/* Burnt-Orange / Bright-Orange Atmospheric Radial Canvas (Pinned across full viewport height) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 42% 62%, #FB923C 0%, #F97316 26%, #EA580C 52%, #C2410C 78%, #7C2D12 100%)',
        }}
      />

      {/* Organic Soft-Blurred Tonal Vector Swooshes (Zero sharp vector seams behind portrait) */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 900"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
        className="anim-swoosh-drift pointer-events-none absolute inset-0 w-full h-full opacity-45"
      >
        <defs>
          <filter id="hero-soft-swoosh" x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="48" />
          </filter>
        </defs>
        <g filter="url(#hero-soft-swoosh)">
          <path
            d="M-120 110C180 20 340 160 320 380C300 600 100 760 -80 880"
            stroke="#9A3412"
            strokeWidth="160"
            strokeLinecap="round"
            opacity="0.34"
          />
          <path
            d="M360 -80C410 120 560 220 680 180"
            stroke="#FB923C"
            strokeWidth="180"
            strokeLinecap="round"
            opacity="0.28"
          />
          <circle cx="520" cy="640" r="240" fill="#FDBA74" opacity="0.22" />
        </g>
      </svg>

      {/* Right Crisp White Architectural Rounded Sheet (Desktop Split Layout) */}
      <div
        aria-hidden="true"
        className="hidden lg:block pointer-events-none absolute top-3.5 right-3.5 bottom-3.5 left-[44%] bg-white rounded-[26px] shadow-[0_24px_60px_rgba(67,20,7,0.18)]"
      />

      {/* Scrollable Stage Wrapper on Mobile / Fixed Viewport on Desktop */}
      <div className="relative z-10 w-full h-full overflow-y-auto lg:overflow-hidden overflow-x-hidden flex flex-col">
        <div className="relative min-h-full w-full flex flex-col">
          {/* Continuous Left-to-Right Orange Background Text Marquee (Upper Band Behind Hero Content & White Box) */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-[11%] sm:top-[12%] lg:top-[12.5%] z-[8] overflow-hidden py-6 select-none"
          >
            <div className="anim-marquee-ltr flex items-center">
              {[0, 1].map((loopIdx) => (
                <div
                  key={loopIdx}
                  className="flex shrink-0 items-center gap-10 sm:gap-14 lg:gap-20 pr-10 sm:pr-14 lg:pr-20"
                >
                  {HERO_MARQUEE_ROLES.map((role, roleIdx) => (
                    <span
                      key={`${loopIdx}-${roleIdx}`}
                      className="hero-marquee-word font-display font-bold uppercase tracking-[0.04em] leading-none whitespace-nowrap text-[clamp(3.75rem,11.5vw,10.5rem)] cursor-default"
                    >
                      {role}
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </div>

          {/* Desktop Center-Seam Large Commanding Portrait — Pure Transparent Cutout */}
          <div className="hidden lg:flex pointer-events-none absolute bottom-0 left-[50.5%] -translate-x-1/2 h-[90%] max-h-[820px] w-[38vw] max-w-[580px] z-10 items-end justify-center bg-transparent">
            <div
              style={glideStyle}
              className={`w-full h-full flex items-end justify-center bg-transparent ${glideClass}`}
            >
              <img
                key={
                  motionStep > 0
                    ? `portrait-lg-${portraitSrc}-${motionStep}`
                    : isActive
                      ? `portrait-lg-${visitKey}`
                      : 'portrait-lg-idle'
                }
                src={portraitSrc}
                alt="Arjun Rajput — Data Science Student and Python Django Developer"
                loading="eager"
                decoding="async"
                fetchPriority="high"
                referrerPolicy="no-referrer"
                className={`${cutAnimClass} block max-h-full w-auto max-w-full object-contain object-bottom bg-transparent select-none`}
                style={{
                  animationDelay: motionStep > 0 ? '0ms' : '110ms',
                }}
              />
            </div>
          </div>

          {/* Main Split Content Container */}
          <div
            key={isActive ? `home-${visitKey}` : 'home-idle'}
            className="pointer-events-none relative z-20 flex-1 w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 pt-20 sm:pt-24 pb-20 lg:pb-14 flex flex-col lg:flex-row lg:items-stretch justify-between gap-0"
          >
        {/* Left Column on Orange Canvas */}
        <div className="w-full lg:w-[33%] flex flex-col justify-between pt-1 sm:pt-4 lg:pt-8">
          <div className="pointer-events-auto">
            <h1 className="sr-only">
              Arjun Rajput — Data Science Student &amp; Python Developer Portfolio
            </h1>

            <p
              className="anim-ltr mt-14 sm:mt-20 lg:mt-28 text-white text-xl sm:text-[24px] lg:text-[26px] font-semibold leading-[1.32] tracking-[-0.01em] max-w-[340px]"
              style={{ animationDelay: '260ms' }}
            >
              Hi, I&apos;m Arjun Rajput.
              <br />
              Data Science &amp; Python Dev.
            </p>

            {/* Primary White Glowing Pill CTA + Contact Secondary CTA */}
            <div
              className="anim-card-up mt-6 sm:mt-8 flex flex-wrap items-center gap-3.5"
              style={{ animationDelay: '440ms' }}
            >
              <button
                type="button"
                onClick={() => onNavigate('projects')}
                className="anim-cta-pulse group inline-flex items-center gap-2 bg-white text-[#1F2937] rounded-full px-7 py-4 text-xs sm:text-[13px] font-bold tracking-[0.07em] uppercase shadow-[0_0_38px_rgba(255,255,255,0.52)] hover:shadow-[0_0_52px_rgba(255,255,255,0.78)] hover:-translate-y-0.5 transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>View Work</span>
                <ArrowUpRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('contact')}
                className="inline-flex items-center gap-2 border border-white/70 bg-white/10 hover:bg-white/20 text-white rounded-full px-6 py-4 text-xs sm:text-[13px] font-semibold tracking-[0.07em] uppercase transition-all duration-200 hover:-translate-y-0.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Contact Me</span>
              </button>
            </div>
          </div>

          {/* Desktop Bottom-Left Overlapping Circle Cluster (individually staggered) */}
          <div className="pointer-events-auto hidden lg:block mt-8 lg:mt-0 pt-4">
            <div className="flex items-center flex-wrap gap-y-2">
              {visibleSocialLinks.map((link, idx) => {
                const marginClass = idx > 0 ? '-ml-2.5' : '';
                const delay = `${240 + idx * 45}ms`;
                const styleClass = getDesktopSocialStyle(link.platform);
                const hasUrl = isUsableSocialUrl(link.url);
                const isHttp = isExternalHttpUrl(link.url);

                return hasUrl ? (
                  <a
                    key={link.id}
                    href={link.url.trim()}
                    target={isHttp ? '_blank' : undefined}
                    rel={isHttp ? 'noopener noreferrer' : undefined}
                    aria-label={link.label}
                    title={link.label}
                    style={{ animationDelay: delay }}
                    className={`anim-scale-in ${marginClass} w-10 h-10 rounded-full border-2 ${styleClass} hover:scale-110 transition-transform flex items-center justify-center shadow-sm shrink-0`}
                  >
                    <SocialIcon platform={link.platform} className="w-4 h-4" />
                  </a>
                ) : (
                  <button
                    key={link.id}
                    type="button"
                    aria-label={link.label}
                    title={`${link.label} (no link set)`}
                    style={{ animationDelay: delay }}
                    className={`anim-scale-in ${marginClass} w-10 h-10 rounded-full border-2 ${styleClass} hover:scale-110 transition-transform flex items-center justify-center shadow-sm shrink-0 cursor-pointer`}
                  >
                    <SocialIcon platform={link.platform} className="w-4 h-4" />
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => onNavigate('skills')}
                aria-label="Python and Django Skills"
                style={{ animationDelay: '340ms' }}
                className={`anim-scale-in ${visibleSocialLinks.length > 0 ? '-ml-2.5' : ''} w-10 h-10 rounded-full border-2 border-[#EA580C] bg-[#FFF7ED] text-[#EA580C] hover:scale-110 transition-transform flex items-center justify-center shadow-sm shrink-0 cursor-pointer`}
              >
                <Code2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('skills')}
                aria-label="SQL and Data Science Skills"
                style={{ animationDelay: '390ms' }}
                className="anim-scale-in -ml-2.5 w-10 h-10 rounded-full border-2 border-[#EA580C] bg-[#FFF7ED] text-[#EA580C] hover:scale-110 transition-transform flex items-center justify-center shadow-sm shrink-0 cursor-pointer"
              >
                <Database className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('about')}
                style={{ animationDelay: '440ms' }}
                className="anim-scale-in -ml-2.5 px-3 h-10 rounded-full bg-[#FB923C]/90 border-2 border-[#FDBA74]/65 text-white text-[11px] font-bold tracking-wide flex items-center justify-center hover:bg-[#FDBA74] hover:text-[#1F2937] transition-colors shrink-0 cursor-pointer"
              >
                B.Voc
              </button>
            </div>

            <p
              className="anim-card-up mt-3 text-white/95 text-sm leading-[1.5] max-w-[280px]"
              style={{ animationDelay: '480ms' }}
            >
              Data Science Student &amp; Python Developer at Mangalayatan University (Frameboxx 2.0).
            </p>
          </div>
        </div>

        {/* Mobile/Tablet Large Portrait — Position 1 with Pure Transparent Background */}
        <div className="flex lg:hidden justify-center mt-5 mb-0 relative z-10 bg-transparent">
          <div style={glideStyle} className={`relative bg-transparent ${glideClass}`}>
            <img
              key={
                motionStep > 0
                  ? `portrait-sm-${portraitSrc}-${motionStep}`
                  : isActive
                    ? `portrait-sm-${visitKey}`
                    : 'portrait-sm-idle'
              }
              src={portraitSrc}
              alt="Arjun Rajput wearing black jacket, white T-shirt, and sunglasses"
              referrerPolicy="no-referrer"
              className={`${cutAnimClass} block w-[300px] sm:w-[370px] h-auto object-bottom bg-transparent select-none`}
              style={{
                animationDelay: motionStep > 0 ? '0ms' : '130ms',
              }}
            />
          </div>
        </div>

        {/* Right White Sheet Column */}
        <div className="w-full lg:w-[290px] xl:w-[345px] lg:ml-auto flex flex-col justify-between items-start bg-white lg:bg-transparent rounded-3xl lg:rounded-none p-6 sm:p-8 lg:p-0 lg:pt-20 lg:pr-4 shadow-xl lg:shadow-none relative z-20">
          {/* Availability Callout */}
          <div
            className="pointer-events-auto anim-rtl w-full flex flex-col sm:flex-row lg:flex-col sm:items-center lg:items-start justify-between gap-4 lg:mt-8"
            style={{ animationDelay: '360ms' }}
          >
            <button
              type="button"
              onClick={() => onNavigate('contact')}
              className="group text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F97316] rounded-lg"
            >
              <span className="inline-flex items-center gap-2.5 text-[#EA580C] text-xs sm:text-[13px] font-bold tracking-[0.16em] uppercase">
                <span>AVAILABLE FOR</span>
                <span
                  aria-hidden="true"
                  className="anim-diamond-pulse w-2 h-2 bg-[#F97316] rotate-45 inline-block"
                />
              </span>
              <h2 className="mt-2 text-[#1F2937] text-3xl sm:text-4xl xl:text-[46px] font-bold leading-[1.06] tracking-[-0.025em] group-hover:text-[#EA580C] transition-colors">
                Freelance
                <br className="hidden lg:inline" />{' '}
                Projects
              </h2>
            </button>

            {/* Mobile Social/Stack Circles */}
            <div className="flex lg:hidden items-center flex-wrap gap-y-2">
              {visibleSocialLinks.map((link, idx) => {
                const marginClass = idx > 0 ? '-ml-2' : '';
                const styleClass = getMobileSocialStyle(link.platform);
                const hasUrl = isUsableSocialUrl(link.url);
                const isHttp = isExternalHttpUrl(link.url);

                return hasUrl ? (
                  <a
                    key={link.id}
                    href={link.url.trim()}
                    target={isHttp ? '_blank' : undefined}
                    rel={isHttp ? 'noopener noreferrer' : undefined}
                    aria-label={link.label}
                    title={link.label}
                    className={`${marginClass} w-10 h-10 rounded-full border-2 ${styleClass} flex items-center justify-center shadow-xs shrink-0`}
                  >
                    <SocialIcon platform={link.platform} className="w-4 h-4" />
                  </a>
                ) : (
                  <button
                    key={link.id}
                    type="button"
                    aria-label={link.label}
                    title={`${link.label} (no link set)`}
                    className={`${marginClass} w-10 h-10 rounded-full border-2 ${styleClass} flex items-center justify-center shadow-xs shrink-0 cursor-pointer`}
                  >
                    <SocialIcon platform={link.platform} className="w-4 h-4" />
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => onNavigate('about')}
                className={`${visibleSocialLinks.length > 0 ? '-ml-2' : ''} px-3 h-10 rounded-full border-2 border-white bg-[#F97316] text-white text-xs font-bold flex items-center justify-center shadow-xs cursor-pointer`}
              >
                B.Voc
              </button>
            </div>
          </div>

          {/* Bottom-Right Frosted Blur Scrolling Project & Review Spotlight */}
          <div
            onMouseEnter={() => setIsSpotlightPaused(true)}
            onMouseLeave={() => setIsSpotlightPaused(false)}
            onWheel={handleSpotlightWheel}
            className="pointer-events-auto relative overflow-hidden anim-card-up mt-6 lg:mt-auto w-full bg-[#FFF7ED]/90 backdrop-blur-md border border-[#F97316]/25 rounded-2xl p-5 sm:p-6 hover:border-[#F97316]/55 hover:-translate-y-1 shadow-sm hover:shadow-lg hover:shadow-[#F97316]/15 transition-all duration-500"
            style={{ animationDelay: '560ms' }}
          >
            {/* Ambient Soft Blurred Glows */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-10 -right-10 w-28 h-28 rounded-full bg-[#F97316]/20 blur-2xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-10 -left-10 w-24 h-24 rounded-full bg-[#FB923C]/15 blur-2xl"
            />

            {/* Animated Progress Sweep Bar */}
            {spotlightItems.length > 1 && !isSpotlightPaused && isActive && (
              <div
                aria-hidden="true"
                className="absolute top-0 left-0 right-0 h-[2px] bg-[#F97316]/15 overflow-hidden"
              >
                <div
                  key={`sweep-${currentSpotlight.key}-${safeIndex}`}
                  className="anim-progress-sweep h-full w-full bg-gradient-to-r from-[#F97316] to-[#FB923C]"
                />
              </div>
            )}

            {/* Header Row: Kind Label + Controls */}
            <div className="relative z-10 flex items-center justify-between gap-2 mb-3">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#EA580C]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#F97316]" />
                <span>
                  {currentSpotlight.kind === 'project'
                    ? currentSpotlight.project.project_type === 'client'
                      ? 'Client Project'
                      : 'Project Showcase'
                    : currentSpotlight.kind === 'review'
                    ? 'Client Review'
                    : currentSpotlight.badge}
                </span>
              </span>

              {spotlightItems.length > 1 && (
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-[10px] text-[#64748B] tabular-nums mr-0.5">
                    {String(safeIndex + 1).padStart(2, '0')}/
                    {String(spotlightItems.length).padStart(2, '0')}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleSpotlightStep(-1)}
                    aria-label="Previous highlight"
                    className="w-6 h-6 rounded-full bg-white/85 border border-[#F97316]/25 hover:border-[#F97316] text-[#1F2937] flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSpotlightStep(1)}
                    aria-label="Next highlight"
                    className="w-6 h-6 rounded-full bg-white/85 border border-[#F97316]/25 hover:border-[#F97316] text-[#1F2937] flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>

            {/* Animated Blur-Reveal Slide Body */}
            <div key={`${currentSpotlight.key}-${safeIndex}`} className="relative z-10 anim-blur-scroll">
              {currentSpotlight.kind === 'project' ? (
                <>
                  <div className="flex items-start gap-3">
                    {currentSpotlight.project.image_url ? (
                      <img
                        src={currentSpotlight.project.image_url}
                        alt={currentSpotlight.project.title}
                        referrerPolicy="no-referrer"
                        className="w-14 h-12 rounded-xl object-cover border border-[#F97316]/25 bg-white shrink-0 shadow-xs"
                      />
                    ) : (
                      <div className="w-14 h-12 rounded-xl bg-white border border-[#F97316]/20 text-[#EA580C] flex items-center justify-center shrink-0">
                        <FolderGit2 className="w-5 h-5" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <h3 className="text-sm sm:text-base font-bold text-[#1F2937] leading-snug truncate">
                        {currentSpotlight.project.title}
                      </h3>
                      <p className="mt-1 text-xs text-[#64748B] leading-relaxed line-clamp-2">
                        {currentSpotlight.project.description}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-[#F97316]/15 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 min-w-0">
                      {currentSpotlight.project.client_photo_url && (
                        <img
                          src={currentSpotlight.project.client_photo_url}
                          alt={currentSpotlight.project.client_name || 'Client'}
                          referrerPolicy="no-referrer"
                          className="w-7 h-7 rounded-full object-cover border border-[#F97316]/30 shrink-0"
                        />
                      )}
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold tracking-[0.06em] text-[#1F2937] uppercase truncate">
                          {currentSpotlight.project.client_name ||
                            currentSpotlight.project.technologies.slice(0, 2).join(' · ') ||
                            'Featured Build'}
                        </p>
                        <p className="text-[11px] text-[#64748B] truncate">
                          {currentSpotlight.project.technologies.slice(0, 3).join(' · ')}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenProject(currentSpotlight.slug)}
                      className="text-xs font-semibold text-[#EA580C] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Project →
                    </button>
                  </div>
                </>
              ) : currentSpotlight.kind === 'review' ? (
                <>
                  <p className="text-[#1F2937] text-sm sm:text-[15px] leading-[1.55] font-medium line-clamp-3">
                    <span aria-hidden="true" className="text-[#F97316] font-serif text-lg mr-1">
                      &ldquo;
                    </span>
                    {currentSpotlight.review.quote}
                  </p>
                  <div className="mt-4 pt-3 border-t border-[#F97316]/15 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {currentSpotlight.review.avatar_url && (
                        <img
                          src={currentSpotlight.review.avatar_url}
                          alt={currentSpotlight.review.author_name}
                          referrerPolicy="no-referrer"
                          className="w-8 h-8 rounded-full object-cover border border-[#F97316]/30 shrink-0"
                        />
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-bold tracking-[0.06em] text-[#1F2937] uppercase truncate">
                          {currentSpotlight.review.author_name}
                        </p>
                        {(currentSpotlight.review.role_or_company ||
                          currentSpotlight.review.project_name) && (
                          <p className="text-[11px] text-[#64748B] truncate">
                            {[
                              currentSpotlight.review.role_or_company,
                              currentSpotlight.review.project_name,
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </p>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate('reviews')}
                      className="text-xs font-semibold text-[#EA580C] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Reviews →
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <p className="text-[#1F2937] text-sm sm:text-[15px] leading-[1.6] font-medium">
                    {currentSpotlight.quote}
                  </p>
                  <div className="mt-4 pt-3 border-t border-[#F97316]/15 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold tracking-[0.08em] text-[#1F2937] uppercase">
                        {currentSpotlight.author}
                      </p>
                      <p className="text-[11px] text-[#64748B] mt-0.5">
                        {currentSpotlight.subtitle}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate(currentSpotlight.target)}
                      className="text-xs font-semibold text-[#EA580C] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {currentSpotlight.ctaLabel}
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* Dot Indicators */}
            {spotlightItems.length > 1 && (
              <div className="relative z-10 mt-3 flex items-center gap-1.5">
                {spotlightItems.map((entry, idx) => (
                  <button
                    key={entry.key}
                    type="button"
                    aria-label={`Show spotlight item ${idx + 1}`}
                    onClick={() => setSpotlightIndex(idx)}
                    className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                      idx === safeIndex
                        ? 'w-5 bg-[#F97316]'
                        : 'w-1.5 bg-[#F97316]/30 hover:bg-[#F97316]/60'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
          </div>
        </div>
      </div>
    </section>
  );
}
