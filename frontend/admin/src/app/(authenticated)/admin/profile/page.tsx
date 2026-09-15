"use client";

import * as React from "react";
import { toast } from "sonner";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Trash2, User } from "lucide-react";

import { PageLayout } from "@/components/layout/page-layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FileUpload, type FileUploadHandle } from "@/components/ui/file-upload";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SecuritySection } from "@/features/profile/components/security-section";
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
  const [pendingPreview, setPendingPreview] = React.useState<string | null>(null);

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

  function clearPending() {
    if (pendingPreview) URL.revokeObjectURL(pendingPreview);
    setPendingFile(null);
    setPendingPreview(null);
  }

  async function savePhoto() {
    if (!imageUploadRef.current) return;
    try {
      const uploaded = await imageUploadRef.current.flushUpload();
      if (!uploaded) return;
      await save.mutateAsync({ profileImage: uploaded.url });
      clearPending();
    } catch (err) {
      toast.error(getApiError(err, "Upload failed").message);
    }
  }

  const image = pendingPreview ?? data?.profileImage ?? null;

  return (
    <PageLayout
      header="Admin profile"
      description="Your own details and sign-in credentials."
    >
      <Tabs id="admin-profile" defaultValue="profile">
        <TabsList>
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="security">Sign-in and security</TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className="mt-3">
          {isLoading ? (
            <Skeleton className="h-72 w-full max-w-3xl rounded-lg" />
          ) : (
          <div className="grid gap-4 [&>*]:min-w-0 md:grid-cols-[240px_1fr]">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Photo</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col items-center gap-3">
                <div className="relative flex h-28 w-28 items-center justify-center overflow-hidden rounded-full border-2 border-border bg-muted">
                  {image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={image}
                      alt="Your profile photo"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <User
                      className="h-12 w-12 text-muted-foreground/50"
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
                  label="Change photo"
                  onPendingFile={(file) => {
                    if (pendingPreview) URL.revokeObjectURL(pendingPreview);
                    setPendingFile(file);
                    setPendingPreview(file ? URL.createObjectURL(file) : null);
                  }}
                  onUploadComplete={() => {}}
                  className="w-full"
                />
                {pendingFile && (
                  <Button
                    type="button"
                    size="sm"
                    disabled={save.isLoading}
                    onClick={savePhoto}
                  >
                    Save photo
                  </Button>
                )}
                {image && !pendingFile && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-destructive hover:text-destructive"
                    onClick={() => {
                      clearPending();
                      save.mutate({ profileImage: null });
                    }}
                  >
                    <Trash2 className="mr-1 h-3.5 w-3.5" />
                    Remove
                  </Button>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Your details</CardTitle>
              </CardHeader>
              <CardContent>
                <form
                  className="space-y-4"
                  onSubmit={(e) => {
                    e.preventDefault();
                    save.mutate(current);
                  }}
                >
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="admin-first">First name</Label>
                      <Input
                        id="admin-first"
                        value={current.firstName}
                        onChange={(e) =>
                          setForm({ ...current, firstName: e.target.value })
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="admin-last">Last name</Label>
                      <Input
                        id="admin-last"
                        value={current.lastName}
                        onChange={(e) =>
                          setForm({ ...current, lastName: e.target.value })
                        }
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="admin-email">Email</Label>
                    <Input
                      id="admin-email"
                      value={data?.email ?? ""}
                      readOnly
                      className="bg-muted"
                    />
                    <p className="text-xs text-muted-foreground">
                      Signed in as{" "}
                      {user?.role?.replace(/_/g, " ").toLowerCase() ?? "admin"}.
                    </p>
                  </div>
                  <Button type="submit" disabled={!form || save.isLoading}>
                    {save.isLoading ? "Saving…" : "Save changes"}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
          )}
        </TabsContent>

        <TabsContent value="security" className="mt-3">
          <SecuritySection />
        </TabsContent>
      </Tabs>
    </PageLayout>
  );
}
