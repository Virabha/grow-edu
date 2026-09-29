"use client";
import { useEffect } from "react";
import { AlertCircle } from "lucide-react";
import { toast } from "sonner";

import { PageLayout } from "@/components/layout/page-layout";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { SecuritySection } from "@/features/profile/components/security-section";
import { useCompany, useUpdateCompany } from "@/features/companies/hooks/use-companies";
import { useAuthStore } from "@/lib/store/auth-store";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/ui/form-field";
import { Button } from "@/components/ui/button";
import { getApiError } from "@/lib/api/errors";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useEffect as useEffectLocal } from "react";

const PHONE_RE = /^[+\d][\d\s\-().]{6,19}$/;

const companySchema = z.object({
  name: z.string().trim().min(1, "Company name is required"),
  email: z.union([
    z.string().trim().email("Enter a valid email"),
    z.literal(""),
  ]),
  phone: z.union([
    z.string().trim().regex(PHONE_RE, "Enter a valid phone number"),
    z.literal(""),
  ]),
  address: z.string().optional(),
});

type CompanyFormData = z.infer<typeof companySchema>;

export default function CorporateSettingsPage() {
  const { user } = useAuthStore();
  const companyId = user?.companyId ?? undefined;
  const { data: company, isLoading, error } = useCompany({
    enabled: true,
    id: companyId,
  });

  const updateCompany = useUpdateCompany();

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    setError,
  } = useForm<CompanyFormData>({
    resolver: zodResolver(companySchema),
  });

  useEffect(() => {
    document.title = "Settings · Corporate · grotutor";
  }, []);

  useEffectLocal(() => {
    if (company) {
      reset({
        name: company.name || "",
        email: company.email || "",
        phone: company.phone || "",
        address: company.address || "",
      });
    }
  }, [company, reset]);

  const onSubmit = (data: CompanyFormData) => {
    if (!companyId) return;
    updateCompany.mutate(
      {
        companyId,
        data: {
          name: data.name.trim(),
          email: data.email?.trim() || undefined,
          phone: data.phone?.trim() || undefined,
          address: data.address?.trim() || undefined,
        },
      },
      {
        onSuccess: () => {
          toast.success("Company details saved");
        },
        onError: (err) => {
          const apiErr = getApiError(err, "Could not save company details");
          if (apiErr.fieldErrors.name) setError("name", { message: apiErr.fieldErrors.name });
          if (apiErr.fieldErrors.email) setError("email", { message: apiErr.fieldErrors.email });
          if (apiErr.fieldErrors.phone) setError("phone", { message: apiErr.fieldErrors.phone });
          toast.error(apiErr.message);
        },
      },
    );
  };

  const httpStatus = (error as { response?: { status?: number } } | null)?.response?.status;
  const companyNotFound = !companyId || httpStatus === 404 || httpStatus === 403;

  const loadingCompany = isLoading && !!companyId;

  return (
    <PageLayout header="Settings" description="Manage your company account information and preferences.">
      <Tabs id="corporate-settings" defaultValue="company">
        <TabsList className="w-auto">
          <TabsTrigger value="company">Company</TabsTrigger>
          <TabsTrigger value="security">Security</TabsTrigger>
        </TabsList>

        <TabsContent value="company" className="mt-4">
          {loadingCompany ? (
            <Skeleton className="h-64 w-full" />
          ) : companyNotFound ? (
            <div className="flex items-start gap-3 rounded-md border border-border bg-card p-5">
              <AlertCircle className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium text-foreground">
                  Organisation record unavailable
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Your account is not linked to a company record, or you do not have permission to view it. Contact your grotutor administrator.
                </p>
              </div>
            </div>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle>Company Information</CardTitle>
                <CardDescription>Update your company details</CardDescription>
              </CardHeader>
              <CardContent>
                <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-2.5">
                  <FormField
                    label="Company Name"
                    required
                    error={errors.name?.message}
                    description="Your company's official name"
                  >
                    <Input
                      id="name"
                      {...register("name")}
                      placeholder="Enter company name"
                    />
                  </FormField>
                  <FormField
                    label="Email"
                    error={errors.email?.message}
                    description="Company contact email address"
                  >
                    <Input
                      id="email"
                      type="email"
                      {...register("email")}
                      placeholder="company@example.com"
                    />
                  </FormField>
                  <FormField
                    label="Phone"
                    error={errors.phone?.message}
                    description="Company contact phone number"
                  >
                    <Input
                      id="phone"
                      {...register("phone")}
                      placeholder="+91 98765 43210"
                    />
                  </FormField>
                  <FormField
                    label="Address"
                    description="Company headquarters address"
                  >
                    <Input
                      id="address"
                      {...register("address")}
                      placeholder="Company address"
                    />
                  </FormField>
                  <div className="flex items-center gap-3 pt-1">
                    <Button type="submit" disabled={updateCompany.isPending}>
                      {updateCompany.isPending ? "Saving…" : "Save Changes"}
                    </Button>
                    {company?.updatedAt && (
                      <span className="text-xs text-muted-foreground">
                        Last updated{" "}
                        {new Date(company.updatedAt).toLocaleString()}
                      </span>
                    )}
                  </div>
                </form>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="security" className="mt-3">
          <SecuritySection />
        </TabsContent>
      </Tabs>
    </PageLayout>
  );
}
