"use client";
import { useState } from "react";
import { GraduationCap } from "lucide-react";
import Link from "next/link";

import { PageLayout } from "@/components/layout/page-layout";
import { PageFilters } from "@/components/layout/page-filters";
import { Button } from "@/components/ui/button";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { useBatches, useUpdateBatch } from "@/features/batches/hooks/use-batches";
import type { Batch } from "@/features/batches/types";
import { getApiError } from "@/lib/api/errors";
import { formatSchedule } from "@/lib/format";
import { toast } from "@/lib/toast";

const MODERATION_COLUMNS: DataTableColumn<Batch>[] = [
    {
        key: "batch",
        header: "Batch",
        cell: (batch) => (
            <div className="flex flex-col">
                <span className="line-clamp-1">{batch.title}</span>
                <span className="text-xs text-muted-foreground">
                    {batch.targetExam ?? ""}
                </span>
            </div>
        ),
        className: "font-medium",
    },
    {
        key: "delivery",
        header: "Delivery",
        hideBelow: "md",
        cell: (batch) => batch.deliveryMode,
        className: "text-sm text-muted-foreground",
    },
    {
        key: "startDate",
        header: "Start date",
        hideBelow: "sm",
        cell: (batch) => formatSchedule(batch.startDate, batch.endDate),
        className: "text-xs text-muted-foreground",
    },
];

export default function ContentModerationPage() {
    const [search, setSearch] = useState("");
    const { data: batchesData, isLoading } = useBatches(
        { status: "DRAFT", limit: 100 },
        true,
    );
    const updateBatch = useUpdateBatch();

    const handlePublish = async (batchId: string) => {
        try {
            await updateBatch.mutateAsync({ batchId, dto: { status: "UPCOMING" } });
            toast.success("Batch published.");
        } catch (error: unknown) {
            toast.error(getApiError(error, "Failed to publish batch").message);
        }
    };

    const batchesArray = batchesData?.data ?? [];
    const filteredBatches = batchesArray.filter((batch: Batch) => {
        if (search) {
            return batch.title.toLowerCase().includes(search.toLowerCase());
        }
        return true;
    });

    return (
        <PageLayout
            scrollable={false}
            className="flex min-h-0 flex-1 flex-col"
            header="Moderation"
            description="Review draft batches and publish when ready."
            filters={
                <PageFilters
                    search={search}
                    onSearchChange={setSearch}
                    searchPlaceholder="Search draft batches…"
                />
            }
        >
            <DataTable
                data={filteredBatches}
                columns={MODERATION_COLUMNS}
                rowKey={(batch) => batch.batchId}
                isLoading={isLoading}
                empty={{
                    title: "No draft batches",
                    description: "There are no batches currently in draft status.",
                    icon: <GraduationCap className="h-12 w-12" />,
                }}
                rowActions={(batch) => (
                    <>
                        <Link href={`/admin/batches/${batch.batchId}`}>
                            <Button variant="outline" size="sm">
                                Review
                            </Button>
                        </Link>
                        <Button
                            variant="outline"
                            size="sm"
                            className="text-green-600 hover:text-green-700 hover:bg-green-50"
                            onClick={() => handlePublish(batch.batchId)}
                            disabled={updateBatch.isLoading}
                        >
                            Publish
                        </Button>
                    </>
                )}
            />
        </PageLayout>
    );
}
