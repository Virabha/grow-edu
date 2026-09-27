"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { Controller } from "react-hook-form";
import {
  Globe,
  Github,
  Linkedin,
  Loader2,
  Trash2,
  Twitter,
  User,
  Youtube,
} from "lucide-react";
import { toast } from "sonner";

import { PageLayout } from "@/components/layout/page-layout";
import { Button } from "@/components/ui/button";
import { FileUpload, type FileUploadHandle } from "@/components/ui/file-upload";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { getApiError } from "@/lib/api/errors";
import { SecuritySection } from "@/features/profile/components/security-section";
import { GoogleMeetSection } from "@/features/profile/components/google-meet-section";
import { useProfile, useUpdateMe } from "@/features/profile/hooks/use-profile";
import {
  useProfileForm,
  formDataToDto,
} from "@/features/profile/hooks/use-profile-form";

function SectionHeader({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="mb-5">
      <p className="font-display text-xl font-medium text-foreground">
        {title}
      </p>
      <p className="mt-1 text-xs text-muted-foreground">{description}</p>
    </div>
  );
}

export default function InstructorProfilePage() {
  const { data: profile, isLoading, error, refetch } = useProfile();
  const updateMe = useUpdateMe();
  const photoUploadRef = useRef<FileUploadHandle>(null);
  const [pendingPhoto, setPendingPhoto] = useState<File | null>(null);
  const [pendingPhotoPreview, setPendingPhotoPreview] = useState<string | null>(null);

  const form = useProfileForm(profile);
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isDirty, isSubmitting },
  } = form;

  const displayImage = pendingPhotoPreview ?? profile?.profileImage ?? null;
  const isSaving = isSubmitting || updateMe.isLoading;

  async function handleImageRemove() {
    try {
      await updateMe.mutateAsync({ profileImage: null });
      setPendingPhoto(null);
      if (pendingPhotoPreview) URL.revokeObjectURL(pendingPhotoPreview);
      setPendingPhotoPreview(null);
      toast.success("Profile image removed.");
    } catch (err) {
      toast.error(getApiError(err, "Failed to remove image.").message);
    }
  }

  const onSubmit = handleSubmit(async (data) => {
    try {
      let photoUploaded: { key: string; url: string } | null = null;
      try {
        photoUploaded = (await photoUploadRef.current?.flushUpload()) ?? null;
      } catch {
        return;
      }
      const dto = {
        ...formDataToDto(data),
        ...(photoUploaded ? { profileImage: photoUploaded.key } : {}),
      };
      await updateMe.mutateAsync(dto);
      if (photoUploaded) {
        if (pendingPhotoPreview) URL.revokeObjectURL(pendingPhotoPreview);
        setPendingPhoto(null);
        setPendingPhotoPreview(null);
      }
      toast.success("Profile saved.");
    } catch (err) {
      toast.error(getApiError(err, "Failed to save profile.").message);
    }
  });

  return (
    <PageLayout
      header="Profile Settings"
      description="Manage your public instructor profile and account information."
    >
      <Tabs id="instructor-profile" defaultValue="profile">
        <TabsList className="w-auto">
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="integrations">Integrations</TabsTrigger>
          <TabsTrigger value="security">Security</TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className="mt-4">
          {isLoading ? (
            <div className="space-y-4">
              <Skeleton className="h-48 rounded-md" />
              <Skeleton className="h-64 rounded-md" />
              <Skeleton className="h-48 rounded-md" />
            </div>
          ) : error ? (
            <div className="rounded-md border border-destructive/40 bg-destructive/5 p-6 text-center">
              <p className="text-sm text-destructive">
                {getApiError(error, "Failed to load profile.").message}
              </p>
              <Button
                variant="outline"
                size="sm"
                className="mt-3"
                onClick={() => void refetch()}
              >
                Retry
              </Button>
            </div>
          ) : (
            <form onSubmit={onSubmit} className="space-y-4" noValidate>
              <div className="grid gap-4 lg:grid-cols-[220px_1fr]">
                <section className="rounded-md border border-border bg-card p-5 flex flex-col items-center gap-3">
                  <SectionHeader
                    title="Photo"
                    description="Upload to change your avatar."
                  />
                  <div className="relative size-28 rounded-full overflow-hidden bg-muted border-2 border-border flex items-center justify-center">
                    {displayImage ? (
                      <Image
                        src={displayImage}
                        alt="Profile"
                        fill
                        className="object-cover"
                        unoptimized
                      />
                    ) : (
                      <User className="size-10 text-muted-foreground" />
                    )}
                  </div>
                  <FileUpload
                    ref={photoUploadRef}
                    compact
                    deferUpload
                    cropAspect={1}
                    folder="profiles"
                    label="Change photo"
                    onPendingFile={(file) => {
                      if (pendingPhotoPreview) URL.revokeObjectURL(pendingPhotoPreview);
                      setPendingPhoto(file);
                      setPendingPhotoPreview(file ? URL.createObjectURL(file) : null);
                    }}
                    onUploadComplete={() => {}}
                    className="w-full"
                  />
                  {displayImage && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="gap-1.5 text-destructive hover:text-destructive text-xs h-7"
                      onClick={handleImageRemove}
                      disabled={updateMe.isLoading}
                    >
                      <Trash2 className="size-3" />
                      Remove
                    </Button>
                  )}
                </section>

                <section className="rounded-md border border-border bg-card p-5 sm:p-6">
                  <SectionHeader
                    title="Personal Information"
                    description="Your name and professional headline as learners see them."
                  />

                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <Label
                        htmlFor="email"
                        className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground"
                      >
                        Email
                      </Label>
                      <Input
                        id="email"
                        type="email"
                        value={profile?.email ?? ""}
                        disabled
                        className="bg-muted"
                      />
                      <p className="text-xs text-muted-foreground">
                        Email cannot be changed here.
                      </p>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <FormField
                        label="First Name"
                        error={errors.firstName?.message}
                      >
                        <Input
                          id="firstName"
                          {...register("firstName")}
                          placeholder="Jane"
                          disabled={isSaving}
                        />
                      </FormField>
                      <FormField
                        label="Last Name"
                        error={errors.lastName?.message}
                      >
                        <Input
                          id="lastName"
                          {...register("lastName")}
                          placeholder="Doe"
                          disabled={isSaving}
                        />
                      </FormField>
                    </div>

                    <FormField
                      label="Headline"
                      error={errors.headline?.message}
                      description="A short professional tagline shown on your course pages."
                    >
                      <Input
                        id="headline"
                        {...register("headline")}
                        placeholder="Senior Software Engineer · 10+ years teaching"
                        disabled={isSaving}
                      />
                    </FormField>

                    <FormField
                      label="Bio"
                      error={errors.bio?.message}
                      description="Tell learners about your background (up to 2000 characters)."
                    >
                      <Controller
                        control={control}
                        name="bio"
                        render={({ field }) => (
                          <Textarea
                            id="bio"
                            {...field}
                            value={field.value ?? ""}
                            rows={4}
                            placeholder="Share your experience, expertise, and what learners can expect from your courses."
                            disabled={isSaving}
                          />
                        )}
                      />
                    </FormField>
                  </div>
                </section>
              </div>

              <section className="rounded-md border border-border bg-card p-5 sm:p-6">
                <SectionHeader
                  title="Address & Phone"
                  description="Optional contact information for your account."
                />

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <FormField label="Phone" error={errors.phone?.message}>
                    <Input
                      id="phone"
                      {...register("phone")}
                      placeholder="+91 98765 43210"
                      disabled={isSaving}
                    />
                  </FormField>

                  <FormField
                    label="Address"
                    error={errors.addressLine?.message}
                    className="sm:col-span-2 lg:col-span-1"
                  >
                    <Input
                      id="addressLine"
                      {...register("addressLine")}
                      placeholder="123 Main St"
                      disabled={isSaving}
                    />
                  </FormField>

                  <FormField label="City" error={errors.city?.message}>
                    <Input
                      id="city"
                      {...register("city")}
                      placeholder="Mumbai"
                      disabled={isSaving}
                    />
                  </FormField>

                  <FormField
                    label="State / Province"
                    error={errors.state?.message}
                  >
                    <Input
                      id="state"
                      {...register("state")}
                      placeholder="Maharashtra"
                      disabled={isSaving}
                    />
                  </FormField>

                  <FormField label="Country" error={errors.country?.message}>
                    <Input
                      id="country"
                      {...register("country")}
                      placeholder="India"
                      disabled={isSaving}
                    />
                  </FormField>

                  <FormField
                    label="Postal Code"
                    error={errors.postalCode?.message}
                  >
                    <Input
                      id="postalCode"
                      {...register("postalCode")}
                      placeholder="400001"
                      disabled={isSaving}
                    />
                  </FormField>
                </div>
              </section>

              <section className="rounded-md border border-border bg-card p-5 sm:p-6">
                <SectionHeader
                  title="Social Links"
                  description="Add your public profiles so learners can follow your work."
                />

                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField
                    label="Website"
                    error={errors.socialWebsite?.message}
                  >
                    <div className="relative">
                      <Globe className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
                      <Input
                        id="socialWebsite"
                        {...register("socialWebsite")}
                        placeholder="https://yoursite.com"
                        className="pl-9"
                        autoComplete="off"
                        disabled={isSaving}
                      />
                    </div>
                  </FormField>

                  <FormField
                    label="Twitter / X"
                    error={errors.socialTwitter?.message}
                  >
                    <div className="relative">
                      <Twitter className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
                      <Input
                        id="socialTwitter"
                        {...register("socialTwitter")}
                        placeholder="https://twitter.com/handle"
                        className="pl-9"
                        autoComplete="off"
                        disabled={isSaving}
                      />
                    </div>
                  </FormField>

                  <FormField
                    label="LinkedIn"
                    error={errors.socialLinkedin?.message}
                  >
                    <div className="relative">
                      <Linkedin className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
                      <Input
                        id="socialLinkedin"
                        {...register("socialLinkedin")}
                        placeholder="https://linkedin.com/in/handle"
                        className="pl-9"
                        autoComplete="off"
                        disabled={isSaving}
                      />
                    </div>
                  </FormField>

                  <FormField
                    label="YouTube"
                    error={errors.socialYoutube?.message}
                  >
                    <div className="relative">
                      <Youtube className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
                      <Input
                        id="socialYoutube"
                        {...register("socialYoutube")}
                        placeholder="https://youtube.com/@channel"
                        className="pl-9"
                        autoComplete="off"
                        disabled={isSaving}
                      />
                    </div>
                  </FormField>

                  <FormField
                    label="GitHub"
                    error={errors.socialGithub?.message}
                  >
                    <div className="relative">
                      <Github className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
                      <Input
                        id="socialGithub"
                        {...register("socialGithub")}
                        placeholder="https://github.com/handle"
                        className="pl-9"
                        autoComplete="off"
                        disabled={isSaving}
                      />
                    </div>
                  </FormField>
                </div>
              </section>

              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  disabled={(!isDirty && !pendingPhoto) || isSaving}
                  onClick={() => form.reset()}
                >
                  Discard
                </Button>
                <Button
                  type="submit"
                  disabled={(!isDirty && !pendingPhoto) || isSaving}
                  className="gap-1.5"
                >
                  {isSaving && <Loader2 className="size-3.5 animate-spin" />}
                  {isSaving ? "Saving…" : "Save changes"}
                </Button>
              </div>
            </form>
          )}
        </TabsContent>

        <TabsContent value="integrations" className="mt-4">
          <div className="max-w-2xl space-y-4">
            <GoogleMeetSection />
          </div>
        </TabsContent>

        <TabsContent value="security" className="mt-3">
          <SecuritySection />
        </TabsContent>
      </Tabs>
    </PageLayout>
  );
}
