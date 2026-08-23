"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Trash2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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

interface CourseInstructorsProps {
  batchId: string;
  canAssign: boolean;
}

const ROLES: BatchInstructorRole[] = ["LEAD", "SUBJECT", "ASSISTANT"];

export function CourseInstructors({
  batchId,
  canAssign,
}: CourseInstructorsProps) {
  const [teachers, setTeachers] = useState<BatchTeacher[]>([]);
  const [instructorId, setInstructorId] = useState("");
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

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function assign() {
    const id = instructorId.trim();
    if (id.length === 0) return;
    setBusy(true);
    try {
      await apiClient.post(`/batches/${batchId}/instructors`, {
        instructorId: id,
        role,
      });
      setInstructorId("");
      await refresh();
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
      toast.success("Instructor removed — they lose access to this course");
    } catch (error) {
      toast.error(getApiError(error, "Could not remove them").message);
    }
  }

  return (
    <section className="space-y-3">
      <header>
        <h2 className="text-sm font-semibold">Who teaches it</h2>
        <p className="text-xs text-muted-foreground">
          {canAssign
            ? "Assigned instructors can author this course. Removing someone revokes their access."
            : "Assigned by an administrator."}
        </p>
      </header>

      {teachers.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          Nobody is assigned yet. A course needs at least one instructor before
          it can go for review.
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
                  aria-label={`Remove ${teacher.email}`}
                  onClick={() => void remove(teacher.userId)}
                >
                  <Trash2 className="size-3.5 text-destructive" />
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}

      {canAssign && (
        <div className="flex flex-wrap items-end gap-2">
          <div className="min-w-0 flex-1 space-y-1.5">
            <label htmlFor="instructor-id" className="text-xs font-medium">
              Instructor user id
            </label>
            <Input
              id="instructor-id"
              value={instructorId}
              placeholder="Paste the instructor's user id"
              onChange={(e) => setInstructorId(e.target.value)}
            />
          </div>
          <Select
            value={role}
            onValueChange={(value) => setRole(value as BatchInstructorRole)}
          >
            <SelectTrigger className="w-36">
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
          <Button size="sm" variant="outline" disabled={busy} onClick={assign}>
            {busy ? (
              <Loader2 className="mr-1.5 size-3.5 animate-spin" />
            ) : (
              <UserPlus className="mr-1.5 size-3.5" />
            )}
            Assign
          </Button>
        </div>
      )}
    </section>
  );
}
