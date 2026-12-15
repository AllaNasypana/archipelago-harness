import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import {
  NoControlCharactersExceptTabAndLineBreaks,
  trimToNull,
} from '../../../common/text-fields.js';
import { MaxUtf16Length } from '../../../common/utf16-length.js';

/**
 * BR-016, BR-017, D-05-05: a whole percentage, an optional Note and the `version` read (ADR-012).
 * The timestamp is the server's.
 */
export class UpdateGoalProgressRequestDto {
  @ApiProperty({ type: 'integer', minimum: 0, maximum: 100 })
  @IsInt()
  @Min(0)
  @Max(100)
  progress!: number;

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 500 })
  @Transform(trimToNull)
  @IsOptional()
  @IsString()
  @NoControlCharactersExceptTabAndLineBreaks()
  @MaxUtf16Length(500)
  note?: string | null;

  @ApiProperty({ type: 'integer', minimum: 1, maximum: 2147483647 })
  @IsInt()
  @Min(1)
  @Max(2147483647)
  version!: number;
}
