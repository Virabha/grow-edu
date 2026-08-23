import { apiClient } from "../client";

export interface PushPublicKey {
  publicKey: string | null;
}

export interface PushSubscriptionPayload {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
}

export const pushApi = {
  async getPublicKey(): Promise<string | null> {
    const { data } = await apiClient.get<PushPublicKey>("/push/public-key");
    return data.publicKey ?? null;
  },

  async subscribe(payload: PushSubscriptionPayload): Promise<void> {
    await apiClient.post("/push/subscribe", payload);
  },

  async unsubscribe(endpoint: string): Promise<void> {
    await apiClient.delete("/push/subscribe", { data: { endpoint } });
  },
};
