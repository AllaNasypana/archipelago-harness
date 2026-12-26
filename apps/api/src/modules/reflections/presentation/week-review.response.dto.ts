import { ApiProperty, OmitType } from '@nestjs/swagger';
import {
  AttentionGoalResponseDto,
  AttentionPlannedGoalResponseDto,
  VersionAttentionResponseDto,
  goalOf,
  liveGoalOf,
  plannedGoalOf,
  versionOf,
} from '../../analytics/contracts/index.js';
import type {
  ReviewVersionRead,
  WeekReviewGoalProgressRead,
  WeekReviewRead,
} from '../application/get-week-review.js';
import { PastWeekResponseDto } from './past-week.response.dto.js';

export class WeekReviewPlannedGoalResponseDto extends AttentionPlannedGoalResponseDto {
  @ApiProperty({
    type: Number,
    nullable: true,
    description:
      'Unrounded `actual − plannedAttention` in percentage points; null when `actual` is (BR-027).',
  })
  deviation!: number | null;
}

/** One confirmed version compared with the week, deviations included (BR-024, BR-027). */
export class WeekReviewVersionResponseDto extends OmitType(
  VersionAttentionResponseDto,
  ['goals'],
) {
  @ApiProperty({ type: () => [WeekReviewPlannedGoalResponseDto] })
  goals!: WeekReviewPlannedGoalResponseDto[];
}

export class WeekReviewAttentionResponseDto {
  @ApiProperty({ type: 'integer', minimum: 0, example: 150 })
  trackedMinutes!: number;

  @ApiProperty({ type: () => [AttentionGoalResponseDto] })
  goals!: AttentionGoalResponseDto[];

  @ApiProperty({
    type: () => WeekReviewVersionResponseDto,
    nullable: true,
    description: 'Version 1; null for No Confirmed Plan.',
  })
  original!: WeekReviewVersionResponseDto | null;

  @ApiProperty({
    type: () => WeekReviewVersionResponseDto,
    nullable: true,
    description:
      'The latest confirmed version; null exactly when `original` is.',
  })
  current!: WeekReviewVersionResponseDto | null;
}

const PERCENT = { type: 'integer', minimum: 0, maximum: 100 } as const;

/** One reviewed Goal's progress at the start and at the end of the week (BR-030). */
export class WeekReviewGoalProgressResponseDto extends OmitType(
  AttentionGoalResponseDto,
  ['minutes'],
) {
  @ApiProperty({ ...PERCENT, example: 20 })
  start!: number;

  @ApiProperty({ ...PERCENT, example: 35 })
  end!: number;

  @ApiProperty({
    type: 'integer',
    minimum: -100,
    maximum: 100,
    example: 15,
    description: '`end − start` in percentage points; negative after a fall.',
  })
  change!: number;
}

/** A past week, as in the list of past weeks, with its attention and progress (FR-041, BR-030). */
export class WeekReviewResponseDto extends PastWeekResponseDto {
  @ApiProperty({ type: () => WeekReviewAttentionResponseDto })
  attention!: WeekReviewAttentionResponseDto;

  @ApiProperty({
    type: () => [WeekReviewGoalProgressResponseDto],
    description:
      'The planned Goals in plan order; without a plan, the Goals with time or a Progress Event.',
  })
  progress!: WeekReviewGoalProgressResponseDto[];

  static override from(read: WeekReviewRead): WeekReviewResponseDto {
    const { trackedMinutes, goals, original, current } = read.attention;
    return Object.assign(
      new WeekReviewResponseDto(),
      PastWeekResponseDto.from(read),
      {
        attention: {
          trackedMinutes,
          goals: goals.map(goalOf),
          original: original && reviewVersionOf(original),
          current: current && reviewVersionOf(current),
        },
        progress: read.progress.map(progressItemOf),
      },
    );
  }
}

const reviewVersionOf = (
  version: ReviewVersionRead,
): WeekReviewVersionResponseDto => ({
  ...versionOf(version),
  goals: version.goals.map((goal) => ({
    ...plannedGoalOf(goal),
    deviation: goal.deviation,
  })),
});

const progressItemOf = (
  goal: WeekReviewGoalProgressRead,
): WeekReviewGoalProgressResponseDto => ({
  ...liveGoalOf(goal),
  start: goal.start,
  end: goal.end,
  change: goal.change,
});
