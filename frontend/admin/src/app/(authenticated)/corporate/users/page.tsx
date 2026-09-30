"use client";
import { useState } from "react";
import { Building2, FolderOpen, Users, X } from "lucide-react";
import { UserPlus as UserPlusIcon } from "lucide-react";
import { toast } from "sonner";

import { PageLayout } from "@/components/layout/page-layout";
import { PageFilters } from "@/components/layout/page-filters";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useDebounce } from "@/hooks/use-debounce";
import { getApiError } from "@/lib/api/errors";
import { siteConfig } from "@/lib/site-config";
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

const CONTRACT_REQUEST_HREF = `mailto:${siteConfig.supportEmail}?subject=${encodeURIComponent(
  "Corporate contract request",
)}&body=${encodeURIComponent(
  "Hello grotutor team,\n\nWe would like to set up a corporate contract so we can add learners and assign seats.\n\nOrganisation:\nSeats needed:\nBatches of interest:\n",
)}`;

function formatRole(role: string): string {
  if (role === "CORPORATE_ADMIN") return "Corporate admin";
  return role
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatStatus(status: MyContract["status"]): string {
  return status.toLowerCase().replace(/_/g, " ");
}

function seatBlockReason(
  contracts: MyContract[] | undefined,
  contract: MyContract | undefined,
): string | null {
  if (!contracts || contracts.length === 0) {
    return "No active contract — seats come from a contract. Ask grotutor to set one up before adding learners.";
  }
  if (!contract) {
    return "Pick a contract first — seats are assigned against a single contract.";
  }
  if (contract.status !== "ACTIVE" && contract.status !== "EXPIRING") {
    return `This contract is ${formatStatus(contract.status)}, so its seats cannot be assigned. Contact grotutor to activate it.`;
  }
  if (contract.seatsRemaining <= 0) {
    return `All ${contract.seatCount} seat${contract.seatCount === 1 ? "" : "s"} on this contract are claimed. Remove a member to free a seat, or ask grotutor for more.`;
  }
  return null;
}

function RequestContractButton({ label }: { label: string }) {
  return (
    <Button asChild size="sm">
      <a href={CONTRACT_REQUEST_HREF}>{label}</a>
    </Button>
  );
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
      aria-label="Contract"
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

function AddUsersAction({
  blockedReason,
  onOpen,
}: {
  blockedReason: string | null;
  onOpen: () => void;
}) {
  if (!blockedReason) {
    return (
      <Button onClick={onOpen}>
        <UserPlusIcon className="mr-2 h-4 w-4" />
        Add Users
      </Button>
    );
  }

  return (
    <span
      tabIndex={0}
      role="note"
      title={blockedReason}
      aria-label={`Add Users is unavailable. ${blockedReason}`}
      className="inline-flex rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      <Button disabled className="pointer-events-none">
        <UserPlusIcon className="mr-2 h-4 w-4" />
        Add Users
      </Button>
    </span>
  );
}

function RosterTable({
  entries,
  isLoading,
  search,
  onClearSearch,
  onRemove,
  contract,
}: {
  entries: RosterEntry[];
  isLoading: boolean;
  search: string;
  onClearSearch: () => void;
  onRemove: (userId: string, email: string) => void;
  contract: MyContract;
}) {
  const searching = search.trim() !== "";

  return (
    <DataTable
      data={entries}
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
        searching
          ? {
              title: `No users match "${search.trim()}"`,
              description:
                "Wildcards such as % and _ are matched literally, so search for the text you expect to see.",
              icon: <Users className="h-12 w-12" />,
              action: {
                label: "Clear search",
                onClick: onClearSearch,
              },
            }
          : {
              title: "No users yet",
              description: `Add learners to claim their seats. ${contract.seatsRemaining} seat${contract.seatsRemaining === 1 ? "" : "s"} remaining.`,
              icon: <Users className="h-12 w-12" />,
            }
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
  const debouncedSearch = useDebounce(search.trim(), 400);
  const [addOpen, setAddOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"members" | "groups">("members");
  const [selectedContractId, setSelectedContractId] = useState<string | null>(null);

  const { data: contracts, isLoading: contractsLoading } = useMyContracts();
  const activeContractId =
    selectedContractId ??
    contracts?.find((c) => c.status === "ACTIVE" || c.status === "EXPIRING")?.contractId ??
    contracts?.[0]?.contractId ??
    null;

  const rosterSearch = activeTab === "members" ? debouncedSearch : "";
  const { data: roster, isLoading: rosterLoading } = useContractRoster(
    activeContractId,
    rosterSearch,
  );
  const removeMember = useRemoveRosterMember();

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
  const addBlockedReason = seatBlockReason(contracts, activeContract);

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
              <AddUsersAction
                blockedReason={addBlockedReason}
                onOpen={() => setAddOpen(true)}
              />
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
          <div className="px-3 py-6 sm:px-4 md:px-5">
            <EmptyState
              icon={<Building2 />}
              title="No active contract"
              description="Seats come from a contract. Once grotutor records one for your organisation, you can invite learners, assign seats and build groups here."
              action={<RequestContractButton label="Request a contract" />}
            />
            <p className="mt-3 text-center text-xs text-muted-foreground">
              Already spoken to us? Reload this page once your contract is
              recorded, or email{" "}
              <a
                className="text-primary underline-offset-4 hover:underline"
                href={`mailto:${siteConfig.supportEmail}`}
              >
                {siteConfig.supportEmail}
              </a>
              .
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
              {addBlockedReason && (
                <p className="mb-2 px-3 text-xs text-muted-foreground sm:px-4 md:px-5">
                  Add Users is unavailable: {addBlockedReason}
                </p>
              )}
              <RosterTable
                entries={roster ?? []}
                isLoading={rosterLoading}
                search={rosterSearch}
                onClearSearch={() => setSearch("")}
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
