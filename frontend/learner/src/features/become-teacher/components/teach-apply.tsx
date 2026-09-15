"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import {
  catalogContainerClass,
  catalogSectionClass,
  pressClass,
} from "@/components/catalog/catalog-ui";
import { cn } from "@/lib/utils";
import { ApplicationForm } from "./application-form";

export function TeachApply({
  serviceId,
  isLoading,
}: {
  serviceId?: string;
  isLoading: boolean;
}) {
  return (
    <section
      id="apply"
      className={cn(catalogSectionClass, "scroll-mt-20 bg-muted/25 pb-10 md:pb-12")}
    >
      <div className={catalogContainerClass}>
        <div className="grid items-start gap-6 lg:grid-cols-12 lg:gap-8">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4 }}
            className="lg:col-span-5"
          >
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
              The application
            </p>
            <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Apply to teach
            </h2>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
              A short note is enough to start. The academic team reads every
              application and replies when the next intake is open.
            </p>
            <Link
              href="/instructors"
              className={cn(
                "mt-5 inline-flex h-9 items-center gap-1.5 rounded-md border border-border bg-card px-3 text-sm font-medium text-foreground hover:bg-muted",
                pressClass,
              )}
            >
              Meet the faculty
              <ArrowUpRight className="size-3.5" />
            </Link>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.45, delay: 0.06 }}
            className="lg:col-span-7"
          >
            <ApplicationForm serviceId={serviceId} isLoading={isLoading} />
          </motion.div>
        </div>
      </div>
    </section>
  );
}
