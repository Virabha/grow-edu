import { ApiProperty, PartialType } from "@nestjs/swagger";
import { IsOptional, IsString } from "class-validator";
import { CreateBatchDto } from "./create-batch.dto";

export class UpdateBatchDto extends PartialType(CreateBatchDto) {
  @ApiProperty({
    required: false,
    description:
      "The version token returned when this course was loaded. " +
      "Omit to overwrite whatever is there.",
  })
  @IsString()
  @IsOptional()
  version?: string;
}
