"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { SubjectArt } from "@/components/home/course-cover";
import { ThemeToggle } from "@/components/theme-toggle";

export function AuthSplit({
  eyebrow,
  title,
  subtitle,
  extras,
  children,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  extras?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-dvh bg-background">
      <aside className="relative isolate hidden w-1/2 flex-col justify-between overflow-hidden bg-(--h-blue) p-8 text-white lg:flex xl:p-10">
        <Image
          src="/images/landing/student-cutout.webp"
          alt=""
          width={660}
          height={1096}
          sizes="30vw"
          className="absolute right-0 bottom-0 -z-10 h-[62%] w-auto max-w-none translate-x-[12%]"
        />
        <div className="absolute top-[14%] right-[38%] -z-10 w-28 -rotate-12" aria-hidden>
          <SubjectArt kind="cap" sizes="7rem" className="h-bob h-auto w-full" />
        </div>
        <div className="absolute top-[9%] right-[6%] -z-10 w-24 rotate-12" aria-hidden>
          <SubjectArt kind="spark" sizes="6rem" className="h-bob h-auto w-full" />
        </div>
        <Link href="/" className="inline-flex items-center gap-2.5 self-start">
          <Image src="/logo.png" alt="" width={40} height={40} className="rounded-md" />
          <span className="text-lg font-semibold tracking-tight">grotutor</span>
        </Link>
        <div className="max-w-[54%]">
          <p className="text-sm font-semibold text-(--h-accent)">{eyebrow}</p>
          <h2 className="h-display h-poster mt-3 text-[clamp(2.25rem,3.6vw,3.75rem)]">{title}</h2>
          <p className="mt-4 text-base leading-relaxed text-white/90">{subtitle}</p>
          {extras}
        </div>
      </aside>

      <main className="relative flex w-full flex-col lg:w-1/2">
        <div className="flex items-center justify-between px-4 py-3 lg:hidden">
          <Link href="/" className="flex items-center gap-2">
            <Image
              src="/logo.png"
              alt="grotutor"
              width={36}
              height={36}
              className="rounded-lg"
            />
            <span className="text-lg font-semibold">grotutor</span>
          </Link>
          <ThemeToggle compact />
        </div>
        <div className="relative flex min-h-0 flex-1 items-start justify-center overflow-y-auto px-4 py-4 sm:items-center sm:px-8 sm:py-8">
          <div className="absolute right-4 top-4 hidden lg:block">
            <ThemeToggle compact />
          </div>
          <div className="w-full max-w-sm">{children}</div>
        </div>
      </main>
    </div>
  );
}
