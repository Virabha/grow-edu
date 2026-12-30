import Image from "next/image";
import { cn } from "@/lib/utils";
import { canOptimize } from "./media-url";
import { QuietImage } from "./quiet-image";

export type SubjectKind =
  | "lock"
  | "spark"
  | "db"
  | "bars"
  | "steps"
  | "cloud"
  | "loop"
  | "hex"
  | "layers"
  | "net"
  | "snake"
  | "pie"
  | "pulse"
  | "math"
  | "orbit"
  | "talk"
  | "book"
  | "cap"
  | "laptop";

const MATCHERS: [RegExp, SubjectKind][] = [
  [/cyber|security|hacking/i, "lock"],
  [/\bai\b|\bml\b|machine learning|deep learning|generative/i, "spark"],
  [/\bsql\b|database|mongo/i, "db"],
  [/data scien|data anal|statistic|analytics|\bexcel\b/i, "bars"],
  [/devops|\bci\b|agile/i, "loop"],
  [/\baws\b|certificat|career|executive|management|\bmba\b/i, "steps"],
  [/cloud|terraform|azure|kubernetes|docker/i, "cloud"],
  [/system design|algorithm|\bdsa\b|network/i, "net"],
  [/python/i, "snake"],
  [/\bnode|backend|\bjava\b|\bgo\b|golang|\bapi\b/i, "hex"],
  [/full.?stack|\bweb\b|html|design|\bui\b/i, "layers"],
  [/financ|account|business|commerce|marketing|econom/i, "pie"],
  [/\bneet\b|medical|biology|health|nursing/i, "pulse"],
  [/\bmaths?\b|mathemat|aptitude|quant/i, "math"],
  [/react|physics|chemistry|\bjee\b|science/i, "orbit"],
  [/language|english|german|french|spanish|hindi|ielts|toefl|spoken|interview|communicat/i, "talk"],
];

const TONES: Record<SubjectKind, { background: string; color: string }> = {
  lock: { background: "#0b1220", color: "#ffffff" },
  spark: { background: "#6d28d9", color: "#ffffff" },
  db: { background: "#0b6b4a", color: "#ffffff" },
  bars: { background: "#1d4ed8", color: "#ffffff" },
  steps: { background: "#ff9d3c", color: "#0b1220" },
  cloud: { background: "#5aa9ff", color: "#0b1220" },
  loop: { background: "#d9ccff", color: "#0b1220" },
  hex: { background: "#0d5c33", color: "#ffffff" },
  layers: { background: "#ff6b4a", color: "#0b1220" },
  net: { background: "#ffb8e0", color: "#0b1220" },
  snake: { background: "#ffd23f", color: "#0b1220" },
  pie: { background: "#ffb8e0", color: "#0b1220" },
  pulse: { background: "#ffd9cf", color: "#0b1220" },
  math: { background: "#0b1220", color: "#ffffff" },
  orbit: { background: "#c6f135", color: "#0b1220" },
  talk: { background: "#ffb8e0", color: "#0b1220" },
  book: { background: "#ffd23f", color: "#0b1220" },
  cap: { background: "#5aa9ff", color: "#0b1220" },
  laptop: { background: "#ffd23f", color: "#0b1220" },
};

export function subjectKind(title: string): SubjectKind {
  return MATCHERS.find(([pattern]) => pattern.test(title))?.[1] ?? "book";
}

export function subjectTone(kind: SubjectKind) {
  return TONES[kind];
}

export function SubjectArt({ kind, sizes, className }: { kind: SubjectKind; sizes: string; className?: string }) {
  return (
    <Image
      src={`/images/landing/objects/${kind}.webp`}
      alt=""
      width={560}
      height={560}
      sizes={sizes}
      className={cn("pointer-events-none select-none", className)}
    />
  );
}

export function CourseCover({
  title,
  image,
  sizes,
  artSizes = "(min-width: 1024px) 18vw, 40vw",
  className,
}: {
  title: string;
  image?: string | null;
  sizes?: string;
  artSizes?: string;
  className?: string;
}) {
  const src = image?.trim() ?? "";
  const kind = subjectKind(title);
  return (
    <div
      className={cn("relative grid shrink-0 place-items-center overflow-hidden", className)}
      style={{ background: TONES[kind].background }}
    >
      <SubjectArt
        kind={kind}
        sizes={artSizes}
        className="absolute inset-0 m-auto size-auto max-h-[86%] max-w-[86%] transition-transform duration-500 ease-out group-hover:scale-115 group-hover:-rotate-6 motion-reduce:transition-none"
      />
      {src ? (
        <QuietImage
          src={src}
          sizes={sizes}
          optimized={canOptimize(src)}
          className="absolute inset-0 size-full object-cover"
        />
      ) : null}
    </div>
  );
}
