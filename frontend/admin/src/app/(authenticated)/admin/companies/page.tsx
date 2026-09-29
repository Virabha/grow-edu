"use client";
import { useCallback, useState } from "react";
import { Building2 } from "lucide-react";

import { PageLayout } from "@/components/layout/page-layout";
import { PageFilters } from "@/components/layout/page-filters";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { PaginationBar } from "@/components/ui/pagination";
import { useDebounce } from "@/hooks/use-debounce";
import {
  useCompanies,
  useDeleteCompany,
} from "@/features/companies/hooks/use-companies";
import type { Company } from "@/features/companies/types";
import { AddCompanyDialog } from "@/features/companies/components/add-company-dialog";
import { EditCompanyDialog } from "@/features/companies/components/edit-company-dialog";

export default function CompanyManagementPage() {
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 500);
  const [page, setPage] = useState(1);
  const limit = 20;

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState<Company | null>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [deletingCompany, setDeletingCompany] = useState<Company | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const { data, isLoading, isFetching } = useCompanies({
    enabled: true,
    filters: { search: debouncedSearch || undefined, page, limit },
  });
  const deleteCompany = useDeleteCompany();

  const onDelete = useCallback(async () => {
    if (!deletingCompany) return;
    try {
      await deleteCompany.mutateAsync(deletingCompany.companyId);
    } catch {
    }
  }, [deletingCompany, deleteCompany]);

  const companies = data?.data ?? [];
  const totalPages = data?.pagination?.totalPages ?? 1;

  const columns: DataTableColumn<Company>[] = [
    {
      key: "name",
      header: "Name",
      cell: (company) => company.name,
      className: "font-display font-medium text-foreground",
    },
    {
      key: "email",
      header: "Email",
      hideBelow: "sm",
      cell: (company) => company.email || "—",
      className: "max-w-[260px] truncate text-sm text-muted-foreground",
    },
    {
      key: "phone",
      header: "Phone",
      hideBelow: "md",
      cell: (company) => company.phone || "—",
      className: "text-sm text-muted-foreground",
    },
    {
      key: "created",
      header: "Created",
      hideBelow: "lg",
      cell: (company) => new Date(company.createdAt).toLocaleDateString(),
      className: "text-xs text-muted-foreground",
    },
  ];

  return (
    <PageLayout
      scrollable={false}
      className="flex min-h-0 flex-1 flex-col"
      header="Companies"
      description="Corporate accounts and their enrolment licences."
      actions={
        <Button
          size="sm"
          className="gap-1.5"
          onClick={() => setIsAddOpen(true)}
        >
          <Building2 className="size-3.5" />
          Add company
        </Button>
      }
      filters={
        <PageFilters
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search companies…"
        />
      }
      pagination={
        <PaginationBar
          currentPage={page}
          totalPages={totalPages}
          totalItems={data?.pagination?.total}
          itemLabel="companies"
          onPageChange={setPage}
          disabled={isFetching}
        />
      }
    >
      <DataTable
        data={companies}
        columns={columns}
        rowKey={(company) => company.companyId}
        isLoading={isLoading}
        empty={{
          title: "No companies yet",
          description: "Corporate accounts appear here once created.",
          icon: <Building2 className="h-12 w-12" />,
        }}
        rowActions={(company) => (
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setEditingCompany(company);
                setIsEditOpen(true);
              }}
            >
              Edit
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="text-muted-foreground hover:text-destructive"
              disabled={deleteCompany.isLoading}
              onClick={() => {
                setDeletingCompany(company);
                setConfirmOpen(true);
              }}
            >
              {deleteCompany.isLoading ? "Deleting…" : "Delete"}
            </Button>
          </>
        )}
        className={isFetching ? "pointer-events-none opacity-50" : undefined}
      />

      <AddCompanyDialog open={isAddOpen} onOpenChange={setIsAddOpen} />
      <EditCompanyDialog
        open={isEditOpen}
        onOpenChange={setIsEditOpen}
        company={editingCompany}
      />
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Delete company"
        description={`Delete "${deletingCompany?.name}"? This cannot be undone.`}
        onConfirm={onDelete}
        confirmText="Delete"
        variant="destructive"
      />
    </PageLayout>
  );
}
