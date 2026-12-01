import {
  Github,
  Globe,
  Instagram,
  Link2,
  Linkedin,
  Mail,
  MessageCircle,
  Youtube,
} from 'lucide-react';
import type { SocialPlatformIcon } from '../types/portfolio';

interface SocialIconProps {
  platform: SocialPlatformIcon;
  className?: string;
}

export function SocialIcon({ platform, className = 'w-4 h-4' }: SocialIconProps) {
  switch (platform) {
    case 'github':
      return <Github className={className} />;
    case 'instagram':
      return <Instagram className={className} />;
    case 'linkedin':
      return <Linkedin className={className} />;
    case 'youtube':
      return <Youtube className={className} />;
    case 'whatsapp':
      return <MessageCircle className={className} />;
    case 'mail':
      return <Mail className={className} />;
    case 'globe':
      return <Globe className={className} />;
    case 'link':
    default:
      return <Link2 className={className} />;
  }
}

export function isExternalHttpUrl(url: string): boolean {
  return /^https?:\/\//i.test(url.trim());
}

export function isUsableSocialUrl(url: string): boolean {
  const trimmed = url.trim();
  return /^(https?:\/\/|mailto:|tel:)/i.test(trimmed);
}
