"use client";

import * as React from "react";
import Link from "next/link";
import { Plus, ShieldAlert, Trash2 } from "lucide-react";

import { PageLayout } from "@/components/layout/page-layout";
import { PageFilters } from "@/components/layout/page-filters";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { FormSheet } from "@/components/ui/form-sheet";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PaginationBar } from "@/components/ui/pagination";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { StatusPill } from "@/components/admin/status-pill";
import { formatRelative } from "@/lib/format";
import { getApiError } from "@/lib/api/errors";
import { toast } from "@/lib/toast";
import {
  useCreateResource,
  useDeleteResource,
  useResourceList,
  useUpdateResource,
} from "@/lib/hooks/use-resource";

interface AdminRow {
  id: string;
  name: string;
  email: string;
  roleId: string | null;
  roleName: string | null;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string | null;
}

interface AdminRoleRow {
  id: string;
  name: string;
}

interface CreatedAdmin {
  id: string;
  email: string;
  temporaryPassword?: string;
}

interface Draft {
  id?: string;
  name: string;
  email: string;
  roleId: string;
  isActive: boolean;
}

const EMPTY_DRAFT: Draft = {
  name: "",
  email: "",
  roleId: "",
  isActive: true,
};

const AWAY_FROM_PRIMARY_ACTION = { position: "top-center" } as const;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function normaliseEmail(value: string): string {
  return value.trim().toLowerCase();
}

function emailProblem(value: string): string | undefined {
  const email = normaliseEmail(value);
  if (email === "") return "Email is required";
  if (email.length > 255) return "Email must be 255 characters or fewer";
  if (!EMAIL_PATTERN.test(email)) {
    return "Enter a valid email address, for example name@example.com";
  }
  return undefined;
}

const PAGE_SIZE = 10;

export default function AdminsPage() {
  const [search, setSearch] = React.useState("");
  const [debounced, setDebounced] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [page, setPage] = React.useState(1);
  const [draft, setDraft] = React.useState<Draft | null>(null);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [pendingRevoke, setPendingRevoke] = React.useState<AdminRow | null>(null);

  React.useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(search), 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  const admins = useResourceList<AdminRow>("admins", {
    page,
    limit: PAGE_SIZE,
    search: debounced || undefined,
    isActive: statusFilter === "all" ? undefined : statusFilter,
  });

  const roles = useResourceList<AdminRoleRow>("admin-roles", { limit: 100 });
  const roleOptions = React.useMemo(
    () =>
      (roles.data?.data ?? []).map((role) => ({
        value: String(role.id),
        label: String(role.name),
      })),
    [roles.data],
  );
  const rolesUnavailable = !roles.isLoading && roleOptions.length === 0;

  const create = useCreateResource<CreatedAdmin>("admins");
  const update = useUpdateResource<AdminRow>("admins");
  const revoke = useDeleteResource("admins");
  const saving = create.isPending || update.isPending;

  const rows = admins.data?.data ?? [];
  const pagination = admins.data?.pagination;

  function openCreate() {
    setErrors({});
    setDraft({ ...EMPTY_DRAFT });
  }

  function openEdit(row: AdminRow) {
    setErrors({});
    setDraft({
      id: row.id,
      name: row.name,
      email: row.email,
      roleId: row.roleId ?? "",
      isActive: row.isActive,
    });
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft) return;

    const nextErrors: Record<string, string> = {};
    if (draft.name.trim() === "") nextErrors.name = "Full name is required";
    if (!draft.id) {
      const problem = emailProblem(draft.email);
      if (problem) nextErrors.email = problem;
    }
    if (draft.roleId === "") nextErrors.roleId = "Pick a role for this admin";

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const onError = (err: unknown) => {
      const apiError = getApiError(
        err,
        draft.id ? "Could not update the admin" : "Could not create the admin",
      );
      if (Object.keys(apiError.fieldErrors).length > 0) {
        setErrors(apiError.fieldErrors);
        return;
      }
      toast.error(apiError.message, AWAY_FROM_PRIMARY_ACTION);
    };

    if (draft.id) {
      update.mutate(
        {
          id: draft.id,
          name: draft.name.trim(),
          roleId: draft.roleId,
          isActive: draft.isActive,
        },
        {
          onSuccess: () => {
            toast.success("Admin updated", AWAY_FROM_PRIMARY_ACTION);
            setDraft(null);
          },
          onError,
        },
      );
      return;
    }

    create.mutate(
      {
        name: draft.name.trim(),
        email: normaliseEmail(draft.email),
        roleId: draft.roleId,
        isActive: draft.isActive,
      },
      {
        onSuccess: (created) => {
          toast.success("Admin created", {
            ...AWAY_FROM_PRIMARY_ACTION,
            duration: 30000,
            description: created.temporaryPassword
              ? `Temporary password for ${created.email}: ${created.temporaryPassword}`
              : `Invite ${created.email} to set a password.`,
          });
          setDraft(null);
          setPage(1);
        },
        onError,
      },
    );
  }

  const columns: DataTableColumn<AdminRow>[] = [
    {
      key: "name",
      header: "Name",
      cell: (row) => row.name,
      className: "font-medium text-foreground",
    },
    {
      key: "email",
      header: "Email",
      cell: (row) => row.email,
      className: "max-w-[260px] truncate text-sm text-muted-foreground",
    },
    {
      key: "roleName",
      header: "Role",
      cell: (row) =>
        row.roleName ? (
          <span className="inline-flex items-center rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] font-medium">
            {row.roleName}
          </span>
        ) : (
          <span className="text-xs text-muted-foreground">
            No role assigned
          </span>
        ),
    },
    {
      key: "lastLoginAt",
      header: "Last seen",
      hideBelow: "md",
      cell: (row) =>
        row.lastLoginAt ? formatRelative(String(row.lastLoginAt)) : "Never",
      className: "text-xs text-muted-foreground",
    },
    {
      key: "isActive",
      header: "Status",
      cell: (row) => (
        <StatusPill value={row.isActive ? "ACTIVE" : "REVOKED"} />
      ),
    },
  ];

  return (
    <PageLayout
      scrollable={false}
      className="flex min-h-0 flex-1 flex-col"
      header="Admins and roles"
      description="People with access to this dashboard. The last active admin cannot be removed."
      actions={
        <Button size="sm" className="h-9 gap-1.5" onClick={openCreate}>
          <Plus aria-hidden="true" className="size-3.5" />
          New admin
        </Button>
      }
      filters={
        <PageFilters
          search={search}
          onSearchChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
          searchPlaceholder="Search admins by name or email"
          activeFlags={[statusFilter !== "all"]}
        >
          <Select
            value={statusFilter}
            onValueChange={(value) => {
              setStatusFilter(value);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-full shrink-0 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="true">Active</SelectItem>
              <SelectItem value="false">Suspended</SelectItem>
            </SelectContent>
          </Select>
        </PageFilters>
      }
      pagination={
        pagination ? (
          <PaginationBar
            currentPage={pagination.page}
            totalPages={pagination.totalPages}
            totalItems={pagination.total}
            itemLabel={pagination.total === 1 ? "admin" : "admins"}
            onPageChange={setPage}
            disabled={admins.isFetching}
          />
        ) : undefined
      }
    >
      {rolesUnavailable && (
        <div className="mb-3 flex flex-col gap-2 rounded-lg border border-amber-300/50 bg-amber-50 p-3 text-sm text-amber-900 sm:flex-row sm:items-center sm:justify-between dark:border-amber-500/30 dark:bg-amber-950/30 dark:text-amber-100">
          <p className="flex items-start gap-2">
            <ShieldAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            <span>
              No admin roles exist yet, so a new admin has nothing to be
              assigned. Create a role first.
            </span>
          </p>
          <Button asChild size="sm" variant="outline" className="h-8 shrink-0">
            <Link href="/admin/admin-roles">Manage roles</Link>
          </Button>
        </div>
      )}

      <DataTable
        data={rows}
        columns={columns}
        rowKey={(row) => row.id}
        isLoading={admins.isLoading}
        isError={admins.isError}
        error={admins.error}
        onRetry={() => void admins.refetch()}
        empty={{
          title: debounced
            ? `No admins match "${debounced}"`
            : statusFilter !== "all"
              ? "No admins match that status"
              : "No admins yet",
          description:
            debounced || statusFilter !== "all"
              ? "Try a different search term or clear the filter."
              : "Add an admin to give someone access to this dashboard.",
          action: { label: "New admin", onClick: openCreate },
        }}
        onRowClick={openEdit}
        rowActions={(row) => (
          <>
            <Button variant="outline" size="sm" onClick={() => openEdit(row)}>
              Edit
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="size-9 text-destructive hover:text-destructive"
              aria-label={`Revoke admin access for ${row.name}`}
              onClick={() => setPendingRevoke(row)}
            >
              <Trash2 aria-hidden="true" />
            </Button>
          </>
        )}
        actionsHeader="Action"
        fillHeight
      />

      <FormSheet
        open={!!draft}
        onOpenChange={(open) => !open && setDraft(null)}
        title={draft?.id ? "Edit admin" : "New admin"}
        description={
          draft?.id
            ? "Update this admin's name, role and sign-in access."
            : "Create a dashboard account. We generate a temporary password you can pass on."
        }
        onSubmit={submit}
        submitLabel={draft?.id ? "Save changes" : "Add admin"}
        submitting={saving}
        submitDisabled={!draft?.id && rolesUnavailable}
      >
        {draft && (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="admin-name">Full name</Label>
              <Input
                id="admin-name"
                value={draft.name}
                autoComplete="name"
                aria-invalid={!!errors.name}
                aria-describedby={errors.name ? "admin-name-error" : undefined}
                onChange={(event) => {
                  setDraft({ ...draft, name: event.target.value });
                  setErrors((prev) => ({ ...prev, name: "" }));
                }}
                placeholder="Priya Menon"
              />
              {errors.name && (
                <p id="admin-name-error" className="text-xs text-destructive">
                  {errors.name}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="admin-email">Email</Label>
              <Input
                id="admin-email"
                type="email"
                inputMode="email"
                autoComplete="email"
                spellCheck={false}
                maxLength={255}
                value={draft.email}
                disabled={!!draft.id}
                aria-invalid={!!errors.email}
                aria-describedby={
                  errors.email
                    ? "admin-email-error"
                    : draft.id
                      ? "admin-email-help"
                      : undefined
                }
                onChange={(event) => {
                  setDraft({ ...draft, email: event.target.value });
                  setErrors((prev) => ({ ...prev, email: "" }));
                }}
                onBlur={() => {
                  if (draft.id) return;
                  const problem = emailProblem(draft.email);
                  setErrors((prev) => ({ ...prev, email: problem ?? "" }));
                }}
                placeholder="priya@example.com"
              />
              {errors.email ? (
                <p id="admin-email-error" className="text-xs text-destructive">
                  {errors.email}
                </p>
              ) : draft.id ? (
                <p
                  id="admin-email-help"
                  className="text-xs text-muted-foreground"
                >
                  Email cannot be changed after the account is created.
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="admin-role">Role</Label>
              {rolesUnavailable ? (
                <div className="rounded-lg border border-dashed border-border p-3">
                  <p className="text-sm text-muted-foreground">
                    There are no admin roles to choose from yet. Create one on
                    the roles screen, then come back.
                  </p>
                  <Button
                    asChild
                    size="sm"
                    variant="outline"
                    className="mt-2 h-8"
                  >
                    <Link href="/admin/admin-roles">Create a role</Link>
                  </Button>
                </div>
              ) : (
                <Select
                  value={draft.roleId}
                  disabled={roles.isLoading}
                  onValueChange={(value) => {
                    setDraft({ ...draft, roleId: value });
                    setErrors((prev) => ({ ...prev, roleId: "" }));
                  }}
                >
                  <SelectTrigger
                    id="admin-role"
                    aria-invalid={!!errors.roleId}
                    aria-describedby={
                      errors.roleId ? "admin-role-error" : "admin-role-help"
                    }
                  >
                    <SelectValue
                      placeholder={
                        roles.isLoading ? "Loading roles" : "Pick a role"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {roleOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              {errors.roleId ? (
                <p id="admin-role-error" className="text-xs text-destructive">
                  {errors.roleId}
                </p>
              ) : (
                !rolesUnavailable && (
                  <p
                    id="admin-role-help"
                    className="text-xs text-muted-foreground"
                  >
                    Roles are managed on the Roles and permissions screen.
                  </p>
                )
              )}
            </div>

            <div className="flex items-start justify-between gap-4 rounded-lg border border-border px-3 py-2.5">
              <div className="min-w-0">
                <Label htmlFor="admin-active" className="text-sm font-medium">
                  Can sign in
                </Label>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Turn this off to suspend the account without removing it.
                </p>
              </div>
              <Switch
                id="admin-active"
                checked={draft.isActive}
                onCheckedChange={(checked) =>
                  setDraft({ ...draft, isActive: checked })
                }
              />
            </div>
          </div>
        )}
      </FormSheet>

      <ConfirmDialog
        open={!!pendingRevoke}
        onOpenChange={(open) => !open && setPendingRevoke(null)}
        title="Revoke admin access?"
        description={`${pendingRevoke?.name ?? "This person"} becomes a learner and loses the dashboard. Their account and history stay intact.`}
        confirmText="Revoke access"
        variant="destructive"
        onConfirm={() => {
          if (!pendingRevoke) return;
          revoke.mutate(pendingRevoke.id, {
            onSuccess: () => {
              toast.success("Admin access revoked", AWAY_FROM_PRIMARY_ACTION);
              setPendingRevoke(null);
            },
            onError: (err: unknown) =>
              toast.error(
                getApiError(err, "Could not revoke admin access").message,
                AWAY_FROM_PRIMARY_ACTION,
              ),
          });
        }}
      />
    </PageLayout>
  );
}
