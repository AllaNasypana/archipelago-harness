import { ApiProperty, OmitType } from '@nestjs/swagger';
import type {
  DashboardRead,
  DashboardVersionRead,
} from '../application/get-dashboard.js';
import {
  DASHBOARD_PERIODS,
  WEEK_FINALIZATIONS,
  type DashboardPeriod,
  type WeekFinalization,
} from '../domain/dashboard.js';
import {
  AttentionPlannedGoalResponseDto,
  VersionAttentionResponseDto,
  plannedGoalOf,
  versionOf,
} from './week-attention.response.dto.js';

const DATE = { type: String, pattern: '^\\d{4}-\\d{2}-\\d{2}$' };

export class DashboardFocusGoalResponseDto extends AttentionPlannedGoalResponseDto {
  @ApiProperty({
    type: Number,
    nullable: true,
    description:
      'Unrounded `actual − plannedAttention` in percentage points; null when `actual` is (BR-027).',
  })
  deviation!: number | null;
}

/** One confirmed version compared with the week, deviations included (BR-024, BR-027). */
export class DashboardVersionResponseDto extends OmitType(
  VersionAttentionResponseDto,
  ['goals'],
) {
  @ApiProperty({ type: () => [DashboardFocusGoalResponseDto] })
  goals!: DashboardFocusGoalResponseDto[];
}

/** The Dashboard week: which it is, its Tracked Time and both plan versions (FR-034, FR-035). */
export class DashboardResponseDto {
  @ApiProperty({ enum: DASHBOARD_PERIODS })
  period!: DashboardPeriod;

  @ApiProperty({ ...DATE, example: '2026-03-16' })
  weekStart!: string;

  @ApiProperty({ ...DATE, example: '2026-03-22' })
  weekEnd!: string;

  @ApiProperty({
    type: String,
    enum: [...WEEK_FINALIZATIONS, null],
    nullable: true,
    description: 'Null for the current week only.',
  })
  finalization!: WeekFinalization | null;

  @ApiProperty({ type: 'integer', minimum: 0, example: 150 })
  trackedMinutes!: number;

  @ApiProperty({
    type: () => DashboardVersionResponseDto,
    nullable: true,
    description: 'Version 1; null for No Confirmed Plan.',
  })
  original!: DashboardVersionResponseDto | null;

  @ApiProperty({
    type: () => DashboardVersionResponseDto,
    nullable: true,
    description:
      'The latest confirmed version; null exactly when `original` is.',
  })
  current!: DashboardVersionResponseDto | null;

  static from(read: DashboardRead): DashboardResponseDto {
    return Object.assign(new DashboardResponseDto(), {
      period: read.period,
      weekStart: read.weekStart,
      weekEnd: read.weekEnd,
      finalization: read.finalization,
      trackedMinutes: read.trackedMinutes,
      original: read.original && dashboardVersionOf(read.original),
      current: read.current && dashboardVersionOf(read.current),
    });
  }
}

const dashboardVersionOf = (
  version: DashboardVersionRead,
): DashboardVersionResponseDto => ({
  ...versionOf(version),
  goals: version.goals.map((goal) => ({
    ...plannedGoalOf(goal),
    deviation: goal.deviation,
  })),
});
