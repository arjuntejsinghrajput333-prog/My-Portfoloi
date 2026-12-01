import { ArrowUpRight, X } from 'lucide-react';
import { useEffect } from 'react';
import { ARJUN_PROFILE, INITIAL_SOCIAL_LINKS, SECTIONS } from '../config/siteConfig';
import type { SectionId, SocialLinkItem } from '../types/portfolio';
import { BrandLogo } from './BrandLogo';
import { isExternalHttpUrl, isUsableSocialUrl, SocialIcon } from './SocialIcon';

interface MenuDrawerProps {
  isOpen: boolean;
  activeSection: SectionId;
  socialLinks?: SocialLinkItem[];
  onClose: () => void;
  onSelectSection: (sectionId: SectionId) => void;
}

export function MenuDrawer({
  isOpen,
  activeSection,
  socialLinks = INITIAL_SOCIAL_LINKS,
  onClose,
  onSelectSection,
}: MenuDrawerProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#1F2937]/40 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Portfolio navigation"
    >
      <div
        className="w-full max-w-md bg-white h-full flex flex-col justify-between p-7 sm:p-9 shadow-2xl overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div>
          <div className="flex items-center justify-between pb-5 border-b border-[#E2E8F0]">
            <BrandLogo />
            <button
              type="button"
              onClick={onClose}
              aria-label="Close navigation menu"
              className="w-10 h-10 rounded-full bg-[#FFF7ED] hover:bg-[#F97316] hover:text-white text-[#1F2937] flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <nav className="mt-6 space-y-1" aria-label="Slide navigation">
            {SECTIONS.map((section) => {
              const isCurrent = activeSection === section.id;
              return (
                <button
                  key={section.id}
                  type="button"
                  onClick={() => {
                    onClose();
                    onSelectSection(section.id);
                  }}
                  className={`w-full group flex items-center justify-between py-3.5 border-b border-[#F1F5F9] text-left cursor-pointer hover:pl-2 transition-all duration-200 ${
                    isCurrent ? 'pl-2' : ''
                  }`}
                >
                  <div className="flex items-baseline gap-3">
                    <span className="font-mono text-xs text-[#F97316] tabular-nums">
                      {section.indexLabel}
                    </span>
                    <span
                      className={`text-base font-semibold transition-colors ${
                        isCurrent
                          ? 'text-[#EA580C]'
                          : 'text-[#1F2937] group-hover:text-[#EA580C]'
                      }`}
                    >
                      {section.label}
                    </span>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-[#94A3B8] group-hover:text-[#F97316] transition-colors shrink-0" />
                </button>
              );
            })}
          </nav>

        </div>

        <div className="pt-6 mt-6 border-t border-[#E2E8F0] space-y-4">
          {socialLinks.some((s) => s.is_visible !== false) && (
            <div className="flex flex-wrap items-center gap-2">
              {[...socialLinks]
                .filter((s) => s.is_visible !== false)
                .sort((a, b) => a.order - b.order || a.id - b.id)
                .map((link) => {
                  const hasUrl = isUsableSocialUrl(link.url);
                  const isHttp = isExternalHttpUrl(link.url);
                  return hasUrl ? (
                    <a
                      key={link.id}
                      href={link.url.trim()}
                      target={isHttp ? '_blank' : undefined}
                      rel={isHttp ? 'noopener noreferrer' : undefined}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FFF7ED] border border-[#F97316]/25 hover:border-[#F97316] text-xs font-semibold text-[#1F2937] transition-colors"
                    >
                      <SocialIcon platform={link.platform} className="w-3.5 h-3.5 text-[#F97316]" />
                      <span>{link.label}</span>
                    </a>
                  ) : (
                    <button
                      key={link.id}
                      type="button"
                      title={`${link.label} (no link set)`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] text-xs font-semibold text-[#64748B] cursor-pointer"
                    >
                      <SocialIcon platform={link.platform} className="w-3.5 h-3.5 text-[#94A3B8]" />
                      <span>{link.label}</span>
                    </button>
                  );
                })}
            </div>
          )}

          <div>
            <p className="text-xs font-semibold text-[#EA580C]">
              {ARJUN_PROFILE.role}
            </p>
            <p className="text-xs text-[#64748B] mt-1">
              B.Voc in Data Science · Mangalayatan University via Frameboxx 2.0
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
