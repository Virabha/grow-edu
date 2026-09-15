export const PROTECTED_PATHS = [
  "/dashboard",
  "/profile",
  "/my-batches",
  "/my-courses",
  "/orders",
  "/quizzes",
  "/checkout",
  "/payment",
  "/coding",
  "/live-class",
];

export function isProtectedPath(pathname: string): boolean {
  const isLearnRoute = /^\/courses\/[^/]+\/learn/.test(pathname);
  const isWatchRoute = /^\/(courses|batches)\/[^/]+\/watch/.test(pathname);
  return (
    isLearnRoute ||
    isWatchRoute ||
    PROTECTED_PATHS.some(
      (path) => pathname === path || pathname.startsWith(`${path}/`),
    )
  );
}
