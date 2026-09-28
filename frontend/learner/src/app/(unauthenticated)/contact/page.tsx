import type { Metadata } from "next";
import { Clock, Mail, MapPin, Phone } from "lucide-react";

export const metadata: Metadata = {
  title: "Contact Us",
  description:
    "Get in touch with the grotutor team. We are here to help with course questions, technical support, and general enquiries.",
};

const details = [
  {
    icon: Mail,
    label: "Email",
    value: "contact@grotutor.com",
    href: "mailto:contact@grotutor.com",
  },
  {
    icon: Phone,
    label: "Phone",
    value: "+91-6309046611",
    href: "tel:+916309046611",
  },
  {
    icon: MapPin,
    label: "Address",
    value: "House No# 2-13-58, Uppal, Hyderabad, Telangana, Pin - 500039",
    href: null,
  },
  {
    icon: Clock,
    label: "Support hours",
    value: "Monday – Saturday, 9 am – 6 pm IST",
    href: null,
  },
];

export default function ContactPage() {
  return (
    <main className="bg-background">
      <section className="border-b border-border bg-card py-16 md:py-20">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              — Contact —
            </p>
            <h1 className="font-display mt-4 text-4xl font-medium leading-tight tracking-tight text-foreground sm:text-5xl md:text-6xl">
              Get in <em className="text-primary">touch.</em>
            </h1>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground">
              Questions about a course, a technical problem, or anything else —
              drop us a line and we will respond within two business days.
            </p>
          </div>
        </div>
      </section>

      <section className="py-10 md:py-14">
        <div className="container mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-6 sm:grid-cols-2">
            {details.map((item) => (
              <div
                key={item.label}
                className="flex items-start gap-3 rounded-2xl border border-border bg-card p-6"
              >
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                  <item.icon className="size-4 text-primary" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                    {item.label}
                  </p>
                  {item.href ? (
                    <a
                      href={item.href}
                      className="mt-1 block text-sm font-medium text-foreground underline-offset-4 hover:text-primary hover:underline"
                    >
                      {item.value}
                    </a>
                  ) : (
                    <p className="mt-1 text-sm font-medium text-foreground">
                      {item.value}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-8 rounded-2xl border border-border bg-card p-7 text-center">
            <p className="text-sm leading-relaxed text-muted-foreground">
              The fastest way to reach us is by email at{" "}
              <a
                href="mailto:contact@grotutor.com"
                className="font-medium text-foreground underline-offset-4 hover:text-primary hover:underline"
              >
                contact@grotutor.com
              </a>
              . We aim to respond within 48 business hours.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
