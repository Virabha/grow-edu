"use client";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { ReactNode, useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  LogOut,
  Moon,
  Sun,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSidebar } from "@/components/ui/sidebar-provider";
import { signOut } from "@/lib/auth/sign-out";
import { useQueryClient } from "@tanstack/react-query";
import { useTheme } from "next-themes";
import { SidebarNotificationsItem } from "@/features/notifications/components/sidebar-notifications-item";
import { dashboardForRole } from "@/lib/auth/access";
import { useAuthStore } from "@/lib/store/auth-store";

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

interface ModernSidebarProps {
  items: SidebarItem[];
  groups?: NavGroup[];
  className?: string;
}

const SIDEBAR_WIDTH = 232;
const SIDEBAR_WIDTH_COLLAPSED = 60;
const STORAGE_KEY = "sidebar-open-groups";

function readStoredGroups(): Record<string, boolean> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (
      parsed === null ||
      typeof parsed !== "object" ||
      Array.isArray(parsed)
    ) {
      return {};
    }
    const result: Record<string, boolean> = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof v === "boolean") {
        result[k] = v;
      }
    }
    return result;
  } catch {
    return {};
  }
}

function persistGroups(state: Record<string, boolean>): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    return;
  }
}

export function ModernSidebar({ items, groups, className }: ModernSidebarProps) {
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const { setTheme, resolvedTheme } = useTheme();
  const { collapsed, toggleCollapsed } = useSidebar();
  const { user } = useAuthStore();
  const homeHref = user ? dashboardForRole(user.role) : "/";
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  // Keep first render empty so SSR HTML matches hydration; restore after mount.
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const stored = readStoredGroups();
    if (!groups) {
      setOpenGroups(stored);
      return;
    }

    const matches = (item: SidebarItem): boolean =>
      pathname === item.href ||
      (item.href !== "/" && pathname.startsWith(item.href + "/")) ||
      (item.children ?? []).some(matches);

    const updates: Record<string, boolean> = {};
    for (const group of groups) {
      if (group.items.some(matches)) {
        updates[group.label] = true;
      }
    }

    const next = { ...stored, ...updates };
    setOpenGroups(next);
    if (Object.keys(updates).length > 0) persistGroups(next);
  }, [pathname, groups]);

  const handleLogout = () => {
    void signOut(queryClient);
  };

  const toggleTheme = () =>
    setTheme(resolvedTheme === "dark" ? "light" : "dark");

  const collectHrefs = (navItems: SidebarItem[]): string[] =>
    navItems.flatMap((item) => [
      item.href,
      ...(item.children ? collectHrefs(item.children) : []),
    ]);

  const allHrefs = [
    ...collectHrefs(items),
    ...(groups?.flatMap((group) => collectHrefs(group.items)) ?? []),
  ];

  // Exact match wins; prefix match only when no more-specific nav href matches
  // (avoids "/admin/courses" lighting up on "/admin/courses/review").
  const isActive = (href: string) => {
    if (!pathname) return false;
    if (pathname === href) return true;
    if (href === "/" || !pathname.startsWith(`${href}/`)) return false;
    return !allHrefs.some(
      (other) =>
        other !== href &&
        other.length > href.length &&
        (pathname === other || pathname.startsWith(`${other}/`)),
    );
  };

  const toggleGroup = (label: string) => {
    setOpenGroups((prev) => {
      const next = { ...prev, [label]: !prev[label] };
      persistGroups(next);
      return next;
    });
  };

  const Brand = ({ minimal = false }: { minimal?: boolean }) => (
    <Link
      href={homeHref}
      className="flex items-center gap-2.5 overflow-hidden"
      onClick={() => setMobileOpen(false)}
    >
      <Image
        src="/logo.png"
        alt="grotutor"
        width={32}
        height={32}
        className="size-8 shrink-0 rounded-md object-cover"
        priority
      />
      {!minimal && (
        <span className="truncate text-sm font-semibold tracking-tight text-foreground">
          grotutor
        </span>
      )}
    </Link>
  );

  const NavItem = ({ item }: { item: SidebarItem }) => {
    if (item.children && item.children.length > 0 && !collapsed) {
      return <NavItemWithChildren item={item} />;
    }
    const active = isActive(item.href);
    return (
      <Link
        href={item.href}
        onClick={() => setMobileOpen(false)}
        title={collapsed ? item.label : undefined}
        className={cn(
          "group relative flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[13px] font-medium transition-colors",
          active
            ? "bg-primary text-primary-foreground"
            : "text-muted-foreground hover:bg-muted hover:text-foreground",
          collapsed && "justify-center px-0",
        )}
      >
        {item.icon && (
          <span className="flex size-4 shrink-0 items-center justify-center">
            {item.icon}
          </span>
        )}
        {!collapsed && (
          <>
            <span className="flex-1 truncate">{item.label}</span>
            {item.badge != null && (
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 text-[10px] font-medium tabular-nums",
                  active
                    ? "bg-background/15 text-background"
                    : "bg-muted text-muted-foreground",
                )}
              >
                {item.badge}
              </span>
            )}
          </>
        )}
      </Link>
    );
  };

  const NavItemWithChildren = ({ item }: { item: SidebarItem }) => {
    const submenuId = `nav-sub-${item.label.replace(/[^a-z0-9]/gi, "-").toLowerCase()}`;
    const children = item.children ?? [];
    const hasActiveChild = children.some((child) => isActive(child.href));
    const isOpen = openGroups[submenuId] ?? hasActiveChild;

    return (
      <div>
        <button
          type="button"
          onClick={() => toggleGroup(submenuId)}
          aria-expanded={isOpen}
          aria-controls={submenuId}
          className={cn(
            "group relative flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            hasActiveChild
              ? "text-foreground"
              : "text-muted-foreground hover:bg-muted hover:text-foreground",
          )}
        >
          {item.icon && (
            <span className="flex size-4 shrink-0 items-center justify-center">
              {item.icon}
            </span>
          )}
          <span className="flex-1 truncate text-left">{item.label}</span>
          <ChevronDown
            className={cn(
              "size-3.5 shrink-0 transition-transform duration-200",
              isOpen && "rotate-180",
            )}
          />
        </button>
        <AnimatePresence initial={false}>
          {isOpen && (
            <motion.div
              id={submenuId}
              role="group"
              aria-label={item.label}
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.18, ease: "easeInOut" }}
              className="overflow-hidden"
            >
              <div className="ml-3 mt-0.5 space-y-0.5 border-l border-border pl-2 pb-1">
                {children.map((child) => (
                  <NavItem key={child.href} item={child} />
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  };

  const NavGroupSection = ({ group }: { group: NavGroup }) => {
    const groupId = `nav-group-${group.label.replace(/[^a-z0-9]/gi, "-").toLowerCase()}`;
    const isOpen = openGroups[group.label] ?? false;
    const anyActive = (item: SidebarItem): boolean =>
      isActive(item.href) || (item.children ?? []).some(anyActive);
    const hasActive = group.items.some(anyActive);

    if (collapsed) {
      const flat = group.items.flatMap((item) =>
        item.children && item.children.length > 0 ? item.children : [item],
      );
      return (
        <>
          {flat.map((item) => (
            <NavItem key={item.href} item={item} />
          ))}
        </>
      );
    }

    if (group.items.length <= 1) {
      return (
        <>
          {group.items.map((item) => (
            <NavItem key={item.href} item={item} />
          ))}
        </>
      );
    }

    return (
      <div>
        <button
          type="button"
          onClick={() => toggleGroup(group.label)}
          aria-expanded={isOpen}
          aria-controls={groupId}
          className={cn(
            "flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            hasActive
              ? "text-foreground"
              : "text-muted-foreground hover:bg-muted hover:text-foreground",
          )}
        >
          <span className="flex size-4 shrink-0 items-center justify-center">
            {group.icon}
          </span>
          <span className="flex-1 truncate text-left uppercase tracking-widest text-[10px]">
            {group.label}
          </span>
          <ChevronDown
            className={cn(
              "size-3.5 shrink-0 transition-transform duration-200",
              isOpen && "rotate-180",
            )}
          />
        </button>
        <AnimatePresence initial={false}>
          {isOpen && (
            <motion.div
              id={groupId}
              role="group"
              aria-label={group.label}
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.18, ease: "easeInOut" }}
              className="overflow-hidden"
            >
              <div className="ml-2.5 mt-0.5 space-y-0.5 border-l border-border pl-2.5 pb-1">
                {group.items.map((item) => (
                  <NavItem key={item.href} item={item} />
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  };

  const SidebarContent = () => (
    <div className="relative flex h-full min-h-0 flex-col overflow-visible">
      <div
        className={cn(
          "relative z-50 flex shrink-0 items-center overflow-visible border-b border-border bg-card py-2.5",
          collapsed ? "justify-center px-1.5" : "px-3",
        )}
      >
        <Brand minimal={collapsed} />
        <button
          type="button"
          onClick={toggleCollapsed}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="absolute top-1/2 right-0 z-50 hidden size-6 -translate-y-1/2 translate-x-1/2 items-center justify-center overflow-visible rounded-md border border-border bg-background text-foreground shadow-sm hover:bg-muted lg:flex"
        >
          {collapsed ? (
            <ChevronRight className="size-3.5" />
          ) : (
            <ChevronLeft className="size-3.5" />
          )}
        </button>
      </div>

      <nav className="min-h-0 flex-1 space-y-0.5 overflow-y-auto px-2 py-3 scrollbar-hide">
        {groups
          ? groups.map((group) => (
              <NavGroupSection key={group.label} group={group} />
            ))
          : items.map((item) => <NavItem key={item.href} item={item} />)}
      </nav>

      <div className="shrink-0 border-t border-border bg-card px-1.5 py-2">
        <motion.div
          layout
          className={cn(
            "flex items-center gap-1.5",
            collapsed ? "flex-col justify-center" : "flex-row justify-start",
          )}
          animate={{ opacity: 1 }}
          initial={false}
          transition={{ duration: 0.25, ease: "easeInOut" }}
        >
          <SidebarNotificationsItem collapsed={collapsed} />
          <motion.div
            layout
            transition={{ duration: 0.25, ease: "easeInOut" }}
            className="shrink-0"
          >
            <button
              type="button"
              onClick={toggleTheme}
              title={
                mounted && resolvedTheme === "dark" ? "Light mode" : "Dark mode"
              }
              aria-label={
                mounted && resolvedTheme === "dark" ? "Light mode" : "Dark mode"
              }
              className="flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {mounted && resolvedTheme === "dark" ? (
                <Sun className="size-4" />
              ) : (
                <Moon className="size-4" />
              )}
            </button>
          </motion.div>
          <motion.div
            layout
            transition={{ duration: 0.25, ease: "easeInOut" }}
            className="shrink-0"
          >
            <button
              type="button"
              onClick={handleLogout}
              title="Sign out"
              aria-label="Sign out"
              className="flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <LogOut className="size-4" />
            </button>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        aria-label={mobileOpen ? "Close menu" : "Open menu"}
        className="fixed left-2 top-2 z-50 size-9 rounded-md border border-border bg-background/85 shadow-sm backdrop-blur-md hover:bg-background lg:hidden"
        onClick={() => setMobileOpen(!mobileOpen)}
      >
        {mobileOpen ? <X className="size-4" /> : <Menu className="size-4" />}
      </Button>

      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-40 bg-foreground/40 backdrop-blur-sm lg:hidden"
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.3, ease: "easeInOut" }}
              className="fixed left-0 top-0 z-50 h-dvh w-[260px] overflow-hidden border-r border-border bg-card shadow-2xl lg:hidden"
            >
              <SidebarContent />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <motion.aside
        animate={{
          width: collapsed ? SIDEBAR_WIDTH_COLLAPSED : SIDEBAR_WIDTH,
        }}
        transition={{ duration: 0.25, ease: "easeInOut" }}
        className={cn(
          "fixed left-0 top-0 z-50 hidden h-dvh overflow-visible border-r border-border bg-card lg:block",
          className,
        )}
      >
        <SidebarContent />
      </motion.aside>
    </>
  );
}
