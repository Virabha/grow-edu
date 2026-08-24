const LIVE_SESSION_SLOT_MINUTES = 15;
const LIVE_SESSION_DURATION_MINUTES = 60;

export interface LiveSessionSlot {
  startsAt: Date;
  endsAt: Date;
}

/** Returns the next quarter-hour boundary and a one-hour class window. */
export function getNextLiveSessionSlot(now = new Date()): LiveSessionSlot {
  const slotMs = LIVE_SESSION_SLOT_MINUTES * 60 * 1000;
  const startsAt = new Date(
    (Math.floor(now.getTime() / slotMs) + 1) * slotMs,
  );
  const endsAt = new Date(
    startsAt.getTime() + LIVE_SESSION_DURATION_MINUTES * 60 * 1000,
  );

  return { startsAt, endsAt };
}
