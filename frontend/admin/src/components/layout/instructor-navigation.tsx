import {
  CalendarClock,
  Bell,
  ClipboardList,
  Code2,
  GraduationCap,
  LayoutDashboard,
  User,
} from "lucide-react";

export const INSTRUCTOR_NAV_ITEMS = [
  {
    label: "Dashboard",
    href: "/instructor/dashboard",
    icon: <LayoutDashboard className="h-4 w-4" />,
  },
  {
    label: "Courses",
    href: "/instructor/courses",
    icon: <GraduationCap className="h-4 w-4" />,
  },
  {
    label: "Classes",
    href: "/instructor/classes",
    icon: <CalendarClock className="h-4 w-4" />,
  },
  {
    label: "Coding questions",
    href: "/instructor/coding",
    icon: <Code2 className="h-4 w-4" />,
  },
  {
    label: "Assignments",
    href: "/instructor/assignments",
    icon: <ClipboardList className="h-4 w-4" />,
  },
  {
    label: "Notifications",
    href: "/instructor/notifications",
    icon: <Bell className="h-4 w-4" />,
  },
  {
    label: "Profile",
    href: "/instructor/profile",
    icon: <User className="h-4 w-4" />,
  },
];
