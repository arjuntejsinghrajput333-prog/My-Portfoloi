import { ARJUN_PROFILE, getPortraitUrl } from '../config/siteConfig';
import type { ProjectItem, SkillItem, SocialLinkItem } from '../types/portfolio';

export function slugifyProjectTitle(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function resolveProjectSlug(project: ProjectItem): string {
  if (project.slug && project.slug.trim()) return project.slug.trim();
  const base = slugifyProjectTitle(project.title);
  return base || `project-${project.id}`;
}

export function truncateSeoDescription(text: string, maxLen = 155): string {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (normalized.length <= maxLen) return normalized;
  const slice = normalized.slice(0, maxLen - 1);
  const lastSpace = slice.lastIndexOf(' ');
  return `${(lastSpace > 80 ? slice.slice(0, lastSpace) : slice).trim()}…`;
}

function upsertMetaTag(attr: 'name' | 'property', key: string, content: string) {
  let tag = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attr, key);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}

function upsertCanonicalLink(href: string) {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

function upsertJsonLd(schemas: Record<string, unknown>[]) {
  let script = document.head.querySelector<HTMLScriptElement>('script#arjun-jsonld');
  if (!script) {
    script = document.createElement('script');
    script.id = 'arjun-jsonld';
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(
    schemas.length === 1 ? schemas[0] : { '@context': 'https://schema.org', '@graph': schemas }
  );
}

function resolveCanonicalOrigin(): string {
  if (typeof window === 'undefined') return '';
  const { protocol, hostname, port } = window.location;
  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    return `${protocol}//${hostname}${port ? `:${port}` : ''}`;
  }
  return `https://${hostname}${port && port !== '443' ? `:${port}` : ''}`;
}

export function applyHomepageSeo(
  skills: SkillItem[],
  socialLinks?: SocialLinkItem[]
) {
  if (typeof document === 'undefined') return;
  const origin = resolveCanonicalOrigin();
  const canonicalUrl = `${origin}/`;
  const title = 'Arjun Rajput | Data Science Student & Python Django Developer';
  const description =
    'Portfolio of Arjun Rajput, Data Science student and Python/Django developer. Explore real web applications, SQL databases, and freelance services.';
  const portrait = getPortraitUrl();
  const imageUrl = portrait.startsWith('http') ? portrait : `${origin}${portrait}`;

  document.title = title;
  upsertCanonicalLink(canonicalUrl);
  upsertMetaTag('name', 'description', description);
  upsertMetaTag('name', 'robots', 'index, follow');
  upsertMetaTag('property', 'og:type', 'website');
  upsertMetaTag('property', 'og:site_name', 'Arjun Rajput Portfolio');
  upsertMetaTag('property', 'og:title', title);
  upsertMetaTag('property', 'og:description', description);
  upsertMetaTag('property', 'og:url', canonicalUrl);
  upsertMetaTag('property', 'og:image', imageUrl);
  upsertMetaTag('name', 'twitter:card', 'summary_large_image');
  upsertMetaTag('name', 'twitter:title', title);
  upsertMetaTag('name', 'twitter:description', description);
  upsertMetaTag('name', 'twitter:image', imageUrl);

  const knowsAbout =
    skills.length > 0
      ? skills.map((s) => s.name)
      : ['Python', 'Django', 'Data Science', 'SQL', 'Excel', 'HTML', 'CSS'];

  const sameAsUrls = socialLinks
    ? socialLinks
        .filter((item) => item.is_visible && /^https?:\/\//i.test(item.url.trim()))
        .map((item) => item.url.trim())
    : [
        ARJUN_PROFILE.githubUrl,
        ARJUN_PROFILE.linkedinUrl,
        ARJUN_PROFILE.instagramUrl,
      ].filter(Boolean);

  upsertJsonLd([
    {
      '@type': 'Person',
      '@id': `${canonicalUrl}#person`,
      name: ARJUN_PROFILE.fullName,
      jobTitle: ARJUN_PROFILE.role,
      description: ARJUN_PROFILE.intro,
      url: canonicalUrl,
      image: imageUrl,
      email: `mailto:${ARJUN_PROFILE.email}`,
      sameAs: sameAsUrls,
      alumniOf: {
        '@type': 'CollegeOrUniversity',
        name: 'Mangalayatan University',
      },
      knowsAbout,
    },
    {
      '@type': 'WebSite',
      '@id': `${canonicalUrl}#website`,
      name: 'Arjun Rajput Portfolio',
      url: canonicalUrl,
      description,
      publisher: { '@id': `${canonicalUrl}#person` },
    },
  ]);
}

export function applyProjectSeo(project: ProjectItem) {
  if (typeof document === 'undefined') return;
  const origin = resolveCanonicalOrigin();
  const slug = resolveProjectSlug(project);
  const canonicalUrl = `${origin}/projects/${slug}/`;
  const title =
    project.seo_title?.trim() || `${project.title} | Project by Arjun Rajput`;
  const description = truncateSeoDescription(
    project.seo_description?.trim() || project.description
  );
  const defaultPortrait = getPortraitUrl();
  const resolvedImage = project.image_url
    ? project.image_url.startsWith('http')
      ? project.image_url
      : `${origin}${project.image_url}`
    : defaultPortrait.startsWith('http')
      ? defaultPortrait
      : `${origin}${defaultPortrait}`;

  document.title = title;
  upsertCanonicalLink(canonicalUrl);
  upsertMetaTag('name', 'description', description);
  upsertMetaTag('name', 'robots', 'index, follow');
  upsertMetaTag('property', 'og:type', 'article');
  upsertMetaTag('property', 'og:site_name', 'Arjun Rajput Portfolio');
  upsertMetaTag('property', 'og:title', title);
  upsertMetaTag('property', 'og:description', description);
  upsertMetaTag('property', 'og:url', canonicalUrl);
  upsertMetaTag('property', 'og:image', resolvedImage);
  upsertMetaTag('name', 'twitter:card', 'summary_large_image');
  upsertMetaTag('name', 'twitter:title', title);
  upsertMetaTag('name', 'twitter:description', description);
  upsertMetaTag('name', 'twitter:image', resolvedImage);

  const schema: Record<string, unknown> = {
    '@type': project.live_url ? 'SoftwareApplication' : 'CreativeWork',
    name: project.title,
    description,
    url: canonicalUrl,
    author: {
      '@type': 'Person',
      name: ARJUN_PROFILE.fullName,
      url: `${origin}/`,
    },
    keywords: project.technologies.join(', '),
  };

  if (project.image_url) schema.image = resolvedImage;
  if (project.github_url) schema.codeRepository = project.github_url;
  if (project.live_url) {
    schema.applicationCategory = 'WebApplication';
    schema.operatingSystem = 'Web';
    schema.installUrl = project.live_url;
  }
  if (project.created_at) schema.datePublished = project.created_at;
  if (project.updated_at) schema.dateModified = project.updated_at;

  upsertJsonLd([
    schema,
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Home',
          item: `${origin}/`,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'Projects',
          item: `${origin}/#projects`,
        },
        {
          '@type': 'ListItem',
          position: 3,
          name: project.title,
          item: canonicalUrl,
        },
      ],
    },
  ]);
}

export function applyNotFoundSeo() {
  if (typeof document === 'undefined') return;
  document.title = 'Project Not Found | Arjun Rajput Portfolio';
  upsertMetaTag('name', 'robots', 'noindex, follow');
}

export function applyAdminSeo() {
  if (typeof document === 'undefined') return;
  document.title = 'Admin Dashboard | Portfolio';
  upsertMetaTag('name', 'robots', 'noindex, nofollow');
}
