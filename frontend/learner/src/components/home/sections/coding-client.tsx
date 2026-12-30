"use client";

import Link from "next/link";
import { useProblems } from "@/lib/hooks/use-coding";
import { useAuthStore } from "@/lib/store/auth-store";
import { HomeButton } from "../primitives";

type Guest = { title: string; body: string; cta: string; href: string };

function difficultyLabel(difficulty: number): string {
  if (difficulty <= 3) return "Easy";
  if (difficulty <= 7) return "Medium";
  return "Hard";
}

export function CodingClient({ guest }: { guest: Guest }) {
  const user = useAuthStore((state) => state.user);
  const { data: problems = [], isLoading } = useProblems(Boolean(user));
  const featured = problems.slice(0, 6);

  if (!user) {
    if (!guest.title && !guest.body && !guest.cta) return null;
    return (
      <div
        data-reveal
        className="grid gap-8 border-t border-(--h-ink-line) pt-8 md:grid-cols-12 md:gap-8 md:pt-12"
      >
        <div className="md:col-span-8">
          {guest.title ? (
            <p className="h-display text-4xl md:text-6xl">{guest.title}</p>
          ) : null}
          {guest.body ? (
            <p className="h-mono mt-5 max-w-xl leading-relaxed text-(--h-on-ink-muted)">{guest.body}</p>
          ) : null}
        </div>
        {guest.cta && guest.href ? (
          <div className="md:col-span-4 md:flex md:items-end md:justify-end">
            <HomeButton href={guest.href} tone="ink">
              {guest.cta}
            </HomeButton>
          </div>
        ) : null}
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="divide-y divide-(--h-ink-line) border-y border-(--h-ink-line)">
        {Array.from({ length: 5 }).map((_, index) => (
          <div key={index} className="h-16 animate-pulse bg-(--h-on-ink)/5" />
        ))}
      </div>
    );
  }

  if (featured.length === 0) {
    return <p className="h-mono text-(--h-on-ink-muted)">No published problems yet.</p>;
  }

  return (
    <ol data-reveal className="divide-y divide-(--h-ink-line) border-y border-(--h-ink-line)">
      {featured.map((problem, index) => (
        <li key={problem.problemId}>
          <Link
            href={`/coding/${problem.problemId}`}
            className="group grid min-h-16 grid-cols-[2.5rem_1fr_auto] items-center gap-3 px-1 py-3 outline-none transition-colors hover:bg-(--h-on-ink)/5 focus-visible:bg-(--h-on-ink)/5 motion-reduce:transition-none md:grid-cols-[4rem_1fr_auto] md:gap-6"
          >
            <span className="h-mono text-(--h-on-ink-muted)">{String(index + 1).padStart(2, "0")}</span>
            <span className="min-w-0 truncate text-base font-medium md:text-xl">{problem.title}</span>
            <span className="h-mono text-(--h-accent)">{difficultyLabel(problem.difficulty)}</span>
          </Link>
        </li>
      ))}
    </ol>
  );
}
