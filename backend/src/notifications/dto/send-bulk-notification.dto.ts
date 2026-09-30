import { Transform } from "class-transformer";
import { IsArray, IsObject, IsOptional, IsString } from "class-validator";

function trimmedOrUndefined(value: unknown): unknown {
  if (typeof value !== "string") return value;
  const trimmed = value.trim();
  return trimmed === "" ? undefined : trimmed;
}

export class SendBulkNotificationDto {
  @IsArray()
  @IsString({ each: true })
  userIds: string[];

  @IsString()
  type: string;

  @IsOptional()
  @IsObject()
  vars?: Record<string, string>;

  @IsOptional()
  @Transform(({ value }) => trimmedOrUndefined(value))
  @IsString()
  link?: string;

  @IsOptional()
  @Transform(({ value }) => trimmedOrUndefined(value))
  @IsString()
  fanoutId?: string;
}
