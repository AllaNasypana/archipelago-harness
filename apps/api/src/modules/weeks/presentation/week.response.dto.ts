import { ApiProperty } from '@nestjs/swagger';

const date = (example: string) => ({
  type: String,
  example,
  pattern: '^\\d{4}-\\d{2}-\\d{2}$',
});

/** A week, Monday to Sunday, as `YYYY-MM-DD` (ADR-006). */
export class WeekResponseDto {
  @ApiProperty(date('2026-03-16'))
  weekStart!: string;

  @ApiProperty(date('2026-03-22'))
  weekEnd!: string;

  static from(week: { weekStart: string; weekEnd: string }): WeekResponseDto {
    const dto = new WeekResponseDto();
    dto.weekStart = week.weekStart;
    dto.weekEnd = week.weekEnd;
    return dto;
  }
}

/** Today of the Workspace and its current week. */
export class TodayResponseDto extends WeekResponseDto {
  @ApiProperty(date('2026-03-18'))
  today!: string;

  static override from(week: {
    today: string;
    weekStart: string;
    weekEnd: string;
  }): TodayResponseDto {
    const dto = new TodayResponseDto();
    dto.today = week.today;
    dto.weekStart = week.weekStart;
    dto.weekEnd = week.weekEnd;
    return dto;
  }
}
