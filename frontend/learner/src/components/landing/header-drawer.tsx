"use client";

import Link from "next/link";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { NotificationBell } from "@/components/notification-bell";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";

type NavLink = { href: string; label: string };

export function HeaderDrawer({
  open,
  isLoggedIn,
  userName,
  userEmail,
  links,
  isActive,
  onClose,
  onLogout,
}: {
  open: boolean;
  isLoggedIn: boolean;
  userName: string;
  userEmail: string;
  links: NavLink[];
  isActive: (href: string) => boolean;
  onClose: () => void;
  onLogout: () => void;
}) {
  if (!open) return null;

  return (
    <div
      data-mobile-nav
      className="fixed inset-x-0 bottom-0 z-50 overflow-y-auto border-t border-border bg-card pb-[max(1rem,env(safe-area-inset-bottom))] lg:hidden"
      style={{ top: "calc(3.5rem + env(safe-area-inset-top, 0px))" }}
    >
      <div className="space-y-1 px-4 py-3">
        {isLoggedIn ? (
          <div className="mb-2 flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{userName}</p>
              <p className="truncate font-mono text-xs text-muted-foreground">
                {userEmail}
              </p>
            </div>
            <NotificationBell />
          </div>
        ) : null}
        <nav className="flex flex-col" aria-label="Mobile navigation">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={onClose}
              className={cn(
                "rounded-lg px-3 py-3 text-sm font-medium",
                isActive(link.href)
                  ? "bg-primary/10 text-primary"
                  : "text-foreground hover:bg-muted",
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center justify-between gap-2 border-t border-border pt-3">
          <span className="text-sm text-muted-foreground">Theme</span>
          <ThemeToggle />
        </div>
        <div className="flex gap-2 pt-1">
          {isLoggedIn ? (
            <Button variant="outline" className="h-11 flex-1" onClick={onLogout}>
              <LogOut className="size-4" />
              Sign out
            </Button>
          ) : (
            <>
              <Button variant="outline" className="h-11 flex-1" asChild>
                <Link href="/login" onClick={onClose}>
                  Sign in
                </Link>
              </Button>
              <Button className="h-11 flex-1" asChild>
                <Link href="/register" onClick={onClose}>
                  Enroll
                </Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
