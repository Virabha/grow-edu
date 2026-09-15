"use client";

import { useEffect, useRef, useState } from "react";
import { useForm, type FieldPath } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod/v3";
import { toast } from "sonner";
import {
  Camera,
  Check,
  ExternalLink,
  Github,
  Globe,
  Linkedin,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Shield,
  Twitter,
  User,
  X,
} from "lucide-react";

import { catalogContainerClass } from "@/components/catalog/catalog-ui";
import { DeviceList } from "@/components/profile/device-list";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Textarea } from "@/components/ui/textarea";
import { SecureImage } from "@/components/ui/secure-image";
import { ImageUpload, type ImageUploadHandle } from "@/components/ui/image-upload";
import { getApiError } from "@/lib/api/errors";
import {
  useChangeEmail,
  useChangePassword,
  useProfile,
  useUpdateProfile,
  type Profile,
} from "@/lib/hooks/use-profile";
import { cn } from "@/lib/utils";

const profilePageClass = cn(catalogContainerClass, "pt-3 pb-6 md:pt-4 md:pb-8");

const personalSchema = z.object({
  firstName: z
    .string()
    .trim()
    .min(1, "First name is required")
    .max(50, "Too long"),
  lastName: z
    .string()
    .trim()
    .min(1, "Last name is required")
    .max(50, "Too long"),
  headline: z.string().max(120, "Keep it under 120 characters").optional(),
  bio: z.string().max(600, "Keep it under 600 characters").optional(),
  phone: z.string().max(20, "Too long").optional(),
});

const locationSchema = z
  .object({
    addressLine: z.string().trim().max(120, "Keep it under 120 characters"),
    city: z.string().trim().max(60, "Keep it under 60 characters"),
    state: z.string().trim().max(60, "Keep it under 60 characters"),
    country: z.string().trim().max(60, "Keep it under 60 characters"),
    postalCode: z.string().trim().max(12, "Keep it under 12 characters"),
  })
  .superRefine((data, ctx) => {
    const pin = data.postalCode;
    if (!pin) return;

    const country = data.country.toLowerCase();
    const isIndia = !country || country === "india" || country === "in";

    if (isIndia) {
      if (!/^\d{6}$/.test(pin)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Enter a valid 6-digit PIN code",
          path: ["postalCode"],
        });
      }
      return;
    }

    if (!/^[A-Za-z0-9][A-Za-z0-9\s-]{1,11}$/.test(pin)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Enter a valid postal code",
        path: ["postalCode"],
      });
    }
  });

const socialSchema = z.object({
  website: z.string().url("Enter a full URL").or(z.literal("")),
  linkedin: z.string().url("Enter a full URL").or(z.literal("")),
  twitter: z.string().url("Enter a full URL").or(z.literal("")),
  github: z.string().url("Enter a full URL").or(z.literal("")),
});

const emailSchema = z.object({
  email: z.string().email("Enter a valid email address"),
});

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password"),
    newPassword: z.string().min(8, "Use at least 8 characters"),
    confirmPassword: z.string().min(1, "Repeat the new password"),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

type PersonalValues = z.infer<typeof personalSchema>;
type LocationValues = z.infer<typeof locationSchema>;
type SocialValues = z.infer<typeof socialSchema>;
type EmailValues = z.infer<typeof emailSchema>;
type PasswordValues = z.infer<typeof passwordSchema>;

type Section = "profile" | "account" | "location" | "security";

interface NavItem {
  key: Section;
  label: string;
  icon: React.ReactNode;
  description: string;
}

const NAV_ITEMS: NavItem[] = [
  {
    key: "profile",
    label: "Profile",
    icon: <User className="size-4" aria-hidden={true} />,
    description: "Name, bio & photo",
  },
  {
    key: "account",
    label: "Account",
    icon: <Mail className="size-4" aria-hidden={true} />,
    description: "Email & password",
  },
  {
    key: "location",
    label: "Location & Links",
    icon: <MapPin className="size-4" aria-hidden={true} />,
    description: "Address & social",
  },
  {
    key: "security",
    label: "Devices",
    icon: <Shield className="size-4" aria-hidden={true} />,
    description: "Active sessions",
  },
];

export default function ProfilePage() {
  const { data: profile, isLoading } = useProfile();
  const [section, setSection] = useState<Section>("profile");

  if (isLoading) {
    return <ProfileSkeleton />;
  }

  return (
    <div className={profilePageClass}>
      <div className="space-y-4">
        <ProfileHero profile={profile} />

        <div className="flex flex-col gap-3 lg:flex-row lg:items-start">
          <ProfileNav active={section} onChange={setSection} />

          <div className="min-w-0 flex-1">
            {section === "profile" && (
              <div className="animate-in fade-in-0 slide-in-from-bottom-1 duration-150">
                <PersonalSection />
              </div>
            )}
            {section === "account" && (
              <div className="animate-in fade-in-0 slide-in-from-bottom-1 duration-150 space-y-3">
                <EmailSection email={profile?.email ?? ""} />
                <PasswordSection />
              </div>
            )}
            {section === "location" && (
              <div className="animate-in fade-in-0 slide-in-from-bottom-1 duration-150 grid gap-3 lg:grid-cols-2">
                <LocationSection />
                <SocialSection />
              </div>
            )}
            {section === "security" && (
              <div className="animate-in fade-in-0 slide-in-from-bottom-1 duration-150">
                <DevicesSection />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function ProfileHero({ profile }: { profile: Profile | undefined }) {
  const updateProfile = useUpdateProfile();
  const uploadRef = useRef<ImageUploadHandle>(null);
  const [stagedPreview, setStagedPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const storedImage = profile?.profileImage ?? null;
  const displayImage = stagedPreview ?? storedImage;
  const hasPending = Boolean(stagedPreview);
  const firstName = profile?.firstName ?? "";
  const lastName = profile?.lastName ?? "";
  const fullName =
    [firstName, lastName].filter(Boolean).join(" ") || "Your Profile";

  async function handleSavePhoto() {
    setSaving(true);
    try {
      const result = await uploadRef.current?.flushUpload();
      if (!result) return;
      await updateProfile.mutateAsync({ profileImage: result.key });
      setStagedPreview(null);
      toast.success("Profile photo updated");
    } catch (err) {
      toast.error(getApiError(err, "Could not upload that image").message);
    } finally {
      setSaving(false);
    }
  }

  function handleDiscard() {
    uploadRef.current?.discardPending();
  }

  async function handleRemoveImage() {
    try {
      await updateProfile.mutateAsync({ profileImage: null });
      setStagedPreview(null);
      toast.success("Profile photo removed");
    } catch (err) {
      toast.error(getApiError(err, "Could not remove the photo").message);
    }
  }

  return (
    <div className="relative overflow-hidden rounded-xl border border-border/70 bg-card">
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 120% 90% at top left, oklch(0.72 0.13 75 / 0.11), transparent 60%), radial-gradient(ellipse 80% 60% at bottom right, oklch(0.58 0.13 72 / 0.06), transparent 70%)",
        }}
        aria-hidden={true}
      />

      <ImageUpload
        ref={uploadRef}
        folder="profiles"
        deferUpload
        cropAspect={1}
        value={storedImage}
        onUploadComplete={() => {}}
        onPendingFile={(_file, url) => {
          setStagedPreview(url);
        }}
        className="sr-only"
      />

      <div className="relative flex flex-col items-center gap-2.5 px-3.5 py-3 sm:flex-row sm:items-start sm:gap-3 sm:px-4">
        <div className="flex shrink-0 flex-col items-center gap-1">
          <div className="relative">
            <div
              className="size-20 rounded-full p-[2px]"
              style={{
                background:
                  "linear-gradient(135deg, oklch(0.78 0.14 75), oklch(0.58 0.13 72) 50%, oklch(0.7 0.13 75))",
              }}
            >
              <div className="flex size-full items-center justify-center overflow-hidden rounded-full border-2 border-background bg-muted">
                {displayImage ? (
                  <SecureImage
                    src={displayImage}
                    alt={fullName}
                    className="size-full object-cover"
                  />
                ) : (
                  <User
                    className="size-8 text-muted-foreground/50"
                    aria-hidden={true}
                  />
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => uploadRef.current?.openFilePicker()}
              disabled={saving}
              aria-label="Change profile photo"
              className="absolute bottom-0.5 right-0.5 flex size-7 items-center justify-center rounded-full border-2 border-background bg-primary text-primary-foreground shadow-md transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50"
            >
              {saving ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Camera className="size-3.5" />
              )}
            </button>
          </div>

          <div className="flex flex-col items-center gap-0.5">
            {hasPending && (
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={() => void handleSavePhoto()}
                disabled={saving}
                className="h-auto px-1 py-0 text-[11px] font-medium text-primary hover:bg-transparent hover:text-primary/80"
              >
                {saving ? (
                  <Loader2 className="size-3 animate-spin" />
                ) : (
                  <Check className="size-3" />
                )}
                Save photo
              </Button>
            )}
            {hasPending && (
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={handleDiscard}
                disabled={saving}
                className="h-auto px-1 py-0 text-[11px] font-normal text-muted-foreground hover:bg-transparent hover:text-destructive"
              >
                <X className="size-3" />
                Discard
              </Button>
            )}
            {!hasPending && displayImage && (
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={handleRemoveImage}
                disabled={saving || updateProfile.isPending}
                className="h-auto px-1 py-0 text-[11px] font-normal text-muted-foreground hover:bg-transparent hover:text-destructive"
              >
                Remove photo
              </Button>
            )}
          </div>
        </div>

        <div className="min-w-0 flex-1 text-center sm:text-left">
          <p className="mb-0.5 inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            <span className="inline-block h-px w-6 bg-border" />
            Your account
          </p>
          <h1 className="font-display text-3xl font-medium leading-[1.05] tracking-tight text-foreground sm:text-4xl">
            {fullName}
          </h1>

          {profile?.headline && (
            <p className="mt-1 text-sm text-muted-foreground">
              {profile.headline}
            </p>
          )}

          {profile?.email && (
            <span className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-0.5 text-[11px] text-muted-foreground">
              <Mail className="size-3 shrink-0" aria-hidden={true} />
              {profile.email}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

function ProfileNav({
  active,
  onChange,
}: {
  active: Section;
  onChange: (s: Section) => void;
}) {
  return (
    <>
      <div className="overflow-x-auto scrollbar-none pb-1 lg:hidden">
        <div
          role="tablist"
          aria-label="Profile settings sections"
          className="flex gap-2"
        >
          {NAV_ITEMS.map((item) => (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={active === item.key}
              onClick={() => onChange(item.key)}
              className={cn(
                "flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                active === item.key
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "bg-muted text-muted-foreground hover:bg-accent hover:text-accent-foreground",
              )}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <nav
        aria-label="Profile settings sections"
        className="hidden w-52 shrink-0 lg:block"
      >
        <ul className="space-y-0.5">
          {NAV_ITEMS.map((item) => {
            const isActive = active === item.key;
            return (
              <li key={item.key}>
                <button
                  type="button"
                  onClick={() => onChange(item.key)}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "group flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                    isActive
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:bg-accent hover:text-foreground",
                  )}
                >
                  <span
                    className={cn(
                      "flex size-7 shrink-0 items-center justify-center rounded-md transition-colors",
                      isActive
                        ? "bg-primary/15 text-primary"
                        : "bg-muted text-muted-foreground group-hover:bg-accent",
                    )}
                  >
                    {item.icon}
                  </span>
                  <div className="min-w-0">
                    <p
                      className={cn(
                        "text-sm font-medium",
                        isActive ? "text-primary" : "text-foreground",
                      )}
                    >
                      {item.label}
                    </p>
                    <p className="mt-0.5 text-[11px] leading-tight text-muted-foreground/80">
                      {item.description}
                    </p>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}

function ProfileCard({
  className,
  ...props
}: React.ComponentProps<typeof Card>) {
  return <Card className={cn("gap-0 py-3", className)} {...props} />;
}

function ProfileCardHeader({
  className,
  ...props
}: React.ComponentProps<typeof CardHeader>) {
  return (
    <CardHeader className={cn("grid-rows-1 gap-0 px-3.5 pb-3", className)} {...props} />
  );
}

function ProfileCardContent({
  className,
  ...props
}: React.ComponentProps<typeof CardContent>) {
  return <CardContent className={cn("px-3.5", className)} {...props} />;
}

function ProfileFormField(props: React.ComponentProps<typeof FormField>) {
  return (
    <FormField {...props} className={cn("space-y-1.5", props.className)} />
  );
}

function SectionHeader({
  icon,
  title,
  description,
  accent = "primary",
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  accent?: "primary" | "destructive" | "amber";
}) {
  const accentClasses = {
    primary: "bg-primary/10 text-primary",
    destructive: "bg-destructive/10 text-destructive",
    amber: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  };

  return (
    <div className="flex items-center gap-2">
      <div
        className={cn(
          "flex size-8 shrink-0 items-center justify-center rounded-lg",
          accentClasses[accent],
        )}
      >
        {icon}
      </div>
      <div>
        <CardTitle>{title}</CardTitle>
        <CardDescription className="mt-0">{description}</CardDescription>
      </div>
    </div>
  );
}

function PersonalSection() {
  const { data: profile } = useProfile();
  const updateProfile = useUpdateProfile();

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty },
  } = useForm<PersonalValues>({
    resolver: zodResolver(personalSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      headline: "",
      bio: "",
      phone: "",
    },
  });

  useEffect(() => {
    if (!profile) return;
    reset({
      firstName: profile.firstName ?? "",
      lastName: profile.lastName ?? "",
      headline: profile.headline ?? "",
      bio: profile.bio ?? "",
      phone: profile.phone ?? "",
    });
  }, [profile, reset]);

  function onSubmit(values: PersonalValues) {
    updateProfile.mutate(values, {
      onSuccess: (updated) => {
        toast.success("Profile updated");
        reset({
          firstName: updated.firstName ?? "",
          lastName: updated.lastName ?? "",
          headline: updated.headline ?? "",
          bio: updated.bio ?? "",
          phone: updated.phone ?? "",
        });
      },
      onError: (err) => {
        const apiError = getApiError(err, "Could not save your profile");
        toast.error(apiError.message);
        for (const [field, message] of Object.entries(apiError.fieldErrors)) {
          setError(field as FieldPath<PersonalValues>, { message });
        }
      },
    });
  }

  return (
    <ProfileCard>
      <ProfileCardHeader>
        <SectionHeader
          icon={<User className="size-4" aria-hidden={true} />}
          title="Personal information"
          description="This is what other learners and instructors see."
        />
      </ProfileCardHeader>
      <ProfileCardContent>
        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="space-y-3"
        >
          <div className="grid gap-2.5 sm:grid-cols-2">
            <ProfileFormField
              label="First name"
              error={errors.firstName?.message}
            >
              <Input
                {...register("firstName")}
                placeholder="First name"
                autoComplete="given-name"
              />
            </ProfileFormField>
            <ProfileFormField
              label="Last name"
              error={errors.lastName?.message}
            >
              <Input
                {...register("lastName")}
                placeholder="Last name"
                autoComplete="family-name"
              />
            </ProfileFormField>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            <ProfileFormField label="Headline" error={errors.headline?.message}>
              <Input
                {...register("headline")}
                placeholder="Preparing for UPSC CSE 2027"
              />
            </ProfileFormField>
            <ProfileFormField label="Phone" error={errors.phone?.message}>
              <Input
                {...register("phone")}
                placeholder="+91 98765 43210"
                type="tel"
                autoComplete="tel"
              />
            </ProfileFormField>
          </div>

          <ProfileFormField label="About you" error={errors.bio?.message}>
            <Textarea
              {...register("bio")}
              rows={4}
              placeholder="A few lines about what you are studying and why."
            />
          </ProfileFormField>

          <div className="flex items-center justify-between border-t border-border/50 pt-2.5">
            {isDirty ? (
              <p className="text-[11px] text-muted-foreground">
                Unsaved changes
              </p>
            ) : (
              <span />
            )}
            <Button
              type="submit"
              disabled={updateProfile.isPending || !isDirty}
              className="w-full sm:w-auto"
            >
              {updateProfile.isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Saving…
                </>
              ) : (
                "Save changes"
              )}
            </Button>
          </div>
        </form>
      </ProfileCardContent>
    </ProfileCard>
  );
}

function EmailSection({ email }: { email: string }) {
  const changeEmail = useChangeEmail();

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty },
  } = useForm<EmailValues>({
    resolver: zodResolver(emailSchema),
    defaultValues: { email: "" },
  });

  useEffect(() => {
    reset({ email });
  }, [email, reset]);

  function onSubmit(values: EmailValues) {
    changeEmail.mutate(values, {
      onSuccess: () => {
        toast.success("Email updated. Verify it from the link we just sent.");
        reset(values);
      },
      onError: (err) => {
        const apiError = getApiError(err, "Could not change your email");
        toast.error(apiError.message);
        for (const [field, message] of Object.entries(apiError.fieldErrors)) {
          setError(field as FieldPath<EmailValues>, { message });
        }
      },
    });
  }

  return (
    <ProfileCard>
      <ProfileCardHeader>
        <SectionHeader
          icon={<Mail className="size-4" aria-hidden={true} />}
          title="Email address"
          description="You sign in with this address and we send receipts to it."
        />
      </ProfileCardHeader>
      <ProfileCardContent>
        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="space-y-3"
        >
          <ProfileFormField label="Email" error={errors.email?.message}>
            <Input
              {...register("email")}
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
            />
          </ProfileFormField>
          <Button
            type="submit"
            disabled={changeEmail.isPending || !isDirty}
            className="w-full sm:w-auto"
          >
            {changeEmail.isPending ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Saving…
              </>
            ) : (
              "Change email"
            )}
          </Button>
        </form>
      </ProfileCardContent>
    </ProfileCard>
  );
}

function PasswordSection() {
  const changePassword = useChangePassword();

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<PasswordValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  function onSubmit(values: PasswordValues) {
    changePassword.mutate(
      {
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      },
      {
        onSuccess: (result) => {
          const ended = result.otherSessionsEnded ?? 0;
          toast.success(
            ended > 0
              ? `Password updated. ${ended} other ${ended === 1 ? "device was" : "devices were"} signed out.`
              : "Password updated",
          );
          reset();
        },
        onError: (err) => {
          const apiError = getApiError(err, "Could not change your password");
          toast.error(apiError.message);
          for (const [field, message] of Object.entries(apiError.fieldErrors)) {
            setError(field as FieldPath<PasswordValues>, { message });
          }
        },
      },
    );
  }

  return (
    <ProfileCard>
      <ProfileCardHeader>
        <SectionHeader
          icon={<Lock className="size-4" aria-hidden={true} />}
          title="Password"
          description="Use at least 8 characters. Changing it signs out your other devices."
          accent="destructive"
        />
      </ProfileCardHeader>
      <ProfileCardContent>
        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="space-y-3"
        >
          <ProfileFormField
            label="Current password"
            error={errors.currentPassword?.message}
          >
            <Input
              {...register("currentPassword")}
              type="password"
              autoComplete="current-password"
            />
          </ProfileFormField>
          <div className="grid gap-2.5 sm:grid-cols-2">
            <ProfileFormField
              label="New password"
              error={errors.newPassword?.message}
            >
              <Input
                {...register("newPassword")}
                type="password"
                autoComplete="new-password"
              />
            </ProfileFormField>
            <ProfileFormField
              label="Repeat new password"
              error={errors.confirmPassword?.message}
            >
              <Input
                {...register("confirmPassword")}
                type="password"
                autoComplete="new-password"
              />
            </ProfileFormField>
          </div>
          <Button
            type="submit"
            variant="destructive"
            disabled={changePassword.isPending}
            className="w-full sm:w-auto"
          >
            {changePassword.isPending ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Saving…
              </>
            ) : (
              "Change password"
            )}
          </Button>
        </form>
      </ProfileCardContent>
    </ProfileCard>
  );
}

function LocationSection() {
  const { data: profile } = useProfile();
  const updateProfile = useUpdateProfile();

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty },
  } = useForm<LocationValues>({
    resolver: zodResolver(locationSchema),
    defaultValues: {
      addressLine: "",
      city: "",
      state: "",
      country: "",
      postalCode: "",
    },
  });

  useEffect(() => {
    if (!profile) return;
    reset({
      addressLine: profile.addressLine ?? "",
      city: profile.city ?? "",
      state: profile.state ?? "",
      country: profile.country ?? "",
      postalCode: profile.postalCode ?? "",
    });
  }, [profile, reset]);

  function onSubmit(values: LocationValues) {
    updateProfile.mutate(values, {
      onSuccess: () => {
        toast.success("Address updated");
        reset(values);
      },
      onError: (err) => {
        const apiError = getApiError(err, "Could not save your address");
        toast.error(apiError.message);
        for (const [field, message] of Object.entries(apiError.fieldErrors)) {
          setError(field as FieldPath<LocationValues>, { message });
        }
      },
    });
  }

  return (
    <ProfileCard>
      <ProfileCardHeader>
        <SectionHeader
          icon={<MapPin className="size-4" aria-hidden={true} />}
          title="Billing address"
          description="Printed on receipts for your orders."
        />
      </ProfileCardHeader>
      <ProfileCardContent>
        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="space-y-3"
        >
          <div className="space-y-2.5">
            <ProfileFormField label="Address" error={errors.addressLine?.message}>
              <Input
                {...register("addressLine")}
                placeholder="Flat, street"
                autoComplete="street-address"
              />
            </ProfileFormField>
            <ProfileFormField label="City" error={errors.city?.message}>
              <Input
                {...register("city")}
                placeholder="Pune"
                autoComplete="address-level2"
              />
            </ProfileFormField>
            <ProfileFormField label="State" error={errors.state?.message}>
              <Input
                {...register("state")}
                placeholder="Maharashtra"
                autoComplete="address-level1"
              />
            </ProfileFormField>
            <ProfileFormField label="Country" error={errors.country?.message}>
              <Input
                {...register("country")}
                placeholder="India"
                autoComplete="country-name"
              />
            </ProfileFormField>
            <ProfileFormField
              label="PIN code"
              error={errors.postalCode?.message}
            >
              <Input
                {...register("postalCode")}
                placeholder="411038"
                inputMode="numeric"
                autoComplete="postal-code"
              />
            </ProfileFormField>
          </div>
          <div className="flex items-center justify-between border-t border-border/50 pt-2.5">
            {isDirty ? (
              <p className="text-[11px] text-muted-foreground">
                Unsaved changes
              </p>
            ) : (
              <span />
            )}
            <Button
              type="submit"
              disabled={updateProfile.isPending || !isDirty}
              className="w-full sm:w-auto"
            >
              {updateProfile.isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Saving…
                </>
              ) : (
                "Save address"
              )}
            </Button>
          </div>
        </form>
      </ProfileCardContent>
    </ProfileCard>
  );
}

const SOCIAL_FIELDS = [
  {
    key: "website" as const,
    label: "Website",
    Icon: Globe,
    placeholder: "https://yoursite.com",
  },
  {
    key: "linkedin" as const,
    label: "LinkedIn",
    Icon: Linkedin,
    placeholder: "https://linkedin.com/in/…",
  },
  {
    key: "twitter" as const,
    label: "X / Twitter",
    Icon: Twitter,
    placeholder: "https://x.com/…",
  },
  {
    key: "github" as const,
    label: "GitHub",
    Icon: Github,
    placeholder: "https://github.com/…",
  },
];

function SocialSection() {
  const { data: profile } = useProfile();
  const updateProfile = useUpdateProfile();

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty },
  } = useForm<SocialValues>({
    resolver: zodResolver(socialSchema),
    defaultValues: { website: "", linkedin: "", twitter: "", github: "" },
  });

  useEffect(() => {
    if (!profile) return;
    reset({
      website: profile.social?.website ?? "",
      linkedin: profile.social?.linkedin ?? "",
      twitter: profile.social?.twitter ?? "",
      github: profile.social?.github ?? "",
    });
  }, [profile, reset]);

  function onSubmit(values: SocialValues) {
    updateProfile.mutate(
      { social: values },
      {
        onSuccess: () => {
          toast.success("Links updated");
          reset(values);
        },
        onError: (err) => {
          const apiError = getApiError(err, "Could not save your links");
          toast.error(apiError.message);
          for (const [field, message] of Object.entries(apiError.fieldErrors)) {
            setError(field as FieldPath<SocialValues>, { message });
          }
        },
      },
    );
  }

  return (
    <ProfileCard>
      <ProfileCardHeader>
        <SectionHeader
          icon={<ExternalLink className="size-4" aria-hidden={true} />}
          title="Social links"
          description="Leave any blank — only filled URLs appear on your profile."
        />
      </ProfileCardHeader>
      <ProfileCardContent>
        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="space-y-3"
        >
          <div className="space-y-2.5">
            {SOCIAL_FIELDS.map((field) => {
              const inputId = `social-${field.key}`;
              return (
                <ProfileFormField
                  key={field.key}
                  label={field.label}
                  error={errors[field.key]?.message}
                  htmlFor={inputId}
                >
                  <div className="relative">
                    <field.Icon
                      className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                      aria-hidden={true}
                    />
                    <Input
                      {...register(field.key)}
                      id={inputId}
                      placeholder={field.placeholder}
                      inputMode="url"
                      className="pl-9"
                      aria-invalid={errors[field.key] ? true : undefined}
                    />
                  </div>
                </ProfileFormField>
              );
            })}
          </div>
          <div className="flex items-center justify-between border-t border-border/50 pt-2.5">
            {isDirty ? (
              <p className="text-[11px] text-muted-foreground">
                Unsaved changes
              </p>
            ) : (
              <span />
            )}
            <Button
              type="submit"
              disabled={updateProfile.isPending || !isDirty}
              className="w-full sm:w-auto"
            >
              {updateProfile.isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Saving…
                </>
              ) : (
                "Save links"
              )}
            </Button>
          </div>
        </form>
      </ProfileCardContent>
    </ProfileCard>
  );
}

function DevicesSection() {
  return (
    <ProfileCard>
      <ProfileCardHeader>
        <SectionHeader
          icon={<Shield className="size-4" aria-hidden={true} />}
          title="Active sessions"
          description="Sign out any device you do not recognise. Signing out does not affect your enrolments."
          accent="amber"
        />
      </ProfileCardHeader>
      <ProfileCardContent>
        <DeviceList />
      </ProfileCardContent>
    </ProfileCard>
  );
}

function ProfileSkeleton() {
  return (
    <div className={profilePageClass}>
      <div className="space-y-4">
        <div className="overflow-hidden rounded-xl border border-border/70 bg-card px-3.5 py-3 sm:px-4">
          <div className="flex flex-col items-center gap-2.5 sm:flex-row sm:gap-3">
            <Skeleton className="size-20 shrink-0 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="mx-auto h-8 w-48 sm:mx-0" />
              <Skeleton className="mx-auto h-4 w-64 sm:mx-0" />
              <Skeleton className="mx-auto h-5 w-36 rounded-full sm:mx-0" />
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3 lg:flex-row">
          <div className="flex gap-2 overflow-hidden lg:w-52 lg:flex-col lg:space-y-0.5">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton
                key={i}
                className="h-8 flex-1 rounded-full lg:h-10 lg:flex-none lg:rounded-lg"
              />
            ))}
          </div>
          <div className="flex-1">
            <Skeleton className="h-72 w-full rounded-xl" />
          </div>
        </div>
      </div>
    </div>
  );
}
