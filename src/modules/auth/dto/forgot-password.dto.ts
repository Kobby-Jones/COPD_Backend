import { ApiProperty } from '@nestjs/swagger';
import { IsEmail } from 'class-validator';

export class ForgotPasswordDto {
  @ApiProperty({ example: 'sarah.mitchell@copdcare.example' })
  @IsEmail()
  email: string;
}
