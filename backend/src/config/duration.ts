const UNIT_MS: Record<string, number> = {
  ms: 1,
  s: 1_000,
  m: 60_000,
  h: 3_600_000,
  d: 86_400_000,
  w: 604_800_000,
  y: 31_557_600_000,
};

const PATTERN = /^(\d+(?:\.\d+)?)\s*(ms|s|m|h|d|w|y)?$/i;

export function durationToMs(value: string): number {
  const match = PATTERN.exec(value.trim());
  if (!match) {
    throw new Error(
      `"${value}" is not a duration this app understands. Use a number of seconds or a suffixed value such as 7d, 12h or 30m.`,
    );
  }

  const amount = Number(match[1]);
  const unit = (match[2] ?? "s").toLowerCase();

  return Math.round(amount * UNIT_MS[unit]);
}
