"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod/v3";
import { Loader2 } from "lucide-react";
import { toast } from "@/lib/toast";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Apply for {service.title}</DialogTitle>
          <DialogDescription>
            {done
              ? "We received your application and will follow up by email."
              : "Share a few details and the team will get back to you."}
          </DialogDescription>
        </DialogHeader>

        {done ? (
          <DialogFooter>
            <Button type="button" onClick={() => onOpenChange(false)}>
              Close
            </Button>
          </DialogFooter>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="applicantName">Name</Label>
              <Input id="applicantName" {...register("applicantName")} />
              {errors.applicantName ? (
                <p className="text-xs text-destructive">
                  {errors.applicantName.message}
                </p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="applicantEmail">Email</Label>
              <Input
                id="applicantEmail"
                type="email"
                {...register("applicantEmail")}
              />
              {errors.applicantEmail ? (
                <p className="text-xs text-destructive">
                  {errors.applicantEmail.message}
                </p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="applicantPhone">Phone</Label>
              <Input id="applicantPhone" {...register("applicantPhone")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="note">Note</Label>
              <Textarea id="note" rows={4} {...register("note")} />
              {errors.note ? (
                <p className="text-xs text-destructive">{errors.note.message}</p>
              ) : null}
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={Boolean(submit.isLoading || submit.isPending)}
              >
                {submit.isLoading || submit.isPending ? (
                  <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                ) : null}
                Submit
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
