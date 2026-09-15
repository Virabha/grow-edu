"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { MegaPanel, type MegaCategory, type MegaCourse } from "@/components/landing/header-mega";

const navLinkClass =
  "flex items-center gap-0.5 whitespace-nowrap px-2 py-1.5 text-[13px] font-medium";

const OVERFLOW = new Set(["/blog"]);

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
  const [moreOpen, setMoreOpen] = useState(false);
  const overflow = links.filter((l) => OVERFLOW.has(l.href));
  const showMoreMenu = overflow.length > 1;

  return (
    <nav
      data-desktop-nav
      data-nav-version="v2"
      className="hidden min-w-0 shrink-0 items-center lg:flex"
      aria-label="Main navigation"
    >
      {links.map((link) => {
        const overflowLink = OVERFLOW.has(link.href);
        const wrapClass =
          overflowLink && showMoreMenu ? "hidden xl:block" : undefined;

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
          <div key={link.href} className={wrapClass}>
            <Link
              href={link.href}
              className={cn(navLinkClass, linkTone(pathname, link.href))}
            >
              {link.label}
            </Link>
          </div>
        );
      })}

      {showMoreMenu ? (
        <div className="relative xl:hidden">
          <button
            type="button"
            onClick={() => setMoreOpen((v) => !v)}
            className={cn(
              navLinkClass,
              moreOpen || overflow.some((l) => isNavActive(pathname, l.href))
                ? "text-primary"
                : "text-muted-foreground hover:text-foreground",
            )}
            aria-expanded={moreOpen}
          >
            More
            <ChevronDown className="size-3.5" />
          </button>
          {moreOpen ? (
            <>
              <button
                type="button"
                className="fixed inset-0 z-30 cursor-default"
                aria-label="Close more menu"
                onClick={() => setMoreOpen(false)}
              />
              <div className="absolute left-0 top-full z-40 mt-1 min-w-40 rounded-md border border-border bg-card p-1 shadow-lg">
                {overflow.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMoreOpen(false)}
                    className={cn(
                      "block rounded-md px-3 py-2 text-[13px] font-medium",
                      isNavActive(pathname, link.href)
                        ? "bg-primary/10 text-primary"
                        : "text-foreground hover:bg-muted",
                    )}
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
            </>
          ) : null}
        </div>
      ) : null}
    </nav>
  );
}
