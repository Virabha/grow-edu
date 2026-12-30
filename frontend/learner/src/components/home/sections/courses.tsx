import { extraStr, type SectionCopy } from "@/lib/home-copy";
import type { HomeSectionProps } from "../home-data";
import { HomeHeading } from "../primitives";
import { CoursesClient } from "./courses-client";

export function HomeCourses({ data, copy }: HomeSectionProps) {
  const split = extraStr(copy, "layout") === "split";
  const mainCopy: SectionCopy =
    copy.actionHref && !copy.actionLabel ? { ...copy, actionLabel: "See all courses" } : copy;
  const libraryCopy: SectionCopy = {
    kicker: extraStr(copy, "libraryKicker"),
    title: extraStr(copy, "libraryTitle"),
    description: "",
    actionLabel: extraStr(copy, "libraryActionLabel"),
    actionHref: extraStr(copy, "libraryActionHref"),
    extra: {},
    raw: {},
  };

  return (
    <CoursesClient
      copy={copy}
      categories={data.categories}
      batches={data.batches}
      heading={
        <HomeHeading id={split ? "batches-heading" : "courses-heading"} copy={mainCopy} tone="tint" />
      }
      libraryHeading={
        split ? <HomeHeading id="home-courses-heading" copy={libraryCopy} tone="paper" /> : null
      }
    />
  );
}
