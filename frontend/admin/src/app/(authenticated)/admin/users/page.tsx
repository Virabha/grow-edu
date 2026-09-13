"use client";
import { useState } from "react";
import { UserPlus } from "lucide-react";
import { toast } from "sonner";

import { PageLayout } from "@/components/layout/page-layout";
import { PageFilters } from "@/components/layout/page-filters";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { PaginationBar } from "@/components/ui/pagination";
import { cn } from "@/lib/utils";
import { useDebounce } from "@/hooks/use-debounce";
import { useUsers } from "@/features/users/hooks/use-users";
import type { User } from "@/features/users/types";
import { EditUserDialog } from "@/features/users/components/edit-user-dialog";

const ROLE_STYLES: Record<string, string> = {
  PLATFORM_ADMIN: "border-primary/40 bg-primary/10 text-primary",
  INSTRUCTOR:
    "border-blue-300/40 bg-blue-50 text-blue-800 dark:bg-blue-950/30 dark:text-blue-200",
  CORPORATE_ADMIN:
    "border-amber-300/40 bg-amber-50 text-amber-800 dark:bg-amber-950/30 dark:text-amber-200",
  LEARNER: "border-border bg-muted text-muted-foreground",
};

const ROLE_LABELS: Record<string, string> = {
  PLATFORM_ADMIN: "Admin",
  INSTRUCTOR: "Instructor",
  CORPORATE_ADMIN: "Corporate",
  LEARNER: "Learner",
};

function RoleBadge({ role }: { role: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-full border px-2 py-0.5 text-[10px] font-medium uppercase tracking-widest",
        ROLE_STYLES[role] ?? ROLE_STYLES.LEARNER,
      )}
    >
      {ROLE_LABELS[role] ?? role}
    </span>
  );
}

const USER_COLUMNS: DataTableColumn<User>[] = [
  {
    key: "name",
    header: "Name",
    cell: (user) =>
      [user.firstName, user.lastName].filter(Boolean).join(" ") || "—",
    className: "font-medium text-foreground",
  },
  {
    key: "email",
    header: "Email",
    cell: (user) => user.email,
    className: "max-w-[260px] truncate text-sm text-muted-foreground",
  },
  {
    key: "role",
    header: "Role",
    cell: (user) => <RoleBadge role={user.role} />,
  },
  {
    key: "status",
    header: "Status",
    cell: (user) =>
      user.emailVerified ? (
        <span className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
          Verified
        </span>
      ) : (
        <span className="text-xs text-muted-foreground">Unverified</span>
      ),
  },
  {
    key: "created",
    header: "Created",
    hideBelow: "md",
    cell: (user) =>
      user.createdAt ? new Date(user.createdAt).toLocaleDateString() : "—",
    className: "text-xs text-muted-foreground",
  },
];

export default function AdminUserManagementPage() {
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 500);
  const [roleFilter, setRoleFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const limit = 20;

  const { data, isLoading, isFetching } = useUsers({
    enabled: true,
    filters: {
      search: debouncedSearch || undefined,
      role: roleFilter === "all" ? undefined : roleFilter,
      page,
      limit,
    },
  });

  const users = data?.data ?? [];
  const totalPages = data?.pagination?.totalPages ?? 1;

  return (
    <PageLayout
      scrollable={false}
      className="flex min-h-0 flex-1 flex-col"
      header="Users"
      description="Every account on the platform, by role."
      actions={
        <Button
          size="sm"
          className="gap-1.5"
          onClick={() =>
            toast.info("User creation coming soon. Use the seed script for now.")
          }
        >
          <UserPlus className="size-3.5" />
          Add user
        </Button>
      }
      filters={
        <PageFilters
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search by name or email…"
        >
          <Select
            value={roleFilter}
            onValueChange={(v) => {
              setRoleFilter(v);
              setPage(1);
            }}
          >
            <SelectTrigger className="h-8 w-full text-xs sm:w-[160px]">
              <SelectValue placeholder="All roles" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All roles</SelectItem>
              <SelectItem value="LEARNER">Learner</SelectItem>
              <SelectItem value="INSTRUCTOR">Instructor</SelectItem>
              <SelectItem value="CORPORATE_ADMIN">Corporate admin</SelectItem>
              <SelectItem value="PLATFORM_ADMIN">Platform admin</SelectItem>
            </SelectContent>
          </Select>
        </PageFilters>
      }
      pagination={
        <PaginationBar
          currentPage={page}
          totalPages={totalPages}
          totalItems={data?.pagination?.total}
          itemLabel="users"
          onPageChange={setPage}
          disabled={isFetching}
        />
      }
    >
      <DataTable
        data={users}
        columns={USER_COLUMNS}
        rowKey={(user) => String(user.id)}
        isLoading={isLoading && !isFetching}
        empty={{
          title: "No users found",
          description: "Users land here once they register.",
          icon: (
            <img
              src="/illustrations/engineering_team.svg"
              alt=""
              className="h-32 w-32"
            />
          ),
        }}
        onRowClick={(user) => {
          setEditingUser(user);
          setIsEditOpen(true);
        }}
        rowActions={(user) => (
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setEditingUser(user);
              setIsEditOpen(true);
            }}
          >
            Edit
          </Button>
        )}
        actionsHeader="Action"
        className={isFetching ? "pointer-events-none opacity-50" : undefined}
      />

      <EditUserDialog
        open={isEditOpen}
        onOpenChange={setIsEditOpen}
        user={editingUser}
      />
    </PageLayout>
  );
}
