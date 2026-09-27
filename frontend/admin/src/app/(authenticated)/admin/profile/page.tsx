"use client";

import * as React from "react";
import { toast } from "sonner";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, Trash2, User } from "lucide-react";

import { PageLayout } from "@/components/layout/page-layout";
import { Button } from "@/components/ui/button";
import { FileUpload, type FileUploadHandle } from "@/components/ui/file-upload";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ProfileSheet } from "@/features/profile/components/profile-sheet";
import { SecuritySection } from "@/features/profile/components/security-section";
import { GoogleMeetSection } from "@/features/profile/components/google-meet-section";
import { apiClient } from "@/lib/api/client";
import { useAuthStore } from "@/lib/store/auth-store";
import { useQuery } from "@tanstack/react-query";
import { getApiError } from "@/lib/api/errors";

interface Profile {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  role?: string;
  profileImage?: string | null;
}

export default function AdminProfilePage() {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const imageUploadRef = React.useRef<FileUploadHandle>(null);
  const [pendingFile, setPendingFile] = React.useState<File | null>(null);
  const [pendingPreview, setPendingPreview] = React.useState<string | null>(
    null,
  );

  const { data, isLoading } = useQuery({
    queryKey: ["users", "me"],
    queryFn: () => apiClient.get<Profile>("/users/me").then((r) => r.data),
  });

  const [form, setForm] = React.useState<{
    firstName: string;
    lastName: string;
  } | null>(null);

  const current = form ?? {
    firstName: data?.firstName ?? "",
    lastName: data?.lastName ?? "",
  };

  const save = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      apiClient.patch<Profile>("/users/me", body).then((r) => r.data),
    onSuccess: (updated) => {
      queryClient.setQueryData(["users", "me"], updated);
      if (user) {
        useAuthStore.getState().setUser({
          ...user,
          firstName: updated.firstName ?? null,
          lastName: updated.lastName ?? null,
        });
      }
      toast.success("Profile updated");
      setForm(null);
    },
    onError: (err) => toast.error(getApiError(err, "Could not save").message),
  });

  const saving = save.isLoading;
  const dirty = Boolean(form) || Boolean(pendingFile);

  function clearPending() {
    if (pendingPreview) URL.revokeObjectURL(pendingPreview);
    setPendingFile(null);
    setPendingPreview(null);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const body: Record<string, unknown> = {
      firstName: current.firstName,
      lastName: current.lastName,
    };
    if (pendingFile) {
      if (!imageUploadRef.current) return;
      try {
        const uploaded = await imageUploadRef.current.flushUpload();
        if (!uploaded) return;
        body.profileImage = uploaded.url;
      } catch (err) {
        toast.error(getApiError(err, "Upload failed").message);
        return;
      }
    }
    try {
      await save.mutateAsync(body);
      clearPending();
    } catch {
      /* toast handled in onError */
    }
  }

  const image = pendingPreview ?? data?.profileImage ?? null;

  return (
    <PageLayout
      header="Profile"
      description="Your details and how you sign in."
    >
      <Tabs id="admin-profile" defaultValue="profile">
        <TabsList className="w-auto">
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="integrations">Integrations</TabsTrigger>
          <TabsTrigger value="security">Security</TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className="mt-3">
          {isLoading ? (
            <Skeleton className="h-44 w-full max-w-3xl rounded-md" />
          ) : (
            <ProfileSheet>
              <form
                className="flex flex-col gap-4 p-3 sm:flex-row sm:items-start sm:p-4"
                onSubmit={onSubmit}
              >
                <div className="flex shrink-0 flex-col items-center gap-2 sm:w-36">
                  <div className="relative flex size-20 items-center justify-center overflow-hidden rounded-full border border-border bg-muted">
                    {image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={image}
                        alt="Your profile photo"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <User
                        className="size-8 text-muted-foreground/50"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                  <FileUpload
                    ref={imageUploadRef}
                    compact
                    deferUpload
                    cropAspect={1}
                    folder="profiles"
                    label="Change"
                    onPendingFile={(file) => {
                      if (pendingPreview) URL.revokeObjectURL(pendingPreview);
                      setPendingFile(file);
                      setPendingPreview(
                        file ? URL.createObjectURL(file) : null,
                      );
                    }}
                    onUploadComplete={() => {}}
                    className="w-full [&_span]:whitespace-nowrap"
                  />
                  {image && !pendingFile && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 text-xs text-destructive hover:text-destructive"
                      onClick={() => {
                        clearPending();
                        save.mutate({ profileImage: null });
                      }}
                    >
                      <Trash2 className="size-3.5" />
                      Remove
                    </Button>
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-3">
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label
                        htmlFor="admin-first"
                        className="text-[11px] text-muted-foreground"
                      >
                        First name
                      </Label>
                      <Input
                        id="admin-first"
                        value={current.firstName}
                        onChange={(e) =>
                          setForm({ ...current, firstName: e.target.value })
                        }
                      />
                    </div>
                    <div className="space-y-1">
                      <Label
                        htmlFor="admin-last"
                        className="text-[11px] text-muted-foreground"
                      >
                        Last name
                      </Label>
                      <Input
                        id="admin-last"
                        value={current.lastName}
                        onChange={(e) =>
                          setForm({ ...current, lastName: e.target.value })
                        }
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label
                      htmlFor="admin-email"
                      className="text-[11px] text-muted-foreground"
                    >
                      Email
                    </Label>
                    <Input
                      id="admin-email"
                      value={data?.email ?? ""}
                      readOnly
                      className="bg-muted"
                    />
                    <p className="text-[11px] text-muted-foreground">
                      Signed in as{" "}
                      {user?.role?.replace(/_/g, " ").toLowerCase() ?? "admin"}.
                    </p>
                  </div>
                  <Button type="submit" size="sm" disabled={!dirty || saving}>
                    {saving ? (
                      <>
                        <Loader2 className="size-3.5 animate-spin" />
                        Saving…
                      </>
                    ) : (
                      "Save changes"
                    )}
                  </Button>
                </div>
              </form>
            </ProfileSheet>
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
