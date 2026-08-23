export const dynamic = "force-dynamic";

export default async function MaintenancePage() {
  const base = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000").replace(/\/$/, "");
  let title = "We'll be back soon";
  let message = "We are currently performing scheduled maintenance. Please check back later.";
  let expectedBack = "";

  try {
    const res = await fetch(`${base}/public/maintenance`, { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as {
        title?: string;
        message?: string;
        expectedBack?: string;
      };
      if (typeof data.title === "string" && data.title) title = data.title;
      if (typeof data.message === "string" && data.message) message = data.message;
      if (typeof data.expectedBack === "string") expectedBack = data.expectedBack;
    }
  } catch {
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-6">
      <div className="max-w-lg w-full text-center space-y-4">
        <h1 className="text-3xl font-bold">{title}</h1>
        <p className="text-muted-foreground">{message}</p>
        {expectedBack && (
          <p className="text-sm text-muted-foreground">
            Expected back: {expectedBack}
          </p>
        )}
      </div>
    </div>
  );
}
