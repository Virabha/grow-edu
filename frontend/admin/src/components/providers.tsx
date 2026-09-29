"use client";
import { QueryProvider } from "@/lib/providers/query-provider";
import { Toaster } from "sonner";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <QueryProvider>
      {children}
      <Toaster
        position="bottom-right"
        toastOptions={{
          className:
            "rounded-md border border-border bg-card text-card-foreground shadow-md",
        }}
      />
    </QueryProvider>
  );
}
