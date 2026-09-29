"use client";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { useSyncAuthFromProfile } from "@/features/profile/hooks/use-profile";
import { GraduationCap, LayoutDashboard, MoreHorizontal, Settings, Users } from "lucide-react";

const sidebarItems = [
  { label: "Dashboard", href: "/corporate/dashboard", icon: <LayoutDashboard className="h-4 w-4" /> },
  { label: "Users", href: "/corporate/users", icon: <Users className="h-4 w-4" /> },
  { label: "Enrolments", href: "/corporate/enrollments", icon: <GraduationCap className="h-4 w-4" /> },
  { label: "Batches", href: "/corporate/batches", icon: <GraduationCap className="h-4 w-4" /> },
  {
    label: "More",
    href: "/corporate/settings",
    icon: <MoreHorizontal className="h-4 w-4" />,
    children: [
      { label: "Settings", href: "/corporate/settings", icon: <Settings className="h-4 w-4" /> },
    ],
  },
];

export default function CorporateLayout({ children }: { children: React.ReactNode }) {
  useSyncAuthFromProfile();
  return (
    <DashboardLayout showSidebar sidebarItems={sidebarItems} showNavbar={false}>
      {children}
    </DashboardLayout>
  );
}
