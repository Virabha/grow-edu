"use client";

import { useEffect, useState, type MouseEvent } from "react";
import {
  catalogChipScrollerClass,
  catalogContainerClass,
  catalogPillActiveClass,
  catalogPillIdleClass,
} from "@/components/catalog/catalog-ui";
import { cn } from "@/lib/utils";

export type AboutNavItem = {
  id: string;
  label: string;
};

export function AboutNav({ items }: { items: AboutNavItem[] }) {
  const [active, setActive] = useState(items[0]?.id);

  useEffect(() => {
    const sections = items
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => Boolean(el));
    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        const id = visible[0]?.target.id;
        if (id) setActive(id);
      },
      { rootMargin: "-28% 0px -58% 0px", threshold: [0.1, 0.35, 0.6] },
    );

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [items]);

  if (items.length < 2) return null;

  function jump(event: MouseEvent<HTMLAnchorElement>, id: string) {
    const section = document.getElementById(id);
    if (!section) return;
    event.preventDefault();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    section.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    window.history.replaceState(null, "", `#${id}`);
    setActive(id);
  }

  return (
    <nav
      aria-label="On this page"
      className="sticky top-14 z-40 border-b border-border bg-background/90 backdrop-blur-sm"
    >
      <div className={cn(catalogContainerClass, "py-2")}>
        <div className={catalogChipScrollerClass}>
          {items.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              aria-current={active === item.id ? "location" : undefined}
              onClick={(event) => jump(event, item.id)}
              className={cn(
                active === item.id
                  ? catalogPillActiveClass
                  : catalogPillIdleClass,
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
              )}
            >
              {item.label}
            </a>
          ))}
        </div>
      </div>
    </nav>
  );
}
