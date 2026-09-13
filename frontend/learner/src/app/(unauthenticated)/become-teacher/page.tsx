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
            <Button asChild size="sm" className="h-9 rounded-lg px-4">
              <Link href="#apply">
                Apply to teach
                <ArrowUpRight className="size-4" />
              </Link>
            </Button>
            <Button asChild size="sm" variant="outline" className="h-9 rounded-lg">
              <Link href="/instructors">Meet the faculty</Link>
            </Button>
          </>
        }
      />

      <section className={catalogSectionClass}>
        <div className={catalogContainerClass}>
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
            How we hire
          </p>
          <h2 className="mt-1 text-xl font-semibold tracking-tight">From note to first batch</h2>
          <ol className="mt-3 divide-y divide-border border-y border-border">
            {steps.map((step, index) => (
              <li key={step} className="flex gap-4 py-2.5">
                <span className="w-8 shrink-0 font-mono text-[11px] text-muted-foreground">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="text-sm text-foreground">{step}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className={catalogSectionClass}>
        <div className={catalogContainerClass}>
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
            The brief
          </p>
          <h2 className="mt-1 text-xl font-semibold tracking-tight">Why teach on grotutor</h2>
          <dl className="mt-3 divide-y divide-border border-y border-border">
            {reasons.map((reason) => (
              <div
                key={reason.title}
                className="grid gap-1 py-3 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-6"
              >
                <dt className="flex items-center gap-2 text-sm font-semibold">
                  <reason.icon className="size-4 text-primary" />
                  {reason.title}
                </dt>
                <dd className="text-sm text-muted-foreground">{reason.body}</dd>
              </div>
            ))}
          </dl>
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
