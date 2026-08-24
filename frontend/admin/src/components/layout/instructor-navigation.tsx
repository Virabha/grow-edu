import {
  CalendarClock,
  ClipboardList,
  Code2,
  GraduationCap,
  Layers3,
  LayoutDashboard,
  ShieldCheck,
  User,
} from "lucide-react";

export const INSTRUCTOR_NAV_ITEMS = [
  {
    label: "Dashboard",
    href: "/instructor/dashboard",
    icon: <LayoutDashboard className="h-4 w-4" />,
  },
  {
    label: "Batches & content",
    href: "/instructor/batches",
    icon: <Layers3 className="h-4 w-4" />,
  },
  {
    label: "Classes",
    href: "/instructor/classes",
    icon: <CalendarClock className="h-4 w-4" />,
  },
  {
    label: "Course library",
    href: "/instructor/courses",
    icon: <GraduationCap className="h-4 w-4" />,
  },
  {
    label: "Coding questions",
    href: "/admin/coding",
    icon: <Code2 className="h-4 w-4" />,
  },
  {
    label: "Assignments",
    href: "/instructor/assignments",
    icon: <ClipboardList className="h-4 w-4" />,
  },
  {
    label: "Profile",
    href: "/instructor/profile",
    icon: <User className="h-4 w-4" />,
  },
  {
    label: "Sign-in and security",
    href: "/instructor/profile?tab=security",
    icon: <ShieldCheck className="h-4 w-4" />,
  },
];
