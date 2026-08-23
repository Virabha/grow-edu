"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Menu,
  Search,
  LogOut,
  BookOpen,
  Receipt,
  Settings,
  ChevronDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { NAV_LINKS } from "@/lib/constants";
import { useCategories } from "@/lib/hooks/use-categories";
import { useBatches } from "@/lib/hooks/use-batches";
import { useAuthStore } from "@/lib/store/auth-store";
import { signOut } from "@/lib/auth/sign-out";
import { NotificationBell } from "@/components/notification-bell";

const MEGA_MENU_CATEGORY_COUNT = 6;

const searchSpring = {
  type: "spring" as const,
  stiffness: 420,
  damping: 34,
  mass: 0.7,
};

/** Home is exact-only; other links match nested paths (e.g. /courses/[slug]). */
function isNavActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

const navLinkBase =
  "relative flex items-center gap-0.5 whitespace-nowrap rounded-full px-2.5 py-1.5 text-[13px] font-medium tracking-[-0.01em] transition-colors duration-150";

function navLinkActiveClass(active: boolean) {
  return active
    ? "bg-primary/10 text-primary"
    : "text-muted-foreground hover:bg-muted/70 hover:text-foreground";
}

export function Header() {
  const router = useRouter();
  const pathname = usePathname();
  const { user } = useAuthStore();

  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [coursesOpen, setCoursesOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [hoveredNav, setHoveredNav] = useState<string | null>(null);
  const [hoveredCategoryId, setHoveredCategoryId] = useState<string | null>(
    null,
  );
  const megaRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  // Guest CTAs follow `!user` — do not wait on persist hydration. Logged-in
  // users already have `user` from persist and see the account cluster.
  const isLoggedIn = !!user;
  const showGuestActions = !user;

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
    const onScroll = () => {
      setScrolled(window.scrollY > 12);
      const el = document.documentElement;
      setScrollProgress(
        (window.scrollY / (el.scrollHeight - el.clientHeight)) * 100,
      );
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/courses?search=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery("");
      setMenuOpen(false);
      setSearchOpen(false);
    }
  };

  const handleLogout = () => {
    setUserMenuOpen(false);
    setMenuOpen(false);
    void signOut();
  };

  const openSearch = useCallback(() => {
    setSearchOpen(true);
    setMenuOpen(false);
  }, []);

  const closeSearch = useCallback(() => setSearchOpen(false), []);

  const LOGGED_IN_LINKS = [
    { href: "/dashboard", label: "Dashboard" },
    { href: "/plan", label: "Study Plan" },
    { href: "/my-courses", label: "My Courses" },
    { href: "/my-batches", label: "My Batches" },
    { href: "/profile", label: "Profile" },
  ];

  /** Learner nav — excludes public marketing pages (/instructors, /blog, /become-teacher). */
  const learnerNavLinks = [
    { href: "/courses", label: "Courses" },
    { href: "/batches", label: "Batches" },
    { href: "/coding", label: "Practice" },
    ...LOGGED_IN_LINKS,
  ];

  const guestNavLinks = [...NAV_LINKS, { href: "/courses", label: "Courses" }];

  const navLinks = isLoggedIn ? learnerNavLinks : guestNavLinks;

  const ACCOUNT_LINKS = [
    { href: "/my-courses", label: "My Courses", icon: BookOpen },
    { href: "/my-batches", label: "My Batches", icon: BookOpen },
    { href: "/orders", label: "Order history", icon: Receipt },
    { href: "/profile", label: "Profile settings", icon: Settings },
  ];

  const mobileNavLinks = isLoggedIn
    ? [
        ...navLinks,
        ...ACCOUNT_LINKS.filter(
          (link) => !navLinks.some((nav) => nav.href === link.href),
        ).map(({ href, label }) => ({ href, label })),
      ]
    : navLinks;

  const userInitials = user
    ? `${user.firstName?.[0] ?? ""}${user.lastName?.[0] ?? ""}`.toUpperCase() ||
      user.email.charAt(0).toUpperCase()
    : "";

  return (
    <>
      <div
        aria-hidden
        style={{ width: `${scrollProgress}%` }}
        className="fixed top-0 left-0 z-[60] h-0.5 bg-gradient-to-r from-primary to-[#a07028] transition-[width] duration-150"
      />

      <header
        className={cn(
          "sticky top-0 z-50 w-full transition-all duration-300",
          scrolled
            ? "border-b border-border bg-background/90 backdrop-blur-xl"
            : "border-b border-border/40 bg-background/65 backdrop-blur-xl",
        )}
      >
        <div className="relative container mx-auto flex h-14 flex-nowrap items-center gap-2 px-4 sm:gap-3 sm:px-6 lg:h-16 lg:px-8">
          <Link
            href="/"
            className={cn(
              "group shrink-0 flex items-center gap-2 transition-opacity duration-200",
              searchOpen && "max-lg:pointer-events-none max-lg:opacity-0",
            )}
            aria-label="grotutor Home"
          >
            <span className="relative">
              <Image
                width={120}
                height={120}
                src="/logo.png"
                alt="grotutor Logo"
                className="h-8 w-8 rounded-lg object-cover shadow-sm transition-transform duration-300 group-hover:scale-105 lg:h-9 lg:w-9"
                priority
              />
              <span
                aria-hidden
                className="pointer-events-none absolute inset-0 rounded-lg ring-1 ring-primary/0 transition duration-300 group-hover:ring-primary/45"
              />
            </span>
            <span className="font-display text-[17px] font-medium tracking-tight text-foreground lg:text-lg">
              grotutor
              <span
                aria-hidden
                className="block h-px w-0 bg-primary transition-all duration-300 group-hover:w-full"
              />
            </span>
          </Link>

          <nav
            className="hidden min-w-0 items-center lg:flex"
            aria-label="Main navigation"
            onMouseLeave={() => setHoveredNav(null)}
          >
            {navLinks.map((link) => {
              if (link.href === "/batches") {
                const batchesActive = isNavActive(pathname, "/batches");
                return (
                  <div
                    key={link.href}
                    ref={megaRef}
                    className="relative"
                    onMouseEnter={() => {
                      setCoursesOpen(true);
                      setHoveredNav("/batches");
                    }}
                    onMouseLeave={() => {
                      setCoursesOpen(false);
                      setHoveredCategoryId(null);
                    }}
                  >
                    <Link
                      href="/batches"
                      className={cn(
                        navLinkBase,
                        navLinkActiveClass(batchesActive),
                      )}
                    >
                      {hoveredNav === "/batches" && !batchesActive && (
                        <motion.span
                          layoutId="nav-hover"
                          className="absolute inset-0 rounded-full bg-muted/80"
                          transition={{
                            type: "spring",
                            stiffness: 380,
                            damping: 30,
                          }}
                        />
                      )}
                      <span className="relative">Batches</span>
                      <ChevronDown
                        className={cn(
                          "relative size-3.5 transition-transform duration-200",
                          coursesOpen && "rotate-180",
                        )}
                      />
                    </Link>

                    <AnimatePresence>
                      {coursesOpen && mainCategories.length > 0 && (
                        <motion.div
                          initial={{ opacity: 0, y: -8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -8 }}
                          transition={{ duration: 0.2 }}
                          className="absolute left-0 top-full pt-2"
                        >
                          <MegaPanel
                            mainCategories={mainCategories}
                            activeCategoryId={activeCategoryId}
                            activeCategory={activeCategory}
                            hasChildren={hasChildren}
                            menuCourses={menuCourses}
                            onHoverCategory={setHoveredCategoryId}
                          />
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              }

              const active = isNavActive(pathname, link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onMouseEnter={() => setHoveredNav(link.href)}
                  className={cn(navLinkBase, navLinkActiveClass(active))}
                >
                  {hoveredNav === link.href && !active && (
                    <motion.span
                      layoutId="nav-hover"
                      className="absolute inset-0 rounded-full bg-muted/80"
                      transition={{
                        type: "spring",
                        stiffness: 380,
                        damping: 30,
                      }}
                    />
                  )}
                  <span className="relative">{link.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="min-w-2 flex-1" />

          <div className="flex shrink-0 items-center gap-1.5">
            <HeaderSearch
              query={searchQuery}
              onQueryChange={setSearchQuery}
              onSubmit={handleSearch}
              open={searchOpen}
              onOpen={openSearch}
              onClose={closeSearch}
            />

          {isLoggedIn && (
            <div className="hidden lg:block">
              <NotificationBell />
            </div>
          )}
          {isLoggedIn ? (
            <div ref={userMenuRef} className="relative hidden lg:block">
              <button
                onClick={() => setUserMenuOpen((v) => !v)}
                className="flex items-center gap-2 rounded-full px-1.5 py-1 text-sm font-medium transition-colors hover:bg-muted/70"
              >
                <span className="flex size-7 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-white">
                  {userInitials}
                </span>
                <span className="hidden text-foreground xl:inline max-w-[100px] truncate">
                  {user?.firstName || user?.email.split("@")[0]}
                </span>
                <ChevronDown
                  className={cn(
                    "size-3.5 text-muted-foreground transition-transform",
                    userMenuOpen && "rotate-180",
                  )}
                />
              </button>

              <AnimatePresence>
                {userMenuOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-30"
                      onClick={() => setUserMenuOpen(false)}
                    />
                    <motion.div
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      className="absolute right-0 top-full z-40 mt-1 w-56 rounded-xl border border-border/60 bg-white/90 p-1 shadow-lg backdrop-blur-xl"
                    >
                      <div className="px-3 py-2 border-b border-border/40 mb-1">
                        <p className="text-sm font-medium text-foreground truncate">
                          {user?.firstName} {user?.lastName}
                        </p>
                        <p className="text-xs text-muted-foreground truncate">
                          {user?.email}
                        </p>
                      </div>
                      {ACCOUNT_LINKS.map(({ href, label, icon: Icon }) => (
                        <Link
                          key={href}
                          href={href}
                          onClick={() => setUserMenuOpen(false)}
                          className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-foreground transition-colors hover:bg-muted/50"
                        >
                          <Icon className="size-4 text-muted-foreground" />
                          {label}
                        </Link>
                      ))}
                      <button
                        onClick={handleLogout}
                        className="mt-1 flex w-full items-center gap-2 rounded-lg border-t border-border/40 px-3 py-2 pt-2.5 text-sm text-red-600 transition-colors hover:bg-red-50"
                      >
                        <LogOut className="size-4" />
                        Sign Out
                      </button>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>
          ) : showGuestActions ? (
            <div className="hidden items-center gap-1.5 lg:flex">
              <Button
                variant="ghost"
                size="sm"
                className="h-8 rounded-full px-3.5 text-[13px] font-medium text-foreground/80 hover:bg-muted hover:text-foreground"
                asChild
              >
                <Link href="/login">Sign in</Link>
              </Button>
              <Button
                size="sm"
                className="group relative h-8 overflow-hidden rounded-full bg-foreground px-3.5 text-[13px] font-medium text-background shadow-sm transition-all hover:bg-foreground/90"
                asChild
              >
                <Link href="/register">
                  <span
                    aria-hidden
                    className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent transition-transform duration-700 group-hover:translate-x-full"
                  />
                  Get started
                  <ChevronDown className="size-3.5 -rotate-90" />
                </Link>
              </Button>
            </div>
          ) : null}

            <button
              onClick={() => {
                setMenuOpen((v) => !v);
                setSearchOpen(false);
              }}
              className="relative z-30 flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-all hover:bg-muted/70 hover:text-foreground lg:hidden"
              aria-expanded={menuOpen}
              aria-label="Toggle menu"
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={menuOpen ? "x" : "menu"}
                  initial={{ rotate: -90, opacity: 0 }}
                  animate={{ rotate: 0, opacity: 1 }}
                  exit={{ rotate: 90, opacity: 0 }}
                  transition={{ duration: 0.12 }}
                >
                  {menuOpen ? (
                    <X className="size-4" />
                  ) : (
                    <Menu className="size-4" />
                  )}
                </motion.span>
              </AnimatePresence>
            </button>
          </div>
        </div>

        <AnimatePresence>
          {menuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.22, ease: "easeInOut" }}
              className="overflow-hidden border-t border-border lg:hidden"
            >
              <div className="space-y-1 bg-background px-4 py-3">
                {isLoggedIn && (
                  <div className="mb-1 rounded-lg border border-border/50 px-3 py-2">
                    <p className="truncate text-sm font-medium text-foreground">
                      {user?.firstName} {user?.lastName}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {user?.email}
                    </p>
                  </div>
                )}
                <nav
                  className="flex flex-col gap-0.5"
                  aria-label="Mobile navigation"
                >
                  {mobileNavLinks.map((link, i) => (
                    <motion.div
                      key={link.href}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.03, duration: 0.2 }}
                    >
                      <Link
                        href={link.href}
                        onClick={() => setMenuOpen(false)}
                        className={cn(
                          "flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                          isNavActive(pathname, link.href)
                            ? "bg-primary/10 text-primary"
                            : "text-muted-foreground hover:bg-muted hover:text-foreground",
                        )}
                      >
                        {link.label}
                        <ChevronDown className="size-3.5 -rotate-90 opacity-40" />
                      </Link>
                    </motion.div>
                  ))}
                </nav>
                <div className="flex gap-2 pt-2 border-t border-border/60">
                  {isLoggedIn ? (
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1 h-9 text-sm text-red-600 border-red-200 hover:bg-red-50"
                      onClick={handleLogout}
                    >
                      <LogOut className="size-3.5 mr-1" />
                      Sign Out
                    </Button>
                  ) : showGuestActions ? (
                    <>
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1 h-9 rounded-full text-sm"
                        asChild
                      >
                        <Link href="/login" onClick={() => setMenuOpen(false)}>
                          Sign In
                        </Link>
                      </Button>
                      <Button
                        size="sm"
                        className="flex-1 h-9 rounded-full text-sm bg-primary"
                        asChild
                      >
                        <Link
                          href="/register"
                          onClick={() => setMenuOpen(false)}
                        >
                          Get Started
                        </Link>
                      </Button>
                    </>
                  ) : null}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>
    </>
  );
}

function HeaderSearch({
  query,
  onQueryChange,
  onSubmit,
  open,
  onOpen,
  onClose,
}: {
  query: string;
  onQueryChange: (value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const id = requestAnimationFrame(() => inputRef.current?.focus());
    return () => cancelAnimationFrame(id);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const onPointer = (e: MouseEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) onClose();
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onPointer);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onPointer);
    };
  }, [open, onClose]);

  return (
    <div
      ref={containerRef}
      className={cn(
        "flex items-center",
        open &&
          "absolute inset-y-0 left-2 right-12 z-20 lg:static lg:inset-auto lg:z-auto",
      )}
    >
      <form
        onSubmit={onSubmit}
        role="search"
        className={cn("flex items-center", open && "w-full lg:w-auto")}
      >
        <motion.div
          initial={false}
          animate={{ width: open ? 268 : 36 }}
          transition={searchSpring}
          className={cn(
            "relative flex h-9 items-center overflow-hidden rounded-full border",
            open
              ? "max-lg:!w-full border-primary/35 bg-background shadow-[0_0_0_3px_color-mix(in_oklab,var(--primary)_14%,transparent)]"
              : "border-transparent bg-muted/70 hover:bg-muted",
          )}
        >
          <button
            type="button"
            onClick={() => (open ? inputRef.current?.focus() : onOpen())}
            className="absolute left-0 grid size-9 place-items-center text-muted-foreground transition-colors hover:text-foreground"
            aria-label={open ? "Focus search" : "Search"}
            aria-expanded={open}
          >
            <Search className="size-3.5" />
          </button>
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Search courses..."
            autoComplete="off"
            className={cn(
              "h-full w-full bg-transparent pl-9 pr-8 text-sm outline-none placeholder:text-muted-foreground/60",
              !open && "pointer-events-none opacity-0",
            )}
            aria-label="Search courses"
            tabIndex={open ? 0 : -1}
          />
          <AnimatePresence>
            {open && (
              <motion.button
                type="button"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                onClick={onClose}
                className="absolute right-1 grid size-7 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                aria-label="Close search"
              >
                <X className="size-3.5" />
              </motion.button>
            )}
          </AnimatePresence>
        </motion.div>
      </form>
    </div>
  );
}

function MegaPanel({
  mainCategories,
  activeCategoryId,
  activeCategory,
  hasChildren,
  menuCourses,
  onHoverCategory,
}: {
  mainCategories: Array<{
    categoryId: string;
    name: string;
    imageUrl?: string | null;
    children?: Array<{
      categoryId: string;
      name: string;
      imageUrl?: string | null;
    }>;
  }>;
  activeCategoryId: string | null;
  activeCategory?: {
    name: string;
    children?: Array<{
      categoryId: string;
      name: string;
      imageUrl?: string | null;
    }>;
  };
  hasChildren: boolean;
  menuCourses: Array<{
    batchId: string;
    slug: string;
    title: string;
    thumbnail?: string | null;
  }>;
  onHoverCategory: (id: string) => void;
}) {
  return (
    <div className="w-[740px] overflow-hidden rounded-2xl border border-border bg-card shadow-[0_24px_60px_-20px_rgba(28,25,23,0.25)]">
      <div className="flex min-h-[320px]">
        <div className="w-52 border-r border-border bg-muted/40 p-2">
          <p className="px-2 py-1.5 font-display text-[11px] font-medium uppercase tracking-[0.18em] text-primary">
            Programmes
          </p>
          {mainCategories.map((cat) => (
            <Link
              key={cat.categoryId}
              href={`/courses?category=${cat.categoryId}`}
              onMouseEnter={() => onHoverCategory(cat.categoryId)}
              className={cn(
                "mb-1 flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-sm font-medium transition-all duration-200",
                activeCategoryId === cat.categoryId
                  ? "border-primary bg-primary text-white shadow-md"
                  : "border-transparent text-foreground hover:border-primary/40 hover:bg-primary/5 hover:text-primary",
              )}
            >
              {cat.imageUrl ? (
                <Image
                  src={cat.imageUrl}
                  alt=""
                  width={32}
                  height={32}
                  className="size-8 shrink-0 rounded-md border border-border/40 object-cover"
                />
              ) : (
                <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary/10">
                  <BookOpen
                    className={cn(
                      "size-4",
                      activeCategoryId === cat.categoryId
                        ? "text-white"
                        : "text-primary",
                    )}
                  />
                </span>
              )}
              <span className="truncate">{cat.name}</span>
            </Link>
          ))}
          <Link
            href="/batches"
            className="mt-2 flex items-center gap-2 rounded-lg border border-dashed border-primary/40 px-3 py-2.5 text-sm font-semibold text-primary transition-all hover:border-primary hover:bg-primary/5"
          >
            All categories →
          </Link>
        </div>
        <div className="flex-1 p-4">
          <p className="mb-3 font-display text-[11px] font-medium uppercase tracking-[0.18em] text-primary">
            {activeCategory?.name ?? "Courses"}
          </p>
          {hasChildren ? (
            <>
              <div className="grid grid-cols-2 gap-2">
                {activeCategory!.children!.map((sub) => (
                  <Link
                    key={sub.categoryId}
                    href={`/courses?category=${sub.categoryId}`}
                    className="flex items-center gap-3 rounded-lg border border-border/60 px-3 py-2.5 text-sm transition-all duration-200 hover:border-primary/40 hover:bg-primary/5 hover:shadow-sm"
                  >
                    {sub.imageUrl ? (
                      <Image
                        src={sub.imageUrl}
                        alt=""
                        width={36}
                        height={36}
                        className="size-9 shrink-0 rounded-md border border-border/40 object-cover"
                      />
                    ) : (
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary/10">
                        <BookOpen className="size-4 text-primary" />
                      </span>
                    )}
                    <span className="truncate font-medium text-foreground">
                      {sub.name}
                    </span>
                  </Link>
                ))}
              </div>
              <Link
                href="/batches"
                className="mt-3 inline-block text-sm font-semibold text-primary hover:underline"
              >
                View all courses →
              </Link>
            </>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-2">
                {menuCourses.length === 0 ? (
                  <p className="col-span-2 py-4 text-sm text-muted-foreground">
                    Loading batches…
                  </p>
                ) : (
                  menuCourses.map((course) => (
                    <Link
                      key={course.batchId}
                      href={`/batches/${course.slug}`}
                      className="flex items-center gap-3 rounded-lg border border-border/60 px-3 py-2.5 text-sm transition-all duration-200 hover:border-primary/40 hover:bg-primary/5 hover:shadow-sm"
                    >
                      {course.thumbnail ? (
                        <Image
                          src={course.thumbnail}
                          alt=""
                          width={36}
                          height={36}
                          className="size-9 shrink-0 rounded-md border border-border/40 object-cover"
                        />
                      ) : (
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary/10">
                          <BookOpen className="size-4 text-primary" />
                        </span>
                      )}
                      <span className="truncate font-medium text-foreground">
                        {course.title}
                      </span>
                    </Link>
                  ))
                )}
              </div>
              <Link
                href="/batches"
                className="mt-3 inline-block text-sm font-semibold text-primary hover:underline"
              >
                View all courses →
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
