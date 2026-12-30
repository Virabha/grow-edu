import type { Metadata } from "next";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { openingHours } from "@/components/landing/footer";
import { MarketingHero } from "@/components/landing/marketing-hero";
import { getSiteConfig } from "@/lib/site-config";

export const metadata: Metadata = {
  title: "Contact Us",
  description:
    "Get in touch with the grotutor team. We are here to help with course questions, technical support, and general enquiries.",
};

export default async function ContactPage() {
  const config = await getSiteConfig();
  const { general } = config.settings;
  const email = general.contactEmail.trim();
  const phone = general.contactPhone.trim();
  const details = [
    { icon: Mail, label: "Email", value: email, href: `mailto:${email}` },
    { icon: Phone, label: "Phone", value: phone, href: `tel:${phone.replace(/[^+\d]/g, "")}` },
    { icon: MapPin, label: "Address", value: general.address.trim(), href: null },
    { icon: Clock, label: "Support hours", value: openingHours(config).join(", "), href: null },
  ].filter((item) => item.value);

  return (
    <main className="bg-background">
      <MarketingHero
        tone="yellow"
        art={["talk", "net", "spark"]}
        eyebrow="Contact"
        title="Get in touch"
        subtitle="Questions about a course, a technical problem, or anything else — drop us a line and we will respond within two business days."
      />

      <section className="py-6 md:py-9">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid gap-3 sm:grid-cols-2">
            {details.map((item) => (
              <div
                key={item.label}
                className="flex items-start gap-3 rounded-2xl border border-border bg-card p-5"
              >
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                  <item.icon className="size-4 text-primary" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-muted-foreground">
                    {item.label}
                  </p>
                  {item.href ? (
                    <a
                      href={item.href}
                      className="mt-0.5 block text-base font-semibold text-foreground underline-offset-4 hover:text-primary hover:underline"
                    >
                      {item.value}
                    </a>
                  ) : (
                    <p className="mt-0.5 text-base font-semibold text-foreground">
                      {item.value}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>

          {email ? (
            <div className="mt-3 rounded-2xl border border-border bg-card p-5 md:p-5 text-center">
              <p className="text-sm leading-relaxed text-muted-foreground">
                The fastest way to reach us is by email at{" "}
                <a
                  href={`mailto:${email}`}
                  className="font-medium text-foreground underline-offset-4 hover:text-primary hover:underline"
                >
                  {email}
                </a>
                . We aim to respond within 48 business hours.
              </p>
            </div>
          ) : null}
        </div>
      </section>
    </main>
  );
}
