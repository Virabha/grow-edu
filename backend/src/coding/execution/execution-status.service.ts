import { Injectable, Logger } from "@nestjs/common";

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
  message: string;
}

@Injectable()
export class ExecutionStatusService {
  private readonly logger = new Logger(ExecutionStatusService.name);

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
      this.logger.warn(
        "No execution service is configured. Set CODE_EXECUTION_URL and CODE_EXECUTION_TOKEN on the backend. Front-end problems run in the browser and are unaffected.",
      );
      return {
        provider,
        configured: false,
        reachable: null,
        message:
          "Code execution is not configured. Front-end problems are unaffected.",
      };
    }

    if (
      this.config.codeExecutionToken === undefined ||
      this.config.codeExecutionToken.trim() === ""
    ) {
      this.logger.warn(
        "CODE_EXECUTION_URL is set but CODE_EXECUTION_TOKEN is missing — the executor would run untrusted code unauthenticated.",
      );
      return {
        provider,
        configured: false,
        reachable: null,
        message:
          "Code execution credentials are incomplete. Contact the platform administrator.",
      };
    }

    const healthUrl = `${url.replace(/\/$/, "")}/health`;
    try {
      const response = await httpProbe(healthUrl, PROBE_TIMEOUT_MS);
      const reachable = response.status >= 200 && response.status < 500;
      if (!reachable) {
        this.logger.warn(
          `The execution service answered ${response.status} at ${healthUrl}.`,
        );
      }
      return {
        provider,
        configured: true,
        reachable,
        message: reachable
          ? "Code execution is available."
          : "Code execution service is temporarily unavailable.",
      };
    } catch (err) {
      this.logger.warn(
        `Could not reach the execution service at ${healthUrl}: ${
          err instanceof Error ? err.message : String(err)
        }`,
      );
      return {
        provider,
        configured: true,
        reachable: false,
        message: "Code execution service is unreachable.",
      };
    }
  }
}
