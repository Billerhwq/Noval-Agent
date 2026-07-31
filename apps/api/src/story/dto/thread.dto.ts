import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { StoryThreadStatus, StoryThreadType } from '@prisma/client';
import { IsEnum, IsOptional, IsString, IsUUID, Length, MaxLength } from 'class-validator';

export class CreateThreadDto {
  @ApiProperty() @IsString() @Length(1, 200) title: string;
  @ApiPropertyOptional({ enum: StoryThreadType }) @IsOptional() @IsEnum(StoryThreadType) type?: StoryThreadType;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(2000) description?: string;
  @ApiPropertyOptional({ format: 'uuid' }) @IsOptional() @IsUUID() startNodeId?: string;
  @ApiPropertyOptional({ format: 'uuid' }) @IsOptional() @IsUUID() plannedPayoffNodeId?: string;
}

export class UpdateThreadDto extends PartialType(CreateThreadDto) {
  @ApiPropertyOptional({ enum: StoryThreadStatus }) @IsOptional() @IsEnum(StoryThreadStatus) status?: StoryThreadStatus;
}

