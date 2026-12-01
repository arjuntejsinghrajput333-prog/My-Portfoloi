import { ArrowUpRight } from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ARJUN_PROFILE,
  getContactIllustrationUrl,
  INITIAL_SOCIAL_LINKS,
  WHATSAPP_COUNTRY_CODES,
} from '../../config/siteConfig';
import { submitContactMessage } from '../../services/portfolioApi';
import type {
  ContactFormPayload,
  CutAnimationStyle,
  PreferredContactMethod,
  SectionId,
  SocialLinkItem,
} from '../../types/portfolio';
import { BrandLogo } from '../BrandLogo';
import { isExternalHttpUrl, isUsableSocialUrl, SocialIcon } from '../SocialIcon';

interface ContactSlideProps {
  isActive: boolean;
  visitKey: number;
  prefilledSubject: string;
  isDjangoConnected: boolean;
  whatsappNumber?: string;
  socialLinks?: SocialLinkItem[];
  showcaseImageUrl?: string;
  cutStyle?: CutAnimationStyle;
  motionStep?: number;
  speedMs?: number;
  isMotionPlaying?: boolean;
  onNavigate: (sectionId: SectionId) => void;
}

const REPLY_OPTIONS: { value: PreferredContactMethod; label: string }[] = [
  { value: 'email', label: 'Email' },
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'both', label: 'Both' },
];

export function ContactSlide({
  isActive,
  visitKey,
  prefilledSubject,
  isDjangoConnected,
  socialLinks = INITIAL_SOCIAL_LINKS,
  showcaseImageUrl,
  onNavigate,
}: ContactSlideProps) {
  const visibleSocialLinks = useMemo(
    () =>
      [...socialLinks]
        .filter((item) => item.is_visible !== false)
        .sort((a, b) => a.order - b.order || a.id - b.id),
    [socialLinks]
  );
  const contactCardImg = showcaseImageUrl?.trim() || getContactIllustrationUrl();
  const [countryCode, setCountryCode] = useState<string>(WHATSAPP_COUNTRY_CODES[0].code);
  const [localWhatsapp, setLocalWhatsapp] = useState('');
  const [form, setForm] = useState<ContactFormPayload>({
    name: '',
    email: '',
    whatsapp_number: '',
    preferred_contact: 'email',
    subject: '',
    message: '',
  });
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<keyof ContactFormPayload, string>>
  >({});
  const [statusMessage, setStatusMessage] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (prefilledSubject) {
      setForm((prev) => ({
        ...prev,
        subject: `Inquiry: ${prefilledSubject}`,
      }));
      setIsSuccess(false);
      setStatusMessage('');
    }
  }, [prefilledSubject]);

  const buildCombinedWhatsapp = (code: string, digitsInput: string) => {
    const cleaned = digitsInput.trim().replace(/[^\d]/g, '');
    return cleaned ? `${code} ${cleaned}` : '';
  };

  const handleWhatsappDigitsChange = (rawValue: string) => {
    const cleaned = rawValue.replace(/[^\d\s-]/g, '');
    setLocalWhatsapp(cleaned);
    setForm((prev) => ({
      ...prev,
      whatsapp_number: buildCombinedWhatsapp(countryCode, cleaned),
    }));
  };

  const handleCountryCodeChange = (nextCode: string) => {
    setCountryCode(nextCode);
    setForm((prev) => ({
      ...prev,
      whatsapp_number: buildCombinedWhatsapp(nextCode, localWhatsapp),
    }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setStatusMessage('');

    const payload: ContactFormPayload = {
      ...form,
      whatsapp_number: buildCombinedWhatsapp(countryCode, localWhatsapp),
    };

    const result = await submitContactMessage(payload, isDjangoConnected);
    setIsSubmitting(false);

    if (!result.ok) {
      setIsSuccess(false);
      setFieldErrors(result.errors ?? {});
      setStatusMessage(result.message);
      return;
    }

    setFieldErrors({});
    setIsSuccess(true);
    setStatusMessage(result.message);
    setLocalWhatsapp('');
    setForm({
      name: '',
      email: '',
      whatsapp_number: '',
      preferred_contact: 'email',
      subject: '',
      message: '',
    });
  };

  const whatsappRequired =
    form.preferred_contact === 'whatsapp' || form.preferred_contact === 'both';

  return (
    <section
      aria-label="Contact Arjun Rajput"
      className="relative w-screen h-full shrink-0 overflow-y-auto overflow-x-hidden bg-white pt-24 pb-16"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-16 left-8 w-80 h-80 rounded-full bg-[#FFF7ED] blur-3xl"
      />

      <div
        key={isActive ? `contact-${visitKey}` : 'contact-idle'}
        className="relative z-10 max-w-[1320px] mx-auto px-5 sm:px-8 lg:px-12 min-h-full flex flex-col justify-between"
      >
        {/* Clean Light Cream & White Contact Container (Zero Black Backgrounds) */}
        <div className="rounded-3xl bg-[#FFF7ED] border border-[#F97316]/20 p-4 sm:p-6 lg:p-8 shadow-sm">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            {/* Left Info Card (Clean Gradient Orange Accent with High-Contrast White Text) */}
            <div
              className="anim-ltr lg:col-span-5 rounded-2xl bg-gradient-to-br from-[#F97316] to-[#EA580C] text-white p-6 sm:p-8 flex flex-col justify-between shadow-md shadow-[#F97316]/20"
              style={{ animationDelay: '50ms' }}
            >
              <div>
                <p className="text-xs font-semibold tracking-[0.14em] uppercase text-white/90">
                  Contact Information
                </p>
                <h2 className="mt-3 text-3xl sm:text-4xl font-bold tracking-[-0.02em] leading-[1.1] text-white">
                  Let&apos;s Work Together
                </h2>
                <p className="mt-4 text-white/95 text-sm sm:text-base leading-relaxed">
                  Reach out for Python &amp; Django web development, portfolio builds, database
                  integration, or Data Science collaborations.
                </p>
              </div>

              {/* Position 3: Static Contact Card Illustration — Flush Above Divider */}
              <div className="mt-4 flex-1 flex flex-col justify-end min-h-[180px]">
                <div className="relative w-full bg-transparent flex items-end justify-center overflow-hidden">
                  <img
                    src={contactCardImg}
                    alt="Team collaboration illustration"
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="w-full max-w-[360px] h-auto object-contain translate-y-[20.3%] bg-transparent select-none"
                  />
                </div>

                {visibleSocialLinks.length > 0 && (
                  <div className="mt-0 pt-5 border-t border-white/25">
                    <div className="flex flex-wrap items-center gap-3">
                      {visibleSocialLinks.map((link) => {
                        const hasUrl = isUsableSocialUrl(link.url);
                        const isHttp = isExternalHttpUrl(link.url);

                        return hasUrl ? (
                          <a
                            key={link.id}
                            href={link.url.trim()}
                            target={isHttp ? '_blank' : undefined}
                            rel={isHttp ? 'noopener noreferrer' : undefined}
                            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white text-[#1F2937] hover:bg-[#FFF7ED] hover:-translate-y-0.5 text-xs font-semibold transition-all"
                          >
                            <SocialIcon platform={link.platform} className="w-4 h-4 text-[#F97316]" />
                            <span>{link.label}</span>
                          </a>
                        ) : (
                          <button
                            key={link.id}
                            type="button"
                            title={`${link.label} (no link set)`}
                            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white text-[#1F2937] hover:bg-[#FFF7ED] hover:-translate-y-0.5 text-xs font-semibold transition-all cursor-pointer"
                          >
                            <SocialIcon platform={link.platform} className="w-4 h-4 text-[#F97316]" />
                            <span>{link.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Right White Validated Contact Form */}
            <div
              className="anim-rtl lg:col-span-7 bg-white rounded-2xl border border-[#E2E8F0] p-6 sm:p-9"
              style={{ animationDelay: '120ms' }}
            >
              {isSuccess ? (
                <div className="h-full min-h-[320px] flex flex-col justify-center items-start">
                  <span className="text-xs font-semibold uppercase tracking-[0.12em] text-[#EA580C]">
                    Message Delivered
                  </span>
                  <h3 className="mt-2 text-2xl sm:text-3xl font-bold text-[#1F2937]">
                    Thank you for reaching out.
                  </h3>
                  <p className="mt-3 text-sm text-[#64748B] max-w-md leading-relaxed">
                    {statusMessage}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setIsSuccess(false);
                      setStatusMessage('');
                    }}
                    className="mt-6 px-6 py-3 rounded-full bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Send Another Message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5" noValidate>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="arjun-contact-name"
                        className="block text-xs font-semibold text-[#1F2937]"
                      >
                        Name
                      </label>
                      <input
                        id="arjun-contact-name"
                        type="text"
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        placeholder="Your full name"
                        className="mt-1.5 w-full px-4 py-3 rounded-xl bg-[#FFF7ED]/60 border border-[#E2E8F0] focus:border-[#F97316] focus:bg-white focus:outline-none text-sm text-[#1F2937]"
                      />
                      {fieldErrors.name && (
                        <p className="mt-1 text-xs text-[#DC2626]">{fieldErrors.name}</p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="arjun-contact-email"
                        className="block text-xs font-semibold text-[#1F2937]"
                      >
                        Email
                      </label>
                      <input
                        id="arjun-contact-email"
                        type="email"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        placeholder="you@example.com"
                        className="mt-1.5 w-full px-4 py-3 rounded-xl bg-[#FFF7ED]/60 border border-[#E2E8F0] focus:border-[#F97316] focus:bg-white focus:outline-none text-sm text-[#1F2937]"
                      />
                      {fieldErrors.email && (
                        <p className="mt-1 text-xs text-[#DC2626]">{fieldErrors.email}</p>
                      )}
                    </div>
                  </div>

                  {/* WhatsApp Number & Reply Preference Options */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                    <div>
                      <label
                        htmlFor="arjun-contact-whatsapp"
                        className="block text-xs font-semibold text-[#1F2937]"
                      >
                        WhatsApp Number{' '}
                        <span className="font-normal text-[#64748B]">
                          ({whatsappRequired ? 'Required' : 'Optional'})
                        </span>
                      </label>
                      <div className="mt-1.5 flex rounded-xl bg-[#FFF7ED]/60 border border-[#E2E8F0] focus-within:border-[#F97316] focus-within:bg-white overflow-hidden">
                        <select
                          aria-label="WhatsApp country code"
                          value={countryCode}
                          onChange={(e) => handleCountryCodeChange(e.target.value)}
                          className="bg-transparent pl-3 pr-2 py-3 text-xs font-semibold text-[#1F2937] border-r border-[#E2E8F0] focus:outline-none cursor-pointer shrink-0"
                        >
                          {WHATSAPP_COUNTRY_CODES.map((item) => (
                            <option key={item.code} value={item.code}>
                              {item.label}
                            </option>
                          ))}
                        </select>
                        <input
                          id="arjun-contact-whatsapp"
                          type="tel"
                          inputMode="numeric"
                          value={localWhatsapp}
                          onChange={(e) => handleWhatsappDigitsChange(e.target.value)}
                          placeholder="98765 43210"
                          className="w-full px-3 py-3 bg-transparent focus:outline-none text-sm text-[#1F2937]"
                        />
                      </div>
                      {fieldErrors.whatsapp_number && (
                        <p className="mt-1 text-xs text-[#DC2626]">
                          {fieldErrors.whatsapp_number}
                        </p>
                      )}
                    </div>

                    <div>
                      <span className="block text-xs font-semibold text-[#1F2937]">
                        Preferred Reply Option
                      </span>
                      <div
                        role="radiogroup"
                        aria-label="Preferred reply option"
                        className="mt-1.5 grid grid-cols-3 gap-2"
                      >
                        {REPLY_OPTIONS.map((option) => {
                          const selected = form.preferred_contact === option.value;
                          return (
                            <button
                              key={option.value}
                              type="button"
                              role="radio"
                              aria-checked={selected}
                              onClick={() =>
                                setForm((prev) => ({
                                  ...prev,
                                  preferred_contact: option.value,
                                }))
                              }
                              className={`py-3 px-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                                selected
                                  ? 'bg-[#F97316] border-[#F97316] text-white shadow-xs'
                                  : 'bg-[#FFF7ED]/60 border-[#E2E8F0] text-[#1F2937] hover:border-[#F97316]/50'
                              }`}
                            >
                              {option.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="arjun-contact-subject"
                      className="block text-xs font-semibold text-[#1F2937]"
                    >
                      Subject
                    </label>
                    <input
                      id="arjun-contact-subject"
                      type="text"
                      value={form.subject}
                      onChange={(e) => setForm({ ...form, subject: e.target.value })}
                      placeholder="Website development, Django app, or Data project"
                      className="mt-1.5 w-full px-4 py-3 rounded-xl bg-[#FFF7ED]/60 border border-[#E2E8F0] focus:border-[#F97316] focus:bg-white focus:outline-none text-sm text-[#1F2937]"
                    />
                    {fieldErrors.subject && (
                      <p className="mt-1 text-xs text-[#DC2626]">{fieldErrors.subject}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="arjun-contact-message"
                      className="block text-xs font-semibold text-[#1F2937]"
                    >
                      Message
                    </label>
                    <textarea
                      id="arjun-contact-message"
                      rows={4}
                      value={form.message}
                      onChange={(e) => setForm({ ...form, message: e.target.value })}
                      placeholder="Tell me about your project requirements and timeline..."
                      className="mt-1.5 w-full px-4 py-3 rounded-xl bg-[#FFF7ED]/60 border border-[#E2E8F0] focus:border-[#F97316] focus:bg-white focus:outline-none text-sm text-[#1F2937] resize-none"
                    />
                    {fieldErrors.message && (
                      <p className="mt-1 text-xs text-[#DC2626]">{fieldErrors.message}</p>
                    )}
                  </div>

                  {statusMessage && !isSuccess && (
                    <p role="alert" className="text-xs font-medium text-[#DC2626]">
                      {statusMessage}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                    <span className="text-xs text-[#64748B]">
                      Saved &amp; delivered to Admin Inbox
                    </span>

                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#F97316] hover:bg-[#EA580C] disabled:opacity-60 text-white text-xs font-semibold shadow-sm shadow-[#F97316]/25 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>{isSubmitting ? 'Sending...' : 'Send Message'}</span>
                      <ArrowUpRight className="w-4 h-4" />
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>

        {/* Clean White Footer with Single Consistent Admin Login Link */}
        <footer className="mt-10 pt-6 border-t border-[#E2E8F0] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#64748B]">
          <div className="flex flex-wrap items-center gap-3">
            <BrandLogo />
            <span aria-hidden="true">·</span>
            <span>{ARJUN_PROFILE.role}</span>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            {visibleSocialLinks.map((link) => {
              const hasUrl = isUsableSocialUrl(link.url);
              const isHttp = isExternalHttpUrl(link.url);
              return hasUrl ? (
                <a
                  key={link.id}
                  href={link.url.trim()}
                  target={isHttp ? '_blank' : undefined}
                  rel={isHttp ? 'noopener noreferrer' : undefined}
                  className="inline-flex items-center gap-1.5 hover:text-[#EA580C] transition-colors font-medium text-[#1F2937]"
                >
                  <SocialIcon platform={link.platform} className="w-3.5 h-3.5 text-[#F97316]" />
                  <span>{link.label}</span>
                </a>
              ) : (
                <button
                  key={link.id}
                  type="button"
                  title={`${link.label} (no link set)`}
                  className="inline-flex items-center gap-1.5 font-medium text-[#64748B] hover:text-[#EA580C] transition-colors cursor-pointer"
                >
                  <SocialIcon platform={link.platform} className="w-3.5 h-3.5 text-[#F97316]" />
                  <span>{link.label}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="hover:text-[#1F2937] transition-colors font-medium cursor-pointer"
            >
              Home
            </button>
          </div>

          <p>© 2026 Arjun Rajput · Designed with Django</p>
        </footer>
      </div>
    </section>
  );
}
