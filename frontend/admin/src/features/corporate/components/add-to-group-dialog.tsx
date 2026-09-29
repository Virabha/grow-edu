"use client";
import { useState } from "react";
import { Loader2, Search, UserPlus } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { getApiError } from "@/lib/api/errors";
import {
  useAddSubGroupMember,
  useSubGroupMembers,
  type RosterEntry,
  type SubGroup,
} from "../hooks/use-corporate";

interface AddToGroupDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  contractId: string;
  group: SubGroup;
  roster: RosterEntry[];
}

export function AddToGroupDialog({
  open,
  onOpenChange,
  contractId,
  group,
  roster,
}: AddToGroupDialogProps) {
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);
  const addMember = useAddSubGroupMember();

  const { data: currentMembers } = useSubGroupMembers(
    contractId,
    group.subGroupId,
    open,
  );

  const currentMemberIds = new Set((currentMembers ?? []).map((m) => m.userId));

  const filtered = roster
    .filter((e) => !currentMemberIds.has(e.userId))
    .filter((e) => {
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        e.email.toLowerCase().includes(q) ||
        (e.firstName ?? "").toLowerCase().includes(q) ||
        (e.lastName ?? "").toLowerCase().includes(q)
      );
    });

  function handleClose() {
    setSearch("");
    setError(null);
    onOpenChange(false);
  }

  function handleAdd(entry: RosterEntry) {
    setError(null);
    addMember.mutate(
      { contractId, subGroupId: group.subGroupId, userId: entry.userId },
      {
        onSuccess: () => {
          const name = entry.firstName
            ? `${entry.firstName} ${entry.lastName ?? ""}`.trim()
            : entry.email;
          toast.success(`${name} added to ${group.name}`);
          handleClose();
        },
        onError: (err) => {
          const { message } = getApiError(err, "Could not add member");
          setError(message);
        },
      },
    );
  }

  const allAlreadyMembers = roster.length > 0 && roster.every((e) => currentMemberIds.has(e.userId));

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Add member to {group.name}</DialogTitle>
          <DialogDescription>
            Pick a roster member to add to this group.
          </DialogDescription>
        </DialogHeader>

        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 size-3.5 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or email…"
            className="pl-8"
            autoComplete="off"
          />
        </div>

        {error && (
          <p className="text-xs text-destructive">{error}</p>
        )}

        {roster.length === 0 ? (
          <div className="py-8 text-center">
            <UserPlus className="mx-auto size-8 text-muted-foreground/40" />
            <p className="mt-3 text-sm text-muted-foreground">
              No roster members yet. Add users to the roster first.
            </p>
          </div>
        ) : allAlreadyMembers ? (
          <div className="py-8 text-center">
            <UserPlus className="mx-auto size-8 text-muted-foreground/40" />
            <p className="mt-3 text-sm text-muted-foreground">
              All roster members are already in this group.
            </p>
          </div>
        ) : filtered.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            No members match &quot;{search}&quot;
          </p>
        ) : (
          <ul className="max-h-64 divide-y divide-border overflow-y-auto rounded-md border border-border">
            {filtered.map((entry) => {
              const displayName =
                entry.firstName || entry.lastName
                  ? `${entry.firstName ?? ""} ${entry.lastName ?? ""}`.trim()
                  : null;
              return (
                <li
                  key={entry.userId}
                  className="flex items-center justify-between gap-3 px-3 py-2"
                >
                  <div className="min-w-0">
                    {displayName && (
                      <p className="truncate text-sm font-medium">{displayName}</p>
                    )}
                    <p className="truncate text-xs text-muted-foreground">
                      {entry.email}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    className="shrink-0"
                    disabled={addMember.isPending}
                    onClick={() => handleAdd(entry)}
                  >
                    {addMember.isPending ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      "Add"
                    )}
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
}
