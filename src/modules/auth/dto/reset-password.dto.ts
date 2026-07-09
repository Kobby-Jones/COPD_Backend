import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, MinLength } from 'class-validator';

export class ResetPasswordDto {
  @ApiProperty({ example: 'sarah.mitchell@copdcare.example' })
  @IsEmail()
  email: string;

  @ApiProperty({ description: 'The token emailed to the user by /auth/forgot-password' })
  @IsString()
  token: string;

  @ApiProperty({ minLength: 8 })
  @IsString()
  @MinLength(8)
  newPassword: string;
}
