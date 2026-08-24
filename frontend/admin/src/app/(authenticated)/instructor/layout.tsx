"use client";
import { PropsWithChildren } from "react";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { INSTRUCTOR_NAV_ITEMS } from "@/components/layout/instructor-navigation";
import { useSyncAuthFromProfile } from "@/features/profile/hooks/use-profile";

export default function InstructorLayout({ children }: PropsWithChildren) {
  useSyncAuthFromProfile();
  return (
    <DashboardLayout
      showSidebar
      sidebarItems={INSTRUCTOR_NAV_ITEMS}
      showNavbar={false}
    >
      {children}
    </DashboardLayout>
  );
}
