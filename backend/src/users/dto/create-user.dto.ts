import { IsEmail, IsEnum, IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateUserDto {
  @ApiProperty({ example: 'Priya' })
  @IsNotEmpty({ message: 'First name is required' })
  @IsString()
  @MaxLength(100)
  firstName: string;

  @ApiProperty({ example: 'Menon' })
  @IsNotEmpty({ message: 'Last name is required' })
  @IsString()
  @MaxLength(100)
  lastName: string;

  @ApiProperty({ example: 'priya@example.com' })
  @IsEmail({}, { message: 'Enter a valid email address' })
  @MaxLength(255)
  email: string;

  @ApiProperty({ enum: ['LEARNER', 'INSTRUCTOR'] })
  @IsEnum(['LEARNER', 'INSTRUCTOR'], { message: 'Role must be LEARNER or INSTRUCTOR' })
  role: 'LEARNER' | 'INSTRUCTOR';
}
