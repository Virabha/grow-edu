import Link from "next/link";
import { SubjectArt } from "@/components/home/course-cover";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 py-8 text-center">
      <SubjectArt kind="book" sizes="14rem" className="h-bob h-auto w-48" />
      <h1 className="h-display h-poster mt-4 text-5xl text-foreground md:text-7xl">
        Page not found
      </h1>
      <p className="mt-3 max-w-md text-base text-muted-foreground">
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
