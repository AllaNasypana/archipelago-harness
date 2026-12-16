import { ApiProperty } from '@nestjs/swagger';
import { IsCalendarDate } from '../../../common/calendar-date.validator.js';
import { IsMonday, LAST_WEEK_START } from '../../weeks/contracts/index.js';

export class WeekPlanningStateQueryDto {
  @IsMonday({ max: LAST_WEEK_START })
  @IsCalendarDate({ max: LAST_WEEK_START })
  @ApiProperty({ type: String, format: 'date', example: '2026-03-16' })
  week!: string;
}
