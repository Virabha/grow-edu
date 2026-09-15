"use client";

import { BookOpen, Clock, Users, Wallet } from "lucide-react";
import { MarketingBriefGrid } from "@/components/landing/marketing-brief-grid";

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

export function TeachBrief() {
  return (
    <MarketingBriefGrid
      eyebrow="The brief"
      title="Why teach on grotutor"
      items={reasons}
    />
  );
}
