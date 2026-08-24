"use client";

import * as React from "react";
import { Laptop, Loader2, LogOut, Smartphone, Tablet } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
  const isCurrentlySigningOut =
    signOutDevice.isPending && signOutDevice.variables === device.deviceId;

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
    <li
      className={cn(
        "flex flex-col gap-3 rounded-lg border border-border/60 p-3 sm:flex-row sm:items-center",
        device.current &&
          "border-primary/25 bg-primary/[0.04] dark:bg-primary/[0.06]",
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <div
          className={cn(
            "flex size-8 shrink-0 items-center justify-center rounded-lg",
            device.current
              ? "bg-primary/10 text-primary"
              : "bg-muted text-muted-foreground",
          )}
        >
          <IconComponent className="size-4" aria-hidden={true} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <p className="text-sm font-medium text-foreground">
              {device.browser} on {device.os}
            </p>
            {device.current && (
              <span className="rounded-md bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium leading-tight text-primary">
                This device
              </span>
            )}
          </div>
          <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
            {subtitle}
          </p>
        </div>
      </div>

      {!device.current && (
        <Button
          variant="outline"
          size="sm"
          className="h-8 w-full shrink-0 gap-1.5 border-destructive/30 text-destructive hover:border-destructive/50 hover:bg-destructive/5 hover:text-destructive sm:w-auto"
          onClick={() => {
            signOutDevice.mutate(device.deviceId, {
              onSuccess: () =>
                toast.success(`Signed out of ${device.browser} on ${device.os}`),
              onError: (err) =>
                toast.error(
                  getApiError(err, "Could not sign that device out").message,
                ),
            });
          }}
          disabled={isCurrentlySigningOut}
          aria-label={`Sign out of ${device.browser} on ${device.os}`}
        >
          {isCurrentlySigningOut ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <LogOut className="size-3.5" />
          )}
          Sign out
        </Button>
      )}
    </li>
  );
}

export function DeviceList() {
  const { data: devices, isLoading, isError } = useDevices();
  const signOutDevice = useSignOutDevice();
  const signOutOthers = useSignOutOtherDevices();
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
        toast.error(
          getApiError(err, "Could not sign the devices out").message,
        ),
    });
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm">Active sessions</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 2 }).map((_, i) => (
              <div
                key={i}
                className="flex items-center gap-3 rounded-lg border border-border/60 p-3"
              >
                <Skeleton className="size-8 shrink-0 rounded-lg" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-44" />
                  <Skeleton className="h-3 w-48" />
                </div>
                <Skeleton className="h-8 w-20 shrink-0 rounded-lg" />
              </div>
            ))}
          </div>
        ) : isError ? (
          <p className="text-sm text-destructive">
            Sessions could not be loaded. Refresh the page to try again.
          </p>
        ) : deviceList.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No active sessions found.
          </p>
        ) : (
          <ul className="space-y-2">
            {deviceList.map((device) => (
              <DeviceRow
                key={device.deviceId}
                device={device}
                signOutDevice={signOutDevice}
              />
            ))}
          </ul>
        )}

        {!isLoading && !isError && (
          <div className="flex flex-col gap-2.5 border-t border-border/50 pt-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[11px] text-muted-foreground">
              {others.length === 0
                ? "You are only signed in on this device."
                : `${others.length} other ${others.length === 1 ? "device" : "devices"} active.`}
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setConfirmAll(true)}
              disabled={others.length === 0 || signOutOthers.isPending}
              className={cn(
                "h-8 w-full gap-1.5 sm:w-auto",
                others.length > 0 &&
                  "border-destructive/30 text-destructive hover:border-destructive/50 hover:bg-destructive/5 hover:text-destructive",
              )}
            >
              {signOutOthers.isPending ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <LogOut className="size-3.5" />
              )}
              Sign out all other devices
            </Button>
          </div>
        )}
      </CardContent>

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
    </Card>
  );
}
