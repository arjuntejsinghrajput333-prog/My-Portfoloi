import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  FolderGit2,
  Github,
  Home,
  Instagram,
  User,
  Youtube,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type { ProjectImageFit, ProjectItem } from '../types/portfolio';
import { resolveProjectSlug } from '../utils/seo';
import { BrandLogo } from './BrandLogo';

function resolveDetailFitClass(fit?: ProjectImageFit): string {
  if (fit === 'contain') return 'object-contain p-2';
  if (fit === 'top') return 'object-cover object-top';
  return 'object-cover';
}

interface ProjectDetailViewProps {
  project: ProjectItem | null;
  relatedProjects: ProjectItem[];
  notFoundType?: 'project' | 'page';
  onBackToProjects: () => void;
  onGoHome: () => void;
  onOpenProject: (slug: string) => void;
}

export function ProjectDetailView({
  project,
  relatedProjects,
  notFoundType = 'project',
  onBackToProjects,
  onGoHome,
  onOpenProject,
}: ProjectDetailViewProps) {
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  useEffect(() => {
    setActiveImageIndex(0);
  }, [project?.id]);

  if (!project) {
    const isPageNotFound = notFoundType === 'page';
    return (
      <div className="h-screen overflow-y-auto overflow-x-hidden bg-[#FFF7ED] text-[#1F2937] flex flex-col">
        <header className="bg-white border-b border-[#E2E8F0]">
          <div className="max-w-[1180px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onGoHome();
              }}
              className="focus:outline-none"
            >
              <BrandLogo label="Portfolio" />
            </a>
            <a
              href="/#projects"
              onClick={(e) => {
                e.preventDefault();
                onBackToProjects();
              }}
              className="inline-flex items-center gap-2 text-xs font-semibold text-[#EA580C] hover:text-[#1F2937] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>All Projects</span>
            </a>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center px-5 py-16">
          <div className="max-w-lg w-full bg-white rounded-3xl border border-[#F97316]/20 p-8 sm:p-12 text-center shadow-sm">
            <span className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#EA580C]">
              404 · Not Found
            </span>
            <h1 className="mt-3 text-3xl font-bold text-[#1F2937]">
              {isPageNotFound ? 'Page Not Found' : 'Project Page Not Found'}
            </h1>
            <p className="mt-3 text-sm text-[#64748B] leading-relaxed">
              {isPageNotFound
                ? 'The page or file you requested could not be found. Return to the portfolio homepage or browse published projects.'
                : 'This project may have been removed or renamed in Django Admin. Browse the portfolio homepage or view currently published projects below.'}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  onGoHome();
                }}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold transition-colors"
              >
                <Home className="w-4 h-4" />
                <span>Go to Homepage</span>
              </a>
              <a
                href="/#projects"
                onClick={(e) => {
                  e.preventDefault();
                  onBackToProjects();
                }}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#FFF7ED] border border-[#F97316]/25 text-[#1F2937] text-xs font-semibold hover:border-[#F97316] transition-colors"
              >
                <span>View Projects</span>
              </a>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const features = project.features ?? [];
  const allImages = [project.image_url, ...(project.gallery_images ?? [])].filter(
    (src, i, arr): src is string => Boolean(src) && arr.indexOf(src) === i
  );
  const currentImage = allImages[Math.min(activeImageIndex, Math.max(0, allImages.length - 1))] || '';
  const detailFitClass = resolveDetailFitClass(project.image_fit);

  return (
    <div className="h-screen overflow-y-auto overflow-x-hidden bg-white text-[#1F2937]">
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-[#E2E8F0]">
        <div className="max-w-[1180px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onGoHome();
            }}
            className="focus:outline-none"
          >
            <BrandLogo />
          </a>

          <nav aria-label="Breadcrumb" className="flex items-center gap-3 text-xs font-semibold">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onGoHome();
              }}
              className="text-[#64748B] hover:text-[#1F2937] transition-colors"
            >
              Home
            </a>
            <span aria-hidden="true" className="text-[#CBD5E1]">/</span>
            <a
              href="/#projects"
              onClick={(e) => {
                e.preventDefault();
                onBackToProjects();
              }}
              className="inline-flex items-center gap-1.5 text-[#EA580C] hover:text-[#1F2937] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Projects</span>
            </a>
          </nav>
        </div>
      </header>

      <main className="max-w-[1180px] mx-auto px-5 sm:px-8 py-10 sm:py-14">
        <article>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            <div className="lg:col-span-7">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#EA580C]">
                    {project.project_type === 'client' ||
                    project.client_name ||
                    project.client_photo_url
                      ? project.client_name
                        ? `Client Project · ${project.client_name}`
                        : 'Client Project'
                      : 'Project Showcase'}
                  </span>

                  <h1 className="mt-2 text-3xl sm:text-4xl lg:text-5xl font-bold tracking-[-0.025em] text-[#1F2937] leading-[1.12]">
                    {project.title}
                  </h1>
                </div>

                {(project.project_type === 'client' ||
                  project.client_name ||
                  project.client_photo_url) && (
                  <div className="shrink-0">
                    {project.client_photo_url ? (
                      <img
                        src={project.client_photo_url}
                        alt={project.client_name || 'Client'}
                        referrerPolicy="no-referrer"
                        className="w-24 h-28 rounded-tr-3xl rounded-tl-none rounded-bl-none rounded-br-none object-cover border border-[#F97316]/25 shadow-sm bg-[#FFF7ED]"
                      />
                    ) : (
                      <div className="w-24 h-28 rounded-tr-3xl rounded-tl-none rounded-bl-none rounded-br-none bg-[#FFF7ED] border border-[#F97316]/25 text-[#EA580C] flex items-center justify-center">
                        <User className="w-7 h-7" />
                      </div>
                    )}
                  </div>
                )}
              </div>

              <p className="mt-5 text-base sm:text-lg text-[#64748B] leading-[1.7]">
                {project.description}
              </p>

              {(project.github_url ||
                project.live_url ||
                project.instagram_url ||
                project.youtube_url) && (
                <div className="mt-7 flex flex-wrap items-center gap-3">
                  {/^https?:\/\//i.test(project.live_url || '') && (
                    <a
                      href={project.live_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold shadow-sm shadow-[#F97316]/25 transition-colors"
                    >
                      <ExternalLink className="w-4 h-4" />
                      <span>Live Link</span>
                    </a>
                  )}
                  {/^https?:\/\//i.test(project.github_url || '') && (
                    <a
                      href={project.github_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#FFF7ED] border border-[#F97316]/30 hover:border-[#F97316] text-[#1F2937] text-xs font-semibold transition-colors"
                    >
                      <Github className="w-4 h-4 text-[#F97316]" />
                      <span>GitHub</span>
                    </a>
                  )}
                  {/^https?:\/\//i.test(project.instagram_url || '') && (
                    <a
                      href={project.instagram_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-white border border-[#E2E8F0] hover:border-[#F97316] text-[#1F2937] text-xs font-semibold transition-colors"
                    >
                      <Instagram className="w-4 h-4 text-[#EA580C]" />
                      <span>Instagram</span>
                    </a>
                  )}
                  {/^https?:\/\//i.test(project.youtube_url || '') && (
                    <a
                      href={project.youtube_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-white border border-[#E2E8F0] hover:border-[#F97316] text-[#1F2937] text-xs font-semibold transition-colors"
                    >
                      <Youtube className="w-4 h-4 text-[#DC2626]" />
                      <span>YouTube</span>
                    </a>
                  )}
                </div>
              )}

              {features.length > 0 && (
                <section className="mt-10 pt-8 border-t border-[#E2E8F0]">
                  <h2 className="text-xl font-bold text-[#1F2937]">Key Features</h2>
                  <ul className="mt-4 space-y-3">
                    {features.map((feature, idx) => (
                      <li key={idx} className="flex items-start gap-3 text-sm text-[#1F2937]">
                        <CheckCircle2 className="w-4 h-4 text-[#F97316] shrink-0 mt-0.5" />
                        <span className="leading-relaxed">{feature}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {project.technologies.length > 0 && (
                <section className="mt-8 pt-8 border-t border-[#E2E8F0]">
                  <h2 className="text-xl font-bold text-[#1F2937]">Technologies Used</h2>
                  <div className="mt-4 flex flex-wrap gap-2.5">
                    {project.technologies.map((tech) => (
                      <span
                        key={tech}
                        className="px-4 py-2 rounded-xl bg-[#FFF7ED] border border-[#F97316]/20 text-xs font-semibold text-[#1F2937]"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </section>
              )}
            </div>

            <div className="lg:col-span-5 space-y-3">
              <div className="rounded-3xl border border-[#E2E8F0] bg-[#FFF7ED] overflow-hidden shadow-sm">
                {currentImage ? (
                  <img
                    src={currentImage}
                    alt={`${project.title} — project showcase`}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className={`w-full max-h-[380px] ${detailFitClass}`}
                  />
                ) : (
                  <div className="aspect-[4/3] flex flex-col items-center justify-center p-10 text-center text-[#EA580C]">
                    <FolderGit2 className="w-10 h-10 mb-3 opacity-80" />
                    <span className="text-sm font-semibold text-[#1F2937]">
                      {project.title}
                    </span>
                  </div>
                )}
              </div>

              {allImages.length > 1 && (
                <div className="flex flex-wrap items-center gap-2.5">
                  {allImages.map((imgSrc, imgIdx) => (
                    <button
                      key={`${imgSrc}-${imgIdx}`}
                      type="button"
                      onClick={() => setActiveImageIndex(imgIdx)}
                      aria-label={`Select project image ${imgIdx + 1}`}
                      className={`w-20 h-14 rounded-xl overflow-hidden border-2 transition-all cursor-pointer bg-[#FFF7ED] ${
                        imgIdx === activeImageIndex
                          ? 'border-[#F97316] shadow-xs'
                          : 'border-[#E2E8F0] opacity-75 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={imgSrc}
                        alt={`${project.title} option ${imgIdx + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {relatedProjects.length > 0 && (
            <section className="mt-16 pt-10 border-t border-[#E2E8F0]">
              <h2 className="text-2xl font-bold text-[#1F2937]">Related Projects</h2>
              <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6">
                {relatedProjects.map((rel) => {
                  const relSlug = resolveProjectSlug(rel);
                  return (
                    <a
                      key={rel.id}
                      href={`/projects/${relSlug}/`}
                      onClick={(e) => {
                        e.preventDefault();
                        onOpenProject(relSlug);
                      }}
                      className="group rounded-2xl border border-[#E2E8F0] hover:border-[#F97316] bg-white p-5 transition-all hover:-translate-y-1 shadow-xs"
                    >
                      <h3 className="text-base font-bold text-[#1F2937] group-hover:text-[#EA580C] transition-colors">
                        {rel.title}
                      </h3>
                      <p className="mt-2 text-xs text-[#64748B] line-clamp-2 leading-relaxed">
                        {rel.description}
                      </p>
                    </a>
                  );
                })}
              </div>
            </section>
          )}
        </article>
      </main>
    </div>
  );
}
