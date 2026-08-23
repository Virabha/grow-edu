"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { batchesApi } from "@/lib/api/services/batches";
import { queryKeys } from "@/lib/query-keys";

export function useEscalateDoubt(batchId: string, doubtId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => batchesApi.escalateDoubt(batchId, doubtId),
    onSuccess: () => {
      qc.invalidateQueries({
        queryKey: queryKeys.batches.doubt(batchId, doubtId),
      });
    },
  });
}
