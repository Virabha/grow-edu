"use client";

import * as React from "react";
import { toast } from "@/lib/toast";
import { Pencil, Plus, Trash2 } from "lucide-react";

import { PageLayout } from "@/components/layout/page-layout";
import { PageFilters } from "@/components/layout/page-filters";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { FormSheet } from "@/components/ui/form-sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { PaginationBar } from "@/components/ui/pagination";
import {
  ResourceField,
  type FieldSpec,
  type FieldValue,
} from "@/components/admin/resource-field";
import type { FileUploadHandle } from "@/components/ui/file-upload";
import {
  useCreateResource,
  useDeleteResource,
  useResourceList,
  useUpdateResource,
  type ResourceRow,
} from "@/lib/hooks/use-resource";
import { getApiError } from "@/lib/api/errors";

export interface ColumnSpec {
  key: string;
  header: string;
  render?: (row: ResourceRow) => React.ReactNode;
  className?: string;
}

export interface FilterSpec {
  key: string;
  label: string;
  options: { value: string; label: string }[];
}

export interface ResourcePageProps {
  path: string;
  idKey: string;
  title: string;
  description?: string;
  columns: ColumnSpec[];
  fields: FieldSpec[];
  filters?: FilterSpec[];
  searchPlaceholder?: string;
  noun: string;
  defaults?: ResourceRow;
  extraActions?: React.ReactNode;
  rowActions?: (row: ResourceRow) => React.ReactNode;
  canCreate?: boolean;
  canEdit?: boolean;
  canDelete?: boolean;
  pageSize?: number;
}

/** "category" -> "categories", "box" -> "boxes", "brand" -> "brands". */
function pluralise(noun: string): string {
  if (/[^aeiou]y$/i.test(noun)) return noun.slice(0, -1) + "ies";
  if (/(s|x|z|ch|sh)$/i.test(noun)) return noun + "es";
  return noun + "s";
}

export function ResourcePage({
  path,
  idKey,
  title,
  description,
  columns,
  fields,
  filters = [],
  searchPlaceholder = "Search…",
  noun,
  defaults = {},
  extraActions,
  rowActions,
  canCreate = true,
  canEdit = true,
  canDelete = true,
  pageSize = 10,
}: ResourcePageProps) {
  const plural = pluralise(noun);
  const [search, setSearch] = React.useState("");
  const [debounced, setDebounced] = React.useState("");
  const [filterValues, setFilterValues] = React.useState<Record<string, string>>(
    Object.fromEntries(filters.map((f) => [f.key, "all"])),
  );
  const [page, setPage] = React.useState(1);

  const [formOpen, setFormOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<ResourceRow | null>(null);
  const [values, setValues] = React.useState<Record<string, FieldValue>>({});
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [pendingDelete, setPendingDelete] = React.useState<ResourceRow | null>(null);
  const imageRefs = React.useRef<Record<string, FileUploadHandle | null>>({});

  React.useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(search), 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  // "all" is the UI's sentinel for "no filter". Sending it as a real query
  // param fails DTO validation (forbidNonWhitelisted) and 400s the whole list,
  // so drop unset filters rather than serialising them.
  const activeFilters = Object.fromEntries(
    Object.entries(filterValues).filter(
      ([, value]) => value !== "all" && value !== "" && value !== undefined,
    ),
  );

  const query = {
    page,
    limit: pageSize,
    search: debounced.trim() || undefined,
    ...activeFilters,
  };

  const { data, isLoading, isError, error, refetch } = useResourceList(path, query);
  const createItem = useCreateResource(path);
  const updateItem = useUpdateResource(path);
  const deleteItem = useDeleteResource(path);

  const rows = data?.data ?? [];
  const pagination = data?.pagination;
  const formFields = fields.filter((f) => !f.formHidden);

  const labelFor = React.useCallback(
    (key: string, value: unknown): string | undefined => {
      const field = fields.find((f) => f.key === key);
      if (!field?.options) return undefined;
      return field.options.find((o) => o.value === String(value))?.label;
    },
    [fields],
  );

  const saving = createItem.isPending || updateItem.isPending;

  function openCreate() {
    setEditing(null);
    setErrors({});
    setValues(
      Object.fromEntries(
        formFields.map((f) => [
          f.key,
          (defaults[f.key] as FieldValue) ?? (f.type === "boolean" ? true : ""),
        ]),
      ),
    );
    setFormOpen(true);
  }

  function openEdit(row: ResourceRow) {
    setEditing(row);
    setErrors({});
    setValues(
      Object.fromEntries(
        formFields
          .filter((f) => !f.createOnly)
          .map((f) => [f.key, row[f.key] as FieldValue]),
      ),
    );
    setFormOpen(true);
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nextErrors: Record<string, string> = {};
    for (const field of formFields) {
      if (!field.required) continue;
      const value = values[field.key];
      if (value === "" || value === null || value === undefined) {
        nextErrors[field.key] = `${field.label} is required`;
      } else if (
        field.type !== "boolean" &&
        field.type !== "number" &&
        typeof value === "string" &&
        value.trim() === ""
      ) {
        nextErrors[field.key] = `${field.label} is required`;
      }
    }
    for (const field of formFields) {
      if (nextErrors[field.key]) continue;
      const value = values[field.key];
      if (
        field.type === "number" &&
        value !== "" &&
        value !== null &&
        value !== undefined
      ) {
        const n = Number(value);
        if (!Number.isFinite(n)) {
          nextErrors[field.key] = `${field.label} must be a valid number`;
        } else if (field.integer === true && !Number.isInteger(n)) {
          nextErrors[field.key] = `${field.label} must be a whole number`;
        } else if (field.min !== undefined && n < field.min) {
          nextErrors[field.key] =
            field.max !== undefined
              ? `${field.label} must be between ${field.min} and ${field.max}`
              : `${field.label} must be ${field.min} or more`;
        } else if (field.max !== undefined && n > field.max) {
          nextErrors[field.key] =
            field.min !== undefined
              ? `${field.label} must be between ${field.min} and ${field.max}`
              : `${field.label} must be ${field.max} or less`;
        }
      }
      if (
        field.type === "email" &&
        typeof value === "string" &&
        value.trim() !== "" &&
        !/^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(value.trim())
      ) {
        nextErrors[field.key] =
          "Enter a valid email address, for example name@example.com";
      }
      if (
        (field.type === "date" || field.type === "datetime") &&
        value !== "" &&
        value !== null &&
        value !== undefined
      ) {
        const d = new Date(String(value));
        if (Number.isNaN(d.getTime())) {
          nextErrors[field.key] = `${field.label} must be a valid date`;
        }
      }
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const flushed: Record<string, FieldValue> = { ...values };
    for (const field of formFields) {
      if (field.type !== "image") continue;
      const ref = imageRefs.current[field.key];
      if (!ref) continue;
      try {
        const result = await ref.flushUpload();
        if (result) flushed[field.key] = result.url;
      } catch {
        return;
      }
    }

    for (const field of formFields) {
      if (field.type !== "email") continue;
      const value = flushed[field.key];
      if (typeof value === "string") {
        flushed[field.key] = value.trim().toLowerCase();
      }
    }

    const payload = { ...flushed } as ResourceRow;
    if (editing) {
      for (const field of formFields) {
        if (field.createOnly) delete payload[field.key];
      }
    }

    if (editing) {
      updateItem.mutate(
        { ...payload, id: String(editing[idKey]) },
        {
          onSuccess: () => {
            toast.success(`${capitalise(noun)} updated`);
            setFormOpen(false);
          },
          onError: (err) => {
            const apiError = getApiError(err, `Could not update the ${noun}`);
            const fieldErrs = apiError.fieldErrors;
            if (Object.keys(fieldErrs).length > 0) {
              setErrors(fieldErrs);
            } else {
              toast.error(apiError.message);
            }
          },
        },
      );
    } else {
      createItem.mutate(payload, {
        onSuccess: () => {
          toast.success(`${capitalise(noun)} created`);
          setFormOpen(false);
          setPage(1);
        },
        onError: (err) => {
          const apiError = getApiError(err, `Could not create the ${noun}`);
          const fieldErrs = apiError.fieldErrors;
          if (Object.keys(fieldErrs).length > 0) {
            setErrors(fieldErrs);
          } else {
            toast.error(apiError.message);
          }
        },
      });
    }
  }

  function confirmDelete() {
    if (!pendingDelete) return;
    deleteItem.mutate(String(pendingDelete[idKey]), {
      onSuccess: () => {
        toast.success(`${capitalise(noun)} deleted`);
        setPendingDelete(null);
      },
      onError: (err) =>
        toast.error(getApiError(err, `Could not delete the ${noun}`).message),
    });
  }

  function clearFilters() {
    setSearch("");
    setFilterValues(Object.fromEntries(filters.map((f) => [f.key, "all"])));
    setPage(1);
  }

  const searching = !!debounced;
  const filtering = Object.values(filterValues).some((v) => v !== "all");
  const filtersActive = searching || filtering;

  const tableColumns: DataTableColumn<ResourceRow>[] = columns.map((column) => ({
    key: column.key,
    header: column.header,
    className: column.className,
    cell: (row) =>
      column.render
        ? column.render(row)
        : formatCell(row[column.key], labelFor(column.key, row[column.key])),
  }));

  const hasActions = canEdit || canDelete || Boolean(rowActions);

  const tableRowActions = hasActions
    ? (row: ResourceRow) => (
        <>
          {rowActions?.(row)}
          {canEdit && (
            <Button
              variant="ghost"
              size="icon"
              className="size-9"
              onClick={() => openEdit(row)}
              aria-label={`Edit ${noun}`}
            >
              <Pencil />
            </Button>
          )}
          {canDelete && (
            <Button
              variant="ghost"
              size="icon"
              className="size-9 text-destructive hover:text-destructive"
              onClick={() => setPendingDelete(row)}
              aria-label={`Delete ${noun}`}
            >
              <Trash2 />
            </Button>
          )}
        </>
      )
    : undefined;

  const emptyConfig = {
    title: searching
      ? `No ${plural} match "${debounced}"`
      : filtering
        ? `No ${plural} match those filters`
        : `No ${plural} yet`,
    description: filtersActive
      ? "Try a different search term or clear the filters."
      : `Create your first ${noun} to get started.`,
    action: filtersActive
      ? { label: searching ? "Clear search" : "Clear filters", onClick: clearFilters }
      : canCreate
        ? { label: `New ${noun}`, onClick: openCreate }
        : undefined,
  };

  return (
    <PageLayout
      scrollable={false}
      className="flex min-h-0 flex-1 flex-col"
      header={title}
      description={description}
      actions={
        <div className="flex items-center gap-2">
          {extraActions}
          {canCreate && (
            <Button size="sm" className="h-9 gap-1.5" onClick={openCreate}>
              <Plus className="size-3.5" />
              New {noun}
            </Button>
          )}
        </div>
      }
      pagination={
        pagination ? (
          <PaginationBar
            currentPage={pagination.page}
            totalPages={pagination.totalPages}
            totalItems={pagination.total}
            itemLabel={pagination.total === 1 ? noun : plural}
            onPageChange={setPage}
          />
        ) : undefined
      }
      filters={
        <PageFilters
          search={search}
          onSearchChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
          searchPlaceholder={searchPlaceholder}
          primaryCount={2}
          activeFlags={filters.map((filter) => {
            const value = filterValues[filter.key];
            return value !== undefined && value !== "all";
          })}
        >
          {filters.map((filter) => (
            <Select
              key={filter.key}
              value={filterValues[filter.key] ?? "all"}
              onValueChange={(value) => {
                setFilterValues((prev) => ({ ...prev, [filter.key]: value }));
                setPage(1);
              }}
            >
              <SelectTrigger className="w-full shrink-0 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All {filter.label.toLowerCase()}</SelectItem>
                {filter.options.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ))}
        </PageFilters>
      }
    >
      {isError ? (
        <EmptyState
          title={`We could not load ${plural}`}
          description={getApiError(error, "Please try again.").message}
          action={{ label: "Try again", onClick: () => void refetch() }}
        />
      ) : (
        <DataTable
          data={rows}
          columns={tableColumns}
          rowKey={(row) => String(row[idKey])}
          isLoading={isLoading}
          empty={emptyConfig}
          rowActions={tableRowActions}
          fillHeight
        />
      )}

      <FormSheet
        open={formOpen}
        onOpenChange={setFormOpen}
        title={editing ? `Edit ${noun}` : `New ${noun}`}
        description={
          editing
            ? `Update this ${noun} and save your changes.`
            : `Add a new ${noun}.`
        }
        onSubmit={submit}
        submitLabel={editing ? "Save changes" : `Create ${noun}`}
        submitting={saving}
      >
        <div className="space-y-4">
          {formFields.map((field) => (
            <ResourceField
              key={field.key}
              field={field}
              value={values[field.key]}
              error={errors[field.key]}
              onChange={(value) =>
                setValues((prev) => ({ ...prev, [field.key]: value }))
              }
              uploadRef={
                field.type === "image"
                  ? (el) => {
                      imageRefs.current[field.key] = el;
                    }
                  : undefined
              }
            />
          ))}
        </div>
      </FormSheet>

      <ConfirmDialog
        open={!!pendingDelete}
        onOpenChange={(open) => !open && setPendingDelete(null)}
        title={`Delete this ${noun}?`}
        description={`"${labelOf(pendingDelete, columns)}" will be removed. This cannot be undone.`}
        confirmText="Delete"
        variant="destructive"
        onConfirm={confirmDelete}
      />
    </PageLayout>
  );
}

function capitalise(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function labelOf(row: ResourceRow | null, columns: ColumnSpec[]): string {
  if (!row) return "";
  const first = columns[0];
  return first ? String(row[first.key] ?? "") : "";
}

function formatCell(value: unknown, label?: string): React.ReactNode {
  if (value === null || value === undefined || value === "") return "—";
  if (label) return label;
  if (typeof value === "boolean") {
    return (
      <span
        className={
          value
            ? "inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-medium bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200"
            : "inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-medium bg-muted text-muted-foreground"
        }
      >
        {value ? "Yes" : "No"}
      </span>
    );
  }
  if (Array.isArray(value)) return value.length === 0 ? "—" : value.join(", ");
  if (typeof value === "object") return "—";
  return String(value);
}
