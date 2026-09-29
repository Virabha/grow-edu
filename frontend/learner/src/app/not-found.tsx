import Link from "next/link";
import { BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 py-16 text-center">
      <div className="mb-5 grid size-14 place-items-center rounded-full bg-muted">
        <BookOpen className="size-7 text-muted-foreground" />
      </div>
      <h1 className="font-display text-2xl font-medium tracking-tight text-foreground sm:text-3xl">
        Page not found
      </h1>
      <p className="mt-3 max-w-md text-sm text-muted-foreground">
        The page you&apos;re looking for doesn&apos;t exist or may have been moved.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
        <Button asChild className="h-10 rounded-full px-5">
          <Link href="/">Go home</Link>
        </Button>
        <Button asChild variant="outline" className="h-10 rounded-full px-5">
          <Link href="/courses">Browse courses</Link>
        </Button>
      </div>
    </div>
  );
}
