"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Compass,
  House,
  LayoutDashboard,
  Library,
  LogOut,
  Newspaper,
  Receipt,
  Settings,
  UserRound,
} from "lucide-react";
import { NotificationBell } from "@/components/notification-bell";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { MegaCategory } from "@/components/landing/header-mega";

type SheetId = "discover" | "library" | "you";

type SheetRow = {
  href?: string;
  label: string;
  hint?: string;
  icon?: ReactNode;
  imageUrl?: string | null;
  children?: SheetRow[];
  section?: string;
};

function isActivePath(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function hideOnPath(pathname: string) {
  return pathname.includes("/learn") || /^\/coding\/[^/]+$/.test(pathname);
}

const spring = { type: "spring" as const, stiffness: 420, damping: 36 };

export function LearnerMobileNav({
  isLoggedIn,
  userName,
  userEmail,
  userInitials,
  categories,
  onLogout,
}: {
  isLoggedIn: boolean;
  userName: string;
  userEmail: string;
  userInitials: string;
  categories: MegaCategory[];
  onLogout: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [sheet, setSheet] = useState<SheetId | null>(null);
  const [stack, setStack] = useState<SheetRow | null>(null);

  useEffect(() => {
    setSheet(null);
    setStack(null);
  }, [pathname]);

  useEffect(() => {
    if (!sheet) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setSheet(null);
        setStack(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [sheet]);

  if (hideOnPath(pathname)) return null;

  const browseRows: SheetRow[] = [
    {
      href: "/batches",
      label: "Live batches",
      hint: "Cohorts and schedules",
      icon: <Compass className="size-4" />,
      section: "Browse",
    },
    {
      href: "/courses",
      label: "Courses",
      hint: "Self-paced catalogue",
      icon: <BookOpen className="size-4" />,
      section: "Browse",
    },
    {
      href: "/instructors",
      label: "Instructors",
      hint: "People teaching here",
      icon: <UserRound className="size-4" />,
      section: "Browse",
    },
  ];

  const categoryRows: SheetRow[] = categories.map((cat) => {
    const children = (cat.children ?? []).map((sub) => ({
      href: `/courses?category=${sub.categoryId}`,
      label: sub.name,
      imageUrl: sub.imageUrl,
    }));
    return {
      href: `/courses?category=${cat.categoryId}`,
      label: cat.name,
      imageUrl: cat.imageUrl,
      section: "Categories",
      ...(children.length > 0 ? { children } : {}),
    };
  });

  const discoverRows: SheetRow[] = [...browseRows, ...categoryRows];

  const libraryRows: SheetRow[] = [
    { href: "/my-courses", label: "My courses", icon: <BookOpen className="size-4" /> },
    { href: "/my-batches", label: "My batches", icon: <Library className="size-4" /> },
    { href: "/plan", label: "Study plan", icon: <LayoutDashboard className="size-4" /> },
  ];

  const youRows: SheetRow[] = isLoggedIn
    ? [
        { href: "/profile", label: "Profile", icon: <Settings className="size-4" /> },
        { href: "/orders", label: "Order history", icon: <Receipt className="size-4" /> },
      ]
    : [];

  const homeHref = isLoggedIn ? "/dashboard" : "/";
  const homeActive = isLoggedIn
    ? isActivePath(pathname, "/dashboard")
    : pathname === "/";
  const discoverActive =
    isActivePath(pathname, "/batches") ||
    isActivePath(pathname, "/courses") ||
    isActivePath(pathname, "/instructors");
  const libraryActive =
    isActivePath(pathname, "/my-courses") ||
    isActivePath(pathname, "/my-batches") ||
    isActivePath(pathname, "/plan");
  const youActive =
    isActivePath(pathname, "/profile") || isActivePath(pathname, "/orders");
  const blogActive = isActivePath(pathname, "/blog");

  const toggleSheet = (id: SheetId) => {
    setStack(null);
    setSheet((current) => (current === id ? null : id));
  };

  const close = () => {
    setSheet(null);
    setStack(null);
  };

  const go = (href: string) => {
    close();
    router.push(href);
  };

  const rows =
    stack?.children ??
    (sheet === "discover" ? discoverRows : sheet === "library" ? libraryRows : youRows);
  const title =
    stack?.label ??
    (sheet === "discover" ? "Discover" : sheet === "library" ? "Library" : "You");

  const tabs = [
    {
      id: "home",
      label: "Home",
      icon: isLoggedIn ? LayoutDashboard : House,
      active: homeActive && !sheet,
      onClick: () => {
        close();
        router.push(homeHref);
      },
    },
    {
      id: "discover",
      label: "Discover",
      icon: Compass,
      active: discoverActive || sheet === "discover",
      onClick: () => toggleSheet("discover"),
    },
    ...(isLoggedIn
      ? [
          {
            id: "library",
            label: "Library",
            icon: Library,
            active: libraryActive || sheet === "library",
            onClick: () => toggleSheet("library"),
          },
        ]
      : [
          {
            id: "blog",
            label: "Blog",
            icon: Newspaper,
            active: blogActive && !sheet,
            onClick: () => {
              close();
              router.push("/blog");
            },
          },
        ]),
    {
      id: "you",
      label: "You",
      icon: UserRound,
      active: youActive || sheet === "you",
      onClick: () => toggleSheet("you"),
    },
  ];

  return (
    <div className="lg:hidden">
      <AnimatePresence>
        {sheet ? (
          <>
            <motion.button
              type="button"
              aria-label="Close menu"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-40 bg-foreground/25 backdrop-blur-[2px]"
              onClick={close}
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={title}
              initial={{ y: 28, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 24, opacity: 0 }}
              transition={spring}
              className="fixed inset-x-3 z-50 flex max-h-[min(34rem,70dvh)] flex-col overflow-hidden rounded-[1.35rem] border border-border/80 bg-card/95 shadow-[0_24px_80px_-24px_rgba(0,0,0,0.45)] backdrop-blur-2xl"
              style={{
                bottom:
                  "calc(4.35rem + max(0.75rem, env(safe-area-inset-bottom)))",
              }}
            >
              <div className="flex justify-center pt-2.5">
                <span className="h-1 w-10 rounded-full bg-muted-foreground/25" />
              </div>
              <div className="flex items-center gap-1 px-3 pb-2 pt-1">
                {stack ? (
                  <button
                    type="button"
                    aria-label="Back"
                    onClick={() => setStack(null)}
                    className="grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    <ChevronLeft className="size-4" />
                  </button>
                ) : null}
                <p className="px-1 text-[15px] font-semibold tracking-tight">{title}</p>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
                {sheet === "you" && !stack ? (
                  <YouIntro
                    isLoggedIn={isLoggedIn}
                    userName={userName}
                    userEmail={userEmail}
                    userInitials={userInitials}
                    onClose={close}
                  />
                ) : null}
                <ul className="space-y-0.5">
                  {rows.map((row, index) => {
                    const nested = Boolean(row.children?.length);
                    const active = row.href ? isActivePath(pathname, row.href) : false;
                    const showSection =
                      !stack &&
                      Boolean(row.section) &&
                      row.section !== rows[index - 1]?.section;
                    return (
                      <li key={`${row.label}-${row.href ?? "group"}`}>
                        {showSection ? (
                          <p className="px-2.5 pb-1 pt-2 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                            {row.section}
                          </p>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => {
                            if (nested) {
                              setStack(row);
                              return;
                            }
                            if (row.href) go(row.href);
                          }}
                          className={cn(
                            "flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-left transition-colors",
                            active ? "bg-muted" : "hover:bg-muted/70",
                          )}
                        >
                          <RowMedia row={row} />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-medium">
                              {row.label}
                            </span>
                            {row.hint ? (
                              <span className="block truncate text-[11px] text-muted-foreground">
                                {row.hint}
                              </span>
                            ) : null}
                          </span>
                          {nested ? (
                            <ChevronRight className="size-4 shrink-0 text-muted-foreground/70" />
                          ) : null}
                        </button>
                      </li>
                    );
                  })}
                </ul>
                {sheet === "you" && !stack && isLoggedIn ? (
                  <div className="mt-2 border-t border-border/70 pt-2">
                    <div className="flex items-center justify-between rounded-xl px-2 py-1">
                      <span className="text-sm text-muted-foreground">Appearance</span>
                      <ThemeToggle />
                    </div>
                    <button
                      type="button"
                      onClick={onLogout}
                      className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-sm text-destructive hover:bg-destructive/10"
                    >
                      <span className="grid size-8 place-items-center rounded-lg bg-destructive/10">
                        <LogOut className="size-4" />
                      </span>
                      Sign out
                    </button>
                  </div>
                ) : null}
              </div>
            </motion.div>
          </>
        ) : null}
      </AnimatePresence>

      <nav
        aria-label="Primary"
        className="fixed inset-x-3 z-50 border border-border/80 bg-background/80 shadow-[0_12px_40px_-16px_rgba(0,0,0,0.4)] backdrop-blur-2xl"
        style={{
          bottom: "max(0.75rem, env(safe-area-inset-bottom))",
          borderRadius: "1.35rem",
        }}
      >
        <div className="flex h-[3.6rem] items-stretch px-1">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                aria-current={tab.active ? "page" : undefined}
                aria-expanded={
                  tab.id === "discover" || tab.id === "library" || tab.id === "you"
                    ? sheet === tab.id
                    : undefined
                }
                onClick={tab.onClick}
                className="relative flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5"
              >
                {tab.active ? (
                  <motion.span
                    layoutId="learner-dock-pill"
                    className="absolute inset-x-1.5 top-1.5 h-7 rounded-full bg-foreground/10"
                    transition={spring}
                  />
                ) : null}
                <Icon
                  className={cn(
                    "relative size-[18px]",
                    tab.active ? "text-foreground" : "text-muted-foreground",
                  )}
                />
                <span
                  className={cn(
                    "relative max-w-full truncate text-[10px] font-medium tracking-tight",
                    tab.active ? "text-foreground" : "text-muted-foreground",
                  )}
                >
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

function RowMedia({ row }: { row: SheetRow }) {
  if (row.imageUrl) {
    return (
      <Image
        src={row.imageUrl}
        alt=""
        width={32}
        height={32}
        className="size-8 shrink-0 rounded-lg object-cover"
      />
    );
  }
  return (
    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
      {row.icon ?? <BookOpen className="size-4" />}
    </span>
  );
}

function YouIntro({
  isLoggedIn,
  userName,
  userEmail,
  userInitials,
  onClose,
}: {
  isLoggedIn: boolean;
  userName: string;
  userEmail: string;
  userInitials: string;
  onClose: () => void;
}) {
  if (!isLoggedIn) {
    return (
      <div className="mb-2 space-y-2 px-1 pb-2">
        <p className="px-1 text-sm text-muted-foreground">
          Sign in to pick up your courses, batches, and study plan.
        </p>
        <div className="flex gap-2">
          <Button variant="outline" className="h-10 flex-1 rounded-xl" asChild>
            <Link href="/login" onClick={onClose}>
              Sign in
            </Link>
          </Button>
          <Button className="h-10 flex-1 rounded-xl" asChild>
            <Link href="/register" onClick={onClose}>
              Enroll
            </Link>
          </Button>
        </div>
        <div className="flex items-center justify-between rounded-xl px-2 py-1">
          <span className="text-sm text-muted-foreground">Appearance</span>
          <ThemeToggle />
        </div>
      </div>
    );
  }

  return (
    <div className="mb-2 px-1 pb-1">
      <div className="flex items-center gap-3 rounded-xl bg-muted/60 px-3 py-2.5">
        <span className="grid size-10 place-items-center rounded-full bg-primary font-mono text-xs font-bold text-primary-foreground">
          {userInitials}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{userName}</p>
          <p className="truncate font-mono text-[11px] text-muted-foreground">
            {userEmail}
          </p>
        </div>
        <NotificationBell />
      </div>
    </div>
  );
}
