import { ApiProperty } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsNotEmpty,
  IsString,
} from 'class-validator';

export class EvictDevicesDto {
  @ApiProperty({
    description: 'The token handed back with the device-limit refusal',
  })
  @IsString()
  @IsNotEmpty()
  evictionToken: string;

  @ApiProperty({
    type: [String],
    description: 'The devices to sign out to make room for this one',
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(20)
  @IsString({ each: true })
  deviceIds: string[];
}
