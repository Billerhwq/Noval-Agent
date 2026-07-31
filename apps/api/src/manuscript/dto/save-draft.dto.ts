import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { ArrayMaxSize, IsArray, IsIn, IsString, IsUUID, MaxLength, ValidateNested } from 'class-validator';

export class DocumentBlockDto {
  @ApiProperty() @IsString() @MaxLength(80) id: string;
  @ApiProperty({ enum: ['paragraph', 'heading'] }) @IsIn(['paragraph', 'heading']) type: 'paragraph' | 'heading';
  @ApiProperty() @IsString() @MaxLength(20000) text: string;
}

export class SaveDraftDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  baseRevisionId: string;

  @ApiProperty({ type: [DocumentBlockDto] })
  @IsArray()
  @ArrayMaxSize(2000)
  @ValidateNested({ each: true })
  @Type(() => DocumentBlockDto)
  blocks: DocumentBlockDto[];
}

export class RestoreRevisionDto {
  @ApiProperty({ format: 'uuid' }) @IsUUID() revisionId: string;
  @ApiProperty({ format: 'uuid' }) @IsUUID() baseRevisionId: string;
}

