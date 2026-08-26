"use client";

import { useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { ArrowUpRight, Eye, Rocket, UserRound, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { CatalogHero } from "@/components/catalog/catalog-hero";
import { CatalogEmpty } from "@/components/catalog/catalog-empty";
import { CatalogInstructorCard } from "@/components/catalog/catalog-instructor-card";
import {
  catalogContainerClass,
  catalogDarkOutlineClass,
  catalogInstructorGridClass,
  catalogSectionClass,
} from "@/components/catalog/catalog-ui";
import { useInstructors, useSiteSettings } from "@/lib/hooks/use-cms";
import { getLucideIcon } from "@/lib/lucide-icons";
import { cn } from "@/lib/utils";

interface AboutHero {
  title?: string;
  subtitle?: string;
}

interface AboutVisionMission {
  visionTitle?: string;
  visionText?: string;
  visionIcon?: string;
  missionTitle?: string;
  missionText?: string;
  missionIcon?: string;
}

interface AboutEmployee {
  designation: string;
  name: string;
}

interface AboutDirector {
  name: string;
  designation: string;
  bio: string;
  photoUrl: string;
}

interface AboutLeadership {
  employees?: AboutEmployee[];
  importantDirectors?: AboutDirector[];
}

const INSTRUCTOR_PREVIEW_COUNT = 4;

function isFilledEmployee(e: AboutEmployee | null | undefined): e is AboutEmployee {
  return !!e && !!(e.designation?.trim() || e.name?.trim());
}

function isFilledDirector(d: AboutDirector | null | undefined): d is AboutDirector {
  return (
    !!d &&
    !!(d.name?.trim() || d.designation?.trim() || d.bio?.trim() || d.photoUrl?.trim())
  );
}

function SectionEyebrow({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
      <span className="inline-block h-px w-8 bg-border" />
      {children}
    </div>
  );
}

export default function AboutUsPage() {
  const { data: siteSettings } = useSiteSettings();
  const { data: instructors, isLoading: instructorsLoading } = useInstructors();

  const aboutHero = siteSettings?.aboutHero as AboutHero | undefined;
  const aboutVisionMission = siteSettings?.aboutVisionMission as
    | AboutVisionMission
    | undefined;
  const aboutLeadership = siteSettings?.aboutLeadership as
    | AboutLeadership
    | undefined;

  const rawHeroTitle = aboutHero?.title?.trim() || "About grotutor";
  const heroSubtitle =
    aboutHero?.subtitle?.trim() ||
    "A learning house for serious people — bridging the gap between aspiration and achievement through technology, mentorship, and expert-led education.";

  const heroTitleNode = (() => {
    if (/^about\s+us$/i.test(rawHeroTitle)) {
      return "About Us";
    }
    if (/^about\s+grotutor$/i.test(rawHeroTitle)) {
      return (
        <>
          About <span className="text-primary">grotutor</span>
        </>
      );
    }
    return rawHeroTitle;
  })();

  const visionMissionCards = [
    {
      key: "vision",
      Icon: getLucideIcon(aboutVisionMission?.visionIcon || "Eye", Eye),
      title: aboutVisionMission?.visionTitle?.trim() || "Our Vision",
      text:
        aboutVisionMission?.visionText?.trim() ||
        "To be the most trusted platform for learning and growth, helping learners across India progress confidently in a rapidly evolving world.",
    },
    {
      key: "mission",
      Icon: getLucideIcon(aboutVisionMission?.missionIcon || "Rocket", Rocket),
      title: aboutVisionMission?.missionTitle?.trim() || "Our Mission",
      text:
        aboutVisionMission?.missionText?.trim() ||
        "Deliver accessible, high-quality, industry-relevant education by pairing expert instructors with a platform built for real progress.",
    },
  ];

  const directors = useMemo(
    () => (aboutLeadership?.importantDirectors ?? []).filter(isFilledDirector),
    [aboutLeadership],
  );
  const employees = useMemo(
    () => (aboutLeadership?.employees ?? []).filter(isFilledEmployee),
    [aboutLeadership],
  );
  const hasLeadership = directors.length > 0 || employees.length > 0;

  const instructorPreview = (instructors ?? []).slice(0, INSTRUCTOR_PREVIEW_COUNT);

  return (
    <main className="bg-background">
      <CatalogHero
        eyebrow="Who we are"
        title={heroTitleNode}
        subtitle={heroSubtitle}
      />

      <section className={catalogSectionClass}>
        <div className={catalogContainerClass}>
          <div className="grid gap-4 md:grid-cols-2">
            {visionMissionCards.map(({ key, Icon, title, text }, i) => (
              <motion.div
                key={key}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.35, delay: i * 0.06 }}
                className="rounded-xl border border-border/70 bg-card p-5 sm:p-6"
              >
                <div className="flex size-11 items-center justify-center rounded-lg bg-primary/10">
                  <Icon className="size-5 text-primary" />
                </div>
                <h2 className="font-display mt-3 text-lg font-medium text-foreground">
                  {title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {text}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section className={cn(catalogSectionClass, "bg-muted/20")}>
        <div className={catalogContainerClass}>
          <SectionEyebrow>Leadership</SectionEyebrow>
          <h2 className="font-display mt-3 text-3xl font-medium leading-[1.05] tracking-tight text-foreground sm:text-4xl">
            The people <em className="text-primary">running things.</em>
          </h2>

          {!hasLeadership ? (
            <div className="mt-6">
              <CatalogEmpty
                icon={<UserRound className="size-5" />}
                title="Leadership profiles coming soon."
                description="Our team is putting together leadership bios — check back shortly."
              />
            </div>
          ) : (
            <div className="mt-6 space-y-8">
              {directors.length > 0 ? (
                <div className="grid gap-4 md:grid-cols-2">
                  {directors.map((dir, i) => (
                    <motion.div
                      key={`${dir.name}-${dir.designation}-${i}`}
                      initial={{ opacity: 0, y: 16 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.35, delay: i * 0.06 }}
                      className="overflow-hidden rounded-xl border border-border/70 bg-card p-5 sm:p-6"
                    >
                      <div className="flex items-center gap-4">
                        {dir.photoUrl ? (
                          <Image
                            src={dir.photoUrl}
                            alt={dir.name}
                            width={64}
                            height={64}
                            className="size-16 shrink-0 rounded-full border border-border/60 object-cover"
                            unoptimized={dir.photoUrl.startsWith("http")}
                          />
                        ) : (
                          <div className="flex size-16 shrink-0 items-center justify-center rounded-full bg-primary/10">
                            <UserRound className="size-7 text-primary" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <h3 className="font-display truncate text-base font-medium text-foreground">
                            {dir.name}
                          </h3>
                          <p className="truncate text-sm text-muted-foreground">
                            {dir.designation}
                          </p>
                        </div>
                      </div>
                      {dir.bio ? (
                        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
                          {dir.bio}
                        </p>
                      ) : null}
                    </motion.div>
                  ))}
                </div>
              ) : null}

              {employees.length > 0 ? (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {employees.map((e, i) => (
                    <motion.div
                      key={`${e.designation}-${e.name}-${i}`}
                      initial={{ opacity: 0, y: 12 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.3, delay: i * 0.04 }}
                      className="rounded-xl border border-border/70 bg-card p-4"
                    >
                      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
                        {e.designation}
                      </p>
                      <p className="font-display mt-1 text-base font-medium text-foreground">
                        {e.name}
                      </p>
                    </motion.div>
                  ))}
                </div>
              ) : null}
            </div>
          )}
        </div>
      </section>

      <section className={catalogSectionClass}>
        <div className={catalogContainerClass}>
          <div className="mb-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between md:mb-5">
            <div>
              <SectionEyebrow>Faculty</SectionEyebrow>
              <h2 className="font-display mt-3 text-3xl font-medium leading-[1.05] tracking-tight text-foreground sm:text-4xl">
                Instructors on <em className="text-primary">grotutor.</em>
              </h2>
            </div>
            <Button asChild variant="outline" className="h-9 gap-1.5 rounded-full">
              <Link href="/instructors">
                Meet all instructors
                <ArrowUpRight className="size-3.5" />
              </Link>
            </Button>
          </div>

          {instructorsLoading ? (
            <div className={catalogInstructorGridClass}>
              {Array.from({ length: INSTRUCTOR_PREVIEW_COUNT }).map((_, i) => (
                <Skeleton key={i} className="aspect-[4/5] rounded-xl" />
              ))}
            </div>
          ) : instructorPreview.length > 0 ? (
            <div className={catalogInstructorGridClass}>
              {instructorPreview.map((instructor, i) => (
                <motion.div
                  key={instructor.profileId}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.35, delay: i * 0.05 }}
                >
                  <CatalogInstructorCard
                    href={`/instructors/${instructor.userId}`}
                    name={instructor.name}
                    specialty={
                      instructor.expertise?.[0] ?? instructor.experience ?? "Faculty"
                    }
                    avatarUrl={instructor.avatarUrl}
                  />
                </motion.div>
              ))}
            </div>
          ) : (
            <CatalogEmpty
              icon={<Users className="size-5" />}
              title="No instructors yet."
              description="Check back soon — applications are reviewed weekly."
            />
          )}
        </div>
      </section>

      <section className="pb-10 md:pb-12">
        <div className={catalogContainerClass}>
          <div className="relative overflow-hidden rounded-xl border border-white/10 bg-foreground p-5 text-background sm:p-6">
            <Image
              src="/images/landing/classroom-2.jpg"
              alt=""
              fill
              className="object-cover opacity-25"
              sizes="100vw"
            />
            <div className="absolute inset-0 bg-gradient-to-br from-foreground/85 via-foreground/65 to-foreground/45" />
            <div className="relative flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
              <div className="max-w-xl">
                <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-background/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-background/80 backdrop-blur-md">
                  <span className="inline-block h-px w-6 bg-background/30" />
                  Join us
                </p>
                <h2 className="font-display mt-3 text-xl font-medium leading-tight sm:text-2xl">
                  Ready to start your <em className="text-primary">journey?</em>
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-background/78">
                  Browse our courses or bring your own expertise to the platform.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  asChild
                  size="lg"
                  className="h-10 rounded-full bg-background px-5 text-foreground hover:bg-background/95"
                >
                  <Link href="/courses">
                    Browse courses
                    <ArrowUpRight className="size-4" />
                  </Link>
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className={catalogDarkOutlineClass}
                >
                  <Link href="/become-teacher">Become an instructor</Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
