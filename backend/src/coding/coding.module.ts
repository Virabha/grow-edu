import { Module } from "@nestjs/common";

import { BatchesModule } from "../batches/batches.module";
import { DatabaseModule } from "../database/database.module";
import { NotificationsModule } from "../notifications/notifications.module";
import { ProblemController } from "./bank/problem.controller";
import { ProblemService } from "./bank/problem.service";
import { ValidationService } from "./bank/validation.service";
import { AiCodeReviewController } from "./code-review.controller";
import { AiCodeReviewService } from "./code-review.service";
import { AppConfigService } from "../config";
import {
  EXECUTION_PROVIDER,
  HttpExecutionProvider,
} from "./execution/execution-provider";
import { ExecutionStatusService } from "./execution/execution-status.service";
import { Judge0ExecutionProvider } from "./execution/judge0-provider";
import { AiHintController } from "./hint.controller";
import { AiHintService } from "./hint.service";
import { FrontendService } from "./runs/frontend.service";
import { RunController } from "./runs/run.controller";
import { RunService } from "./runs/run.service";

@Module({
  imports: [DatabaseModule, NotificationsModule, BatchesModule],
  controllers: [
    ProblemController,
    RunController,
    AiCodeReviewController,
    AiHintController,
  ],
  providers: [
    ProblemService,
    ValidationService,
    RunService,
    FrontendService,
    ExecutionStatusService,
    AiCodeReviewService,
    AiHintService,
    {
      provide: EXECUTION_PROVIDER,
      inject: [AppConfigService],
      useFactory: (config: AppConfigService) =>
        config.codeExecutionProvider === "http"
          ? new HttpExecutionProvider(config)
          : new Judge0ExecutionProvider(config),
    },
  ],
  exports: [ProblemService, RunService],
})
export class CodingModule {}
