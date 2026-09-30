"use client";
import { Suspense, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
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
import {
  useCompanyFormSeed,
  useMyCompany,
  useUpdateCompany,
} from "@/features/companies/hooks/use-companies";
import { clearableValue } from "@/features/companies/types";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/ui/form-field";
import { Button } from "@/components/ui/button";
import { getApiError } from "@/lib/api/errors";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

const PHONE_RE = /^[+\d][\d\s\-().]{6,19}$/;

const SETTINGS_TABS = ["company", "security"] as const;

type SettingsTab = (typeof SETTINGS_TABS)[number];

function tabFromQuery(raw: string | null): SettingsTab {
  return SETTINGS_TABS.find((tab) => tab === raw) ?? "company";
}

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

function CorporateSettings() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeTab = tabFromQuery(searchParams.get("tab"));

  const { data: myCompany, isLoading } = useMyCompany();
  const updateCompany = useUpdateCompany();

  const company = myCompany?.company ?? null;
  const companyId = company?.companyId;

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    setError,
  } = useForm<CompanyFormData>({
    resolver: zodResolver(companySchema),
    defaultValues: { name: "", email: "", phone: "", address: "" },
  });

  useCompanyFormSeed(company, reset);

  const selectTab = useCallback(
    (next: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (tabFromQuery(next) === "company") params.delete("tab");
      else params.set("tab", next);
      const query = params.toString();
      router.replace(
        query ? `/corporate/settings?${query}` : "/corporate/settings",
        { scroll: false },
      );
    },
    [router, searchParams],
  );

  const onSubmit = (data: CompanyFormData) => {
    if (!companyId) return;
    updateCompany.mutate(
      {
        companyId,
        data: {
          name: data.name.trim(),
          email: clearableValue(data.email),
          phone: clearableValue(data.phone),
          address: clearableValue(data.address),
        },
      },
      {
        onSuccess: () => {
          toast.success("Company details saved");
        },
        onError: (err) => {
          const apiErr = getApiError(err, "Could not save company details");
          if (apiErr.fieldErrors.name)
            setError("name", { message: apiErr.fieldErrors.name });
          if (apiErr.fieldErrors.email)
            setError("email", { message: apiErr.fieldErrors.email });
          if (apiErr.fieldErrors.phone)
            setError("phone", { message: apiErr.fieldErrors.phone });
          if (apiErr.fieldErrors.address)
            setError("address", { message: apiErr.fieldErrors.address });
          toast.error(apiErr.message);
        },
      },
    );
  };

  const notAvailable =
    myCompany?.status === "not_linked" ||
    myCompany?.status === "record_unavailable";

  return (
    <PageLayout
      header="Settings"
      description="Manage your company account information and preferences."
    >
      <Tabs id="corporate-settings" value={activeTab} onValueChange={selectTab}>
        <TabsList className="w-auto">
          <TabsTrigger value="company">Company</TabsTrigger>
          <TabsTrigger value="security">Security</TabsTrigger>
        </TabsList>

        <TabsContent value="company" className="mt-4">
          {isLoading ? (
            <Skeleton className="h-64 w-full" />
          ) : notAvailable ? (
            <div className="flex items-start gap-3 rounded-md border border-border bg-card p-5">
              <AlertCircle className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium text-foreground">
                  Organisation record unavailable
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Your account is not linked to a company record, or you do not
                  have permission to view it. Contact your grotutor
                  administrator.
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
                <form
                  noValidate
                  onSubmit={handleSubmit(onSubmit)}
                  className="space-y-2.5"
                >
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
                    description="Company contact email address. Leave it empty to remove it."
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
                    description="Company contact phone number. Leave it empty to remove it."
                  >
                    <Input
                      id="phone"
                      {...register("phone")}
                      placeholder="+91 98765 43210"
                    />
                  </FormField>
                  <FormField
                    label="Address"
                    error={errors.address?.message}
                    description="Company headquarters address. Leave it empty to remove it."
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

export default function CorporateSettingsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full" />}>
      <CorporateSettings />
    </Suspense>
  );
}
