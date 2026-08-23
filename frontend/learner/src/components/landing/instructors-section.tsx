"use client";

import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { ArrowUpRight, BookOpen, Star, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { useInstructors } from "@/lib/hooks/use-cms";

function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

const fallbackAvatars = [
  "/images/landing/mentor-1.jpg",
  "/images/landing/mentor-2.jpg",
  "/images/landing/mentor-3.jpg",
  "/images/landing/mentor-4.jpg",
];

export function InstructorsSection() {
  const { data: instructors = [], isLoading } = useInstructors();

  if (isLoading) {
    return (
      <section className="bg-background py-12 md:py-14">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="aspect-[4/5] animate-pulse rounded-xl bg-card"
              />
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (!instructors.length) return null;

  return (
    <section
      className="relative overflow-hidden bg-background py-12 md:py-14"
      aria-labelledby="instructors-heading"
    >
      <div
        className="pointer-events-none absolute right-0 top-1/3 size-56 rounded-full bg-primary/5 blur-3xl"
        aria-hidden
      />

      <div className="relative container mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.45 }}
          className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between md:mb-9"
        >
          <div className="max-w-xl">
            <div className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              <span className="font-display text-base italic text-primary">
                04
              </span>
              <span className="inline-block h-px w-8 bg-border" />
              The faculty
            </div>
            <h2
              id="instructors-heading"
              className="font-display mt-3 text-3xl font-medium leading-[1.05] tracking-tight text-foreground sm:text-4xl"
            >
              Practitioners. Researchers.{" "}
              <em className="text-primary">Teachers.</em>
            </h2>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
              Every mentor on grotutor has shipped, built, or trained in the
              field they teach. No exceptions.
            </p>
          </div>
          <Link
            href="/instructors"
            className="group inline-flex shrink-0 items-center gap-1.5 self-start rounded-full border border-border px-4 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-foreground transition-all hover:border-primary hover:bg-primary hover:text-primary-foreground sm:self-end"
          >
            Meet the faculty
            <ArrowUpRight className="size-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </Link>
        </motion.div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:gap-4">
          {instructors.slice(0, 8).map((person, i) => {
            const featured = i === 1 || i === 5;

            return (
              <motion.div
                key={person.profileId}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.35, delay: i * 0.05 }}
                className={cn(
                  i % 2 === 0 ? "lg:translate-y-2" : "lg:-translate-y-1",
                )}
              >
                <Link
                  href={`/instructors/${person.userId}`}
                  className={cn(
                    "group relative block overflow-hidden rounded-xl border bg-card transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_40px_-22px_rgba(28,25,23,0.22)]",
                    featured
                      ? "border-primary/35 ring-1 ring-primary/20"
                      : "border-border/70 hover:border-primary/40",
                  )}
                >
                  <div className="relative aspect-[4/5] overflow-hidden bg-muted">
                    {person.avatarUrl ? (
                      <Image
                        src={person.avatarUrl}
                        alt={person.name}
                        fill
                        className="object-cover transition-transform duration-500 group-hover:scale-110"
                        sizes="(max-width: 1024px) 50vw, 25vw"
                        unoptimized={person.avatarUrl.startsWith("http")}
                      />
                    ) : (
                      <Image
                        src={
                          fallbackAvatars[i % fallbackAvatars.length] ??
                          "/images/landing/mentor-1.jpg"
                        }
                        alt={person.name}
                        fill
                        className="object-cover transition-transform duration-500 group-hover:scale-110"
                        sizes="(max-width: 1024px) 50vw, 25vw"
                      />
                    )}

                    <div className="absolute inset-0 bg-gradient-to-t from-foreground/85 via-foreground/20 to-transparent transition-opacity duration-300 group-hover:from-foreground/90" />

                    <div className="absolute left-2.5 top-2.5 z-10 flex items-center gap-1 rounded-full border border-white/10 bg-background/75 px-2 py-0.5 text-[10px] font-semibold text-foreground backdrop-blur-md">
                      <Star className="size-2.5 fill-primary text-primary" />
                      5.0
                    </div>

                    {!person.avatarUrl && (
                      <span className="font-display absolute right-2.5 top-2.5 text-[10px] uppercase tracking-widest text-white/70">
                        {getInitials(person.name)}
                      </span>
                    )}

                    <span
                      className={cn(
                        "font-display pointer-events-none absolute right-2.5 top-10 text-[10px] font-semibold uppercase tracking-[0.2em]",
                        featured ? "text-primary/80" : "text-white/25",
                      )}
                      aria-hidden
                    >
                      {String(i + 1).padStart(2, "0")}
                    </span>

                    <div className="absolute inset-x-0 bottom-0 p-3">
                      <div className="flex items-end justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-display truncate text-base font-medium leading-tight text-white sm:text-[17px]">
                            {person.name}
                          </p>
                          <p className="mt-0.5 truncate text-[10px] uppercase tracking-[0.16em] text-white/65">
                            {person.expertise?.[0] ?? "Faculty"}
                          </p>
                        </div>
                        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-background/90 text-foreground backdrop-blur-md transition-all group-hover:scale-110 group-hover:bg-primary group-hover:text-primary-foreground">
                          <ArrowUpRight className="size-3.5" />
                        </span>
                      </div>

                      <div className="mt-2 flex items-center gap-3 text-[9px] font-medium uppercase tracking-[0.14em] text-white/45">
                        <span className="flex items-center gap-1">
                          <BookOpen className="size-2.5" />
                          Courses
                        </span>
                        <span className="size-0.5 rounded-full bg-white/30" />
                        <span className="flex items-center gap-1">
                          <Users className="size-2.5" />
                          Cohorts
                        </span>
                      </div>
                    </div>
                  </div>

                  <div
                    className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/70 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                    aria-hidden
                  />
                </Link>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
