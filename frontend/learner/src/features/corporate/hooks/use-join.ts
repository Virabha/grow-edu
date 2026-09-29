import { useMutation } from "@tanstack/react-query";
import { redeemJoinLink, claimJoinLink } from "@/lib/api/services/corporate";

export function useRedeemJoinLink() {
  return useMutation({
    mutationKey: ["corporate", "join", "redeem"],
    mutationFn: (token: string) => redeemJoinLink(token),
  });
}

export function useClaimJoinLink() {
  return useMutation({
    mutationKey: ["corporate", "join", "claim"],
    mutationFn: claimJoinLink,
  });
}
