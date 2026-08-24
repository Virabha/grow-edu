"use client";

import { PageLayout } from "@/components/layout/page-layout";
import { DataTable } from "@/components/ui/data-table";
import type { DataTableColumn } from "@/components/ui/data-table";
import { BackButton } from "@/components/ui/back-button";
import { Users } from "lucide-react";
import { useInstructors } from "@/features/cms/hooks/use-cms";
import type { Instructor } from "@/features/cms/types";

const columns: DataTableColumn<Instructor>[] = [
  {
    key: "name",
    header: "Name",
    className: "font-medium",
    cell: (i) => i.name,
  },
  {
    key: "expertise",
    header: "Expertise",
    cell: (i) => i.expertise?.join(", ") || "—",
  },
  {
    key: "displayOrder",
    header: "Order",
    cell: (i) => i.displayOrder,
  },
];

export default function AdminInstructorsPage() {
  const { data: instructors = [], isLoading } = useInstructors();

  return (
    <PageLayout
      scrollable={false}
      className="flex min-h-0 flex-1 flex-col"
      header="Instructors"
      description="Faculty profiles shown on the home page. Managed via user profiles — read-only here."
      actions={
        <BackButton
          href="/admin/landing"
          label="Landing"
          className="h-9 gap-1.5"
        />
      }
    >
      <DataTable
        data={instructors}
        columns={columns}
        rowKey={(i) => i.profileId}
        isLoading={isLoading}
        fillHeight
        empty={{
          title: "No instructors",
          description: "Add instructor profiles to show them here.",
          icon: <Users className="h-12 w-12" />,
        }}
      />
    </PageLayout>
  );
}
