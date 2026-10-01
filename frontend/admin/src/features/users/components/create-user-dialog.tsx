"use client";
import * as React from "react";
import { FormSheet } from "@/components/ui/form-sheet";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/lib/toast";
import { getApiError } from "@/lib/api/errors";
import { useCreateUser } from "../hooks/use-users";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

interface Draft {
  firstName: string;
  lastName: string;
  email: string;
  role: "LEARNER" | "INSTRUCTOR";
}

const EMPTY: Draft = {
  firstName: "",
  lastName: "",
  email: "",
  role: "LEARNER",
};

const AWAY: { position: "top-center" } = { position: "top-center" };

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CreateUserDialog({ open, onOpenChange }: Props) {
  const [draft, setDraft] = React.useState<Draft>(EMPTY);
  const [errors, setErrors] = React.useState<Partial<Record<keyof Draft, string>>>({});
  const create = useCreateUser();

  React.useEffect(() => {
    if (!open) {
      setDraft(EMPTY);
      setErrors({});
    }
  }, [open]);

  function validate(): Partial<Record<keyof Draft, string>> {
    const next: Partial<Record<keyof Draft, string>> = {};
    if (draft.firstName.trim() === "") next.firstName = "First name is required";
    if (draft.lastName.trim() === "") next.lastName = "Last name is required";
    const email = draft.email.trim().toLowerCase();
    if (email === "") {
      next.email = "Email is required";
    } else if (email.length > 255) {
      next.email = "Email must be 255 characters or fewer";
    } else if (!EMAIL_RE.test(email)) {
      next.email = "Enter a valid email address, for example name@example.com";
    }
    return next;
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fieldErrors = validate();
    setErrors(fieldErrors);
    if (Object.keys(fieldErrors).length > 0) return;

    create.mutate(
      {
        firstName: draft.firstName.trim(),
        lastName: draft.lastName.trim(),
        email: draft.email.trim().toLowerCase(),
        role: draft.role,
      },
      {
        onSuccess: (created) => {
          toast.success("User created", {
            ...AWAY,
            duration: 30000,
            description: `Temporary password for ${created.email}: ${created.temporaryPassword}`,
          });
          onOpenChange(false);
        },
        onError: (err: unknown) => {
          const apiError = getApiError(err, "Could not create the user");
          const duplicate =
            apiError.statusCode === 409 ||
            /already exists/i.test(apiError.message);
          if (apiError.fieldErrors.email || duplicate) {
            setErrors((prev) => ({
              ...prev,
              email:
                apiError.fieldErrors.email ??
                "An account with that email already exists",
            }));
            return;
          }
          toast.error(apiError.message, AWAY);
        },
      },
    );
  }

  return (
    <FormSheet
      open={open}
      onOpenChange={onOpenChange}
      title="Create user"
      description="Creates an account with a temporary password you can pass on."
      onSubmit={handleSubmit}
      submitLabel="Create user"
      submitting={create.isPending}
    >
      <div className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="cu-first">First name</Label>
          <Input
            id="cu-first"
            value={draft.firstName}
            autoComplete="given-name"
            aria-invalid={!!errors.firstName}
            aria-describedby={errors.firstName ? "cu-first-err" : undefined}
            onChange={(e) => {
              setDraft((d) => ({ ...d, firstName: e.target.value }));
              setErrors((prev) => ({ ...prev, firstName: undefined }));
            }}
            placeholder="Priya"
          />
          {errors.firstName && (
            <p id="cu-first-err" className="text-xs text-destructive">
              {errors.firstName}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="cu-last">Last name</Label>
          <Input
            id="cu-last"
            value={draft.lastName}
            autoComplete="family-name"
            aria-invalid={!!errors.lastName}
            aria-describedby={errors.lastName ? "cu-last-err" : undefined}
            onChange={(e) => {
              setDraft((d) => ({ ...d, lastName: e.target.value }));
              setErrors((prev) => ({ ...prev, lastName: undefined }));
            }}
            placeholder="Menon"
          />
          {errors.lastName && (
            <p id="cu-last-err" className="text-xs text-destructive">
              {errors.lastName}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="cu-email">Email</Label>
          <Input
            id="cu-email"
            type="email"
            inputMode="email"
            autoComplete="email"
            spellCheck={false}
            maxLength={255}
            value={draft.email}
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? "cu-email-err" : undefined}
            onChange={(e) => {
              setDraft((d) => ({ ...d, email: e.target.value }));
              setErrors((prev) => ({ ...prev, email: undefined }));
            }}
            onBlur={() => {
              const problem = validate().email;
              if (problem) setErrors((prev) => ({ ...prev, email: problem }));
            }}
            placeholder="priya@example.com"
          />
          {errors.email && (
            <p id="cu-email-err" className="text-xs text-destructive">
              {errors.email}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="cu-role">Role</Label>
          <Select
            value={draft.role}
            onValueChange={(v) =>
              setDraft((d) => ({ ...d, role: v as "LEARNER" | "INSTRUCTOR" }))
            }
          >
            <SelectTrigger id="cu-role">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="LEARNER">Learner</SelectItem>
              <SelectItem value="INSTRUCTOR">Instructor</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    </FormSheet>
  );
}
