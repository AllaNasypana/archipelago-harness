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
import type { VersionedWeekReview } from '../application/get-week-review.js';
import { REVIEW_VERSION_PATTERN } from '../application/review-fingerprint.js';
import type {
  ReviewVersionRead,
  WeekReviewGoalDaysRead,
  WeekReviewGoalProgressRead,
} from '../application/week-review.js';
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

export class WeekReviewDayResponseDto {
  @ApiProperty({ format: 'date', description: 'The day, `YYYY-MM-DD`.' })
  date!: string;

  @ApiProperty({ type: 'integer', minimum: 0, example: 45 })
  minutes!: number;
}

/** One Goal with time and its minutes on each day of the week (FR-041). */
export class WeekReviewGoalDaysResponseDto extends OmitType(
  AttentionGoalResponseDto,
  ['minutes'],
) {
  @ApiProperty({
    type: () => [WeekReviewDayResponseDto],
    minItems: 7,
    maxItems: 7,
    description: 'Monday to Sunday.',
  })
  days!: WeekReviewDayResponseDto[];
}

/** A past week, as in the list, with its attention, time by day and progress (FR-041, BR-030). */
export class WeekReviewResponseDto extends PastWeekResponseDto {
  @ApiProperty({
    pattern: REVIEW_VERSION_PATTERN.source,
    description:
      'The version of this review, to send when the week is finalized. Opaque: compare or send it, never interpret it.',
  })
  reviewVersion!: string;

  @ApiProperty({ type: () => WeekReviewAttentionResponseDto })
  attention!: WeekReviewAttentionResponseDto;

  @ApiProperty({
    type: () => [WeekReviewGoalProgressResponseDto],
    description:
      'The Goals of the Current Plan in plan order, then the other Goals with time, most minutes first, then those with only a Progress Event; without a plan, the last two groups.',
  })
  progress!: WeekReviewGoalProgressResponseDto[];

  @ApiProperty({
    type: () => [WeekReviewGoalDaysResponseDto],
    description:
      'The Goals with time: with a plan those of the Current Plan in plan order first, then the others, most minutes first.',
  })
  weeklyAttention!: WeekReviewGoalDaysResponseDto[];

  static override from(read: VersionedWeekReview): WeekReviewResponseDto {
    const { trackedMinutes, goals, original, current } = read.attention;
    return Object.assign(
      new WeekReviewResponseDto(),
      PastWeekResponseDto.from(read),
      {
        reviewVersion: read.reviewVersion,
        attention: {
          trackedMinutes,
          goals: goals.map(goalOf),
          original: original && reviewVersionOf(original),
          current: current && reviewVersionOf(current),
        },
        progress: read.progress.map(progressItemOf),
        weeklyAttention: read.weeklyAttention.map(goalDaysItemOf),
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

const goalDaysItemOf = (
  goal: WeekReviewGoalDaysRead,
): WeekReviewGoalDaysResponseDto => ({
  ...liveGoalOf(goal),
  days: goal.days.map(({ date, minutes }) => ({ date, minutes })),
});

const progressItemOf = (
  goal: WeekReviewGoalProgressRead,
): WeekReviewGoalProgressResponseDto => ({
  ...liveGoalOf(goal),
  start: goal.start,
  end: goal.end,
  change: goal.change,
});
