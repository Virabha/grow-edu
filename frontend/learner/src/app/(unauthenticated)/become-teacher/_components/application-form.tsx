"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod/v3";
import Link from "next/link";
import { CheckCircle2, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useSubmitServiceApplication } from "@/lib/hooks/use-cms";
import { getApiError } from "@/lib/api/errors";
import { pressClass } from "@/components/catalog/catalog-ui";
import { cn } from "@/lib/utils";

const applicationSchema = z.object({
  fullName: z.string().trim().min(2, "Name must be at least 2 characters"),
  email: z.string().min(1, "Email is required").email("Enter a valid email"),
  phone: z.string().trim().optional(),
  subject: z.string().trim().min(2, "Tell us what you teach"),
  experience: z.string().trim().min(1, "Tell us how long you have taught"),
  about: z
    .string()
    .trim()
    .min(40, "A few sentences help us understand your teaching"),
});

type ApplicationFormValues = z.infer<typeof applicationSchema>;

const fieldClass =
  "h-10 rounded-md border-border bg-background shadow-none focus-visible:border-primary/50 focus-visible:ring-1 focus-visible:ring-primary/35";

function Field({
  id,
  label,
  error,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label
        htmlFor={id}
        className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground"
      >
        {label}
      </Label>
      {children}
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
    </div>
  );
}

export function ApplicationForm({
  serviceId,
  isLoading,
}: {
  serviceId?: string;
  isLoading: boolean;
}) {
  const submit = useSubmitServiceApplication(serviceId);
  const [submitted, setSubmitted] = useState<ApplicationFormValues | null>(
    null,
  );
  const applicationsOpen = Boolean(serviceId);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ApplicationFormValues>({
    resolver: zodResolver(applicationSchema),
    defaultValues: {
      fullName: "",
      email: "",
      phone: "",
      subject: "",
      experience: "",
      about: "",
    },
  });

  const onSubmit = async (data: ApplicationFormValues) => {
    try {
      await submit.mutateAsync({
        applicantName: data.fullName,
        applicantEmail: data.email,
        applicantPhone: data.phone || undefined,
        formData: {
          subject: data.subject,
          experience: data.experience,
          about: data.about,
        },
      });
      setSubmitted(data);
      toast.success("Application received. We will be in touch.");
    } catch (err) {
      toast.error(
        getApiError(err, "Could not send your application. Please try again.")
          .message,
      );
    }
  };

  if (submitted) {
    return (
      <div className="rounded-md border border-border bg-card px-5 py-9 text-center sm:px-6">
        <span className="mx-auto flex size-10 items-center justify-center rounded-md border border-border bg-muted/50 text-primary">
          <CheckCircle2 className="size-5" />
        </span>
        <h3 className="mt-4 font-display text-xl font-semibold tracking-tight">
          Application received
        </h3>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
          Thank you, {submitted.fullName}. The academic team reviews every
          application and will contact you at {submitted.email}.
        </p>
        <Button
          asChild
          className={cn("mt-6 h-9 rounded-md px-4", pressClass)}
          variant="outline"
        >
          <Link href="/">Back to home</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="rounded-md border border-border bg-card p-4 sm:p-5">
      <div className="mb-4 border-b border-border pb-3">
        <p className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
          Instructor intake
        </p>
        <p className="mt-1 text-sm text-foreground">
          Tell us what you teach. We reply when the next cohort is hiring.
        </p>
      </div>

      {!isLoading && !applicationsOpen ? (
        <p className="mb-4 rounded-md border border-border bg-muted/40 px-3 py-2.5 text-sm text-muted-foreground">
          Applications are not open at the moment. Write to us and we will let
          you know when the next intake begins.
        </p>
      ) : null}

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-4"
        noValidate
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="fullName" label="Full name" error={errors.fullName?.message}>
            <Input id="fullName" className={fieldClass} {...register("fullName")} />
          </Field>
          <Field id="email" label="Email" error={errors.email?.message}>
            <Input
              id="email"
              type="email"
              className={fieldClass}
              {...register("email")}
            />
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="phone" label="Phone (optional)">
            <Input id="phone" className={fieldClass} {...register("phone")} />
          </Field>
          <Field
            id="subject"
            label="Subject you teach"
            error={errors.subject?.message}
          >
            <Input
              id="subject"
              placeholder="Physics, Organic Chemistry, Data Structures"
              className={fieldClass}
              {...register("subject")}
            />
          </Field>
        </div>

        <Field
          id="experience"
          label="Years of teaching experience"
          error={errors.experience?.message}
        >
          <Input
            id="experience"
            placeholder="4 years, JEE Physics"
            className={fieldClass}
            {...register("experience")}
          />
        </Field>

        <Field
          id="about"
          label="Tell us about your teaching"
          error={errors.about?.message}
        >
          <Textarea
            id="about"
            rows={4}
            placeholder="Where have you taught, what results have your students seen, and how do you approach a topic students usually find hard?"
            className="min-h-[96px] rounded-md border-border bg-background text-sm shadow-none focus-visible:border-primary/50 focus-visible:ring-1 focus-visible:ring-primary/35 focus-visible:ring-offset-0"
            {...register("about")}
          />
        </Field>

        <Button
          type="submit"
          size="lg"
          disabled={submit.isPending || !applicationsOpen}
          className={cn("h-10 w-full rounded-md sm:w-auto sm:px-5", pressClass)}
        >
          {submit.isPending ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Sending...
            </>
          ) : (
            "Send application"
          )}
        </Button>
      </form>
    </div>
  );
}
