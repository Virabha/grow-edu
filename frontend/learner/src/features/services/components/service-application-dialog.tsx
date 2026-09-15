"use client";

import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod/v3";
import { motion } from "framer-motion";
import { Briefcase, CheckCircle2, Loader2, X } from "lucide-react";
import { toast } from "@/lib/toast";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SecureImage } from "@/components/ui/secure-image";
import { getLucideIcon } from "@/lib/lucide-icons";
import { useSubmitServiceApplication } from "@/lib/hooks/use-cms";
import { getApiError } from "@/lib/api/errors";
import type { Service } from "@/lib/api/services/cms";

const schema = z.object({
  applicantName: z.string().trim().min(2, "Enter your name"),
  applicantEmail: z.string().trim().email("Enter a valid email"),
  applicantPhone: z.string().trim().optional(),
  note: z.string().trim().min(20, "Add a short note about what you need"),
});

type Values = z.infer<typeof schema>;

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

export function ServiceApplicationDialog({
  open,
  onOpenChange,
  service,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  service: Service;
}) {
  const submit = useSubmitServiceApplication(service.serviceId);
  const [done, setDone] = useState(false);
  const coverImage = service.imageUrl ?? service.screenshots?.[0] ?? null;
  const { Icon } = useMemo(
    () => ({ Icon: service.iconName ? getLucideIcon(service.iconName) : Briefcase }),
    [service.iconName],
  );
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      applicantName: "",
      applicantEmail: "",
      applicantPhone: "",
      note: "",
    },
  });

  function close() {
    setDone(false);
    onOpenChange(false);
  }

  async function onSubmit(values: Values) {
    try {
      await submit.mutateAsync({
        applicantName: values.applicantName,
        applicantEmail: values.applicantEmail,
        applicantPhone: values.applicantPhone || undefined,
        formData: { note: values.note },
      });
      setDone(true);
      toast.success("Application sent");
      reset();
    } catch (err) {
      toast.error(getApiError(err, "Could not submit the application").message);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) setDone(false);
        onOpenChange(next);
      }}
      className="max-w-md overflow-hidden p-0"
    >
      <div className="relative aspect-[21/9] w-full shrink-0 overflow-hidden bg-muted">
        {coverImage ? (
          <SecureImage
            src={coverImage}
            alt=""
            className="size-full object-cover"
          />
        ) : (
          <div className="flex size-full items-center justify-center bg-gradient-to-br from-muted to-muted/40">
            <Icon className="size-9 text-muted-foreground/50" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
        <button
          type="button"
          onClick={close}
          aria-label="Close"
          className="absolute right-3 top-3 flex size-7 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm transition-colors hover:bg-black/60"
        >
          <X className="size-3.5" />
        </button>
        <motion.h2
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="absolute inset-x-4 bottom-3 font-display text-xl font-semibold tracking-tight text-white"
        >
          {service.title}
        </motion.h2>
      </div>

      <DialogContent className="p-4 sm:p-5">
        {done ? (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="py-2 text-center"
          >
            <motion.span
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.35, delay: 0.1, ease: "backOut" }}
              className="mx-auto flex size-11 items-center justify-center rounded-full bg-muted text-primary"
            >
              <CheckCircle2 className="size-5" />
            </motion.span>
            <h3 className="mt-3 font-display text-lg font-semibold tracking-tight text-foreground">
              Application received
            </h3>
            <p className="mx-auto mt-1.5 max-w-xs text-sm leading-relaxed text-muted-foreground">
              We received your application and will follow up by email.
            </p>
            <Button onClick={close} className="mt-5 h-9 rounded-md px-5">
              Close
            </Button>
          </motion.div>
        ) : (
          <>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3, delay: 0.05 }}
              className="mb-3 text-sm text-muted-foreground"
            >
              Share a few details and the team will get back to you.
            </motion.p>

            <motion.form
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.1 }}
              onSubmit={handleSubmit(onSubmit)}
              className="space-y-3"
              noValidate
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <Field
                  id="applicantName"
                  label="Name"
                  error={errors.applicantName?.message}
                >
                  <Input
                    id="applicantName"
                    className={fieldClass}
                    {...register("applicantName")}
                  />
                </Field>
                <Field
                  id="applicantEmail"
                  label="Email"
                  error={errors.applicantEmail?.message}
                >
                  <Input
                    id="applicantEmail"
                    type="email"
                    className={fieldClass}
                    {...register("applicantEmail")}
                  />
                </Field>
              </div>

              <Field id="applicantPhone" label="Phone (optional)">
                <Input
                  id="applicantPhone"
                  className={fieldClass}
                  {...register("applicantPhone")}
                />
              </Field>

              <Field id="note" label="Note" error={errors.note?.message}>
                <Textarea
                  id="note"
                  rows={4}
                  className="min-h-[96px] rounded-md border-border bg-background text-sm shadow-none focus-visible:border-primary/50 focus-visible:ring-1 focus-visible:ring-primary/35 focus-visible:ring-offset-0"
                  {...register("note")}
                />
              </Field>

              <DialogFooter className="p-0 pt-1">
                <Button type="button" variant="ghost" onClick={close}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={submit.isPending}
                  className="min-w-24"
                >
                  {submit.isPending ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : null}
                  Submit
                </Button>
              </DialogFooter>
            </motion.form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
