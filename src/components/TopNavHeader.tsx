import { SECTIONS } from '../config/siteConfig';
import type { SectionId } from '../types/portfolio';
import { BrandLogo } from './BrandLogo';

interface TopNavHeaderProps {
  activeSection: SectionId;
  onSelectSection: (sectionId: SectionId) => void;
  onOpenMenu: () => void;
}

export function TopNavHeader({
  activeSection,
  onSelectSection,
  onOpenMenu,
}: TopNavHeaderProps) {
  const isHome = activeSection === 'home';

  return (
    <header
      className={`anim-nav-down fixed top-0 left-0 right-0 z-40 transition-colors duration-300 ${
        isHome
          ? 'bg-transparent'
          : 'bg-white/95 backdrop-blur-md border-b border-[#F97316]/15'
      }`}
    >
      <div className="w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 h-16 sm:h-20 flex items-center justify-between gap-4">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => onSelectSection('home')}
          className="cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F97316] rounded-sm shrink-0 transition-transform duration-200 hover:scale-[1.02]"
          aria-label="Portfolio — Go to Home"
        >
          <BrandLogo variant={isHome ? 'light' : 'dark'} label="Portfolio" size="lg" />
        </button>

        {/* Zone 2 & 3: Navigation Links inside the White Sheet on Home */}
        <div className="flex items-center justify-end gap-4 xl:gap-6 lg:w-[53%] shrink-0">
          <nav
            aria-label="Primary Horizontal Navigation"
            className="hidden lg:flex items-center justify-end gap-4 xl:gap-5"
          >
            {SECTIONS.map((section) => {
              const isActive = activeSection === section.id;
              return (
                <button
                  key={section.id}
                  type="button"
                  onClick={() => onSelectSection(section.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative py-1.5 text-[11px] font-semibold tracking-[0.12em] uppercase transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F97316] ${
                    isActive
                      ? 'text-[#EA580C]'
                      : isHome
                        ? 'text-[#1F2937] hover:text-[#EA580C]'
                        : 'text-[#64748B] hover:text-[#1F2937]'
                  }`}
                >
                  <span>{section.label}</span>
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 right-0 -bottom-0.5 h-[2px] bg-[#F97316] rounded-full"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Circular 3-line Menu Trigger */}
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label="Open navigation menu"
            className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center transition-all duration-200 hover:scale-105 shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F97316] ${
              isHome
                ? 'bg-white/20 lg:bg-[#F3F4F6] hover:bg-white/35 lg:hover:bg-[#E5E7EB] text-white lg:text-[#1F2937]'
                : 'bg-[#FFF7ED] hover:bg-[#F97316] hover:text-white text-[#1F2937]'
            }`}
          >
            <svg width="15" height="11" viewBox="0 0 16 12" fill="none" aria-hidden="true">
              <line
                x1="0"
                y1="1.5"
                x2="16"
                y2="1.5"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
              <line
                x1="0"
                y1="6"
                x2="16"
                y2="6"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
              <line
                x1="0"
                y1="10.5"
                x2="16"
                y2="10.5"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>
      </div>
    </header>
  );
}
