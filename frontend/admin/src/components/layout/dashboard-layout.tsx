"use client";
import { ReactNode } from "react";
import { Navbar } from "./navbar";
import { Footer } from "./footer";
import { ModernSidebar } from "./modern-sidebar";
import { cn } from "@/lib/utils";
import { SidebarProvider, useSidebar } from "@/components/ui/sidebar-provider";

interface SidebarItem {
  label: string;
  href: string;
  icon?: ReactNode;
  badge?: string | number;
  children?: SidebarItem[];
}

interface NavGroup {
  label: string;
  icon: ReactNode;
  items: SidebarItem[];
}

interface DashboardLayoutProps {
  children: ReactNode;
  showNavbar?: boolean;
  showFooter?: boolean;
  showSidebar?: boolean;
  customNavbar?: ReactNode;
  sidebarItems?: SidebarItem[];
  sidebarGroups?: NavGroup[];
}

function DashboardLayoutContent({
  children,
  showNavbar = true,
  customNavbar,
  showFooter = false,
  showSidebar = false,
  sidebarItems = [],
  sidebarGroups,
}: DashboardLayoutProps) {
  const { collapsed } = useSidebar();
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      {showNavbar && (customNavbar || <Navbar />)}
      <div
        className={cn("flex min-h-0 flex-1", showNavbar && "pt-12 sm:pt-14")}
      >
        {showSidebar && (
          <ModernSidebar items={sidebarItems} groups={sidebarGroups} />
        )}
        <main
          className={cn(
            "flex min-h-0 flex-1 flex-col transition-all duration-300 w-full max-w-full overflow-x-hidden",
            showSidebar && (collapsed ? "lg:ml-[60px]" : "lg:ml-[232px]"),
          )}
        >
          <div className="flex min-h-0 flex-1 flex-col w-full max-w-full">
            {children}
          </div>
        </main>
      </div>
      {showFooter && <Footer />}
    </div>
  );
}

export function DashboardLayout(props: DashboardLayoutProps) {
  return (
    <SidebarProvider>
      <DashboardLayoutContent {...props} />
    </SidebarProvider>
  );
}
