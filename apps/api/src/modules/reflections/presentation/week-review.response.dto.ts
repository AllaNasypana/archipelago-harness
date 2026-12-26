import { ApiProperty, OmitType } from '@nestjs/swagger';
import {
  AttentionGoalResponseDto,
  AttentionPlannedGoalResponseDto,
  VersionAttentionResponseDto,
  goalOf,
  plannedGoalOf,
  versionOf,
} from '../../analytics/contracts/index.js';
import type {
  ReviewVersionRead,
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

/** A past week, as in the list of past weeks, with its attention (FR-041). */
export class WeekReviewResponseDto extends PastWeekResponseDto {
  @ApiProperty({ type: () => WeekReviewAttentionResponseDto })
  attention!: WeekReviewAttentionResponseDto;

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
