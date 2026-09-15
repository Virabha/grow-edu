"use client";

import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { MegaPanel, type MegaCategory, type MegaCourse } from "@/components/landing/header-mega";

const navLinkClass =
  "flex items-center gap-0.5 whitespace-nowrap px-2 py-1.5 text-[13px] font-medium";

function isNavActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function linkTone(pathname: string, href: string) {
  return isNavActive(pathname, href)
    ? "text-primary"
    : "text-muted-foreground hover:text-foreground";
}

export function HeaderNav({
  pathname,
  links,
  mega,
}: {
  pathname: string;
  links: readonly { href: string; label: string }[];
  mega: {
    open: boolean;
    setOpen: (open: boolean) => void;
    mainCategories: MegaCategory[];
    activeCategoryId: string | null;
    activeCategory?: MegaCategory;
    hasChildren: boolean;
    menuCourses: MegaCourse[];
    onHoverCategory: (id: string) => void;
  };
}) {
  return (
    <nav
      data-desktop-nav
      data-nav-version="v3"
      className="hidden min-w-0 shrink-0 items-center lg:flex"
      aria-label="Main navigation"
    >
      {links.map((link) => {
        if (link.href === "/batches") {
          return (
            <div
              key={link.href}
              className="relative"
              onMouseEnter={() => mega.setOpen(true)}
              onMouseLeave={() => mega.setOpen(false)}
            >
              <Link
                href="/batches"
                className={cn(navLinkClass, linkTone(pathname, "/batches"))}
              >
                Batches
                <ChevronDown className="size-3.5" />
              </Link>
              {mega.open && mega.mainCategories.length > 0 ? (
                <div className="absolute left-0 top-full z-50">
                  <MegaPanel
                    mainCategories={mega.mainCategories}
                    activeCategoryId={mega.activeCategoryId}
                    activeCategory={mega.activeCategory}
                    hasChildren={mega.hasChildren}
                    menuCourses={mega.menuCourses}
                    onHoverCategory={mega.onHoverCategory}
                  />
                </div>
              ) : null}
            </div>
          );
        }

        return (
          <div key={link.href}>
            <Link
              href={link.href}
              className={cn(navLinkClass, linkTone(pathname, link.href))}
            >
              {link.label}
            </Link>
          </div>
        );
      })}
    </nav>
  );
}
