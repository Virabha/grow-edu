import { Injectable } from "@nestjs/common";

import { CacheService } from "../../cache/cache.service";
import { AppConfigService } from "../../config";
import { httpProbe } from "./execution-provider";

const STATUS_CACHE_KEY = "coding:execution:status";
const STATUS_TTL_SECONDS = 30;
const PROBE_TIMEOUT_MS = 3_000;

export interface ExecutionStatus {
  provider: "judge0" | "http";
  configured: boolean;
  reachable: boolean | null;
  detail: string;
}

@Injectable()
export class ExecutionStatusService {
  constructor(
    private readonly config: AppConfigService,
    private readonly cache: CacheService,
  ) {}

  read(): Promise<ExecutionStatus> {
    return this.cache.getOrSet(STATUS_CACHE_KEY, STATUS_TTL_SECONDS, () =>
      this.probe(),
    );
  }

  private async probe(): Promise<ExecutionStatus> {
    const provider = this.config.codeExecutionProvider;
    const url = this.config.codeExecutionUrl;

    if (url === undefined || url.trim() === "") {
      return {
        provider,
        configured: false,
        reachable: null,
        detail:
          "No execution service is configured. Set CODE_EXECUTION_URL and CODE_EXECUTION_TOKEN on the backend. Front-end problems run in the browser and are unaffected.",
      };
    }

    if (
      this.config.codeExecutionToken === undefined ||
      this.config.codeExecutionToken.trim() === ""
    ) {
      return {
        provider,
        configured: false,
        reachable: null,
        detail:
          "CODE_EXECUTION_URL is set but CODE_EXECUTION_TOKEN is missing, so the executor would run untrusted code unauthenticated.",
      };
    }

    const healthUrl = `${url.replace(/\/$/, "")}/health`;
    try {
      const response = await httpProbe(healthUrl, PROBE_TIMEOUT_MS);
      const reachable = response.status >= 200 && response.status < 500;
      return {
        provider,
        configured: true,
        reachable,
        detail: reachable
          ? "The execution service is reachable."
          : `The execution service answered ${response.status} at ${healthUrl}.`,
      };
    } catch (err) {
      return {
        provider,
        configured: true,
        reachable: false,
        detail: `Could not reach the execution service at ${healthUrl}: ${
          err instanceof Error ? err.message : String(err)
        }`,
      };
    }
  }
}
