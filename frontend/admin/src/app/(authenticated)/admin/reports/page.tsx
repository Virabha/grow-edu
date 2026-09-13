"use client";

import { PageLayout } from "@/components/layout/page-layout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ReportBuilderTab } from "@/features/reporting/components/report-builder-tab";
import { SavedReportsTab } from "@/features/reporting/components/saved-reports-tab";
import { FunnelTab } from "@/features/reporting/components/funnel-tab";
import { RetentionTab } from "@/features/reporting/components/retention-tab";
import { InstructorTab } from "@/features/reporting/components/instructor-tab";

const TABS = [
  { value: "builder", label: "Builder" },
  { value: "saved", label: "Saved" },
  { value: "funnel", label: "Funnel" },
  { value: "retention", label: "Retention" },
  { value: "instructors", label: "Instructors" },
] as const;

export default function ReportsPage() {
  return (
    <PageLayout
      header="Reports"
      description="Enrolments, funnels, retention and instructor performance."
      scrollable={false}
      className="flex min-h-0 flex-1 flex-col !px-0 !py-0"
    >
      <Tabs
        id="admin-reports"
        defaultValue="builder"
        className="flex min-h-0 flex-1 flex-col overflow-hidden"
      >
        <div className="shrink-0 border-b border-border bg-background/95 px-3 py-2 backdrop-blur-sm sm:px-4 md:px-5">
          <TabsList className="h-9 w-full justify-start gap-1 overflow-x-auto rounded-md bg-muted p-1">
            {TABS.map((tab) => (
              <TabsTrigger
                key={tab.value}
                value={tab.value}
                className="h-7 rounded-sm px-3 text-xs data-[state=active]:shadow-sm"
              >
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-3 sm:px-4 md:px-5">
          <TabsContent value="builder" className="mt-0 focus-visible:ring-0">
            <ReportBuilderTab />
          </TabsContent>
          <TabsContent value="saved" className="mt-0 focus-visible:ring-0">
            <SavedReportsTab />
          </TabsContent>
          <TabsContent value="funnel" className="mt-0 focus-visible:ring-0">
            <FunnelTab />
          </TabsContent>
          <TabsContent value="retention" className="mt-0 focus-visible:ring-0">
            <RetentionTab />
          </TabsContent>
          <TabsContent
            value="instructors"
            className="mt-0 focus-visible:ring-0"
          >
            <InstructorTab />
          </TabsContent>
        </div>
      </Tabs>
    </PageLayout>
  );
}
