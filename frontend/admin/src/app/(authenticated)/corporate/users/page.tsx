"use client";
import { useEffect, useState } from "react";
import { AlertCircle, FolderOpen, Users, X } from "lucide-react";
import { UserPlus as UserPlusIcon } from "lucide-react";
import { toast } from "sonner";

import { PageLayout } from "@/components/layout/page-layout";
import { PageFilters } from "@/components/layout/page-filters";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getApiError } from "@/lib/api/errors";
import {
  useMyContracts,
  useContractRoster,
  useRemoveRosterMember,
  type RosterEntry,
  type MyContract,
} from "@/features/corporate/hooks/use-corporate";
import { AddUsersDialog } from "@/features/corporate/components/add-users-dialog";
import { JoinLinkPanel } from "@/features/corporate/components/join-link-panel";
import { SubGroupsTab } from "@/features/corporate/components/sub-groups-tab";

function formatRole(role: string): string {
  if (role === "CORPORATE_ADMIN") return "Corporate admin";
  return role
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function ContractSelector({
  contracts,
  value,
  onChange,
}: {
  contracts: MyContract[];
  value: string;
  onChange: (id: string) => void;
}) {
  if (contracts.length <= 1) return null;
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="flex h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
    >
      {contracts.map((c) => (
        <option key={c.contractId} value={c.contractId}>
          {c.title}
        </option>
      ))}
    </select>
  );
}

function RosterTable({
  entries,
  isLoading,
  search,
  onRemove,
  contract,
}: {
  entries: RosterEntry[];
  isLoading: boolean;
  search: string;
  onRemove: (userId: string, email: string) => void;
  contract: MyContract;
}) {
  const filtered = entries.filter((e) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      e.email.toLowerCase().includes(q) ||
      (e.firstName ?? "").toLowerCase().includes(q) ||
      (e.lastName ?? "").toLowerCase().includes(q)
    );
  });

  const emptyWhenSearching = search.trim() !== "" && filtered.length === 0;
  const emptyFirstRun = search.trim() === "" && entries.length === 0;

  return (
    <DataTable
      data={filtered}
      columns={[
        {
          key: "name",
          header: "Name",
          cell: (e) =>
            e.firstName || e.lastName
              ? `${e.firstName ?? ""} ${e.lastName ?? ""}`.trim()
              : "—",
        },
        {
          key: "email",
          header: "Email",
          className: "truncate max-w-[200px]",
          cell: (e) => e.email,
        },
        {
          key: "role",
          header: "Role",
          hideBelow: "sm",
          cell: () => (
            <span className="rounded bg-muted px-2 py-1 text-xs">
              {formatRole("LEARNER")}
            </span>
          ),
        },
        {
          key: "joined",
          header: "Joined",
          hideBelow: "md",
          cell: (e) => new Date(e.claimedAt).toLocaleDateString(),
        },
      ]}
      rowKey={(e) => e.userId}
      isLoading={isLoading}
      empty={
        emptyWhenSearching
          ? {
              title: `No users match "${search}"`,
              description: "",
              icon: <Users className="h-12 w-12" />,
              action: {
                label: "Clear search",
                onClick: () => {
                  const event = new CustomEvent("corporate-clear-search");
                  document.dispatchEvent(event);
                },
              },
            }
          : emptyFirstRun
          ? {
              title: "No users yet",
              description: `Add learners to claim their seats. ${contract.seatsRemaining} seat${contract.seatsRemaining === 1 ? "" : "s"} remaining.`,
              icon: <Users className="h-12 w-12" />,
            }
          : undefined
      }
      rowActions={(e) => (
        <Button
          variant="outline"
          size="sm"
          className="w-full text-destructive hover:bg-destructive/10 hover:text-destructive sm:w-auto"
          onClick={() => onRemove(e.userId, e.email)}
        >
          Remove
        </Button>
      )}
    />
  );
}

export default function CorporateUserManagementPage() {
  const [search, setSearch] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"members" | "groups">("members");
  const [selectedContractId, setSelectedContractId] = useState<string | null>(null);

  const { data: contracts, isLoading: contractsLoading } = useMyContracts();
  const activeContractId =
    selectedContractId ??
    contracts?.find((c) => c.status === "ACTIVE" || c.status === "EXPIRING")?.contractId ??
    contracts?.[0]?.contractId ??
    null;

  const { data: roster, isLoading: rosterLoading } = useContractRoster(activeContractId);
  const removeMember = useRemoveRosterMember();

  useEffect(() => {
    document.title = "Users · Corporate · grotutor";
  }, []);

  useEffect(() => {
    const handler = () => setSearch("");
    document.addEventListener("corporate-clear-search", handler);
    return () => document.removeEventListener("corporate-clear-search", handler);
  }, []);

  function handleRemove(userId: string, email: string) {
    if (!activeContractId) return;
    if (!confirm(`Remove ${email} from the roster? Their seat will be freed.`)) return;
    removeMember.mutate(
      { contractId: activeContractId, userId },
      {
        onSuccess: () => toast.success(`${email} removed from the roster`),
        onError: (err) => {
          const { message } = getApiError(err, "Could not remove user");
          toast.error(message);
        },
      },
    );
  }

  const activeContract = contracts?.find((c) => c.contractId === activeContractId);

  const membersFilterBar =
    activeTab === "members" ? (
      <PageFilters
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by name or email…"
      />
    ) : null;

  return (
    <>
      <PageLayout
        scrollable={false}
        className="flex min-h-0 flex-1 flex-col"
        header="Users"
        description="Manage your organisation's learners and seat assignments."
        actions={
          <div className="flex items-center gap-2">
            {contracts && contracts.length > 1 && (
              <ContractSelector
                contracts={contracts}
                value={activeContractId ?? ""}
                onChange={setSelectedContractId}
              />
            )}
            {activeTab === "members" && (
              <Button
                onClick={() => setAddOpen(true)}
                disabled={!contracts || contracts.length === 0}
              >
                <UserPlusIcon className="mr-2 h-4 w-4" />
                Add Users
              </Button>
            )}
            {activeTab === "groups" && (
              <Button
                variant="outline"
                size="sm"
                disabled
                className="pointer-events-none opacity-0 select-none"
                aria-hidden
              >
                placeholder
              </Button>
            )}
          </div>
        }
        filters={membersFilterBar}
      >
        {contractsLoading ? (
          <div className="space-y-2 px-3 py-2.5">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : !contracts || contracts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <AlertCircle className="mx-auto size-10 text-muted-foreground/40" />
            <p className="mt-4 text-sm font-medium text-foreground">No active contracts</p>
            <p className="mt-1 max-w-sm text-xs text-muted-foreground">
              Once grotutor sets up a contract for your organisation, you can manage users here.
            </p>
          </div>
        ) : activeContract ? (
          <Tabs
            id="users-tabs"
            value={activeTab}
            onValueChange={(v) => setActiveTab(v as "members" | "groups")}
            className="flex min-h-0 flex-1 flex-col"
          >
            <div className="shrink-0 px-3 pt-2 sm:px-4 md:px-5">
              <TabsList>
                <TabsTrigger value="members">
                  <Users className="mr-1.5 size-3.5" />
                  Members
                </TabsTrigger>
                <TabsTrigger value="groups">
                  <FolderOpen className="mr-1.5 size-3.5" />
                  Groups
                </TabsTrigger>
              </TabsList>
            </div>

            <TabsContent
              value="members"
              className="flex min-h-0 flex-1 flex-col data-[state=inactive]:hidden"
            >
              <div className="px-3 pt-2.5 sm:px-4 md:px-5">
                <JoinLinkPanel contract={activeContract} />
              </div>
              <div className="mb-2 mt-3 flex items-center justify-between px-3 sm:px-4 md:px-5">
                <p className="text-xs text-muted-foreground">
                  {activeContract.seatsClaimed} / {activeContract.seatCount} seats claimed
                  {activeContract.seatsRemaining > 0 && (
                    <span className="text-muted-foreground/60">
                      {" "}· {activeContract.seatsRemaining} remaining
                    </span>
                  )}
                </p>
                {search && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 gap-1 text-xs"
                    onClick={() => setSearch("")}
                  >
                    <X className="size-3" />
                    Clear
                  </Button>
                )}
              </div>
              <RosterTable
                entries={roster ?? []}
                isLoading={rosterLoading}
                search={search}
                onRemove={handleRemove}
                contract={activeContract}
              />
            </TabsContent>

            <TabsContent
              value="groups"
              className="min-h-0 flex-1 overflow-y-auto px-3 sm:px-4 md:px-5 data-[state=inactive]:hidden"
            >
              <SubGroupsTab
                contract={activeContract}
                roster={roster ?? []}
              />
            </TabsContent>
          </Tabs>
        ) : null}
      </PageLayout>

      {contracts && contracts.length > 0 && (
        <AddUsersDialog
          open={addOpen}
          onOpenChange={setAddOpen}
          contracts={contracts}
          defaultContractId={activeContractId ?? undefined}
        />
      )}
    </>
  );
}
