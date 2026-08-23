"use client";
import { PageLayout } from "@/components/layout/page-layout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ReportBuilderTab } from "@/features/reporting/components/report-builder-tab";
import { SavedReportsTab } from "@/features/reporting/components/saved-reports-tab";
import { FunnelTab } from "@/features/reporting/components/funnel-tab";
import { RetentionTab } from "@/features/reporting/components/retention-tab";
import { InstructorTab } from "@/features/reporting/components/instructor-tab";

export default function ReportsPage() {
  return (
    <PageLayout
      header="Reports"
      subtitle="Analytics"
      description="Build, save and share reports across enrolments, funnels, retention and instructor performance."
    >
      <Tabs defaultValue="builder" className="space-y-4">
        <TabsList className="h-auto flex-wrap gap-1 rounded-xl bg-muted p-1">
          <TabsTrigger value="builder" className="rounded-lg text-xs">
            Report Builder
          </TabsTrigger>
          <TabsTrigger value="saved" className="rounded-lg text-xs">
            Saved Reports
          </TabsTrigger>
          <TabsTrigger value="funnel" className="rounded-lg text-xs">
            Funnel
          </TabsTrigger>
          <TabsTrigger value="retention" className="rounded-lg text-xs">
            Retention
          </TabsTrigger>
          <TabsTrigger value="instructors" className="rounded-lg text-xs">
            Instructors
          </TabsTrigger>
        </TabsList>

        <TabsContent value="builder">
          <ReportBuilderTab />
        </TabsContent>

        <TabsContent value="saved">
          <SavedReportsTab />
        </TabsContent>

        <TabsContent value="funnel">
          <FunnelTab />
        </TabsContent>

        <TabsContent value="retention">
          <RetentionTab />
        </TabsContent>

        <TabsContent value="instructors">
          <InstructorTab />
        </TabsContent>
      </Tabs>
    </PageLayout>
  );
}
