import { ArrowRight, CheckCircle2, GraduationCap } from 'lucide-react';
import type { CSSProperties } from 'react';
import { getPortraitUrl, INITIAL_ABOUT } from '../../config/siteConfig';
import type {
  AboutSettings,
  CutAnimationStyle,
  EducationItem,
  SectionId,
} from '../../types/portfolio';

interface AboutSlideProps {
  isActive: boolean;
  visitKey: number;
  about?: AboutSettings;
  education: EducationItem[];
  portraitUrl?: string;
  cutStyle?: CutAnimationStyle;
  motionStep?: number;
  speedMs?: number;
  isMotionPlaying?: boolean;
  onNavigate: (sectionId: SectionId) => void;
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

export function AboutSlide({
  isActive,
  visitKey,
  about = INITIAL_ABOUT,
  education,
  portraitUrl,
  cutStyle = 'side-by-side',
  motionStep = 0,
  speedMs = 3800,
  isMotionPlaying = true,
  onNavigate,
}: AboutSlideProps) {
  const focusAreas = about.focus_areas?.length ? about.focus_areas : INITIAL_ABOUT.focus_areas;
  const highlights = about.highlights ?? [];
  const portraitSrc = portraitUrl?.trim() || about.portrait_url?.trim() || getPortraitUrl();
  const sectionBgImage = about.bg_image_url?.trim() || '';
  const cutAnimClass = motionStep > 0 ? getCutAnimClass(cutStyle, motionStep) : '';
  const glideStyle = { '--glide-duration': `${speedMs}ms` } as CSSProperties;
  const glideClass = isMotionPlaying ? 'anim-side-glide' : '';

  return (
    <section
      aria-label="About Arjun Rajput"
      className="relative w-screen h-full shrink-0 overflow-y-auto overflow-x-hidden bg-[#FFF7ED] pt-24 pb-20"
    >
      {/* Subtle decorative orange orb */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-16 right-8 w-80 h-80 rounded-full bg-[#F97316]/10 blur-3xl"
      />

      <div
        key={isActive ? `about-${visitKey}` : 'about-idle'}
        className="relative z-10 max-w-[1320px] mx-auto px-5 sm:px-8 lg:px-12 min-h-full flex flex-col justify-center"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Bio & Genuine Education Records */}
          <div className="lg:col-span-7 space-y-6">
            <div className="space-y-6">
              <div className="anim-card-up" style={{ animationDelay: '30ms' }}>
                <span className="text-xs font-semibold tracking-[0.14em] uppercase text-[#EA580C]">
                  {about.eyebrow || 'About Me'}
                </span>
                <h2 className="mt-2 text-3xl sm:text-4xl lg:text-5xl font-bold tracking-[-0.025em] text-[#1F2937] leading-[1.12] text-balance">
                  {about.headline || INITIAL_ABOUT.headline}
                </h2>
              </div>

              <p
                className="anim-card-up text-base text-[#475569] leading-[1.7] max-w-[64ch] whitespace-pre-line"
                style={{ animationDelay: '90ms' }}
              >
                {about.bio || INITIAL_ABOUT.bio}
              </p>

              {highlights.length > 0 && (
                <ul
                  className="anim-card-up grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-w-[64ch]"
                  style={{ animationDelay: '120ms' }}
                >
                  {highlights.map((item, idx) => (
                    <li
                      key={`${item}-${idx}`}
                      className="flex items-start gap-2 text-sm text-[#1F2937] font-medium"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[#F97316] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              )}

              {/* Unboxed Focus Areas */}
              {focusAreas.length > 0 && (
                <div
                  className="anim-card-up flex flex-wrap items-center gap-2.5 text-sm text-[#64748B]"
                  style={{ animationDelay: '140ms' }}
                >
                  <span className="font-semibold text-[#1F2937]">Core Focus:</span>
                  {focusAreas.map((area, idx) => (
                    <span
                      key={`${area}-${idx}`}
                      className="inline-flex items-center gap-2.5 text-[#1F2937] font-medium"
                    >
                      {idx > 0 && <span aria-hidden="true" className="text-[#F97316]">·</span>}
                      <span>{area}</span>
                    </span>
                  ))}
                </div>
              )}

              {/* Education & Detail Cards from Admin/Django (supports blurred image behind text on right side) */}
              <div className="anim-card-up space-y-4" style={{ animationDelay: '190ms' }}>
                {education.map((edu) => {
                  const cardBgImage = edu.image_url?.trim() || sectionBgImage;
                  return (
                    <article
                      key={edu.id}
                      className="relative overflow-hidden bg-white rounded-2xl p-6 border border-[#F97316]/20 shadow-sm"
                    >
                      {cardBgImage && (
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-y-0 right-0 w-1/2 sm:w-2/5 overflow-hidden"
                        >
                          <img
                            src={cardBgImage}
                            alt=""
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover blur-[6px] opacity-35 scale-110 select-none"
                          />
                          <div className="absolute inset-0 bg-gradient-to-r from-white via-white/75 to-white/25" />
                        </div>
                      )}

                      <div className="relative z-10">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="inline-flex items-center gap-2 text-[#EA580C]">
                            <GraduationCap className="w-5 h-5" />
                            <span className="text-xs font-semibold uppercase tracking-[0.08em]">
                              {edu.period || 'Education'}
                            </span>
                          </div>
                          {edu.program_partner && (
                            <span className="text-xs font-medium text-[#64748B]">
                              {edu.program_partner}
                            </span>
                          )}
                        </div>

                        <h3 className="mt-2.5 text-lg sm:text-xl font-bold text-[#1F2937]">
                          {edu.degree}
                          {edu.institution ? ` — ${edu.institution}` : ''}
                        </h3>
                        {edu.description && (
                          <p className="mt-2 text-sm text-[#475569] leading-relaxed whitespace-pre-line">
                            {edu.description}
                          </p>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>

              <div
                className="anim-card-up flex flex-wrap items-center gap-3.5 pt-1"
                style={{ animationDelay: '240ms' }}
              >
                <button
                  type="button"
                  onClick={() => onNavigate('skills')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold shadow-sm shadow-[#F97316]/25 transition-all whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Explore Skills</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('projects')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white border border-[#E2E8F0] hover:border-[#F97316] text-[#1F2937] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>View Projects</span>
                </button>
              </div>
            </div>
          </div>

          {/* Right Framed Portrait (Position 2) with Clean Rounded Box */}
          <div
            className="lg:col-span-5 anim-card-up flex justify-center"
            style={{ animationDelay: '150ms' }}
          >
            <div className="relative w-full max-w-[370px] aspect-[4/5] rounded-3xl overflow-hidden bg-white border border-[#F97316]/20 p-6 pb-0 flex items-end justify-center shadow-lg shadow-[#F97316]/10">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 inset-x-0 h-1/2 bg-gradient-to-t from-[#FFF7ED]/75 to-transparent"
              />
              <div
                style={glideStyle}
                className={`relative z-10 w-full h-[94%] flex items-end justify-center bg-transparent ${glideClass}`}
              >
                <img
                  key={motionStep > 0 ? `about-img-${portraitSrc}-${motionStep}` : portraitSrc}
                  src={portraitSrc}
                  alt="Arjun Rajput — Data Science Student at Mangalayatan University"
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className={`${cutAnimClass} w-full h-full object-contain object-bottom bg-transparent select-none`}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
