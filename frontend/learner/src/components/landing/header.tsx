"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  X,
  Menu,
  Search,
  LogOut,
  BookOpen,
  Receipt,
  Settings,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useCategories } from "@/lib/hooks/use-categories";
import { useBatches } from "@/lib/hooks/use-batches";
import { useAuthStore } from "@/lib/store/auth-store";
import { signOut } from "@/lib/auth/sign-out";
import { NotificationBell } from "@/components/notification-bell";
import { ThemeToggle } from "@/components/theme-toggle";
import { HeaderDrawer } from "@/components/landing/header-drawer";
import { HeaderNav } from "@/components/landing/header-nav";
import { pressClass } from "@/components/catalog/catalog-ui";

const MEGA_MENU_CATEGORY_COUNT = 6;

function isNavActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

const GUEST_PRIMARY = [
  { href: "/", label: "Home" },
  { href: "/batches", label: "Batches" },
  { href: "/courses", label: "Courses" },
  { href: "/blog", label: "Blog" },
] as const;

const LEARNER_PRIMARY = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/batches", label: "Batches" },
  { href: "/courses", label: "Courses" },
] as const;

const ACCOUNT_LINKS = [
  { href: "/my-courses", label: "My Courses", icon: BookOpen },
  { href: "/my-batches", label: "My Batches", icon: BookOpen },
  { href: "/plan", label: "Study Plan", icon: BookOpen },
  { href: "/orders", label: "Order history", icon: Receipt },
  { href: "/profile", label: "Profile settings", icon: Settings },
] as const;

const gutter =
  "px-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] sm:pl-[max(1rem,env(safe-area-inset-left))] sm:pr-[max(1rem,env(safe-area-inset-right))] lg:pl-[max(2rem,env(safe-area-inset-left))] lg:pr-[max(2rem,env(safe-area-inset-right))]";

export function Header() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isHydrated } = useAuthStore();

  const [menuOpen, setMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [coursesOpen, setCoursesOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [hoveredCategoryId, setHoveredCategoryId] = useState<string | null>(
    null,
  );

  const userMenuRef = useRef<HTMLDivElement>(null);

  // Match SSR (guest chrome) until persist rehydrates — avoids nav tree mismatches.
  const isLoggedIn = isHydrated && !!user;
  const primaryLinks = isLoggedIn ? LEARNER_PRIMARY : GUEST_PRIMARY;

  const { data: categories = [] } = useCategories();
  const mainCategories = categories.slice(0, MEGA_MENU_CATEGORY_COUNT);
  const activeCategoryId =
    hoveredCategoryId ?? mainCategories[0]?.categoryId ?? null;
  const activeCategory = mainCategories.find(
    (c) => c.categoryId === activeCategoryId,
  );
  const hasChildren = (activeCategory?.children?.length ?? 0) > 0;

  const { data: batchesData } = useBatches(
    {
      categoryId: activeCategoryId ?? undefined,
      limit: 8,
    },
    !!activeCategoryId && coursesOpen && !hasChildren,
  );
  const menuCourses = batchesData?.data ?? [];

  useEffect(() => {
    setMenuOpen(false);
    setCoursesOpen(false);
    setUserMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [menuOpen]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    router.push(q ? `/batches?search=${encodeURIComponent(q)}` : "/batches");
    setSearchQuery("");
    setMenuOpen(false);
  };

  const handleLogout = () => {
    setUserMenuOpen(false);
    setMenuOpen(false);
    void signOut();
  };

  const userInitials = user
    ? `${user.firstName?.[0] ?? ""}${user.lastName?.[0] ?? ""}`.toUpperCase() ||
      user.email.charAt(0).toUpperCase()
    : "";

  const mobileLinks = isLoggedIn
    ? [
        ...LEARNER_PRIMARY,
        ...ACCOUNT_LINKS.map(({ href, label }) => ({ href, label })),
      ]
    : [...GUEST_PRIMARY];

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-card pt-[env(safe-area-inset-top)]">
      <div
        className={cn(
          "site-header-row mx-auto flex h-14 max-w-[1400px] items-center gap-2 sm:gap-3",
          gutter,
        )}
      >
        <Link
          href="/"
          className="flex min-w-0 shrink-0 items-center gap-2"
          aria-label="grotutor Home"
        >
          <Image
            width={36}
            height={36}
            src="/logo.png"
            alt=""
            className="size-8 rounded-md object-cover"
            priority
          />
          <span className="hidden font-semibold text-foreground sm:inline lg:hidden xl:inline">
            grotutor
          </span>
        </Link>

        <HeaderNav
          pathname={pathname}
          links={primaryLinks}
          mega={{
            open: coursesOpen,
            setOpen: (open) => {
              setCoursesOpen(open);
              if (!open) setHoveredCategoryId(null);
            },
            mainCategories,
            activeCategoryId,
            activeCategory,
            hasChildren,
            menuCourses,
            onHoverCategory: setHoveredCategoryId,
          }}
        />

        <form
          onSubmit={handleSearch}
          role="search"
          className="relative min-w-0 w-full flex-1 sm:min-w-[16rem] lg:max-w-2xl"
        >
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search batches…"
            autoComplete="off"
            aria-label="Search batches"
            className="h-9 w-full min-w-0 rounded-md border border-border bg-background pl-9 pr-3 text-sm outline-none placeholder:text-muted-foreground focus:border-primary"
          />
        </form>

        <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
          <ThemeToggle compact />
          {isLoggedIn ? (
            <>
              <div className="hidden lg:block">
                <NotificationBell />
              </div>
              <div ref={userMenuRef} className="relative hidden lg:block">
                <button
                  type="button"
                  onClick={() => setUserMenuOpen((v) => !v)}
                  className={cn(
                    "flex items-center rounded-md px-1 py-1 hover:bg-muted",
                    pressClass,
                  )}
                  aria-expanded={userMenuOpen}
                >
                  <span className="flex size-8 items-center justify-center rounded-md bg-primary font-mono text-[11px] font-bold text-primary-foreground">
                    {userInitials}
                  </span>
                </button>
                {userMenuOpen ? (
                  <>
                    <button
                      type="button"
                      className="fixed inset-0 z-30 cursor-default"
                      aria-label="Close account menu"
                      onClick={() => setUserMenuOpen(false)}
                    />
                    <div className="absolute right-0 top-full z-40 mt-1 w-56 rounded-md border border-border bg-card p-1 shadow-lg">
                      <div className="mb-1 border-b border-border px-3 py-2">
                        <p className="truncate text-sm font-medium">
                          {user?.firstName} {user?.lastName}
                        </p>
                        <p className="truncate font-mono text-xs text-muted-foreground">
                          {user?.email}
                        </p>
                      </div>
                      {ACCOUNT_LINKS.map(({ href, label, icon: Icon }) => (
                        <Link
                          key={href}
                          href={href}
                          onClick={() => setUserMenuOpen(false)}
                          className="flex items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-muted"
                        >
                          <Icon className="size-4 text-muted-foreground" />
                          {label}
                        </Link>
                      ))}
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="mt-1 flex w-full items-center gap-2 rounded-md border-t border-border px-3 py-2 text-sm text-destructive hover:bg-destructive/10"
                      >
                        <LogOut className="size-4" />
                        Sign out
                      </button>
                    </div>
                  </>
                ) : null}
              </div>
            </>
          ) : (
            <div className="hidden items-center gap-0.5 lg:flex">
              <Link
                href="/login"
                className={cn(
                  "inline-flex h-9 items-center px-2 text-sm font-medium text-foreground hover:text-primary",
                  pressClass,
                )}
              >
                Sign in
              </Link>
              <Link
                href="/register"
                className={cn(
                  "inline-flex h-9 items-center rounded-md bg-primary px-3 text-sm font-semibold text-primary-foreground hover:opacity-90",
                  pressClass,
                )}
              >
                Enroll
              </Link>
            </div>
          )}

          <button
            type="button"
            data-mobile-nav
            onClick={() => setMenuOpen((v) => !v)}
            className={cn(
              "grid size-9 place-items-center rounded-md hover:bg-muted lg:hidden",
              pressClass,
            )}
            aria-expanded={menuOpen}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
          >
            {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      <HeaderDrawer
        open={menuOpen}
        isLoggedIn={isLoggedIn}
        userName={`${user?.firstName ?? ""} ${user?.lastName ?? ""}`.trim()}
        userEmail={user?.email ?? ""}
        links={mobileLinks}
        isActive={(href) => isNavActive(pathname, href)}
        onClose={() => setMenuOpen(false)}
        onLogout={handleLogout}
      />
    </header>
  );
}
