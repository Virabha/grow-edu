import { Injectable } from "@nestjs/common";

import { AppConfigService } from "../../config";

export const HETZNER_CLIENT = "HETZNER_CLIENT";

export interface HetznerServerRequest {
  name: string;
  userData: string;
  labels: Record<string, string>;
}

export interface HetznerServer {
  id: string;
  ipAddress: string | null;
}

export interface HetznerClient {
  createServer(request: HetznerServerRequest): Promise<HetznerServer>;
  deleteServer(serverId: string): Promise<void>;
  listServers(labelSelector: string): Promise<HetznerServer[]>;
}

const BASE_URL = "https://api.hetzner.cloud/v1";
const REQUEST_TIMEOUT_MS = 30_000;

@Injectable()
export class HttpHetznerClient implements HetznerClient {
  constructor(private readonly config: AppConfigService) {}

  async createServer(request: HetznerServerRequest): Promise<HetznerServer> {
    const sshKeys = this.config.hetznerSshKeyIds;
    const body: Record<string, unknown> = {
      name: request.name,
      server_type: this.config.hetznerServerType,
      image: this.config.hetznerSnapshotId,
      location: this.config.hetznerLocation,
      user_data: request.userData,
      labels: request.labels,
      start_after_create: true,
      public_net: { enable_ipv4: true, enable_ipv6: true },
    };
    if (sshKeys.length > 0) body.ssh_keys = sshKeys;

    const payload = await this.request<{
      server: { id: number; public_net?: { ipv4?: { ip?: string } | null } };
    }>("POST", "/servers", body);

    return {
      id: String(payload.server.id),
      ipAddress: payload.server.public_net?.ipv4?.ip ?? null,
    };
  }

  async deleteServer(serverId: string): Promise<void> {
    await this.request("DELETE", `/servers/${encodeURIComponent(serverId)}`, undefined, [
      404,
    ]);
  }

  async listServers(labelSelector: string): Promise<HetznerServer[]> {
    const payload = await this.request<{
      servers: { id: number; public_net?: { ipv4?: { ip?: string } | null } }[];
    }>(
      "GET",
      `/servers?label_selector=${encodeURIComponent(labelSelector)}`,
    );

    return payload.servers.map((server) => ({
      id: String(server.id),
      ipAddress: server.public_net?.ipv4?.ip ?? null,
    }));
  }

  private async request<T>(
    method: string,
    path: string,
    body?: unknown,
    tolerateStatuses: number[] = [],
  ): Promise<T> {
    const token = this.config.hetznerApiToken;
    if (!token) {
      throw new Error("HETZNER_API_TOKEN is not configured");
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    let response: Response;
    try {
      response = await fetch(`${BASE_URL}${path}`, {
        method,
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
    }

    if (tolerateStatuses.includes(response.status)) {
      return {} as T;
    }
    if (!response.ok) {
      const detail = (await response.text()).slice(0, 500);
      throw new Error(
        `Hetzner ${method} ${path} failed (${response.status}): ${detail}`,
      );
    }
    if (response.status === 204) return {} as T;

    return (await response.json()) as T;
  }
}
