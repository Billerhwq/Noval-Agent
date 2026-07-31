import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { StoryEntityStatus, StoryEntityType } from '@prisma/client';
import { IsEnum, IsObject, IsOptional, IsString, IsUUID, Length, MaxLength } from 'class-validator';

export class CreateEntityDto {
  @ApiProperty({ enum: StoryEntityType }) @IsEnum(StoryEntityType) type: StoryEntityType;
  @ApiProperty() @IsString() @Length(1, 160) name: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(2000) summary?: string;
  @ApiPropertyOptional() @IsOptional() @IsObject() details?: Record<string, unknown>;
  @ApiPropertyOptional({ format: 'uuid' }) @IsOptional() @IsUUID() sourceNodeId?: string;
}

export class UpdateEntityDto extends PartialType(CreateEntityDto) {
  @ApiPropertyOptional({ enum: StoryEntityStatus }) @IsOptional() @IsEnum(StoryEntityStatus) status?: StoryEntityStatus;
}

