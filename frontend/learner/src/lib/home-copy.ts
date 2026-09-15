import type { PublicHomeSection } from "./public-content";

export type SectionCopy = {
  kicker: string;
  title: string;
  description: string;
  actionLabel: string;
  actionHref: string;
  extra: Record<string, string>;
};

function cfgStr(config: Record<string, unknown> | undefined, key: string): string {
  const value = config?.[key];
  return typeof value === "string" ? value.trim() : "";
}

export function homeCopy(
  sections: PublicHomeSection[],
  key: string,
): SectionCopy {
  const row = sections.find((section) => section.key === key);
  const config = row?.config ?? {};
  const extra: Record<string, string> = {};
  for (const [field, value] of Object.entries(config)) {
    if (typeof value === "string" && value.trim()) extra[field] = value.trim();
  }
  return {
    kicker: cfgStr(config, "kicker"),
    title: (row?.name ?? "").trim(),
    description: (row?.subtitle ?? "").trim(),
    actionLabel: cfgStr(config, "actionLabel"),
    actionHref: cfgStr(config, "actionHref"),
    extra,
  };
}

export function extraStr(copy: SectionCopy, key: string): string {
  return copy.extra[key] ?? "";
}
