import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsInt, IsOptional, IsString, IsUUID, Max, Min } from 'class-validator';
import { IsCalendarDate } from '../../../common/calendar-date.validator.js';
import {
  NoControlCharactersExceptTabAndLineBreaks,
  trimToNull,
} from '../../../common/text-fields.js';
import { MaxUtf16Length } from '../../../common/utf16-length.js';

/** Field rules of a Contribution (BR-012, D-04-22); "not after today" is the use case's (D-04-23). */
export class CreateContributionRequestDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  goalId!: string;

  @ApiProperty({ type: String, format: 'date' })
  @IsCalendarDate()
  date!: string;

  @ApiProperty({ type: 'integer', minimum: 1, maximum: 1440 })
  @IsInt()
  @Min(1)
  @Max(1440)
  durationMinutes!: number;

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 500 })
  @Transform(trimToNull)
  @IsOptional()
  @IsString()
  @NoControlCharactersExceptTabAndLineBreaks()
  @MaxUtf16Length(500)
  note?: string | null;

  /** ADR-016 §3: stored with the row; the repeat with the same ID is US-04-16-api. */
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  requestId!: string;
}
