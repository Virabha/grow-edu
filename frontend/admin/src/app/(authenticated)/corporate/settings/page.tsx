"use client";
import { PageLayout } from "@/components/layout/page-layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, } from "@/components/ui/card";
import { SecuritySection } from "@/features/profile/components/security-section";
import { useCompany } from "@/features/companies/hooks/use-companies";
import { useAuthStore } from "@/lib/store/auth-store";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/ui/form-field";
import { Button } from "@/components/ui/button";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useEffect } from "react";
import { useUpdateCompany } from "@/features/companies/hooks/use-companies";
const companySchema = z.object({
    name: z.string().min(1, "Company name is required"),
    email: z.string().email().optional().or(z.literal("")),
    phone: z.string().optional(),
    address: z.string().optional(),
});
type CompanyFormData = z.infer<typeof companySchema>;
export default function CorporateSettingsPage() {
    const { user } = useAuthStore();
    const { data: company, isLoading } = useCompany({
        enabled: true,
        id: user?.companyId ?? undefined,
    });
    const updateCompany = useUpdateCompany();
    const { register, handleSubmit, formState: { errors }, reset, } = useForm<CompanyFormData>({
        resolver: zodResolver(companySchema),
    });
    useEffect(() => {
        const companyData = company;
        if (companyData) {
            reset({
                name: companyData.name || "",
                email: companyData.email || "",
                phone: companyData.phone || "",
                address: companyData.address || "",
            });
        }
    }, [company, reset]);
    const onSubmit = (data: CompanyFormData) => {
        const companyId = user?.companyId ?? undefined;
        if (companyId) {
            updateCompany.mutate({
                companyId: companyId,
                data: data,
            });
        }
    };
    const loadingCompany = isLoading && !!user?.companyId;
    return (<PageLayout header="Corporate Settings" description="Manage your company account information and preferences.">
      <Tabs id="corporate-settings" defaultValue="company">
        <TabsList className="w-auto">
          <TabsTrigger value="company">Company</TabsTrigger>
          <TabsTrigger value="security">Security</TabsTrigger>
        </TabsList>

        <TabsContent value="company" className="mt-4">
      {loadingCompany ? (<Skeleton className="h-64 w-full"/>) : (<Card>
        <CardHeader>
          <CardTitle>Company Information</CardTitle>
          <CardDescription>Update your company details</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-2.5">
            <FormField label="Company Name" required error={errors.name?.message} description="Your company's official name">
              <Input id="name" {...register("name")} placeholder="Enter company name"/>
            </FormField>
            <FormField label="Email" error={errors.email?.message} description="Company contact email address">
              <Input id="email" type="email" {...register("email")} placeholder="company@example.com"/>
            </FormField>
            <FormField label="Phone" description="Company contact phone number">
              <Input id="phone" {...register("phone")} placeholder="+1 234 567 8900"/>
            </FormField>
            <FormField label="Address" description="Company headquarters address">
              <Input id="address" {...register("address")} placeholder="Company address"/>
            </FormField>
            <Button type="submit" disabled={updateCompany.isLoading}>
              {updateCompany.isLoading ? "Saving..." : "Save Changes"}
            </Button>
          </form>
        </CardContent>
      </Card>)}
        </TabsContent>

        <TabsContent value="security" className="mt-3">
          <SecuritySection />
        </TabsContent>
      </Tabs>
    </PageLayout>);
}
