"use client";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { INSTRUCTOR_NAV_ITEMS } from "@/components/layout/instructor-navigation";
import {
  LayoutDashboard,
  Users,
  Building2,
  ClipboardCheck,
  Radio,
  Code2,
  CreditCard,
  Shield,
  ShieldCheck,
  Settings,
  Layers,
  Layout,
  FileText,
  GraduationCap,
  User,
  Award,
  BarChart3,
  Blocks,
  Languages,
  SignalHigh,
  Star,
  Menu as MenuIcon,
  Newspaper,
  Palette,
  PlayCircle,
  ScrollText,
  Send,
  Sparkles,
  UserPlus,
} from "lucide-react";
import { useAuthStore } from "@/lib/store/auth-store";
import { useSyncAuthFromProfile } from "@/features/profile/hooks/use-profile";

type Role = "PLATFORM_ADMIN" | "INSTRUCTOR";

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  roles?: Role[];
  children?: NavItem[];
}

interface NavGroup {
  label: string;
  icon: React.ReactNode;
  items: NavItem[];
}

const ADMIN_NAV_GROUPS: NavGroup[] = [
  {
    label: "Overview",
    icon: <LayoutDashboard className="h-4 w-4" />,
    items: [
      {
        label: "Dashboard",
        href: "/admin/dashboard",
        icon: <LayoutDashboard className="h-4 w-4" />,
      },
      {
        label: "Reports",
        href: "/admin/reports",
        icon: <BarChart3 className="h-4 w-4" />,
      },
    ],
  },
  {
    label: "Learning",
    icon: <GraduationCap className="h-4 w-4" />,
    items: [
      {
        label: "Courses",
        href: "/admin/courses",
        icon: <PlayCircle className="h-4 w-4" />,
        children: [
          {
            label: "All courses",
            href: "/admin/courses",
            icon: <PlayCircle className="h-4 w-4" />,
          },
          {
            label: "Live batches",
            href: "/admin/courses?delivery=LIVE",
            icon: <Radio className="h-4 w-4" />,
          },
          {
            label: "Approve courses",
            href: "/admin/courses/review",
            icon: <ClipboardCheck className="h-4 w-4" />,
          },
          {
            label: "Reviews and ratings",
            href: "/admin/courses/ratings",
            icon: <Star className="h-4 w-4" />,
          },
          {
            label: "Languages",
            href: "/admin/course-languages",
            icon: <Languages className="h-4 w-4" />,
          },
          {
            label: "Levels",
            href: "/admin/course-levels",
            icon: <SignalHigh className="h-4 w-4" />,
          },
        ],
      },
      {
        label: "Categories",
        href: "/admin/categories",
        icon: <Layers className="h-4 w-4" />,
      },
      {
        label: "Certificate",
        href: "/admin/certificates",
        icon: <ScrollText className="h-4 w-4" />,
      },
      {
        label: "Coding problems",
        href: "/admin/coding",
        icon: <Code2 className="h-4 w-4" />,
      },
    ],
  },
  {
    label: "People",
    icon: <Users className="h-4 w-4" />,
    items: [
      {
        label: "Users",
        href: "/admin/users",
        icon: <Users className="h-4 w-4" />,
      },
      {
        label: "Admins",
        href: "/admin/admins",
        icon: <Users className="h-4 w-4" />,
      },
      {
        label: "Roles & permissions",
        href: "/admin/admin-roles",
        icon: <Shield className="h-4 w-4" />,
      },
      {
        label: "Instructor badges",
        href: "/admin/badges",
        icon: <Award className="h-4 w-4" />,
      },
      {
        label: "Companies",
        href: "/admin/companies",
        icon: <Building2 className="h-4 w-4" />,
      },
    ],
  },
  {
    label: "Commerce",
    icon: <CreditCard className="h-4 w-4" />,
    items: [
      {
        label: "Payments",
        href: "/admin/payments",
        icon: <CreditCard className="h-4 w-4" />,
      },
      {
        label: "Manual enrolment",
        href: "/admin/manual-enrollment",
        icon: <UserPlus className="h-4 w-4" />,
      },
    ],
  },
  {
    label: "CMS",
    icon: <Layout className="h-4 w-4" />,
    items: [
      {
        label: "Landing page",
        href: "/admin/landing",
        icon: <Layout className="h-4 w-4" />,
      },
      {
        label: "Home sections",
        href: "/admin/home-sections",
        icon: <Blocks className="h-4 w-4" />,
      },
      {
        label: "Menu builder",
        href: "/admin/menu-builder",
        icon: <MenuIcon className="h-4 w-4" />,
      },
      {
        label: "Page builder",
        href: "/admin/page-builder",
        icon: <Layout className="h-4 w-4" />,
      },
      {
        label: "Blog posts",
        href: "/admin/blog/posts",
        icon: <Newspaper className="h-4 w-4" />,
      },
      {
        label: "Blog categories",
        href: "/admin/blog/categories",
        icon: <FileText className="h-4 w-4" />,
      },
      {
        label: "Brands",
        href: "/admin/brands",
        icon: <Sparkles className="h-4 w-4" />,
      },
      {
        label: "Social links",
        href: "/admin/social-links",
        icon: <Send className="h-4 w-4" />,
      },
    ],
  },
  {
    label: "Settings",
    icon: <Settings className="h-4 w-4" />,
    items: [
      {
        label: "Settings",
        href: "/admin/settings",
        icon: <Settings className="h-4 w-4" />,
      },
      {
        label: "Site theme",
        href: "/admin/themes",
        icon: <Palette className="h-4 w-4" />,
      },
      {
        label: "Moderation",
        href: "/admin/moderation",
        icon: <Shield className="h-4 w-4" />,
      },
      {
        label: "My profile",
        href: "/admin/profile",
        icon: <User className="h-4 w-4" />,
      },
      {
        label: "Sign-in and security",
        href: "/admin/profile?tab=security",
        icon: <ShieldCheck className="h-4 w-4" />,
      },
    ],
  },
];

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = useAuthStore();
  useSyncAuthFromProfile();
  const role = user?.role as Role | undefined;
  const isInstructor = role === "INSTRUCTOR";

  return (
    <DashboardLayout
      showSidebar
      sidebarItems={isInstructor ? INSTRUCTOR_NAV_ITEMS : []}
      sidebarGroups={isInstructor ? undefined : ADMIN_NAV_GROUPS}
      showNavbar={false}
    >
      {children}
    </DashboardLayout>
  );
}
