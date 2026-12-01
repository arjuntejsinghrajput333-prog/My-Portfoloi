import {
  CheckCircle2,
  ExternalLink,
  Pencil,
  Plus,
  Shield,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import {
  syncStaffProject,
  syncStaffReviewApproval,
  syncStaffSkill,
} from '../services/portfolioApi';
import type { ProjectItem, ReviewItem, SkillItem } from '../types/portfolio';

interface AdminStudioModalProps {
  isOpen: boolean;
  isDjangoConnected: boolean;
  projects: ProjectItem[];
  skills: SkillItem[];
  reviews: ReviewItem[];
  onClose: () => void;
  onUpdateProjects: (projects: ProjectItem[]) => void;
  onUpdateSkills: (skills: SkillItem[]) => void;
  onUpdateReviews: (reviews: ReviewItem[]) => void;
}

type AdminTab = 'projects' | 'skills' | 'reviews';

export function AdminStudioModal({
  isOpen,
  isDjangoConnected,
  projects,
  skills,
  reviews,
  onClose,
  onUpdateProjects,
  onUpdateSkills,
  onUpdateReviews,
}: AdminStudioModalProps) {
  const [tab, setTab] = useState<AdminTab>('projects');
  const [feedback, setFeedback] = useState('');

  const [editingProjectId, setEditingProjectId] = useState<number | null>(null);
  const [projTitle, setProjTitle] = useState('');
  const [projDesc, setProjDesc] = useState('');
  const [projTech, setProjTech] = useState('');
  const [projImage, setProjImage] = useState('');
  const [projGithub, setProjGithub] = useState('');
  const [projLive, setProjLive] = useState('');
  const [projFeatured, setProjFeatured] = useState(false);

  const [skillName, setSkillName] = useState('');
  const [skillCategory, setSkillCategory] = useState('Data Science');
  const [skillProficiency, setSkillProficiency] = useState(85);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const resetProjectForm = () => {
    setEditingProjectId(null);
    setProjTitle('');
    setProjDesc('');
    setProjTech('');
    setProjImage('');
    setProjGithub('');
    setProjLive('');
    setProjFeatured(false);
  };

  const handleEditProject = (project: ProjectItem) => {
    setEditingProjectId(project.id);
    setProjTitle(project.title);
    setProjDesc(project.description);
    setProjTech(project.technologies.join(', '));
    setProjImage(project.image_url);
    setProjGithub(project.github_url);
    setProjLive(project.live_url);
    setProjFeatured(project.featured);
  };

  const handleSaveProject = async (e: FormEvent) => {
    e.preventDefault();
    if (!projTitle.trim() || !projDesc.trim()) {
      setFeedback('Project title and description are required.');
      return;
    }

    const techList = projTech
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const payload: Partial<ProjectItem> = {
      id: editingProjectId ?? undefined,
      title: projTitle.trim(),
      description: projDesc.trim(),
      technologies: techList.length > 0 ? techList : ['Python', 'Django'],
      image_url: projImage.trim(),
      github_url: projGithub.trim(),
      live_url: projLive.trim(),
      featured: projFeatured,
    };

    const res = await syncStaffProject(
      editingProjectId !== null ? 'update' : 'create',
      payload
    );
    if (!res.ok || !res.project) {
      setFeedback(res.error || 'Could not save project.');
      return;
    }

    if (editingProjectId !== null) {
      onUpdateProjects(
        projects.map((p) => (p.id === res.project!.id ? res.project! : p))
      );
      setFeedback('Project updated in Django.');
    } else {
      onUpdateProjects([res.project, ...projects]);
      setFeedback('New project saved to Django.');
    }
    resetProjectForm();
  };

  const handleDeleteProject = async (project: ProjectItem) => {
    const res = await syncStaffProject('delete', project);
    if (!res.ok) {
      setFeedback(res.error || 'Could not delete project.');
      return;
    }
    onUpdateProjects(projects.filter((p) => p.id !== project.id));
    if (editingProjectId === project.id) resetProjectForm();
    setFeedback(`Removed "${project.title}".`);
  };

  const handleAddSkill = async (e: FormEvent) => {
    e.preventDefault();
    if (!skillName.trim()) {
      setFeedback('Skill name is required.');
      return;
    }
    const res = await syncStaffSkill('create', {
      name: skillName.trim(),
      category: skillCategory.trim() || 'Technical Skill',
      proficiency: Math.min(100, Math.max(10, Number(skillProficiency) || 80)),
      order: skills.length + 1,
    });
    if (!res.ok || !res.skill) {
      setFeedback(res.error || 'Could not add skill.');
      return;
    }
    onUpdateSkills([...skills, res.skill]);
    setSkillName('');
    setFeedback(`Added skill "${res.skill.name}".`);
  };

  const handleDeleteSkill = async (skill: SkillItem) => {
    const res = await syncStaffSkill('delete', skill);
    if (!res.ok) {
      setFeedback(res.error || 'Could not delete skill.');
      return;
    }
    onUpdateSkills(skills.filter((s) => s.id !== skill.id));
    setFeedback(`Removed skill "${skill.name}".`);
  };

  const handleToggleReviewApproval = async (review: ReviewItem) => {
    const toggled: ReviewItem = { ...review, is_approved: !review.is_approved };
    const res = await syncStaffReviewApproval(toggled);
    if (!res.ok || !res.review) {
      setFeedback(res.error || 'Could not update review status.');
      return;
    }
    onUpdateReviews(reviews.map((r) => (r.id === res.review!.id ? res.review! : r)));
    setFeedback(
      res.review.is_approved
        ? `Approved review by ${res.review.author_name}.`
        : `Hid review by ${res.review.author_name}.`
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#1F2937]/45 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Staff Content Manager"
    >
      <div
        className="w-full max-w-4xl max-h-[90vh] bg-white rounded-3xl shadow-2xl flex flex-col overflow-hidden border border-[#E2E8F0]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 sm:px-8 py-5 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#FFF7ED] text-[#F97316] flex items-center justify-center">
              <Shield className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#1F2937]">
                Staff Content Manager
              </h2>
              <p className="text-xs text-[#64748B]">
                {isDjangoConnected
                  ? 'Authenticated Django Admin session active'
                  : 'Django staff session required'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <a
              href="/admin/"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#FFF7ED] border border-[#F97316]/25 hover:border-[#F97316] text-xs font-semibold text-[#EA580C] transition-colors whitespace-nowrap"
            >
              <span>Full Django Admin</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close staff manager"
              className="w-9 h-9 rounded-full bg-[#FFF7ED] hover:bg-[#F97316] hover:text-white text-[#1F2937] flex items-center justify-center cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="px-6 sm:px-8 pt-4 pb-3 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3 bg-[#FFF7ED]/60">
          <div className="flex items-center gap-1.5 p-1 bg-white border border-[#E2E8F0] rounded-xl">
            {(
              [
                { id: 'projects', label: `Projects (${projects.length})` },
                { id: 'skills', label: `Skills (${skills.length})` },
                { id: 'reviews', label: `Reviews (${reviews.length})` },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  setFeedback('');
                }}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  tab === item.id
                    ? 'bg-[#F97316] text-white'
                    : 'text-[#64748B] hover:text-[#1F2937]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {feedback && (
            <span className="text-xs font-semibold text-[#EA580C]">{feedback}</span>
          )}
        </div>

        <div className="p-6 sm:p-8 overflow-y-auto flex-1 space-y-8">
          {tab === 'projects' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <form onSubmit={handleSaveProject} className="lg:col-span-5 space-y-3.5">
                <h3 className="text-sm font-bold text-[#1F2937]">
                  {editingProjectId !== null ? 'Edit Project' : 'Add Project'}
                </h3>
                <input
                  type="text"
                  value={projTitle}
                  onChange={(e) => setProjTitle(e.target.value)}
                  placeholder="Project title *"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF7ED]/50 border border-[#E2E8F0] text-sm text-[#1F2937] focus:outline-none focus:border-[#F97316]"
                />
                <textarea
                  rows={3}
                  value={projDesc}
                  onChange={(e) => setProjDesc(e.target.value)}
                  placeholder="Project description *"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF7ED]/50 border border-[#E2E8F0] text-sm text-[#1F2937] focus:outline-none focus:border-[#F97316] resize-none"
                />
                <input
                  type="text"
                  value={projTech}
                  onChange={(e) => setProjTech(e.target.value)}
                  placeholder="Technologies (Python, Django, SQL)"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF7ED]/50 border border-[#E2E8F0] text-sm text-[#1F2937] focus:outline-none focus:border-[#F97316]"
                />
                <input
                  type="url"
                  value={projImage}
                  onChange={(e) => setProjImage(e.target.value)}
                  placeholder="Project image URL"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF7ED]/50 border border-[#E2E8F0] text-sm text-[#1F2937] focus:outline-none focus:border-[#F97316]"
                />
                <input
                  type="url"
                  value={projGithub}
                  onChange={(e) => setProjGithub(e.target.value)}
                  placeholder="GitHub repository URL"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF7ED]/50 border border-[#E2E8F0] text-sm text-[#1F2937] focus:outline-none focus:border-[#F97316]"
                />
                <input
                  type="url"
                  value={projLive}
                  onChange={(e) => setProjLive(e.target.value)}
                  placeholder="Live Demo URL"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF7ED]/50 border border-[#E2E8F0] text-sm text-[#1F2937] focus:outline-none focus:border-[#F97316]"
                />
                <label className="flex items-center gap-2 text-xs font-medium text-[#1F2937] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={projFeatured}
                    onChange={(e) => setProjFeatured(e.target.checked)}
                    className="accent-[#F97316]"
                  />
                  <span>Featured Project</span>
                </label>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{editingProjectId !== null ? 'Update' : 'Save Project'}</span>
                  </button>
                  {editingProjectId !== null && (
                    <button
                      type="button"
                      onClick={resetProjectForm}
                      className="px-4 py-2.5 rounded-full border border-[#E2E8F0] text-xs font-semibold text-[#64748B] cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>

              <div className="lg:col-span-7 space-y-3">
                <h3 className="text-sm font-bold text-[#1F2937]">Database Projects</h3>
                <div className="divide-y divide-[#E2E8F0] border border-[#E2E8F0] rounded-2xl overflow-hidden">
                  {projects.map((p) => (
                    <div
                      key={p.id}
                      className="p-4 flex items-start justify-between gap-4 bg-white"
                    >
                      <div>
                        <p className="text-sm font-semibold text-[#1F2937]">{p.title}</p>
                        <p className="text-xs text-[#64748B] mt-0.5 line-clamp-2">
                          {p.description}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleEditProject(p)}
                          aria-label={`Edit ${p.title}`}
                          className="p-2 rounded-lg bg-[#FFF7ED] text-[#EA580C] hover:bg-[#F97316] hover:text-white transition-colors cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProject(p)}
                          aria-label={`Delete ${p.title}`}
                          className="p-2 rounded-lg bg-[#FEF2F2] text-[#DC2626] hover:bg-[#DC2626] hover:text-white transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'skills' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <form onSubmit={handleAddSkill} className="lg:col-span-5 space-y-3.5">
                <h3 className="text-sm font-bold text-[#1F2937]">Add Skill</h3>
                <input
                  type="text"
                  value={skillName}
                  onChange={(e) => setSkillName(e.target.value)}
                  placeholder="Skill name"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF7ED]/50 border border-[#E2E8F0] text-sm text-[#1F2937] focus:outline-none focus:border-[#F97316]"
                />
                <input
                  type="text"
                  value={skillCategory}
                  onChange={(e) => setSkillCategory(e.target.value)}
                  placeholder="Category"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF7ED]/50 border border-[#E2E8F0] text-sm text-[#1F2937] focus:outline-none focus:border-[#F97316]"
                />
                <div>
                  <label className="block text-xs font-medium text-[#64748B] mb-1">
                    Proficiency: <span className="font-mono tabular-nums">{skillProficiency}%</span>
                  </label>
                  <input
                    type="range"
                    min={20}
                    max={100}
                    value={skillProficiency}
                    onChange={(e) => setSkillProficiency(Number(e.target.value))}
                    className="w-full accent-[#F97316]"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Skill</span>
                </button>
              </form>

              <div className="lg:col-span-7 divide-y divide-[#E2E8F0] border border-[#E2E8F0] rounded-2xl overflow-hidden">
                {skills.map((skill) => (
                  <div
                    key={skill.id}
                    className="px-4 py-3 flex items-center justify-between gap-4 bg-white"
                  >
                    <div>
                      <span className="text-sm font-semibold text-[#1F2937]">{skill.name}</span>
                      <span className="mx-2 text-[#CBD5E1]">·</span>
                      <span className="text-xs text-[#64748B]">{skill.category}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs font-semibold text-[#EA580C] tabular-nums">
                        {skill.proficiency}%
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteSkill(skill)}
                        aria-label={`Remove ${skill.name}`}
                        className="p-1.5 rounded-lg bg-[#FEF2F2] text-[#DC2626] hover:bg-[#DC2626] hover:text-white transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'reviews' && (
            <div className="divide-y divide-[#E2E8F0] border border-[#E2E8F0] rounded-2xl overflow-hidden">
              {reviews.map((review) => (
                <div
                  key={review.id}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white"
                >
                  <div className="max-w-xl">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-bold text-[#1F2937]">{review.author_name}</span>
                      <span className="text-[#CBD5E1]">·</span>
                      <span className="text-[#64748B]">{review.role_or_company}</span>
                    </div>
                    <p className="mt-1.5 text-sm text-[#1F2937] leading-relaxed">
                      &ldquo;{review.quote}&rdquo;
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleToggleReviewApproval(review)}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      review.is_approved
                        ? 'bg-[#DCFCE7] text-[#15803D]'
                        : 'bg-[#FFF7ED] text-[#EA580C] border border-[#F97316]/30'
                    }`}
                  >
                    {review.is_approved ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Approved</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="w-4 h-4" />
                        <span>Approve Review</span>
                      </>
                    )}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
