import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ManuscriptNodeType } from '@prisma/client';
import { IsEnum, IsOptional, IsString, IsUUID, Length } from 'class-validator';

export class CreateNodeDto {
  @ApiProperty({ enum: ManuscriptNodeType })
  @IsEnum(ManuscriptNodeType)
  type: ManuscriptNodeType;

  @ApiProperty({ example: '第一章' })
  @IsString()
  @Length(1, 200)
  title: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  parentId?: string;
}

