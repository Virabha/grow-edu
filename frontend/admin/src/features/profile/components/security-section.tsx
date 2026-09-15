"use client";

import { DeviceList } from "./device-list";
import { PasswordPanel } from "./password-panel";
import { TwoFactorPanel } from "./two-factor-panel";

export function SecuritySection() {
  return (
    <div className="w-full max-w-3xl overflow-hidden rounded-md border border-border bg-card">
      <PasswordPanel />
      <div className="h-px bg-border" />
      <TwoFactorPanel />
      <div className="h-px bg-border" />
      <DeviceList />
    </div>
  );
}
