import {
  ArrowRight,
  ArrowUpRight,
  ExternalLink,
  FolderGit2,
  Github,
  Instagram,
  Youtube,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { ProjectImageFit, ProjectItem, SectionId } from '../../types/portfolio';
import { resolveProjectSlug } from '../../utils/seo';

interface ProjectsSlideProps {
  isActive: boolean;
  visitKey: number;
  projects: ProjectItem[];
  onNavigate: (sectionId: SectionId) => void;
  onOpenProject: (slug: string) => void;
}

function resolveFitClass(fit?: ProjectImageFit): string {
  if (fit === 'contain') return 'object-contain p-1.5';
  if (fit === 'top') return 'object-cover object-top';
  return 'object-cover';
}

export function ProjectsSlide({
  isActive,
  visitKey,
  projects,
  onNavigate,
  onOpenProject,
}: ProjectsSlideProps) {
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [brokenClientPhotos, setBrokenClientPhotos] = useState<Record<number, boolean>>({});
  const [activeImageByProject, setActiveImageByProject] = useState<Record<number, number>>({});

  // Deduplicate by id so each project renders strictly once
  const uniqueProjects = useMemo(() => {
    const seen = new Set<number>();
    return projects.filter((project) => {
      if (seen.has(project.id)) return false;
      seen.add(project.id);
      return true;
    });
  }, [projects]);

  return (
    <section
      aria-label="Projects Showcase"
      className="relative w-screen h-full shrink-0 overflow-y-auto overflow-x-hidden bg-white pt-24 pb-24"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-20 left-10 w-80 h-80 rounded-full bg-[#FFF7ED] blur-3xl"
      />

      <div
        key={isActive ? `projects-${visitKey}` : 'projects-idle'}
        className="relative z-10 max-w-[1320px] mx-auto px-5 sm:px-8 lg:px-12"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E2E8F0]">
          <div>
            <span className="text-xs font-semibold tracking-[0.14em] uppercase text-[#EA580C]">
              Portfolio Work
            </span>
            <h2 className="mt-2 text-3xl sm:text-4xl lg:text-5xl font-bold tracking-[-0.025em] text-[#1F2937]">
              Projects Built
            </h2>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('reviews')}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold shadow-sm shadow-[#F97316]/25 transition-all whitespace-nowrap shrink-0 self-start md:self-auto cursor-pointer"
          >
            <span>Customer Reviews</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {uniqueProjects.length === 0 ? (
          <div className="mt-10 rounded-3xl border border-[#E2E8F0] bg-[#FFF7ED] p-10 sm:p-14 text-center">
            <div className="w-12 h-12 rounded-2xl bg-white border border-[#F97316]/20 text-[#F97316] flex items-center justify-center mx-auto shadow-xs">
              <FolderGit2 className="w-6 h-6" />
            </div>
            <h3 className="mt-4 text-xl font-bold text-[#1F2937]">
              No Projects Published Yet
            </h3>
            <p className="mt-2 text-sm text-[#64748B] max-w-md mx-auto">
              Projects added in Admin Dashboard will appear here automatically with their image,
              client photo, description, technologies, SEO page, and live links.
            </p>
          </div>
        ) : (
          <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {uniqueProjects.map((project, idx) => {
              const allImages = [
                project.image_url,
                ...(project.gallery_images ?? []),
              ].filter((src, i, arr): src is string => Boolean(src) && arr.indexOf(src) === i);
              const activeImgIdx = Math.min(
                activeImageByProject[project.id] ?? 0,
                Math.max(0, allImages.length - 1)
              );
              const activeImageUrl = allImages[activeImgIdx] || '';
              const imgKey = `${project.id}-${activeImgIdx}`;
              const showPlaceholder = !activeImageUrl || brokenImages[imgKey];
              const showClientPhoto =
                Boolean(project.client_photo_url) && !brokenClientPhotos[project.id];
              const isClientProject =
                project.project_type === 'client' ||
                Boolean(project.client_name) ||
                Boolean(project.client_photo_url);
              const slug = resolveProjectSlug(project);
              const projectHref = `/projects/${slug}/`;
              const fitClass = resolveFitClass(project.image_fit);

              return (
                <article
                  key={project.id}
                  className="anim-card-up group bg-white rounded-2xl border border-[#E2E8F0] hover:border-[#F97316] overflow-hidden flex flex-col justify-between shadow-xs hover:shadow-lg hover:shadow-[#F97316]/10 transition-all duration-200 hover:-translate-y-1"
                  style={{ animationDelay: `${idx * 70}ms` }}
                >
                  <div>
                    <div className="relative h-44 w-full overflow-hidden bg-[#FFF7ED]">
                      <a
                        href={projectHref}
                        onClick={(e) => {
                          e.preventDefault();
                          onOpenProject(slug);
                        }}
                        className="block w-full h-full"
                      >
                        {!showPlaceholder ? (
                          <img
                            src={activeImageUrl}
                            alt={`${project.title} — project showcase`}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setBrokenImages((prev) => ({ ...prev, [imgKey]: true }))
                            }
                            className={`w-full h-full ${fitClass} transition-transform duration-500 group-hover:scale-105`}
                          />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center bg-[#FFF7ED] text-[#EA580C] p-4 text-center">
                            <FolderGit2 className="w-6 h-6 mb-1.5 opacity-80" />
                            <span className="text-xs font-semibold text-[#1F2937] line-clamp-1">
                              {project.title}
                            </span>
                          </div>
                        )}
                      </a>

                      {/* Multiple Project Image Switcher */}
                      {allImages.length > 1 && (
                        <div className="absolute bottom-2 left-2.5 z-10 flex items-center gap-1 px-2 py-1 rounded-full bg-white/90 backdrop-blur-xs border border-[#E2E8F0] shadow-xs">
                          {allImages.map((imgSrc, imgIdx) => (
                            <button
                              key={`${project.id}-dot-${imgSrc}-${imgIdx}`}
                              type="button"
                              onClick={() =>
                                setActiveImageByProject((prev) => ({
                                  ...prev,
                                  [project.id]: imgIdx,
                                }))
                              }
                              aria-label={`View image ${imgIdx + 1} for ${project.title}`}
                              className={`h-1.5 rounded-full transition-all cursor-pointer ${
                                imgIdx === activeImgIdx
                                  ? 'w-4 bg-[#F97316]'
                                  : 'w-1.5 bg-[#CBD5E1] hover:bg-[#94A3B8]'
                              }`}
                            />
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          {isClientProject && (
                            <span className="inline-block mb-1 text-[11px] font-semibold text-[#EA580C]">
                              {project.client_name
                                ? `Client · ${project.client_name}`
                                : 'Client Project'}
                            </span>
                          )}

                          <h3 className="text-base font-bold text-[#1F2937] group-hover:text-[#EA580C] transition-colors leading-snug">
                            <a
                              href={projectHref}
                              onClick={(e) => {
                                e.preventDefault();
                                onOpenProject(slug);
                              }}
                              className="hover:underline"
                            >
                              {project.title}
                            </a>
                          </h3>

                          <p className="mt-1.5 text-xs text-[#64748B] leading-relaxed line-clamp-2">
                            {project.description}
                          </p>
                        </div>

                        {showClientPhoto && (
                          <div
                            title={project.client_name || 'Client Photo'}
                            className="w-14 h-14 rounded-full overflow-hidden border-2 border-[#F97316]/30 shadow-xs bg-[#FFF7ED] shrink-0"
                          >
                            <img
                              src={project.client_photo_url}
                              alt={project.client_name || 'Client'}
                              loading="lazy"
                              decoding="async"
                              referrerPolicy="no-referrer"
                              onError={() =>
                                setBrokenClientPhotos((prev) => ({ ...prev, [project.id]: true }))
                              }
                              className="w-full h-full object-cover"
                            />
                          </div>
                        )}
                      </div>

                      {project.technologies.length > 0 && (
                        <div className="mt-3 flex flex-wrap items-center gap-1 text-[11px] text-[#64748B]">
                          {project.technologies.slice(0, 4).map((tech, tIdx) => (
                            <span
                              key={`${project.id}-${tech}`}
                              className="inline-flex items-center gap-1"
                            >
                              {tIdx > 0 && (
                                <span aria-hidden="true" className="text-[#F97316]">
                                  ·
                                </span>
                              )}
                              <span className="font-semibold text-[#1F2937]">{tech}</span>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Compact Footer Links: Project Page + Live Link + GitHub + Instagram + YouTube */}
                  <div className="px-4 pb-4 pt-2.5 border-t border-[#F1F5F9] flex flex-wrap items-center gap-1.5">
                    <a
                      href={projectHref}
                      onClick={(e) => {
                        e.preventDefault();
                        onOpenProject(slug);
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#FFF7ED] border border-[#F97316]/30 hover:border-[#F97316] text-[#EA580C] text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0"
                    >
                      <span>Project</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </a>
                    {/^https?:\/\//i.test(project.live_url || '') && (
                      <a
                        href={project.live_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#F97316] hover:bg-[#EA580C] text-white text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0"
                      >
                        <ExternalLink className="w-3 h-3" />
                        <span>Live</span>
                      </a>
                    )}
                    {/^https?:\/\//i.test(project.github_url || '') && (
                      <a
                        href={project.github_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${project.title} GitHub repository`}
                        title="GitHub"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-white border border-[#E2E8F0] hover:border-[#F97316] text-[#1F2937] text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0"
                      >
                        <Github className="w-3 h-3 text-[#F97316]" />
                        <span>GitHub</span>
                      </a>
                    )}
                    {/^https?:\/\//i.test(project.instagram_url || '') && (
                      <a
                        href={project.instagram_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${project.title} Instagram`}
                        title="Instagram"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-white border border-[#E2E8F0] hover:border-[#F97316] text-[#1F2937] text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0"
                      >
                        <Instagram className="w-3 h-3 text-[#EA580C]" />
                        <span>IG</span>
                      </a>
                    )}
                    {/^https?:\/\//i.test(project.youtube_url || '') && (
                      <a
                        href={project.youtube_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${project.title} YouTube`}
                        title="YouTube"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-white border border-[#E2E8F0] hover:border-[#F97316] text-[#1F2937] text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0"
                      >
                        <Youtube className="w-3 h-3 text-[#DC2626]" />
                        <span>YT</span>
                      </a>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
