export type DeviceType = "desktop" | "mobile" | "tablet";

export interface DescribedDevice {
  deviceId: string;
  browser: string;
  os: string;
  deviceType: DeviceType;
  ipAddress: string;
  lastActiveAt: string;
}

export function describeBrowser(userAgent: string): string {
  if (/edg\//i.test(userAgent)) return "Edge";
  if (/opr\/|opera/i.test(userAgent)) return "Opera";
  if (/chrome|crios/i.test(userAgent)) return "Chrome";
  if (/firefox|fxios/i.test(userAgent)) return "Firefox";
  if (/safari/i.test(userAgent)) return "Safari";
  return "Unknown browser";
}

export function describeOs(userAgent: string): string {
  if (/windows/i.test(userAgent)) return "Windows";
  if (/iphone|ipad|ipod/i.test(userAgent)) return "iOS";
  if (/android/i.test(userAgent)) return "Android";
  if (/mac os x|macintosh/i.test(userAgent)) return "macOS";
  if (/linux/i.test(userAgent)) return "Linux";
  return "Unknown OS";
}

export function describeDeviceType(userAgent: string): DeviceType {
  if (/ipad|tablet/i.test(userAgent)) return "tablet";
  if (/mobi|iphone|android/i.test(userAgent)) return "mobile";
  return "desktop";
}

export function describeDevice(row: {
  deviceId: string;
  userAgent: string | null;
  ipAddress: string | null;
  lastSeenAt: Date;
}): DescribedDevice {
  const agent = row.userAgent ?? "";
  return {
    deviceId: row.deviceId,
    browser: describeBrowser(agent),
    os: describeOs(agent),
    deviceType: describeDeviceType(agent),
    ipAddress: row.ipAddress ?? "",
    lastActiveAt: row.lastSeenAt.toISOString(),
  };
}
