export function LandingZigzag({ className = "mb-4" }: { className?: string }) {
  return (
    <svg
      width="60"
      height="20"
      viewBox="0 0 60 20"
      fill="none"
      className={className}
      aria-hidden
    >
      <path
        d="M2 14 L8 6 L14 14 L20 6 L26 14 L32 6 L38 14 L44 6 L50 14 L56 6"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="text-primary"
      />
    </svg>
  );
}
