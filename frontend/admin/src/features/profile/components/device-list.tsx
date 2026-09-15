"use client";

import * as React from "react";
import { Laptop, Loader2, LogOut, Smartphone, Tablet } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { getApiError } from "@/lib/api/errors";
import { formatRelative } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  type Device,
  useDevices,
  useSignOutDevice,
  useSignOutOtherDevices,
} from "../hooks/use-security";
import { ProfileSheetBlock, StatusChip } from "./profile-sheet";

function deviceTitle(device: Device) {
  const browser =
    device.browser && device.browser !== "Unknown" ? device.browser : null;
  const os = device.os && device.os !== "Unknown" ? device.os : null;
  if (browser && os) return `${browser} on ${os}`;
  if (browser) return browser;
  if (os) return os;
  return device.current ? "This browser" : "Another device";
}

const DEVICE_ICON: Record<string, typeof Laptop> = {
  desktop: Laptop,
  mobile: Smartphone,
  tablet: Tablet,
};

function DeviceRow({
  device,
  signOutDevice,
}: {
  device: Device;
  signOutDevice: ReturnType<typeof useSignOutDevice>;
}) {
  const IconComponent = DEVICE_ICON[device.deviceType] ?? Laptop;
  const signingOut =
    signOutDevice.isLoading && signOutDevice.variables === device.deviceId;

  const subtitle = [
    device.location,
    device.ipAddress,
    device.current
      ? "active now"
      : `last active ${formatRelative(device.lastActiveAt)}`,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <li className="flex items-center gap-2.5 py-2">
      <div
        className={cn(
          "flex size-8 shrink-0 items-center justify-center rounded-md",
          device.current
            ? "bg-primary/10 text-primary"
            : "bg-muted text-muted-foreground",
        )}
      >
        <IconComponent className="size-4" aria-hidden />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <p className="truncate text-sm font-medium text-foreground">
            {deviceTitle(device)}
          </p>
          {device.current && <StatusChip active>This device</StatusChip>}
        </div>
        <p className="truncate text-[11px] text-muted-foreground">{subtitle}</p>
      </div>

      {!device.current && (
        <Button
          variant="ghost"
          size="sm"
          className="h-8 shrink-0 px-2 text-destructive hover:bg-destructive/5 hover:text-destructive"
          onClick={() => {
            signOutDevice.mutate(device.deviceId, {
              onSuccess: () =>
                toast.success(`Signed out of ${deviceTitle(device)}`),
              onError: (err) =>
                toast.error(
                  getApiError(err, "Could not sign that device out").message,
                ),
            });
          }}
          disabled={signingOut}
          aria-label={`Sign out of ${deviceTitle(device)}`}
        >
          {signingOut ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <LogOut className="size-3.5" />
          )}
          <span className="hidden sm:inline">Sign out</span>
        </Button>
      )}
    </li>
  );
}

export function DeviceList() {
  const { data: devices, isLoading, isError } = useDevices();
  const signOutDevice = useSignOutDevice();
  const signOutOthers = useSignOutOtherDevices();
  const signingOutOthers = signOutOthers.isLoading;
  const [confirmAll, setConfirmAll] = React.useState(false);

  const deviceList = devices ?? [];
  const others = deviceList.filter((d) => !d.current);

  const confirmDescription =
    others.length === 1
      ? "One other device will be signed out. You will stay signed in here."
      : `${others.length} other devices will be signed out. You will stay signed in here.`;

  function removeOthers() {
    signOutOthers.mutate(undefined, {
      onSuccess: (result) =>
        toast.success(
          result.removed > 0
            ? `${result.removed} other ${result.removed === 1 ? "device was" : "devices were"} signed out`
            : "No other devices were signed in",
        ),
      onError: (err) =>
        toast.error(getApiError(err, "Could not sign the devices out").message),
    });
  }

  return (
    <ProfileSheetBlock>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-sm font-medium text-foreground">Sessions</h2>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            {isLoading
              ? "Checking signed-in devices…"
              : others.length === 0
                ? "Only this device is signed in."
                : `${others.length} other ${others.length === 1 ? "device" : "devices"} signed in.`}
          </p>
        </div>
        {others.length > 0 && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setConfirmAll(true)}
            disabled={signingOutOthers}
            className="h-8 shrink-0 gap-1.5 border-destructive/30 text-destructive hover:border-destructive/50 hover:bg-destructive/5 hover:text-destructive"
          >
            {signingOutOthers ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <LogOut className="size-3.5" />
            )}
            <span className="hidden sm:inline">Sign out others</span>
            <span className="sm:hidden">Others</span>
          </Button>
        )}
      </div>

      {isLoading ? (
        <ul className="mt-1 divide-y divide-border/60">
          {Array.from({ length: 2 }).map((_, i) => (
            <li key={i} className="flex items-center gap-2.5 py-2">
              <Skeleton className="size-8 shrink-0 rounded-md" />
              <div className="flex-1 space-y-1.5">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-3 w-52" />
              </div>
            </li>
          ))}
        </ul>
      ) : isError ? (
        <p className="mt-2 text-sm text-destructive">
          Sessions could not be loaded. Refresh to try again.
        </p>
      ) : deviceList.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">
          No active sessions found.
        </p>
      ) : (
        <ul className="mt-1 divide-y divide-border/60">
          {deviceList.map((device) => (
            <DeviceRow
              key={device.deviceId}
              device={device}
              signOutDevice={signOutDevice}
            />
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={confirmAll}
        onOpenChange={setConfirmAll}
        title="Sign out everywhere else?"
        description={confirmDescription}
        confirmText="Sign them out"
        cancelText="Cancel"
        variant="destructive"
        onConfirm={removeOthers}
      />
    </ProfileSheetBlock>
  );
}
