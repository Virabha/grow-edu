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
  lock: { background: "var(--h-night)", color: "var(--h-on-ink)" },
  spark: { background: "var(--h-violet)", color: "var(--h-on-ink)" },
  db: { background: "var(--h-green)", color: "var(--h-on-ink)" },
  bars: { background: "var(--h-blue)", color: "var(--h-on-ink)" },
  steps: { background: "var(--h-orange)", color: "var(--h-night)" },
  cloud: { background: "var(--h-sky)", color: "var(--h-night)" },
  loop: { background: "var(--h-lilac)", color: "var(--h-night)" },
  hex: { background: "var(--h-forest)", color: "var(--h-on-ink)" },
  layers: { background: "var(--h-coral)", color: "var(--h-night)" },
  net: { background: "var(--h-pink)", color: "var(--h-night)" },
  snake: { background: "var(--h-accent)", color: "var(--h-night)" },
  pie: { background: "var(--h-pink)", color: "var(--h-night)" },
  pulse: { background: "var(--h-peach)", color: "var(--h-night)" },
  math: { background: "var(--h-night)", color: "var(--h-on-ink)" },
  orbit: { background: "var(--h-lime)", color: "var(--h-night)" },
  talk: { background: "var(--h-pink)", color: "var(--h-night)" },
  book: { background: "var(--h-accent)", color: "var(--h-night)" },
  cap: { background: "var(--h-sky)", color: "var(--h-night)" },
  laptop: { background: "var(--h-accent)", color: "var(--h-night)" },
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
