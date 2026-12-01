import {
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  ImagePlus,
  Instagram,
  MessageSquarePlus,
  MessageSquareQuote,
  Star,
  Upload,
  User,
  X,
  Youtube,
} from 'lucide-react';
import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { submitPublicReview, uploadPublicReviewImage } from '../../services/portfolioApi';
import type { ReviewItem, SectionId } from '../../types/portfolio';

interface ReviewsSlideProps {
  isActive: boolean;
  approvedReviews: ReviewItem[];
  onNavigate: (sectionId: SectionId) => void;
}

const SERVICE_QUICK_PICKS = [
  'Website Development',
  'Portfolio Website',
  'Business Website',
  'Python & Django App',
  'Data Science / SQL',
  'Admin Dashboard',
] as const;

function normalizeSubmittedLink(raw: string, platform?: 'instagram' | 'youtube'): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('@')) {
    const handle = trimmed.slice(1).trim();
    if (!handle) return '';
    if (platform === 'instagram') return `https://instagram.com/${handle}`;
    if (platform === 'youtube') return `https://youtube.com/@${handle}`;
  }
  if (/^[a-z0-9-]+(\.[a-z0-9-]+)+/i.test(trimmed)) {
    return `https://${trimmed}`;
  }
  if (platform === 'instagram' && !trimmed.includes('/')) {
    return `https://instagram.com/${trimmed}`;
  }
  if (platform === 'youtube' && !trimmed.includes('/')) {
    return `https://youtube.com/@${trimmed}`;
  }
  return trimmed;
}

export function ReviewsSlide({
  isActive,
  approvedReviews,
  onNavigate,
}: ReviewsSlideProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  // Give Review Modal State
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [authorName, setAuthorName] = useState('');
  const [roleOrCompany, setRoleOrCompany] = useState('');
  const [projectName, setProjectName] = useState('');
  const [rating, setRating] = useState(5);
  const [avatarUrl, setAvatarUrl] = useState('');
  const [projectImageUrl, setProjectImageUrl] = useState('');
  const [liveUrl, setLiveUrl] = useState('');
  const [instagramUrl, setInstagramUrl] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [quote, setQuote] = useState('');
  const [uploadingImageFor, setUploadingImageFor] = useState<null | 'avatar' | 'project'>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submittedMessage, setSubmittedMessage] = useState('');

  const count = approvedReviews.length;

  useEffect(() => {
    if (activeIndex >= count && count > 0) {
      setActiveIndex(0);
    }
  }, [count, activeIndex]);

  useEffect(() => {
    if (!isActive || isPaused || showReviewModal || count <= 1) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % count);
    }, 5200);
    return () => window.clearInterval(timer);
  }, [isActive, isPaused, showReviewModal, count]);

  useEffect(() => {
    if (!showReviewModal) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowReviewModal(false);
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [showReviewModal]);

  const handlePrev = () => {
    if (count <= 1) return;
    setActiveIndex((prev) => (prev - 1 + count) % count);
  };

  const handleNext = () => {
    if (count <= 1) return;
    setActiveIndex((prev) => (prev + 1) % count);
  };

  const openGiveReviewModal = () => {
    setSubmitError('');
    setFieldErrors({});
    setSubmittedMessage('');
    setShowReviewModal(true);
  };

  const handleReviewImageUpload = async (
    e: ChangeEvent<HTMLInputElement>,
    target: 'avatar' | 'project'
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setSubmitError('');
    setUploadingImageFor(target);
    const res = await uploadPublicReviewImage(file);
    setUploadingImageFor(null);
    if (!res.ok || !res.url) {
      setSubmitError(res.error || 'Could not upload image.');
      return;
    }
    if (target === 'avatar') setAvatarUrl(res.url);
    if (target === 'project') setProjectImageUrl(res.url);
  };

  const handleSubmitReview = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    setFieldErrors({});
    setSubmitting(true);
    const res = await submitPublicReview({
      author_name: authorName.trim(),
      role_or_company: roleOrCompany.trim(),
      project_name: projectName.trim(),
      quote: quote.trim(),
      rating,
      avatar_url: avatarUrl.trim(),
      project_image_url: projectImageUrl.trim(),
      live_url: normalizeSubmittedLink(liveUrl),
      instagram_url: normalizeSubmittedLink(instagramUrl, 'instagram'),
      youtube_url: normalizeSubmittedLink(youtubeUrl, 'youtube'),
    });
    setSubmitting(false);

    if (!res.ok) {
      setSubmitError(res.message);
      setFieldErrors((res.errors as Record<string, string>) || {});
      return;
    }

    setSubmittedMessage(res.message);
    setAuthorName('');
    setRoleOrCompany('');
    setProjectName('');
    setRating(5);
    setAvatarUrl('');
    setProjectImageUrl('');
    setLiveUrl('');
    setInstagramUrl('');
    setYoutubeUrl('');
    setQuote('');
  };

  return (
    <section
      aria-label="Customer Reviews"
      className="relative w-screen h-full shrink-0 overflow-y-auto overflow-x-hidden bg-[#FFF7ED] pt-24 pb-24"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-16 right-16 w-80 h-80 rounded-full bg-[#F97316]/10 blur-3xl"
      />

      <div className="relative z-10 max-w-[1320px] mx-auto px-5 sm:px-8 lg:px-12 min-h-full flex flex-col justify-center">
        <div className="anim-rtl flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-[#F97316]/15">
          <div>
            <span className="text-xs font-semibold tracking-[0.14em] uppercase text-[#EA580C]">
              Verified Feedback
            </span>
            <h2 className="mt-2 text-3xl sm:text-4xl lg:text-5xl font-bold tracking-[-0.025em] text-[#1F2937]">
              Customer Reviews
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3 self-start md:self-auto">
            <button
              type="button"
              onClick={openGiveReviewModal}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-white border border-[#F97316]/35 hover:border-[#F97316] text-[#EA580C] text-xs font-semibold shadow-xs hover:-translate-y-0.5 transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <MessageSquarePlus className="w-4 h-4" />
              <span>Give Review</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('contact')}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold shadow-sm shadow-[#F97316]/25 hover:-translate-y-0.5 transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Start a Conversation</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {count === 0 ? (
          <div className="anim-card-up mt-12 rounded-3xl border border-[#F97316]/20 bg-white p-12 text-center shadow-xs" style={{ animationDelay: '100ms' }}>
            <div className="w-12 h-12 rounded-2xl bg-[#FFF7ED] text-[#F97316] flex items-center justify-center mx-auto">
              <MessageSquareQuote className="w-6 h-6" />
            </div>
            <h3 className="mt-4 text-xl font-bold text-[#1F2937]">
              No Approved Customer Reviews Yet
            </h3>
            <p className="mt-2 text-sm text-[#64748B] max-w-md mx-auto">
              Worked with me on a website, portfolio, or Python/Django service? Submit your review
              below — it will appear once checked and approved.
            </p>
            <button
              type="button"
              onClick={openGiveReviewModal}
              className="mt-6 inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold shadow-sm shadow-[#F97316]/25 transition-colors cursor-pointer"
            >
              <MessageSquarePlus className="w-4 h-4" />
              <span>Give Review</span>
            </button>
          </div>
        ) : (
          <div
            className="mt-10 flex flex-col items-center"
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
          >
            {/* Layered 3D Carousel Stage */}
            <div className="relative w-full max-w-4xl h-[400px] sm:h-[375px] perspective-stage flex items-center justify-center">
              {approvedReviews.map((review, idx) => {
                let offset = idx - activeIndex;
                if (count > 2) {
                  if (offset > count / 2) offset -= count;
                  if (offset < -count / 2) offset += count;
                }

                const isFront = offset === 0;
                const isAdjacent = Math.abs(offset) === 1;
                const isVisible = isFront || isAdjacent;

                const translateX = offset * 200;
                const scale = isFront ? 1 : 0.86;
                const opacity = isFront ? 1 : isAdjacent ? 0.55 : 0;
                const zIndex = isFront ? 30 : isAdjacent ? 20 : 10;
                const blur = isFront ? 'blur(0px)' : 'blur(3.5px)';

                return (
                  <article
                    key={review.id}
                    aria-hidden={!isFront}
                    onClick={() => {
                      if (!isFront && isVisible) setActiveIndex(idx);
                    }}
                    className={`absolute overflow-hidden w-[92%] sm:w-[580px] bg-white rounded-3xl p-6 sm:p-8 border transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                      isFront
                        ? 'border-[#F97316]/35 shadow-xl shadow-[#F97316]/10'
                        : 'border-[#E2E8F0] shadow-md cursor-pointer'
                    }`}
                    style={{
                      transform: `translate3d(${translateX}px, 0, ${isFront ? 0 : -90}px) scale(${scale})`,
                      opacity,
                      zIndex,
                      filter: blur,
                      pointerEvents: isVisible ? 'auto' : 'none',
                    }}
                  >
                    {/* Top Row: Quote & Counter on Left, Flush Corner-Cover Photo on Top-Right (Curved Top-Right, Square Bottom-Left) */}
                    <div className="flex items-start justify-between gap-5">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-3">
                          <span
                            aria-hidden="true"
                            className="text-4xl leading-none font-serif text-[#F97316] select-none"
                          >
                            &ldquo;
                          </span>
                          <span className="font-mono text-xs text-[#64748B] tabular-nums">
                            {String(idx + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
                          </span>
                        </div>

                        <p className="mt-2.5 text-[#1F2937] text-sm sm:text-base leading-[1.65] line-clamp-4">
                          {review.quote}
                        </p>
                      </div>

                      {review.avatar_url ? (
                        <img
                          src={review.avatar_url}
                          alt={review.author_name}
                          referrerPolicy="no-referrer"
                          className="-mt-6 -mr-6 sm:-mt-8 sm:-mr-8 w-28 h-32 sm:w-36 sm:h-40 rounded-tr-3xl rounded-tl-none rounded-bl-none rounded-br-none object-cover border-l border-b border-[#F97316]/25 shadow-sm shrink-0 bg-[#FFF7ED]"
                        />
                      ) : (
                        <div className="-mt-6 -mr-6 sm:-mt-8 sm:-mr-8 w-28 h-32 sm:w-36 sm:h-40 rounded-tr-3xl rounded-tl-none rounded-bl-none rounded-br-none bg-[#FFF7ED] border-l border-b border-[#F97316]/25 text-[#EA580C] text-lg font-bold flex items-center justify-center shrink-0">
                          {review.author_name.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                    </div>

                    <div className="mt-5 pt-4 border-t border-[#F1F5F9] flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-xs font-bold uppercase tracking-[0.06em] text-[#1F2937]">
                          {review.author_name}
                        </p>
                        {(review.role_or_company || review.project_name) && (
                          <p className="text-xs text-[#64748B] mt-0.5 truncate">
                            {[review.role_or_company, review.project_name]
                              .filter(Boolean)
                              .join(' · ')}
                          </p>
                        )}
                        {(review.live_url || review.instagram_url || review.youtube_url) && (
                          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                            {/^https?:\/\//i.test(review.live_url || '') && (
                              <a
                                href={review.live_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFF7ED] border border-[#F97316]/25 text-[#EA580C] text-[11px] font-semibold hover:bg-[#F97316] hover:text-white transition-colors"
                              >
                                <ExternalLink className="w-3 h-3" />
                                <span>Live Site</span>
                              </a>
                            )}
                            {/^https?:\/\//i.test(review.instagram_url || '') && (
                              <a
                                href={review.instagram_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-[#E2E8F0] hover:border-[#F97316] text-[#1F2937] text-[11px] font-semibold transition-colors"
                              >
                                <Instagram className="w-3 h-3 text-[#EA580C]" />
                                <span>Instagram</span>
                              </a>
                            )}
                            {/^https?:\/\//i.test(review.youtube_url || '') && (
                              <a
                                href={review.youtube_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-[#E2E8F0] hover:border-[#F97316] text-[#1F2937] text-[11px] font-semibold transition-colors"
                              >
                                <Youtube className="w-3 h-3 text-[#DC2626]" />
                                <span>YouTube</span>
                              </a>
                            )}
                          </div>
                        )}
                      </div>

                      {review.project_image_url && (
                        <img
                          src={review.project_image_url}
                          alt={review.project_name || 'Client project'}
                          referrerPolicy="no-referrer"
                          className="w-20 h-14 rounded-xl object-cover border border-[#E2E8F0] shrink-0 bg-[#FFF7ED]"
                        />
                      )}
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Carousel Navigation & Pagination Dots */}
            {count > 1 && (
              <div className="mt-8 flex items-center gap-5">
                <button
                  type="button"
                  onClick={handlePrev}
                  aria-label="Previous review"
                  className="w-11 h-11 rounded-full bg-white border border-[#E2E8F0] hover:border-[#F97316] text-[#1F2937] flex items-center justify-center transition-colors shadow-xs cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <div className="flex items-center gap-2" role="tablist" aria-label="Review slides">
                  {approvedReviews.map((r, idx) => (
                    <button
                      key={r.id}
                      type="button"
                      role="tab"
                      aria-selected={idx === activeIndex}
                      aria-label={`View review ${idx + 1}`}
                      onClick={() => setActiveIndex(idx)}
                      className={`h-2 rounded-full transition-all duration-200 cursor-pointer ${
                        idx === activeIndex
                          ? 'w-7 bg-[#F97316]'
                          : 'w-2 bg-[#CBD5E1] hover:bg-[#94A3B8]'
                      }`}
                    />
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleNext}
                  aria-label="Next review"
                  className="w-11 h-11 rounded-full bg-white border border-[#E2E8F0] hover:border-[#F97316] text-[#1F2937] flex items-center justify-center transition-colors shadow-xs cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Give Review Modal (Portaled to document.body so fixed inset-0 centers in viewport, not inside 700vw slide track) */}
      {showReviewModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="give-review-modal-title"
            className="fixed inset-0 z-50 bg-[#1F2937]/50 backdrop-blur-xs overflow-y-auto p-4 sm:p-6 flex items-start sm:items-center justify-center"
            onClick={() => setShowReviewModal(false)}
            onTouchStart={(e) => e.stopPropagation()}
            onTouchEnd={(e) => e.stopPropagation()}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-xl bg-white rounded-3xl border border-[#F97316]/25 shadow-2xl p-6 sm:p-8 my-auto"
            >
              <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#EA580C]">
                    Share Your Experience
                  </span>
                  <h3
                    id="give-review-modal-title"
                    className="mt-1 text-xl sm:text-2xl font-bold text-[#1F2937]"
                  >
                    Give Review About Me &amp; My Services
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowReviewModal(false)}
                  aria-label="Close review form"
                  className="w-9 h-9 rounded-full bg-[#FFF7ED] border border-[#F97316]/25 hover:border-[#F97316] text-[#1F2937] flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {submittedMessage ? (
                <div className="py-8 text-center space-y-4">
                  <div className="w-14 h-14 rounded-2xl bg-[#DCFCE7] text-[#15803D] flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-7 h-7" />
                  </div>
                  <h4 className="text-xl font-bold text-[#1F2937]">
                    Review Submitted for Approval
                  </h4>
                  <p className="text-sm text-[#64748B] max-w-md mx-auto leading-relaxed">
                    {submittedMessage}
                  </p>
                  <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => setSubmittedMessage('')}
                      className="px-5 py-2.5 rounded-full bg-[#FFF7ED] border border-[#F97316]/30 text-[#EA580C] text-xs font-semibold hover:border-[#F97316] cursor-pointer"
                    >
                      Write Another Review
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowReviewModal(false)}
                      className="px-6 py-2.5 rounded-full bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold cursor-pointer"
                    >
                      Done
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmitReview} className="mt-5 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <input
                        type="text"
                        required
                        value={authorName}
                        onChange={(e) => setAuthorName(e.target.value)}
                        placeholder="Your Name *"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF7ED]/60 border border-[#E2E8F0] text-sm text-[#1F2937] focus:outline-none focus:border-[#F97316]"
                      />
                      {fieldErrors.author_name && (
                        <p className="mt-1 text-[11px] font-medium text-[#DC2626]">
                          {fieldErrors.author_name}
                        </p>
                      )}
                    </div>
                    <input
                      type="text"
                      value={roleOrCompany}
                      onChange={(e) => setRoleOrCompany(e.target.value)}
                      placeholder="Role / Business (optional)"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF7ED]/60 border border-[#E2E8F0] text-sm text-[#1F2937] focus:outline-none focus:border-[#F97316]"
                    />
                  </div>

                  {/* Service / Project Taken */}
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={projectName}
                      onChange={(e) => setProjectName(e.target.value)}
                      placeholder="Service or Project Name (e.g. Portfolio, Business Website)"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF7ED]/60 border border-[#E2E8F0] text-sm text-[#1F2937] focus:outline-none focus:border-[#F97316]"
                    />
                    <div className="flex flex-wrap gap-1.5">
                      {SERVICE_QUICK_PICKS.map((serviceLabel) => (
                        <button
                          key={serviceLabel}
                          type="button"
                          onClick={() => setProjectName(serviceLabel)}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer ${
                            projectName === serviceLabel
                              ? 'bg-[#F97316] border-[#F97316] text-white'
                              : 'bg-[#FFF7ED] border-[#F97316]/25 text-[#EA580C] hover:border-[#F97316]'
                          }`}
                        >
                          {serviceLabel}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Star Rating */}
                  <div className="flex items-center justify-between gap-3 rounded-xl bg-[#FFF7ED]/50 border border-[#E2E8F0] px-3.5 py-2.5">
                    <span className="text-xs font-semibold text-[#1F2937]">
                      Rate Me &amp; My Service
                    </span>
                    <div className="flex items-center gap-1" role="group" aria-label="Rating">
                      {[1, 2, 3, 4, 5].map((starValue) => (
                        <button
                          key={starValue}
                          type="button"
                          onClick={() => setRating(starValue)}
                          aria-label={`Rate ${starValue} out of 5 stars`}
                          className="p-1 cursor-pointer"
                        >
                          <Star
                            className={`w-5 h-5 transition-colors ${
                              starValue <= rating
                                ? 'text-[#F97316] fill-[#F97316]'
                                : 'text-[#CBD5E1]'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Photo Uploads: Client Photo & Project Image */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFF7ED]/40 p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          {avatarUrl ? (
                            <img
                              src={avatarUrl}
                              alt="Your photo preview"
                              className="w-10 h-12 rounded-lg object-cover border border-[#F97316]/30 bg-white"
                            />
                          ) : (
                            <div className="w-10 h-12 rounded-lg bg-white border border-[#E2E8F0] text-[#EA580C] flex items-center justify-center">
                              <User className="w-4 h-4" />
                            </div>
                          )}
                          <span className="text-xs font-semibold text-[#1F2937]">Your Photo</span>
                        </div>
                        <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-white border border-[#F97316]/30 hover:border-[#F97316] text-[11px] font-semibold text-[#EA580C] cursor-pointer">
                          <Upload className="w-3 h-3" />
                          <span>{uploadingImageFor === 'avatar' ? 'Uploading...' : 'Upload'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleReviewImageUpload(e, 'avatar')}
                            className="hidden"
                          />
                        </label>
                      </div>
                      <input
                        type="text"
                        value={avatarUrl}
                        onChange={(e) => setAvatarUrl(e.target.value)}
                        placeholder="Or paste photo URL"
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#E2E8F0] text-xs text-[#1F2937] focus:outline-none focus:border-[#F97316]"
                      />
                    </div>

                    <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFF7ED]/40 p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          {projectImageUrl ? (
                            <img
                              src={projectImageUrl}
                              alt="Project image preview"
                              className="w-12 h-10 rounded-lg object-cover border border-[#F97316]/30 bg-white"
                            />
                          ) : (
                            <div className="w-12 h-10 rounded-lg bg-white border border-[#E2E8F0] text-[#EA580C] flex items-center justify-center">
                              <ImagePlus className="w-4 h-4" />
                            </div>
                          )}
                          <span className="text-xs font-semibold text-[#1F2937]">Project Image</span>
                        </div>
                        <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-white border border-[#F97316]/30 hover:border-[#F97316] text-[11px] font-semibold text-[#EA580C] cursor-pointer">
                          <Upload className="w-3 h-3" />
                          <span>{uploadingImageFor === 'project' ? 'Uploading...' : 'Upload'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleReviewImageUpload(e, 'project')}
                            className="hidden"
                          />
                        </label>
                      </div>
                      <input
                        type="text"
                        value={projectImageUrl}
                        onChange={(e) => setProjectImageUrl(e.target.value)}
                        placeholder="Or paste project image URL"
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#E2E8F0] text-xs text-[#1F2937] focus:outline-none focus:border-[#F97316]"
                      />
                    </div>
                  </div>

                  {/* All Links */}
                  <div className="space-y-2">
                    <span className="block text-[11px] font-bold uppercase tracking-[0.1em] text-[#64748B]">
                      Your Project &amp; Social Links (Optional)
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <div>
                        <input
                          type="text"
                          value={liveUrl}
                          onChange={(e) => setLiveUrl(e.target.value)}
                          placeholder="Live Website URL"
                          className="w-full px-3 py-2 rounded-xl bg-[#FFF7ED]/60 border border-[#E2E8F0] text-xs text-[#1F2937] focus:outline-none focus:border-[#F97316]"
                        />
                        {fieldErrors.live_url && (
                          <p className="mt-1 text-[10px] font-medium text-[#DC2626]">
                            {fieldErrors.live_url}
                          </p>
                        )}
                      </div>
                      <div>
                        <input
                          type="text"
                          value={instagramUrl}
                          onChange={(e) => setInstagramUrl(e.target.value)}
                          placeholder="Instagram URL or @handle"
                          className="w-full px-3 py-2 rounded-xl bg-[#FFF7ED]/60 border border-[#E2E8F0] text-xs text-[#1F2937] focus:outline-none focus:border-[#F97316]"
                        />
                        {fieldErrors.instagram_url && (
                          <p className="mt-1 text-[10px] font-medium text-[#DC2626]">
                            {fieldErrors.instagram_url}
                          </p>
                        )}
                      </div>
                      <div>
                        <input
                          type="text"
                          value={youtubeUrl}
                          onChange={(e) => setYoutubeUrl(e.target.value)}
                          placeholder="YouTube URL or @handle"
                          className="w-full px-3 py-2 rounded-xl bg-[#FFF7ED]/60 border border-[#E2E8F0] text-xs text-[#1F2937] focus:outline-none focus:border-[#F97316]"
                        />
                        {fieldErrors.youtube_url && (
                          <p className="mt-1 text-[10px] font-medium text-[#DC2626]">
                            {fieldErrors.youtube_url}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  <div>
                    <textarea
                      rows={3}
                      required
                      value={quote}
                      onChange={(e) => setQuote(e.target.value)}
                      placeholder="Write your review about Arjun & his services *"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF7ED]/60 border border-[#E2E8F0] text-sm text-[#1F2937] focus:outline-none focus:border-[#F97316] resize-none"
                    />
                    {fieldErrors.quote && (
                      <p className="mt-1 text-[11px] font-medium text-[#DC2626]">
                        {fieldErrors.quote}
                      </p>
                    )}
                  </div>

                  {submitError && (
                    <p role="alert" className="text-xs font-semibold text-[#DC2626]">
                      {submitError}
                    </p>
                  )}

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                    <span className="text-[11px] text-[#64748B]">
                      Submitted reviews are checked &amp; approved in Admin before going live.
                    </span>
                    <button
                      type="submit"
                      disabled={submitting || uploadingImageFor !== null}
                      className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#F97316] hover:bg-[#EA580C] disabled:opacity-60 text-white text-xs font-semibold shadow-sm shadow-[#F97316]/25 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>{submitting ? 'Submitting...' : 'Submit Review'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>,
          document.body
        )}
    </section>
  );
}
