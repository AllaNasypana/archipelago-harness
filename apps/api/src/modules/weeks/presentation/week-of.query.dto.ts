import { ApiProperty } from '@nestjs/swagger';
import { IsCalendarDate } from '../../../common/calendar-date.validator.js';

/** `9999-12-26` is the last date whose week still ends inside `YYYY-MM-DD` (ADR-006). */
export class WeekOfQueryDto {
  @IsCalendarDate({ max: '9999-12-26' })
  @ApiProperty({ type: String, format: 'date', example: '2026-03-18' })
  date!: string;
}
