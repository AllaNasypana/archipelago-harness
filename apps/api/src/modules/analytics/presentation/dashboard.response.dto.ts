import {
  ApiExtraModels,
  ApiProperty,
  OmitType,
  getSchemaPath,
} from '@nestjs/swagger';
import { PRIORITIES, type Priority } from '../../../common/priority.js';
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
import { MAX_INSIGHTS, type DashboardInsight } from '../domain/insights.js';
import {
  DeviationInsightResponseDto,
  MissingActivityInsightResponseDto,
  UnderallocatedPlanInsightResponseDto,
  UnplannedAttentionInsightResponseDto,
} from './insight.response.dto.js';
import {
  AttentionPlannedGoalResponseDto,
  VersionAttentionResponseDto,
  plannedGoalOf,
  versionOf,
} from './week-attention.response.dto.js';

const DATE = { type: String, pattern: '^\\d{4}-\\d{2}-\\d{2}$' };
const INSIGHT_SCHEMAS = {
  missing_activity: MissingActivityInsightResponseDto,
  underallocated_plan: UnderallocatedPlanInsightResponseDto,
  unplanned_attention: UnplannedAttentionInsightResponseDto,
  deviation: DeviationInsightResponseDto,
} satisfies Record<DashboardInsight['kind'], unknown>;

export class DashboardFocusGoalResponseDto extends AttentionPlannedGoalResponseDto {
  @ApiProperty({
    type: Number,
    nullable: true,
    description:
      'Unrounded `actual − plannedAttention` in percentage points; null when `actual` is (BR-027).',
  })
  deviation!: number | null;

  @ApiProperty({
    enum: PRIORITIES,
    description: "The Goal's own priority now.",
  })
  priority!: Priority;

  @ApiProperty({
    type: 'integer',
    minimum: 0,
    maximum: 100,
    description: 'The manual progress now; independent of `actual` (BR-016).',
  })
  progress!: number;

  @ApiProperty({
    type: 'integer',
    minimum: 0,
    description: 'Minutes of all Contributions of the Goal, in every week.',
  })
  allTimeMinutes!: number;
}

/** One confirmed version compared with the week, deviations included (BR-024, BR-027). */
@ApiExtraModels(...Object.values(INSIGHT_SCHEMAS))
export class DashboardVersionResponseDto extends OmitType(
  VersionAttentionResponseDto,
  ['goals'],
) {
  @ApiProperty({ type: () => [DashboardFocusGoalResponseDto] })
  goals!: DashboardFocusGoalResponseDto[];

  @ApiProperty({
    type: 'array',
    maxItems: MAX_INSIGHTS,
    items: {
      oneOf: Object.values(INSIGHT_SCHEMAS).map((schema) => ({
        $ref: getSchemaPath(schema),
      })),
      discriminator: {
        propertyName: 'kind',
        mapping: Object.fromEntries(
          Object.entries(INSIGHT_SCHEMAS).map(([kind, schema]) => [
            kind,
            getSchemaPath(schema),
          ]),
        ),
      },
    },
    description:
      'In display order: Missing Activity, Underallocated Plan, Unplanned Attention, deviations (FR-037).',
  })
  insights!: (
    | MissingActivityInsightResponseDto
    | UnderallocatedPlanInsightResponseDto
    | UnplannedAttentionInsightResponseDto
    | DeviationInsightResponseDto
  )[];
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
    priority: goal.priority,
    progress: goal.progress,
    allTimeMinutes: goal.allTimeMinutes,
  })),
  insights: version.insights,
});
