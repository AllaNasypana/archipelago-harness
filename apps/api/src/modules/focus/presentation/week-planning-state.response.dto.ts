import { ApiProperty } from '@nestjs/swagger';
import type { WeekPlanningState } from '../application/get-week-planning-state.js';

const date = (example: string) => ({
  type: String,
  example,
  pattern: '^\\d{4}-\\d{2}-\\d{2}$',
});

/** A week of the Workspace: open for planning (BR-020 D40), reviewable by Reflection (BR-028). */
export class WeekPlanningStateResponseDto {
  @ApiProperty(date('2026-03-16'))
  weekStart!: string;

  @ApiProperty(date('2026-03-22'))
  weekEnd!: string;

  @ApiProperty({ type: String, example: 'Europe/Kyiv' })
  timeZone!: string;

  @ApiProperty({ enum: ['current', 'past', 'future'] })
  kind!: 'current' | 'past' | 'future';

  @ApiProperty()
  finalized!: boolean;

  @ApiProperty()
  reviewable!: boolean;

  @ApiProperty()
  plannable!: boolean;

  @ApiProperty(date('2026-03-16'))
  currentWeekStart!: string;

  @ApiProperty(date('2026-04-13'))
  lastPlannableWeekStart!: string;

  @ApiProperty({ ...date('2026-03-09'), nullable: true })
  previousWeekStart!: string | null;

  @ApiProperty({ ...date('2026-03-23'), nullable: true })
  nextWeekStart!: string | null;

  @ApiProperty(date('2026-04-19'))
  lastPlannableWeekEnd!: string;

  static from(state: WeekPlanningState): WeekPlanningStateResponseDto {
    return Object.assign(new WeekPlanningStateResponseDto(), state);
  }
}
