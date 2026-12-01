import { ArrowRight, Code2, Layers } from 'lucide-react';
import type { SectionId, SkillItem } from '../../types/portfolio';

interface SkillsSlideProps {
  isActive: boolean;
  visitKey: number;
  skills: SkillItem[];
  onNavigate: (sectionId: SectionId) => void;
}

export function SkillsSlide({
  isActive,
  visitKey,
  skills,
  onNavigate,
}: SkillsSlideProps) {
  return (
    <section
      aria-label="Technical Skills"
      className="relative w-screen h-full shrink-0 overflow-y-auto overflow-x-hidden bg-white pt-24 pb-20"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-10 left-10 w-72 h-72 rounded-full bg-[#FFF7ED] blur-2xl"
      />

      <div
        key={isActive ? `skills-${visitKey}` : 'skills-idle'}
        className="relative z-10 max-w-[1320px] mx-auto px-5 sm:px-8 lg:px-12 min-h-full flex flex-col justify-center"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-[#E2E8F0]">
          <div>
            <span className="text-xs font-semibold tracking-[0.14em] uppercase text-[#EA580C]">
              Core Stack
            </span>
            <h2 className="mt-2 text-3xl sm:text-4xl lg:text-5xl font-bold tracking-[-0.025em] text-[#1F2937]">
              Technical Skills
            </h2>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('services')}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold shadow-sm shadow-[#F97316]/25 transition-all whitespace-nowrap shrink-0 self-start md:self-auto cursor-pointer"
          >
            <span>Explore Services</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {skills.length === 0 ? (
          <div className="mt-12 rounded-2xl border border-[#E2E8F0] bg-[#FFF7ED] p-12 text-center">
            <Layers className="w-8 h-8 mx-auto text-[#F97316]" />
            <h3 className="mt-3 text-lg font-semibold text-[#1F2937]">
              No Skills Published Yet
            </h3>
            <p className="mt-1.5 text-sm text-[#64748B] max-w-md mx-auto">
              Skills added in Django Admin will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {skills.map((skill, idx) => (
              <article
                key={skill.id}
                className="anim-card-up group rounded-2xl border border-[#E2E8F0] bg-white hover:border-[#F97316]/50 p-6 shadow-xs hover:shadow-md hover:shadow-[#F97316]/10 transition-all duration-200 hover:-translate-y-1"
                style={{ animationDelay: `${idx * 55}ms` }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#EA580C]">
                    {skill.category}
                  </span>
                  <div className="w-8 h-8 rounded-lg bg-[#FFF7ED] text-[#F97316] flex items-center justify-center group-hover:bg-[#F97316] group-hover:text-white transition-colors">
                    <Code2 className="w-4 h-4" />
                  </div>
                </div>

                <div className="mt-4 flex items-baseline justify-between gap-2">
                  <h3 className="text-lg font-bold text-[#1F2937]">{skill.name}</h3>
                  <span className="font-mono text-xs font-semibold text-[#64748B] tabular-nums">
                    {skill.proficiency}%
                  </span>
                </div>

                <div
                  className="mt-4 h-2 w-full rounded-full bg-[#FFF7ED] overflow-hidden"
                  role="progressbar"
                  aria-valuenow={skill.proficiency}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`${skill.name} proficiency`}
                >
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#F97316] to-[#EA580C] transition-all duration-700"
                    style={{ width: isActive ? `${skill.proficiency}%` : '0%' }}
                  />
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
