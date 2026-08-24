"use client";
import { useState } from "react";
import { Users } from "lucide-react";
import { UserPlus as UserPlusIcon } from "lucide-react";
import { toast } from "sonner";

import { PageLayout } from "@/components/layout/page-layout";
import { PageFilters } from "@/components/layout/page-filters";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import { useUsers } from "@/features/users/hooks/use-users";

export default function CorporateUserManagementPage() {
  const [search, setSearch] = useState("");
  const { data: usersData, isLoading } = useUsers({
    enabled: true,
    filters: {
      search: search || undefined,
      page: 1,
      limit: 100,
    },
  });

  const users = usersData?.data ?? [];

  return (
    <PageLayout
      scrollable={false}
      className="flex min-h-0 flex-1 flex-col"
      header="User Management"
      description="Manage your company's users and their course access."
      actions={
        <Button
          onClick={() => {
            toast.info(
              "Add users feature coming soon. You'll be able to add users via CSV upload or manual entry.",
            );
          }}
        >
          <UserPlusIcon className="h-4 w-4 mr-2" />
          Add Users
        </Button>
      }
      filters={
        <PageFilters
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search by email..."
        />
      }
    >
      <DataTable
        data={users}
        columns={[
          {
            key: "name",
            header: "Name",
            cell: (user) =>
              user.firstName || user.lastName
                ? `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim()
                : "N/A",
          },
          {
            key: "email",
            header: "Email",
            className: "truncate max-w-[200px]",
            cell: (user) => user.email,
          },
          {
            key: "role",
            header: "Role",
            hideBelow: "sm",
            cell: (user) => (
              <span className="px-2 py-1 text-xs rounded bg-muted">
                {user.role}
              </span>
            ),
          },
          {
            key: "status",
            header: "Status",
            cell: (user) =>
              user.emailVerified ? (
                <span className="text-green-600">Active</span>
              ) : (
                <span className="text-muted-foreground">Pending</span>
              ),
          },
        ]}
        rowKey={(user) => user.id}
        isLoading={isLoading}
        empty={{
          title: "No users found",
          description: "Add users to your company account to get started.",
          icon: <Users className="h-12 w-12" />,
          action: { label: "Add Users", onClick: () => {} },
        }}
        rowActions={(user) => (
          <Button
            variant="outline"
            size="sm"
            className="w-full sm:w-auto"
            onClick={() => {
              toast.info(
                `User management for ${user.email} - Feature coming soon`,
              );
            }}
          >
            Manage
          </Button>
        )}
      />
    </PageLayout>
  );
}
