"use client";
import { useState } from "react";
import { ChevronDown, FolderOpen, Loader2, Plus, Trash2, UserPlus } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { getApiError } from "@/lib/api/errors";
import {
  useSubGroups,
  useSubGroupMembers,
  useCreateSubGroup,
  useDeleteSubGroup,
  useRemoveSubGroupMember,
  type RosterEntry,
  type SubGroup,
  type SubGroupMember,
  type MyContract,
} from "../hooks/use-corporate";
import { AddToGroupDialog } from "./add-to-group-dialog";

interface SubGroupsTabProps {
  contract: MyContract;
  roster: RosterEntry[];
}

function CreateGroupForm({ contractId }: { contractId: string }) {
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const create = useCreateSubGroup();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Group name is required");
      return;
    }
    if (trimmed.length > 200) {
      setError("Group name must be 200 characters or fewer");
      return;
    }
    setError(null);
    create.mutate(
      { contractId, name: trimmed },
      {
        onSuccess: () => {
          toast.success(`Group "${trimmed}" created`);
          setName("");
        },
        onError: (err) => {
          const { message } = getApiError(err, "Could not create group");
          setError(message);
        },
      },
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex items-start gap-2">
      <div className="flex-1 space-y-1">
        <Input
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setError(null);
          }}
          placeholder="Group name (e.g. Frontend team)"
          maxLength={200}
          disabled={create.isPending}
        />
        {error && <p className="text-xs text-destructive">{error}</p>}
      </div>
      <Button type="submit" disabled={create.isPending} size="sm" className="shrink-0">
        {create.isPending ? (
          <Loader2 className="mr-1.5 size-3.5 animate-spin" />
        ) : (
          <Plus className="mr-1.5 size-3.5" />
        )}
        Create
      </Button>
    </form>
  );
}

function MemberRow({
  member,
  contractId,
  subGroupId,
}: {
  member: SubGroupMember;
  contractId: string;
  subGroupId: string;
}) {
  const removeMember = useRemoveSubGroupMember();
  const displayName =
    [member.firstName, member.lastName].filter(Boolean).join(" ") || null;

  function handleRemove() {
    const label = displayName ?? member.email;
    if (!confirm(`Remove ${label} from this group?`)) return;
    removeMember.mutate(
      { contractId, subGroupId, userId: member.userId },
      {
        onError: (err) => {
          const { message } = getApiError(err, "Could not remove member");
          toast.error(message);
        },
      },
    );
  }

  return (
    <li className="flex items-center justify-between gap-3 px-3 py-2">
      <div className="min-w-0">
        {displayName && (
          <p className="truncate text-sm font-medium">{displayName}</p>
        )}
        <p className="truncate text-xs text-muted-foreground">{member.email}</p>
      </div>
      <Button
        size="sm"
        variant="ghost"
        className="shrink-0 text-muted-foreground hover:text-destructive"
        disabled={removeMember.isPending}
        onClick={handleRemove}
        title={`Remove ${displayName ?? member.email} from this group`}
      >
        {removeMember.isPending ? (
          <Loader2 className="size-3.5 animate-spin" />
        ) : (
          <Trash2 className="size-3.5" />
        )}
      </Button>
    </li>
  );
}

function GroupMembersList({
  contractId,
  subGroupId,
}: {
  contractId: string;
  subGroupId: string;
}) {
  const { data: members, isLoading, isError, error, refetch } =
    useSubGroupMembers(contractId, subGroupId);

  if (isLoading) {
    return (
      <div className="space-y-1.5">
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-8 w-full" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex items-center gap-2">
        <p className="text-xs text-destructive">
          {getApiError(error, "Could not load members").message}
        </p>
        <Button
          size="sm"
          variant="ghost"
          className="text-xs"
          onClick={() => void refetch()}
        >
          Retry
        </Button>
      </div>
    );
  }

  if (!members || members.length === 0) {
    return (
      <p className="text-xs text-muted-foreground">No members in this group yet.</p>
    );
  }

  return (
    <ul className="divide-y divide-border rounded-md border border-border">
      {members.map((member) => (
        <MemberRow
          key={member.userId}
          member={member}
          contractId={contractId}
          subGroupId={subGroupId}
        />
      ))}
    </ul>
  );
}

function GroupRow({
  group,
  contractId,
  roster,
}: {
  group: SubGroup;
  contractId: string;
  roster: RosterEntry[];
}) {
  const [addOpen, setAddOpen] = useState(false);
  const [membersOpen, setMembersOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const deleteGroup = useDeleteSubGroup();

  function handleDelete() {
    deleteGroup.mutate(
      { contractId, subGroupId: group.subGroupId },
      {
        onSuccess: () => {
          toast.success(`Group "${group.name}" deleted`);
          setConfirmDelete(false);
        },
        onError: (err) => {
          const { message } = getApiError(err, "Could not delete group");
          toast.error(message);
          setConfirmDelete(false);
        },
      },
    );
  }

  return (
    <>
      <div className="rounded-md border border-border bg-card">
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-foreground">{group.name}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {group.memberCount} {group.memberCount === 1 ? "member" : "members"} · Created{" "}
              {new Date(group.createdAt).toLocaleDateString()}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {confirmDelete ? (
              <div className="flex items-center gap-2">
                <p className="text-xs text-muted-foreground">
                  Members stay on the roster — only removed from this group.{" "}
                  <strong>Delete?</strong>
                </p>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={handleDelete}
                  disabled={deleteGroup.isPending}
                >
                  {deleteGroup.isPending ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    "Delete"
                  )}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setConfirmDelete(false)}
                  disabled={deleteGroup.isPending}
                >
                  Cancel
                </Button>
              </div>
            ) : (
              <>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setMembersOpen((v) => !v)}
                  className="text-muted-foreground"
                  title={membersOpen ? "Hide members" : "Show members"}
                >
                  <ChevronDown
                    className={`size-3.5 transition-transform duration-150 ${membersOpen ? "rotate-180" : ""}`}
                  />
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setAddOpen(true)}
                >
                  <UserPlus className="mr-1.5 size-3.5" />
                  Add member
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setConfirmDelete(true)}
                  className="text-muted-foreground hover:text-destructive"
                  title={`Delete group "${group.name}"`}
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </>
            )}
          </div>
        </div>

        {membersOpen && (
          <div className="border-t border-border px-4 pb-3 pt-2">
            <GroupMembersList contractId={contractId} subGroupId={group.subGroupId} />
          </div>
        )}
      </div>

      <AddToGroupDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        contractId={contractId}
        group={group}
        roster={roster}
      />
    </>
  );
}

export function SubGroupsTab({ contract, roster }: SubGroupsTabProps) {
  const { data: groups, isLoading, isError, error, refetch } = useSubGroups(
    contract.contractId,
  );

  return (
    <div className="space-y-4 py-2">
      <CreateGroupForm contractId={contract.contractId} />

      {isLoading ? (
        <div className="space-y-2">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      ) : isError ? (
        <div className="rounded-md border border-destructive/30 bg-destructive/5 px-4 py-3">
          <p className="text-sm text-destructive">
            {getApiError(error, "Could not load groups").message}
          </p>
          <Button
            size="sm"
            variant="ghost"
            className="mt-2 text-xs"
            onClick={() => void refetch()}
          >
            Try again
          </Button>
        </div>
      ) : !groups || groups.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-md border border-dashed border-border py-12 text-center">
          <FolderOpen className="mx-auto size-10 text-muted-foreground/40" />
          <p className="mt-4 text-sm font-medium text-foreground">No groups yet</p>
          <p className="mt-1 max-w-xs text-xs text-muted-foreground">
            Create a group above to organise your roster members into teams or cohorts.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {groups.map((group) => (
            <GroupRow
              key={group.subGroupId}
              group={group}
              contractId={contract.contractId}
              roster={roster}
            />
          ))}
        </div>
      )}
    </div>
  );
}
