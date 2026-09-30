import { NestFactory } from "@nestjs/core";
import { NestExpressApplication } from "@nestjs/platform-express";
import { ValidationPipe, Logger } from "@nestjs/common";
import { SwaggerModule, DocumentBuilder } from "@nestjs/swagger";
import helmet from "helmet";
import { json, urlencoded } from "express";
import { AppModule } from "./app.module";
import { AppConfigService, createCorsMiddleware } from "./config";
import { AggregateErrorExceptionFilter } from "./filters/aggregate-error.exception-filter";
import { captureRawBody } from "./common/http/raw-body";

const logger = new Logger("Bootstrap");

function logError(error: unknown): void {
  if (error instanceof AggregateError && error.errors?.length) {
    logger.error(`AggregateError (${error.errors.length} error(s)):`);
    error.errors.forEach((e, i) => {
      logger.error(`  [${i}] ${e instanceof Error ? e.message : String(e)}`);
      if (e instanceof Error && e.stack) logger.error(e.stack);
    });
  } else {
    logger.error("Failed to start application", error);
  }
}

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bodyParser: false,
  });
  app.set("trust proxy", 1);
  app.useGlobalFilters(new AggregateErrorExceptionFilter());
  const configService = app.get(AppConfigService);

  app.use(
    helmet({
      crossOriginEmbedderPolicy: false,
      crossOriginResourcePolicy: { policy: "cross-origin" },
      contentSecurityPolicy: configService.isProduction() ? undefined : false,
    }),
  );
  const corsPolicy = configService.corsPolicy;
  app.use(createCorsMiddleware(corsPolicy));
  logger.log(
    corsPolicy.allowAnyOrigin
      ? "CORS: no origins configured; reflecting any origin because NODE_ENV is not production"
      : `CORS: reflecting ${corsPolicy.allowedOrigins.length} allowed origin(s): ${corsPolicy.allowedOrigins.join(", ")}`,
  );
  app.use(json({ limit: "2mb", verify: captureRawBody }));
  app.use(urlencoded({ extended: true, limit: "2mb" }));

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  if (!configService.isProduction()) {
    const swaggerConfig = new DocumentBuilder()
      .setTitle("grotutor API")
      .setDescription(
        "API documentation for grotutor — Online Learning Platform",
      )
      .setVersion("1.0.0")
      .addBearerAuth()
      .addTag("auth", "Authentication endpoints")
      .addTag("users", "User management endpoints")
      .addTag("categories", "Category management endpoints")
      .addTag("batches", "Batch, content, enrolment and assessment endpoints")
      .addTag("corporate", "Corporate contract, seat and join-link endpoints")
      .addTag("payments", "Payment processing endpoints")
      .addTag("companies", "Company management endpoints")
      .addTag("analytics", "Analytics and reporting endpoints")
      .addTag("cms", "Content management endpoints")
      .build();

    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup("api-docs", app, document, {
      swaggerOptions: { persistAuthorization: true },
    });
  }

  const port = configService.port;
  await app.listen(port, "0.0.0.0");
  logger.log(`grotutor API running on http://localhost:${port}`);
  if (!configService.isProduction()) {
    logger.log(`Swagger docs at http://localhost:${port}/api-docs`);
  }
}

bootstrap().catch((error) => {
  logError(error);
  process.exit(1);
});
