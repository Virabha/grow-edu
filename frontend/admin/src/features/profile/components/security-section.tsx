"use client";

import { DeviceList } from "./device-list";
import { PasswordPanel } from "./password-panel";
import { ProfileSheet } from "./profile-sheet";
import { TwoFactorPanel } from "./two-factor-panel";

export function SecuritySection() {
  return (
    <ProfileSheet>
      <PasswordPanel />
      <TwoFactorPanel />
      <DeviceList />
    </ProfileSheet>
  );
}
