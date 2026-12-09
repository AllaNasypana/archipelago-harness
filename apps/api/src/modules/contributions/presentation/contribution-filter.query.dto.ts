import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsUUID } from 'class-validator';
import { IsCalendarDate } from '../../../common/calendar-date.validator.js';
import { IsDateRangeOrdered } from './date-range.validator.js';

/** The filters of the list and of the total (FR-023). */
export class ContributionFilterQueryDto {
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
}
