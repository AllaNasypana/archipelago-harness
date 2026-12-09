import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsInt, IsOptional, IsUUID, Max, Min } from 'class-validator';
import { IsCalendarDate } from '../../../common/calendar-date.validator.js';
import { digitsToNumber } from '../../../common/digits-to-number.js';
import { IsContributionCursor } from './contribution-cursor.validator.js';
import { IsDateRangeOrdered } from './date-range.validator.js';

export class ListContributionsQueryDto {
  @ApiPropertyOptional({
    type: String,
    format: 'date',
    description:
      'First day, inclusive. With no `from` and no `to`: the current week.',
  })
  @IsOptional()
  @IsCalendarDate()
  @IsDateRangeOrdered()
  from?: string;

  @ApiPropertyOptional({
    type: String,
    format: 'date',
    description: 'Last day, inclusive; not before `from`.',
  })
  @IsOptional()
  @IsCalendarDate()
  @IsDateRangeOrdered()
  to?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  projectId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  goalId?: string;

  @ApiPropertyOptional({
    type: 'integer',
    minimum: 1,
    maximum: 100,
    default: 25,
  })
  @Transform(digitsToNumber)
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;

  @ApiPropertyOptional({
    description: 'Opaque `nextCursor` of the previous page.',
  })
  @IsOptional()
  @IsContributionCursor()
  cursor?: string;
}
