import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, Length, Matches, MaxLength } from 'class-validator';

export class RegisterDto {
  @ApiProperty({ example: 'author@example.com' })
  @IsEmail()
  @MaxLength(320)
  email: string;

  @ApiProperty({ example: '林墨' })
  @IsString()
  @Length(1, 80)
  displayName: string;

  @ApiProperty({ minLength: 10, example: 'correct-horse-battery-staple' })
  @IsString()
  @Length(10, 128)
  @Matches(/^(?=.*[A-Za-z])(?=.*\d).+$/, { message: 'password must contain a letter and a number' })
  password: string;
}

