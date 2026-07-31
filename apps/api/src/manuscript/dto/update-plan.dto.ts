import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateScenePlanDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(1000) goal?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(1000) obstacle?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(1000) turn?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(1000) result?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(200) pov?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(300) location?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(200) storyTime?: string;
}

