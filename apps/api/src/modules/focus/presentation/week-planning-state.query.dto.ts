import { ApiProperty } from '@nestjs/swagger';
import { IsCalendarDate } from '../../../common/calendar-date.validator.js';
import { IsMonday } from './monday.validator.js';

/** `9999-12-20` is the last Monday whose Sunday still fits `YYYY-MM-DD` (ADR-006). */
const LAST_WEEK_START = '9999-12-20';

export class WeekPlanningStateQueryDto {
  @IsMonday({ max: LAST_WEEK_START })
  @IsCalendarDate({ max: LAST_WEEK_START })
  @ApiProperty({ type: String, format: 'date', example: '2026-03-16' })
  week!: string;
}
