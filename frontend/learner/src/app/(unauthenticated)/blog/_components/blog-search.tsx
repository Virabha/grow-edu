"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";

import { Input } from "@/components/ui/input";
import { catalogHeroSearchClass, catalogSearchClass, catalogSearchInputClass } from "@/components/catalog/catalog-ui";
import { cn } from "@/lib/utils";

export function BlogSearch({
  defaultValue,
  categorySlug,
  compact,
}: {
  defaultValue?: string;
  categorySlug?: string;
  compact?: boolean;
}) {
  const router = useRouter();
  const [value, setValue] = React.useState(defaultValue ?? "");

  React.useEffect(() => {
    setValue(defaultValue ?? "");
  }, [defaultValue]);

  function navigate(next: string) {
    const base = categorySlug ? `/blog/category/${categorySlug}` : "/blog";
    const params = new URLSearchParams();
    if (next.trim()) params.set("search", next.trim());
    const query = params.toString();
    router.push(query ? `${base}?${query}` : base);
  }

  return (
    <form
      className={cn(compact ? catalogHeroSearchClass : catalogSearchClass)}
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        navigate(value);
      }}
    >
      <Search className="size-3.5 shrink-0 text-muted-foreground" />
      <Input
        type="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Search articles…"
        aria-label="Search articles"
        className={catalogSearchInputClass}
      />
      {value ? (
        <button
          type="button"
          onClick={() => {
            setValue("");
            navigate("");
          }}
          aria-label="Clear search"
          className="grid size-5 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <X className="size-3" />
        </button>
      ) : null}
    </form>
  );
}
