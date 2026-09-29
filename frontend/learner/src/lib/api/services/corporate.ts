import { apiClient } from "@/lib/api/client";

export interface SeatResult {
  seatId: string;
  contractId: string;
  claimedAt: string;
  seatsRemaining: number;
  batchIds: string[];
}

export interface ClaimResult extends SeatResult {
  userId: string;
  email: string;
}

export async function redeemJoinLink(token: string): Promise<SeatResult> {
  const { data } = await apiClient.post<SeatResult>("/corporate/join/redeem", {
    token,
  });
  return data;
}

export async function claimJoinLink(payload: {
  token: string;
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
}): Promise<ClaimResult> {
  const { data } = await apiClient.post<ClaimResult>(
    "/corporate/join/claim",
    payload,
  );
  return data;
}
