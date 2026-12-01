import {
  AppWindow,
  ArrowRight,
  ArrowUpRight,
  Award,
  Building2,
  Database,
  Globe,
  LayoutTemplate,
  RefreshCw,
  ServerCog,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import type {
  SectionId,
  ServiceIconName,
  ServiceItem,
  TeamExpertItem,
} from '../../types/portfolio';

interface ServicesSlideProps {
  isActive: boolean;
  visitKey: number;
  services: ServiceItem[];
  teamExperts?: TeamExpertItem[];
  onInquireService: (serviceTitle: string) => void;
  onNavigate: (sectionId: SectionId) => void;
}

const ICON_MAP: Record<ServiceIconName, typeof Globe> = {
  Globe,
  UserCheck,
  Building2,
  LayoutTemplate,
  ServerCog,
  AppWindow,
  RefreshCw,
  Database,
  ShieldCheck,
};

export function ServicesSlide({
  isActive,
  visitKey,
  services,
  teamExperts = [],
  onInquireService,
  onNavigate,
}: ServicesSlideProps) {
  return (
    <section
      aria-label="Services Offered"
      className="relative w-screen h-full shrink-0 overflow-y-auto overflow-x-hidden bg-[#FFF7ED] pt-24 pb-24"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-10 right-12 w-80 h-80 rounded-full bg-[#F97316]/10 blur-3xl"
      />

      <div
        key={isActive ? `services-${visitKey}` : 'services-idle'}
        className="relative z-10 max-w-[1320px] mx-auto px-5 sm:px-8 lg:px-12"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-[#F97316]/15">
          <div>
            <span className="text-xs font-semibold tracking-[0.14em] uppercase text-[#EA580C]">
              What I Provide
            </span>
            <h2 className="mt-2 text-3xl sm:text-4xl lg:text-5xl font-bold tracking-[-0.025em] text-[#1F2937]">
              Development Services
            </h2>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('projects')}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold shadow-sm shadow-[#F97316]/25 transition-all whitespace-nowrap shrink-0 self-start md:self-auto cursor-pointer"
          >
            <span>View Projects</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Service Cards */}
        {services.length > 0 ? (
          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {services.map((service, idx) => {
              const Icon = ICON_MAP[service.icon_name] ?? Globe;
              const hasExpert = Boolean(
                service.expert_name?.trim() ||
                  service.expert_image_url?.trim() ||
                  service.expert_experience?.trim()
              );

              return (
                <article
                  key={service.id}
                  className="anim-card-up group bg-white rounded-2xl border border-[#F97316]/15 hover:border-[#F97316] p-6 flex flex-col justify-between shadow-xs hover:shadow-md hover:shadow-[#F97316]/10 transition-all duration-200 hover:-translate-y-1"
                  style={{ animationDelay: `${idx * 45}ms` }}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="w-11 h-11 rounded-xl bg-[#FFF7ED] text-[#F97316] flex items-center justify-center group-hover:bg-[#F97316] group-hover:text-white transition-colors shrink-0">
                        <Icon className="w-5 h-5" />
                      </div>

                      {service.expert_experience?.trim() && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFF7ED] border border-[#F97316]/25 text-[11px] font-semibold text-[#EA580C] whitespace-nowrap">
                          <Award className="w-3 h-3" />
                          <span>{service.expert_experience}</span>
                        </span>
                      )}
                    </div>

                    <h3 className="mt-4 text-lg font-bold text-[#1F2937] group-hover:text-[#EA580C] transition-colors">
                      {service.title}
                    </h3>

                    <p className="mt-2 text-sm text-[#64748B] leading-relaxed">
                      {service.description}
                    </p>

                    {hasExpert && (
                      <div className="mt-4 flex items-center gap-3 p-2.5 rounded-xl bg-[#FFF7ED]/70 border border-[#F97316]/15">
                        {service.expert_image_url ? (
                          <img
                            src={service.expert_image_url}
                            alt={service.expert_name || 'Service Expert'}
                            className="w-10 h-11 rounded-lg object-cover border border-[#F97316]/30 bg-white shrink-0"
                          />
                        ) : (
                          <div className="w-10 h-11 rounded-lg bg-white border border-[#F97316]/25 text-[#EA580C] text-xs font-bold flex items-center justify-center shrink-0">
                            {(service.expert_name || 'EX').slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0">
                          {service.expert_name && (
                            <p className="text-xs font-bold text-[#1F2937] truncate">
                              {service.expert_name}
                            </p>
                          )}
                          {service.expert_role && (
                            <p className="text-[11px] text-[#64748B] truncate">
                              {service.expert_role}
                            </p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="mt-5 pt-4 border-t border-[#F1F5F9] flex items-center justify-between gap-3">
                    <span className="text-xs font-medium text-[#64748B] truncate">
                      {service.technologies.join(' · ')}
                    </span>

                    <button
                      type="button"
                      onClick={() => onInquireService(service.title)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#EA580C] hover:text-[#1F2937] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>Contact Me</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="mt-10 bg-white rounded-2xl border border-[#F97316]/15 p-10 text-center">
            <p className="text-sm font-semibold text-[#1F2937]">
              Custom development inquiries are open.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('contact')}
              className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold cursor-pointer"
            >
              <span>Discuss Your Project</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Team Members & Experts Section */}
        {teamExperts.length > 0 && (
          <div className="mt-14 pt-10 border-t border-[#F97316]/15">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.14em] uppercase text-[#EA580C]">
                  <Users className="w-3.5 h-3.5" />
                  <span>Our Experts</span>
                </span>
                <h3 className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-[#1F2937]">
                  Team Members &amp; Specialists
                </h3>
              </div>
            </div>

            <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {teamExperts.map((member, idx) => (
                <article
                  key={member.id}
                  className="anim-card-up bg-white rounded-2xl border border-[#F97316]/15 hover:border-[#F97316] overflow-hidden shadow-xs hover:shadow-md hover:shadow-[#F97316]/10 transition-all duration-200 flex flex-col"
                  style={{ animationDelay: `${idx * 55}ms` }}
                >
                  <div className="relative aspect-[4/3] bg-gradient-to-br from-[#FFF7ED] to-[#FFEDD5] overflow-hidden flex items-end justify-center">
                    {member.image_url ? (
                      <img
                        src={member.image_url}
                        alt={member.name}
                        className="w-full h-full object-cover object-top"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-3xl font-extrabold text-[#EA580C]/70">
                        {member.name.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    {member.experience && (
                      <span className="absolute top-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/95 border border-[#F97316]/25 text-[11px] font-bold text-[#EA580C] shadow-xs">
                        <Award className="w-3 h-3" />
                        <span>{member.experience}</span>
                      </span>
                    )}
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <div>
                      <h4 className="text-base font-bold text-[#1F2937]">{member.name}</h4>
                      <p className="mt-0.5 text-xs font-semibold text-[#EA580C]">{member.role}</p>
                      {member.specialty && (
                        <p className="mt-2 text-xs text-[#64748B] leading-relaxed">
                          {member.specialty}
                        </p>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

