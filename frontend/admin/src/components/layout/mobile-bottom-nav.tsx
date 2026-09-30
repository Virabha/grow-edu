"use client";

import { usePathname, useRouter } from "next/navigation";
import {
  cloneElement,
  isValidElement,
  useEffect,
  useMemo,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import { ChevronLeft, ChevronRight, LogOut, Moon, Sun } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useTheme } from "next-themes";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { SidebarNotificationsItem } from "@/features/notifications/components/sidebar-notifications-item";
import { signOut } from "@/lib/auth/sign-out";
import { cn } from "@/lib/utils";

interface NavItem {
  label: string;
  href: string;
  icon?: ReactNode;
  badge?: string | number;
  children?: NavItem[];
}

interface NavGroup {
  label: string;
  icon: ReactNode;
  items: NavItem[];
}

interface Tab {
  id: string;
  label: string;
  icon: ReactNode;
  items: NavItem[];
}

function collectHrefs(navItems: NavItem[]): string[] {
  return navItems.flatMap((item) => [
    item.href,
    ...(item.children ? collectHrefs(item.children) : []),
  ]);
}

function isActiveHref(pathname: string | null, href: string, allHrefs: string[]) {
  if (!pathname) return false;
  if (pathname === href) return true;
  if (href === "/" || !pathname.startsWith(`${href}/`)) return false;
  return !allHrefs.some(
    (other) =>
      other !== href &&
      other.length > href.length &&
      (pathname === other || pathname.startsWith(`${other}/`)),
  );
}

function itemActive(item: NavItem, pathname: string | null, allHrefs: string[]): boolean {
  return (
    isActiveHref(pathname, item.href, allHrefs) ||
    (item.children ?? []).some((child) => itemActive(child, pathname, allHrefs))
  );
}

function isSingleLeaf(items: NavItem[]) {
  return items.length === 1 && !(items[0]?.children?.length);
}

function scaledIcon(icon: ReactNode, className: string) {
  if (!isValidElement(icon)) return icon;
  const element = icon as ReactElement<{ className?: string }>;
  return cloneElement(element, {
    className: cn(element.props.className, className),
  });
}

function buildTabs(items: NavItem[], groups?: NavGroup[]): Tab[] {
  if (groups?.length) {
    return groups.map((group) => ({
      id: group.label,
      label: group.label,
      icon: group.icon,
      items: group.items,
    }));
  }
  return items.map((item) => ({
    id: item.href,
    label: item.label,
    icon: item.icon ?? <span />,
    items: item.children?.length ? item.children : [item],
  }));
}

export function MobileBottomNav({
  items,
  groups,
}: {
  items: NavItem[];
  groups?: NavGroup[];
}) {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [openTab, setOpenTab] = useState<string | null>(null);
  const [stackItem, setStackItem] = useState<NavItem | null>(null);

  const tabs = useMemo(() => buildTabs(items, groups), [items, groups]);
  const allHrefs = useMemo(
    () => [
      ...collectHrefs(items),
      ...(groups?.flatMap((group) => collectHrefs(group.items)) ?? []),
    ],
    [items, groups],
  );

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setOpenTab(null);
    setStackItem(null);
  }, [pathname]);

  const activeTab = tabs.find((tab) =>
    tab.items.some((item) => itemActive(item, pathname, allHrefs)),
  );
  const currentTab = tabs.find((tab) => tab.id === openTab) ?? null;
  const sheetItems = stackItem?.children ?? currentTab?.items ?? [];
  const sheetTitle = stackItem?.label ?? currentTab?.label ?? "";

  const openTabSheet = (tab: Tab) => {
    if (isSingleLeaf(tab.items)) {
      router.push(tab.items[0]!.href);
      return;
    }
    setStackItem(null);
    setOpenTab(tab.id);
  };

  const onRowClick = (item: NavItem) => {
    if (item.children?.length) {
      setStackItem(item);
      return;
    }
    setOpenTab(null);
    setStackItem(null);
    router.push(item.href);
  };

  return (
    <div className="lg:hidden">
      <nav
        aria-label="Primary"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl"
      >
        <div className="flex h-14 items-stretch">
          {tabs.map((tab) => {
            const selected = activeTab?.id === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-current={selected ? "page" : undefined}
                aria-label={tab.label}
                onClick={() => openTabSheet(tab)}
                className={cn(
                  "flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 px-0.5 text-[10px] font-medium leading-none tracking-tight",
                  selected ? "text-foreground" : "text-muted-foreground",
                )}
              >
                <span
                  className={cn(
                    "flex size-8 items-center justify-center rounded-md",
                    selected && "bg-muted text-foreground",
                  )}
                >
                  {scaledIcon(tab.icon, "size-5")}
                </span>
                <span className="max-w-full truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <Sheet
        open={Boolean(currentTab)}
        onOpenChange={(open) => {
          if (!open) {
            setOpenTab(null);
            setStackItem(null);
          }
        }}
      >
        <SheetContent
          side="bottom"
          hideClose
          className="max-h-[85dvh] gap-0 rounded-t-2xl border-border bg-card pb-[env(safe-area-inset-bottom)]"
        >
          <div className="flex justify-center pt-2">
            <span className="h-1 w-10 rounded-full bg-muted-foreground/30" />
          </div>
          <SheetHeader className="border-0 px-4 py-2 pr-4">
            <div className="flex items-center gap-1">
              {stackItem ? (
                <button
                  type="button"
                  aria-label="Back"
                  onClick={() => setStackItem(null)}
                  className="flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <ChevronLeft className="size-4" />
                </button>
              ) : null}
              <SheetTitle className="text-[15px] font-semibold tracking-tight">
                {sheetTitle}
              </SheetTitle>
            </div>
          </SheetHeader>
          <SheetBody className="px-2 py-1">
            <ul className="space-y-0.5">
              {sheetItems.map((item) => {
                const active = itemActive(item, pathname, allHrefs);
                const hasChildren = Boolean(item.children?.length);
                return (
                  <li key={`${item.href}-${item.label}`}>
                    <button
                      type="button"
                      onClick={() => onRowClick(item)}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors",
                        active
                          ? "bg-muted font-medium text-foreground"
                          : "text-foreground/90 hover:bg-muted/70",
                      )}
                    >
                      {item.icon ? (
                        <span className="flex size-5 shrink-0 items-center justify-center text-muted-foreground">
                          {scaledIcon(item.icon, "size-4")}
                        </span>
                      ) : null}
                      <span className="min-w-0 flex-1 truncate">{item.label}</span>
                      {item.badge != null ? (
                        <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] tabular-nums text-muted-foreground">
                          {item.badge}
                        </span>
                      ) : null}
                      {hasChildren ? (
                        <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                      ) : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          </SheetBody>
          {!stackItem ? (
            <div className="flex items-center gap-1 border-t border-border px-3 py-2">
              <SidebarNotificationsItem collapsed />
              <button
                type="button"
                onClick={() =>
                  setTheme(resolvedTheme === "dark" ? "light" : "dark")
                }
                aria-label={
                  mounted && resolvedTheme === "dark" ? "Light mode" : "Dark mode"
                }
                className="flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                {mounted && resolvedTheme === "dark" ? (
                  <Sun className="size-4" />
                ) : (
                  <Moon className="size-4" />
                )}
              </button>
              <button
                type="button"
                onClick={() => void signOut(queryClient)}
                aria-label="Sign out"
                className="flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
              >
                <LogOut className="size-4" />
              </button>
            </div>
          ) : null}
        </SheetContent>
      </Sheet>
    </div>
  );
}
