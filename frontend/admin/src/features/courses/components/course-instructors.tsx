"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Trash2, UserPlus } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { UserPicker, type PickableUser } from "@/components/ui/user-picker";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { apiClient } from "@/lib/api/client";
import { getApiError } from "@/lib/api/errors";
import type { BatchInstructorRole, BatchTeacher } from "@/features/batches/types";
import { readinessKeys } from "../hooks/use-course-readiness";

interface CourseInstructorsProps {
  batchId: string;
  canAssign: boolean;
}

const ROLES: BatchInstructorRole[] = ["LEAD", "SUBJECT", "ASSISTANT"];

export function CourseInstructors({
  batchId,
  canAssign,
}: CourseInstructorsProps) {
  const queryClient = useQueryClient();
  const [teachers, setTeachers] = useState<BatchTeacher[]>([]);
  const [chosen, setChosen] = useState<PickableUser | null>(null);
  const [role, setRole] = useState<BatchInstructorRole>("SUBJECT");
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const { data } = await apiClient.get<BatchTeacher[]>(
        `/batches/${batchId}/instructors`,
      );
      setTeachers(data);
    } catch {
      setTeachers([]);
    }
  }, [batchId]);

  const refreshReadiness = useCallback(() => {
    void queryClient.invalidateQueries({
      queryKey: readinessKeys.detail(batchId),
    });
  }, [batchId, queryClient]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function assign() {
    if (!chosen) return;
    setBusy(true);
    try {
      await apiClient.post(`/batches/${batchId}/instructors`, {
        instructorId: chosen.userId,
        role,
      });
      setChosen(null);
      await refresh();
      refreshReadiness();
      toast.success("Instructor assigned");
    } catch (error) {
      toast.error(
        getApiError(error, "Could not assign that instructor").message,
      );
    } finally {
      setBusy(false);
    }
  }

  async function remove(userId: string) {
    try {
      await apiClient.delete(`/batches/${batchId}/instructors/${userId}`);
      await refresh();
      refreshReadiness();
      toast.success("Instructor removed — they lose access to this course");
    } catch (error) {
      toast.error(getApiError(error, "Could not remove them").message);
    }
  }

  return (
    <section className="space-y-3">
      <header className="space-y-0.5">
        <h2 className="text-sm font-medium tracking-tight text-foreground">
          Instructors
        </h2>
        <p className="text-xs text-muted-foreground">
          {canAssign
            ? "Assigned people can author this course."
            : "Assigned by an administrator."}
        </p>
      </header>

      {teachers.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          Nobody assigned yet. At least one instructor is required for review.
        </p>
      ) : (
        <ul className="space-y-1">
          {teachers.map((teacher) => (
            <li
              key={teacher.userId}
              className="flex items-center gap-2 rounded-md border border-border px-2.5 py-1.5"
            >
              <span className="min-w-0 flex-1 truncate text-xs">
                {[teacher.firstName, teacher.lastName]
                  .filter(Boolean)
                  .join(" ") || teacher.email}
              </span>
              <Badge variant="outline" className="text-[10px]">
                {teacher.role}
              </Badge>
              {canAssign && (
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-9 shrink-0"
                  aria-label={`Remove ${teacher.email}`}
                  onClick={() => void remove(teacher.userId)}
                >
                  <Trash2 className="text-destructive" />
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}

      {canAssign && (
        <div className="flex flex-wrap items-end gap-2">
          <div className="min-w-0 flex-1 space-y-1.5">
            <label className="text-xs font-medium">Instructor</label>
            <UserPicker
              role="INSTRUCTOR"
              value={chosen}
              placeholder="Search by name or email…"
              emptyMessage="No instructor matches that."
              excludeIds={teachers.map((teacher) => teacher.userId)}
              onSelect={setChosen}
              className="h-9"
            />
          </div>
          <Select
            value={role}
            onValueChange={(value) => setRole(value as BatchInstructorRole)}
          >
            <SelectTrigger className="h-9 w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ROLES.map((option) => (
                <SelectItem key={option} value={option}>
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            variant="outline"
            className="h-9"
            disabled={busy || !chosen}
            onClick={assign}
          >
            {busy ? (
              <Loader2 className="animate-spin" />
            ) : (
              <UserPlus />
            )}
            Assign
          </Button>
        </div>
      )}
    </section>
  );
}
