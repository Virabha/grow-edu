"use client";
import { ReactNode, useEffect } from "react";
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

  // Keep document from growing a second scrollbar; page content scrolls inside PageLayout.
  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const prevHtml = html.style.overflow;
    const prevBody = body.style.overflow;
    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    return () => {
      html.style.overflow = prevHtml;
      body.style.overflow = prevBody;
    };
  }, []);

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-background">
      {showNavbar && (customNavbar || <Navbar />)}
      <div
        className={cn("flex min-h-0 flex-1", showNavbar && "pt-12 sm:pt-14")}
      >
        {showSidebar && (
          <ModernSidebar items={sidebarItems} groups={sidebarGroups} />
        )}
        <main
          className={cn(
            "flex min-h-0 flex-1 flex-col transition-all duration-300 w-full max-w-full overflow-hidden",
            showSidebar && (collapsed ? "lg:ml-[60px]" : "lg:ml-[232px]"),
            showSidebar &&
              "pb-[calc(3.5rem+env(safe-area-inset-bottom))] lg:pb-0",
          )}
        >
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden w-full max-w-full">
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
