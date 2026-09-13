"use client";
import { PageLayout } from "@/components/layout/page-layout";
import { Button } from "@/components/ui/button";
import { PageFilters } from "@/components/layout/page-filters";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger, } from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, } from "@/components/ui/select";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { PaginationBar } from "@/components/ui/pagination";
import { useDebounce } from "@/hooks/use-debounce";
import { Plus, MoreHorizontal, Pencil, Trash2, Power, PowerOff, Layers } from "lucide-react";
import { useState, useCallback } from "react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useAdminCategories, useDeleteCategory, useToggleCategoryStatus } from "@/features/categories/admin/hooks";
import type { AdminCategory } from "@/features/categories/admin/types";
import { CategoryFormDialog } from "@/features/categories/admin/category-form-dialog";
import { SecureImage } from "@/components/ui/secure-image";

export default function AdminCategoriesPage() {
    const [search, setSearch] = useState("");
    const debouncedSearch = useDebounce(search, 400);
    const [statusFilter, setStatusFilter] = useState<string>("all");
    const [parentFilter, setParentFilter] = useState<string>("all");
    const [page, setPage] = useState(1);
    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState<AdminCategory | null>(null);

    const { data: allData } = useAdminCategories({ limit: 200 });
    const allCategories = allData?.data || [];
    const parentNameMap = new Map(
        allCategories.filter((c) => !c.parentCategoryId).map((c) => [c.categoryId, c.name])
    );
    const rootCategories = allCategories.filter((c) => !c.parentCategoryId);

    const { data, isLoading, isFetching } = useAdminCategories({
        search: debouncedSearch || undefined,
        isActive: statusFilter === "all" ? undefined : statusFilter === "active",
        parentCategoryId: parentFilter === "all" ? undefined : parentFilter,
        page,
        limit: 50,
    });
    const toggleStatus = useToggleCategoryStatus();
    const deleteCategory = useDeleteCategory();
    const categories = data?.data || [];
    const pagination = data?.pagination;

    const handleEdit = (c: AdminCategory) => {
        setEditing(c);
        setFormOpen(true);
    };
    const handleCreate = () => {
        setEditing(null);
        setFormOpen(true);
    };
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [deletingItem, setDeletingItem] = useState<AdminCategory | null>(null);
    const handleDelete = useCallback((c: AdminCategory) => {
        setDeletingItem(c);
        setConfirmOpen(true);
    }, []);
    const onConfirmDelete = useCallback(() => {
        if (deletingItem) deleteCategory.mutate(deletingItem.categoryId);
    }, [deletingItem, deleteCategory]);

    const columns: DataTableColumn<AdminCategory>[] = [
        {
            key: "image",
            header: "Image",
            cell: (c) =>
                c.imageUrl ? (
                    <SecureImage src={c.imageUrl} alt={c.name} className="h-8 w-8 rounded object-cover" />
                ) : (
                    <div className="h-8 w-8 rounded bg-muted flex items-center justify-center text-xs text-muted-foreground">--</div>
                ),
        },
        {
            key: "name",
            header: "Name",
            cell: (c) => (
                <>
                    {c.parentCategoryId && <span className="text-muted-foreground mr-1">&#8627;</span>}
                    {c.name}
                </>
            ),
            className: "font-medium",
        },
        {
            key: "parent",
            header: "Parent",
            hideBelow: "md",
            cell: (c) =>
                c.parentCategoryId ? parentNameMap.get(c.parentCategoryId) || "—" : "—",
            className: "text-sm text-muted-foreground",
        },
        {
            key: "slug",
            header: "Slug",
            hideBelow: "lg",
            cell: (c) => c.slug,
            className: "font-mono text-xs text-muted-foreground",
        },
        {
            key: "courses",
            header: "Courses",
            hideBelow: "sm",
            cell: (c) => c.coursesCount ?? 0,
            className: "text-sm text-muted-foreground",
        },
        {
            key: "order",
            header: "Order",
            hideBelow: "lg",
            cell: (c) => c.displayOrder ?? 0,
            className: "text-sm text-muted-foreground",
        },
        {
            key: "status",
            header: "Status",
            cell: (c) =>
                c.isActive ? (
                    <Badge className="text-[10px] uppercase tracking-widest">Active</Badge>
                ) : (
                    <Badge variant="secondary" className="rounded-full text-[10px] uppercase tracking-widest">Inactive</Badge>
                ),
        },
    ];

    return (
        <PageLayout
            scrollable={false}
            className="flex min-h-0 flex-1 flex-col"
            header="Categories"
            description="Categories that organise courses and coupon scopes."
            actions={
                <Button size="sm" onClick={handleCreate} className="gap-1.5">
                    <Plus className="size-3.5" />
                    Add category
                </Button>
            }
            filters={
                <PageFilters search={search} onSearchChange={setSearch} searchPlaceholder="Search categories…">
                    <Select value={statusFilter} onValueChange={setStatusFilter}>
                        <SelectTrigger className="h-8 w-full text-xs sm:w-[160px]">
                            <SelectValue placeholder="Status" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All status</SelectItem>
                            <SelectItem value="active">Active</SelectItem>
                            <SelectItem value="inactive">Inactive</SelectItem>
                        </SelectContent>
                    </Select>
                    <Select value={parentFilter} onValueChange={setParentFilter}>
                        <SelectTrigger className="h-8 w-full text-xs sm:w-[180px]">
                            <SelectValue placeholder="Parent" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All categories</SelectItem>
                            <SelectItem value="root">Root only</SelectItem>
                            {rootCategories.map((c) => (
                                <SelectItem key={c.categoryId} value={c.categoryId}>
                                    {c.name} (subs)
                                </SelectItem>
                            ))}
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
                        itemLabel="categories"
                        onPageChange={setPage}
                        disabled={isFetching}
                    />
                ) : undefined
            }
        >
            <DataTable
                data={categories}
                columns={columns}
                rowKey={(c) => c.categoryId}
                isLoading={isLoading}
                empty={{
                    title: "No categories yet",
                    description: "Create your first category to organise courses.",
                    icon: <Layers className="h-12 w-12" />,
                }}
                rowActions={(c) => (
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm">
                                <MoreHorizontal className="h-4 w-4" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => handleEdit(c)}>
                                <Pencil className="h-4 w-4 mr-2" />
                                Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem
                                onClick={() =>
                                    toggleStatus.mutate({
                                        categoryId: c.categoryId,
                                        activate: !c.isActive,
                                    })
                                }
                            >
                                {c.isActive ? (
                                    <>
                                        <PowerOff className="h-4 w-4 mr-2" />
                                        Deactivate
                                    </>
                                ) : (
                                    <>
                                        <Power className="h-4 w-4 mr-2" />
                                        Activate
                                    </>
                                )}
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem className="text-destructive" onClick={() => handleDelete(c)}>
                                <Trash2 className="h-4 w-4 mr-2" />
                                Delete
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                )}
                className={isFetching ? "pointer-events-none opacity-50" : undefined}
            />

            <CategoryFormDialog open={formOpen} onOpenChange={setFormOpen} category={editing} />
            <ConfirmDialog
                open={confirmOpen}
                onOpenChange={setConfirmOpen}
                title="Delete Category"
                description={`Delete category "${deletingItem?.name}"? This is a soft delete.`}
                onConfirm={onConfirmDelete}
                confirmText="Delete"
                variant="destructive"
            />
        </PageLayout>
    );
}
