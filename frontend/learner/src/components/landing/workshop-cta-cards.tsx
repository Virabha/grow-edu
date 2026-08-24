"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { WorkshopCtaBlock } from "@/lib/public-content";

export function WorkshopCtaCards({ block }: { block: WorkshopCtaBlock }) {
  const {
    learnerTitle,
    learnerPoints,
    learnerCtaText,
    learnerCtaLink,
    instructorTitle,
    instructorPoints,
    instructorCtaText,
    instructorCtaLink,
  } = block;

  return (
    <section className="bg-background py-12 md:py-14">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between md:mb-9">
          <div className="max-w-xl">
            <div className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              <span className="font-display text-base italic text-primary">
                06
              </span>
              <span className="inline-block h-px w-8 bg-border" />
              Two ways in
            </div>
            <h2 className="font-display mt-3 text-3xl font-medium leading-[1.05] tracking-tight text-foreground sm:text-4xl">
              Step in as a student.{" "}
              <em className="text-primary">Or as a mentor.</em>
            </h2>
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="group relative overflow-hidden rounded-2xl bg-foreground p-5 text-background shadow-xl sm:p-7"
          >
            <div className="absolute inset-0 opacity-30">
              <Image
                src="/images/landing/study-1.jpg"
                alt=""
                fill
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 50vw"
              />
              <div className="absolute inset-0 bg-gradient-to-tr from-foreground via-foreground/85 to-foreground/60" />
            </div>
            <div className="relative">
              <p className="font-display text-xs italic tracking-wide text-background/70">
                {learnerTitle}
              </p>
              <h3 className="font-display mt-2 text-2xl font-medium leading-tight sm:text-3xl">
                Learn the skills that ship.
              </h3>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-background/75">
                Curated programmes across academics, executive courses and
                languages — all built for outcomes you can put on a resume.
              </p>
              <ul className="mt-5 grid grid-cols-1 gap-x-4 gap-y-2 sm:grid-cols-2">
                {learnerPoints.map((p) => (
                  <li
                    key={p}
                    className="flex items-center gap-2 text-xs text-background/90 sm:text-sm"
                  >
                    <CheckCircle2 className="size-4 shrink-0 text-primary" />
                    {p}
                  </li>
                ))}
              </ul>
              <Button
                size="lg"
                className="mt-5 h-10 gap-2 rounded-full bg-background px-5 text-sm font-medium text-foreground hover:bg-background/95"
                asChild
              >
                <Link href={learnerCtaLink}>
                  {learnerCtaText}
                  <ArrowUpRight className="size-4" />
                </Link>
              </Button>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="group relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-7"
          >
            <div className="absolute inset-0 opacity-30">
              <Image
                src="/images/landing/classroom-2.jpg"
                alt=""
                fill
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 50vw"
              />
              <div className="absolute inset-0 bg-gradient-to-tr from-card via-card/90 to-card/70" />
            </div>
            <div className="relative">
              <p className="font-display text-xs italic tracking-wide text-muted-foreground">
                {instructorTitle}
              </p>
              <h3 className="font-display mt-2 text-2xl font-medium leading-tight text-foreground sm:text-3xl">
                Turn expertise into impact.
              </h3>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
                Join a vetted network of educators. We handle the platform —
                you focus on teaching what you do best.
              </p>
              <ul className="mt-5 grid grid-cols-1 gap-x-4 gap-y-2 sm:grid-cols-2">
                {instructorPoints.map((p) => (
                  <li
                    key={p}
                    className="flex items-center gap-2 text-xs text-foreground sm:text-sm"
                  >
                    <CheckCircle2 className="size-4 shrink-0 text-primary" />
                    {p}
                  </li>
                ))}
              </ul>
              <Button
                size="lg"
                className="mt-5 h-10 gap-2 rounded-full bg-foreground px-5 text-sm font-medium text-background hover:bg-foreground/90"
                asChild
              >
                <Link href={instructorCtaLink}>
                  {instructorCtaText}
                  <ArrowUpRight className="size-4" />
                </Link>
              </Button>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
