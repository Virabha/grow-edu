"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronsUpDown, Loader2, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { apiClient } from "@/lib/api/client";
import { cn } from "@/lib/utils";

export interface PickableUser {
  userId: string;
  firstName: string | null;
  lastName: string | null;
  email: string;
  profileImage?: string | null;
}

interface RawUser {
  id?: string;
  userId?: string;
  firstName?: string | null;
  lastName?: string | null;
  email?: string;
  profileImage?: string | null;
}

interface UsersResponse {
  data?: RawUser[];
}

function normalise(raw: RawUser): PickableUser | null {
  const userId = raw.userId ?? raw.id;
  if (!userId || !raw.email) return null;
  return {
    userId,
    firstName: raw.firstName ?? null,
    lastName: raw.lastName ?? null,
    email: raw.email,
    profileImage: raw.profileImage ?? null,
  };
}

interface UserPickerProps {
  role?: string;
  value: PickableUser | null;
  placeholder?: string;
  emptyMessage?: string;
  disabled?: boolean;
  excludeIds?: string[];
  onSelect: (user: PickableUser) => void;
  className?: string;
}

export function displayName(user: PickableUser): string {
  const name = [user.firstName, user.lastName].filter(Boolean).join(" ").trim();
  return name.length > 0 ? name : user.email;
}

export function UserPicker({
  role,
  value,
  placeholder = "Search by name or email…",
  emptyMessage = "Nobody matches that.",
  disabled,
  excludeIds = [],
  onSelect,
  className,
}: UserPickerProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [users, setUsers] = useState<PickableUser[]>([]);
  const [loading, setLoading] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!open) return;

    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setLoading(true);
      apiClient
        .get<UsersResponse | RawUser[]>("/users", {
          params: {
            ...(role ? { role } : {}),
            ...(search.trim() ? { search: search.trim() } : {}),
            limit: 20,
          },
        })
        .then((response) => {
          const payload = response.data;
          const raw = Array.isArray(payload) ? payload : (payload.data ?? []);
          setUsers(raw.map(normalise).filter((user): user is PickableUser => user !== null));
        })
        .catch(() => setUsers([]))
        .finally(() => setLoading(false));
    }, 250);

    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [open, search, role]);

  const options = useMemo(
    () => users.filter((user) => !excludeIds.includes(user.userId)),
    [users, excludeIds],
  );

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          disabled={disabled}
          className={cn("w-full justify-between font-normal disabled:opacity-100", className)}
        >
          <span className={cn("truncate", !value && "text-muted-foreground")}>
            {value ? displayName(value) : placeholder}
          </span>
          <ChevronsUpDown className="ml-2 size-3.5 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>

      <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
        <div className="border-b border-border p-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              autoFocus
              value={search}
              placeholder={placeholder}
              className="pl-8"
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="max-h-64 overflow-y-auto p-1">
          {loading ? (
            <p className="flex items-center gap-1.5 px-2 py-3 text-xs text-muted-foreground">
              <Loader2 className="size-3.5 animate-spin" />
              Searching…
            </p>
          ) : options.length === 0 ? (
            <p className="px-2 py-3 text-xs text-muted-foreground">
              {emptyMessage}
            </p>
          ) : (
            options.map((user) => (
              <button
                key={user.userId}
                type="button"
                onClick={() => {
                  onSelect(user);
                  setOpen(false);
                  setSearch("");
                }}
                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left hover:bg-muted"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-medium">
                    {displayName(user)}
                  </span>
                  <span className="block truncate text-[11px] text-muted-foreground">
                    {user.email}
                  </span>
                </span>
                {value?.userId === user.userId && (
                  <Check className="size-3.5 shrink-0 text-emerald-600" />
                )}
              </button>
            ))
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
