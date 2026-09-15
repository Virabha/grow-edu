import {
  Brain,
  GraduationCap,
  Award,
  Gamepad2,
  Globe,
  Clock,
  BookOpen,
  Users,
  Sparkles,
  Target,
  Eye,
  Rocket,
  Briefcase,
  Star,
  TrendingUp,
  Zap,
  ShieldCheck,
  Laptop,
  HeartHandshake,
  Building2,
  Heart,
  Lightbulb,
  Facebook,
  Linkedin,
  Youtube,
  Instagram,
  Twitter,
  Github,
  Send,
  Bot,
  Link as LinkIcon,
  type LucideIcon,
} from "lucide-react";

const iconMap: Record<string, LucideIcon> = {
  Brain,
  GraduationCap,
  Award,
  Gamepad2,
  Globe,
  Clock,
  BookOpen,
  Users,
  Sparkles,
  Target,
  Eye,
  Rocket,
  Briefcase,
  Star,
  TrendingUp,
  Zap,
  ShieldCheck,
  Laptop,
  HeartHandshake,
  Building2,
  Heart,
  Lightbulb,
  Facebook,
  Linkedin,
  Youtube,
  Instagram,
  Twitter,
  Github,
  Telegram: Send,
  Bot,
  X: Twitter,
  Link: LinkIcon,
};

const lowercaseIndex = new Map(
  Object.entries(iconMap).map(([key, icon]) => [key.toLowerCase(), icon]),
);

export function getLucideIcon(name: string, fallback: LucideIcon = BookOpen): LucideIcon {
  if (!name) return fallback;
  return iconMap[name] ?? lowercaseIndex.get(name.toLowerCase()) ?? fallback;
}

export function getSocialIcon(name: string): LucideIcon {
  return getLucideIcon(name, LinkIcon);
}
