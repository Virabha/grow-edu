"use client";

import { PageLayout } from "@/components/layout/page-layout";
import { DataTable } from "@/components/ui/data-table";
import type { DataTableColumn } from "@/components/ui/data-table";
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
    cell: (i) => i.expertise?.join(", ") || "-",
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
      description="Instructors are managed via user profiles; this list is read-only from CMS."
    >
      <DataTable
        data={instructors}
        columns={columns}
        rowKey={(i) => i.profileId}
        isLoading={isLoading}
        empty={{
          title: "No instructors",
          description: "Add instructor profiles in the backend to show them here.",
          icon: <Users className="h-12 w-12" />,
        }}
      />
    </PageLayout>
  );
}
