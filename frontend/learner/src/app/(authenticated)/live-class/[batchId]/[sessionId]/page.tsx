"use client";

import { use } from "react";
import { LiveClassRoom } from "@/components/batches/live-class-room";

export default function LiveClassPage({
  params,
}: {
  params: Promise<{ batchId: string; sessionId: string }>;
}) {
  const { batchId, sessionId } = use(params);
  return <LiveClassRoom batchId={batchId} sessionId={sessionId} />;
}
