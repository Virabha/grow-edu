"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import {
  ArrowUpRight,
  BookOpen,
  Clock,
  Users,
  Wallet,
} from "lucide-react";

import { CatalogHero } from "@/components/catalog/catalog-hero";
import {
  catalogContainerClass,
  catalogDarkOutlineClass,
  catalogSectionClass,
} from "@/components/catalog/catalog-ui";
import { Button } from "@/components/ui/button";
import { useService } from "@/lib/hooks/use-cms";
import { ApplicationForm } from "./_components/application-form";

const SERVICE_SLUG = "become-teacher";

const reasons = [
  {
    icon: Users,
    title: "Teach at scale",
    body: "One batch reaches hundreds of students preparing for the same exam, not a room of twelve.",
  },
  {
    icon: Wallet,
    title: "Paid per batch",
    body: "Compensation is agreed per batch before it starts, so you know what a cohort is worth to you.",
  },
  {
    icon: Clock,
    title: "Structured schedule",
    body: "Timetables, recordings and doubt sessions are managed by the platform, not by you.",
  },
  {
    icon: BookOpen,
    title: "Content support",
    body: "Question banks, practice sets and assessment tooling already exist. You bring the teaching.",
  },
];

const steps = [
  "Tell us what you teach and where you have taught before",
  "A short conversation with the academic team",
  "A recorded demonstration lesson on a topic you choose",
  "Onboarding, then your first batch",
];

export default function BecomeTeacherPage() {
  const { data: service, isLoading } = useService(SERVICE_SLUG);

  return (
    <div className="bg-background">
      <CatalogHero
        eyebrow="Teach with us"
        title={service?.title ?? "Become an instructor"}
        subtitle={
          service?.description ??
          "We are looking for teachers who can hold a cohort's attention for two hours and leave them able to solve the problem themselves."
        }
        actions={
          <>
            <Button asChild size="lg" className="h-10 rounded-full px-5">
              <Link href="#apply">
                Apply to teach
                <ArrowUpRight className="size-4" />
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className={catalogDarkOutlineClass}
            >
              <Link href="/instructors">Meet the faculty</Link>
            </Button>
          </>
        }
        aside={
          <div className="relative overflow-hidden rounded-xl border border-white/12 bg-background/8 p-5 backdrop-blur-md">
            <p className="font-display text-xs italic tracking-wide text-background/65">
              How we hire
            </p>
            <ol className="mt-3 space-y-2.5">
              {steps.map((step, index) => (
                <li key={step} className="flex gap-3">
                  <span className="font-display w-6 shrink-0 text-sm italic text-primary">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <p className="text-sm leading-snug text-background/80">
                    {step}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        }
      />

      <section className={cn("relative overflow-hidden", catalogSectionClass)}>
        <div
          className="pointer-events-none absolute -right-16 top-1/4 size-56 rounded-full bg-primary/5 blur-3xl"
          aria-hidden
        />
        <div className={cn("relative", catalogContainerClass)}>
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4 }}
            className="mb-8 max-w-xl md:mb-9"
          >
            <div className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              <span className="font-display text-base italic text-primary">
                02
              </span>
              <span className="inline-block h-px w-8 bg-border" />
              The brief
            </div>
            <h2 className="font-display mt-3 text-3xl font-medium leading-[1.05] tracking-tight text-foreground sm:text-4xl">
              Why teach on <em className="text-primary">grotutor</em>
            </h2>
          </motion.div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {reasons.map((reason, i) => (
              <motion.div
                key={reason.title}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.35, delay: i * 0.05 }}
                className="group relative overflow-hidden rounded-xl border border-border/70 bg-card p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-[0_18px_40px_-22px_rgba(28,25,23,0.18)] sm:p-5"
              >
                <span className="flex size-9 items-center justify-center rounded-lg border border-border bg-muted/40 text-primary transition-colors group-hover:border-primary/35 group-hover:bg-primary/10">
                  <reason.icon className="size-4" />
                </span>
                <h3 className="font-display mt-3 text-base font-medium leading-snug">
                  {reason.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                  {reason.body}
                </p>
                <div
                  className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/70 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                  aria-hidden
                />
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section
        id="apply"
        className={cn(
          "relative overflow-hidden border-t border-border bg-muted/30",
          catalogSectionClass,
        )}
      >
        <div className={catalogContainerClass}>
          <div className="grid items-start gap-6 lg:grid-cols-12">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4 }}
              className="lg:col-span-5"
            >
              <div className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                <span className="font-display text-base italic text-primary">
                  03
                </span>
                <span className="inline-block h-px w-8 bg-border" />
                The application
              </div>
              <h2 className="font-display mt-3 text-3xl font-medium leading-[1.05] tracking-tight text-foreground sm:text-4xl">
                Apply to <em className="text-primary">teach</em>
              </h2>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
                A short note is enough to start. The academic team reads every
                application and replies when the next intake is open.
              </p>
              <Link
                href="/instructors"
                className="group mt-5 inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-foreground transition-all hover:border-primary hover:bg-primary hover:text-primary-foreground"
              >
                Meet the faculty
                <ArrowUpRight className="size-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </Link>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.45, delay: 0.06 }}
              className="lg:col-span-7"
            >
              <ApplicationForm
                serviceId={service?.serviceId}
                isLoading={isLoading}
              />
            </motion.div>
          </div>
        </div>
      </section>
    </div>
  );
}
