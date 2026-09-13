"use client";

import { ADMIN_NAV_GROUPS } from "@/components/layout/admin-nav";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { INSTRUCTOR_NAV_ITEMS } from "@/components/layout/instructor-navigation";
import { useSyncAuthFromProfile } from "@/features/profile/hooks/use-profile";
import { useAuthStore } from "@/lib/store/auth-store";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = useAuthStore();
  useSyncAuthFromProfile();
  const isInstructor = user?.role === "INSTRUCTOR";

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
