import { z } from "zod";

const limited = (max: number) =>
  z.string().trim().max(max, `Keep this under ${max} characters`);

export const siteLink = z
  .string()
  .trim()
  .max(500, "Keep this link under 500 characters")
  .refine(
    (value) => {
      if (!value) return true;
      if (value.startsWith("/") && !value.startsWith("//")) return true;
      return z.string().url().safeParse(value).success;
    },
    "Use a path like /batches or a full https link",
  );

const mediaUrl = siteLink;

function requirePair(
  ctx: z.RefinementCtx,
  label: string,
  href: string,
  labelPath: (string | number)[],
  hrefPath: (string | number)[],
) {
  if (label && !href) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: hrefPath,
      message: "Add a link for this label",
    });
  }
  if (href && !label) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: labelPath,
      message: "Add a label for this link",
    });
  }
}

export const sectionCopySchema = (titleRequired: boolean) =>
  z
    .object({
      name: titleRequired ? limited(300).min(1, "Title is required") : limited(300),
      subtitle: limited(2000),
      kicker: limited(80),
      actionLabel: limited(60),
      actionHref: siteLink,
      secondaryLabel: limited(60),
      secondaryHref: siteLink,
      cardStyle: limited(40),
      layout: limited(40),
      media: z.object({
        imageUrl: mediaUrl.optional(),
        mobileImageUrl: mediaUrl.optional(),
        videoUrl: mediaUrl.optional(),
        learnerImageUrl: mediaUrl.optional(),
        instructorImageUrl: mediaUrl.optional(),
        mediaAlt: limited(200).optional(),
        popularLabel: limited(60).optional(),
      }),
      featured: z
        .array(
          z.object({
            slug: z.string().trim().min(1, "Choose a published course"),
            title: z.string().trim().min(1, "Choose a published course"),
          }),
        )
        .max(12, "Feature at most 12 courses"),
      categoryIds: z.array(z.string().trim().min(1)).max(24, "Choose at most 24 categories"),
      extras: z.object({
        libraryKicker: limited(80).optional(),
        libraryTitle: limited(120).optional(),
        libraryActionLabel: limited(60).optional(),
        libraryActionHref: siteLink.optional(),
        emptyText: limited(160).optional(),
        guestTitle: limited(120).optional(),
        guestBody: limited(500).optional(),
        guestCta: limited(60).optional(),
        guestHref: siteLink.optional(),
      }),
    })
    .superRefine((value, ctx) => {
      requirePair(ctx, value.actionLabel, value.actionHref, ["actionLabel"], ["actionHref"]);
      requirePair(
        ctx,
        value.secondaryLabel,
        value.secondaryHref,
        ["secondaryLabel"],
        ["secondaryHref"],
      );
      requirePair(
        ctx,
        value.extras.libraryActionLabel ?? "",
        value.extras.libraryActionHref ?? "",
        ["extras", "libraryActionLabel"],
        ["extras", "libraryActionHref"],
      );
      requirePair(
        ctx,
        value.extras.guestCta ?? "",
        value.extras.guestHref ?? "",
        ["extras", "guestCta"],
        ["extras", "guestHref"],
      );
    });

export const heroSettingsSchema = z
  .object({
    kicker: limited(80),
    headline: limited(180),
    subtitle: limited(500),
    heroImageUrl: mediaUrl,
    demoVideoUrl: z.string().trim(),
    mediaType: z.enum(["image", "video"]),
    searchPlaceholder: limited(80),
    searchButtonLabel: limited(30),
  })
  .superRefine((value, ctx) => {
    if (!value.demoVideoUrl) {
      if (value.mediaType === "video") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["demoVideoUrl"],
          message: "Add a video link",
        });
      }
      return;
    }
    if (!z.string().url().safeParse(value.demoVideoUrl).success) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["demoVideoUrl"],
        message: "Use a full https video link",
      });
    }
  });

const slideCardSchema = z.object({
  iconName: z.string().trim().min(1, "Choose an icon"),
  title: limited(80),
  tags: limited(200),
});

const slideSchema = z
  .object({
    badge: limited(80),
    heading: limited(180).min(1, "Heading is required"),
    sub: limited(400),
    accent: z.string().trim().regex(/^#[0-9a-fA-F]{6}$/, "Pick a color"),
    ctaText: limited(40),
    ctaLink: siteLink,
    secondaryCtaText: limited(40),
    secondaryCtaLink: siteLink,
    words: limited(300),
    mediaType: z.enum(["cards", "image", "video"]),
    mediaUrl: z.string().trim(),
    cards: z.array(slideCardSchema).max(6, "Use at most 6 topic cards"),
  })
  .superRefine((slide, ctx) => {
    requirePair(ctx, slide.ctaText, slide.ctaLink, ["ctaText"], ["ctaLink"]);
    requirePair(
      ctx,
      slide.secondaryCtaText,
      slide.secondaryCtaLink,
      ["secondaryCtaText"],
      ["secondaryCtaLink"],
    );
    if (slide.heading.includes("{rotate}") && !slide.words.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["words"],
        message: "Add the words that replace {rotate}",
      });
    }
    if (slide.mediaType === "image" || slide.mediaType === "video") {
      if (!slide.mediaUrl) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["mediaUrl"],
          message: slide.mediaType === "video" ? "Add a video link" : "Add an image",
        });
      } else if (!z.string().url().safeParse(slide.mediaUrl).success) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["mediaUrl"],
          message: "Use a full https link",
        });
      }
    }
    slide.cards.forEach((card, index) => {
      if (!card.title.trim() && card.tags.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["cards", index, "title"],
          message: "Add a title for these tags",
        });
      }
    });
  });

const statSchema = z.object({
  value: limited(24),
  label: limited(40),
});

export const heroSlidesSchema = z.object({
  slides: z.array(slideSchema).max(8, "Use at most 8 slides"),
  stats: z
    .array(statSchema)
    .max(6, "Use at most 6 numbers")
    .superRefine((stats, ctx) => {
      stats.forEach((stat, index) => {
        const value = stat.value.trim();
        const label = stat.label.trim();
        if (!value && !label) return;
        if (!value) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: [index, "value"],
            message: "Add a number",
          });
        }
        if (!label) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: [index, "label"],
            message: "Add a label",
          });
        }
      });
    }),
  trendTitle: limited(40),
  trendDetail: limited(80),
});

export function fieldErrors(error: z.ZodError) {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".");
    if (key && !errors[key]) errors[key] = issue.message;
  }
  return errors;
}

export function errorFor(errors: Record<string, string>, path: string) {
  if (errors[path]) return errors[path];
  const nested = Object.keys(errors).find((key) => key.startsWith(`${path}.`));
  return nested ? errors[nested] : undefined;
}

export function scopedErrors(errors: Record<string, string>, path: string) {
  const scoped: Record<string, string> = {};
  const head = `${path}.`;
  for (const [key, message] of Object.entries(errors)) {
    if (key.startsWith(head)) scoped[key.slice(head.length)] = message;
  }
  return scoped;
}
