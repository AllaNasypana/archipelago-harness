import { ApiProperty } from '@nestjs/swagger';
import type {
  PlanGoalRow,
  PlanVersionRead,
  WeeklyPlanRead,
} from '../application/weekly-plan-assembler.js';
import type { NeedsReviewReason } from '../domain/needs-review.js';
import {
  MAX_PLANNED_ATTENTION,
  MIN_PLANNED_ATTENTION,
} from '../domain/weekly-plan.js';

export class WeeklyPlanProjectResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  archived!: boolean;
}

/** A plan row: the stored allocation beside the Goal's live name and state (D-06-03). */
export class WeeklyPlanGoalResponseDto {
  @ApiProperty({ format: 'uuid' })
  goalId!: string;

  @ApiProperty({
    type: 'integer',
    minimum: MIN_PLANNED_ATTENTION,
    maximum: MAX_PLANNED_ATTENTION,
  })
  plannedAttention!: number;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  completed!: boolean;

  @ApiProperty()
  archived!: boolean;

  @ApiProperty({ type: () => WeeklyPlanProjectResponseDto })
  project!: WeeklyPlanProjectResponseDto;

  @ApiProperty({
    description:
      'This Goal makes the plan need a review (BR-019, D44); false outside the Current version of a current or future week.',
  })
  causesNeedsReview!: boolean;
}

/** The Current version of a plan, Goals in plan order (BR-019, BR-020, D41). */
export class WeeklyPlanVersionResponseDto {
  @ApiProperty({ type: 'integer', example: 1 })
  version!: number;

  @ApiProperty({
    type: 'integer',
    example: 1,
    description: 'The Original Plan: version 1, never changed (BR-020).',
  })
  originalVersion!: number;

  @ApiProperty({ type: String, format: 'date-time' })
  confirmedAt!: string;

  @ApiProperty({ type: () => [WeeklyPlanGoalResponseDto] })
  goals!: WeeklyPlanGoalResponseDto[];

  @ApiProperty({ type: 'integer', example: 90 })
  totalPlannedAttention!: number;

  @ApiProperty({ type: 'integer', example: 10 })
  unallocated!: number;

  @ApiProperty({
    description:
      'The plan needs a review: its total is below 100 or, in the current or a future week, it holds an inactive Goal (BR-019, D44); derived, not stored.',
  })
  needsReview!: boolean;

  @ApiProperty({
    enum: ['unallocated', 'inactive_goals'],
    isArray: true,
    description:
      'Why the plan needs a review, in this order; empty when it does not.',
  })
  needsReviewReasons!: NeedsReviewReason[];
}

/** A week with its plan; `plan` is `null` for No Confirmed Plan (BR-020, D-06-13). */
export class WeeklyPlanResponseDto {
  @ApiProperty({
    type: String,
    example: '2026-03-16',
    pattern: '^\\d{4}-\\d{2}-\\d{2}$',
  })
  weekStart!: string;

  @ApiProperty({ type: String, example: 'Europe/Kyiv' })
  timeZone!: string;

  @ApiProperty({ type: () => WeeklyPlanVersionResponseDto, nullable: true })
  plan!: WeeklyPlanVersionResponseDto | null;

  static from(read: WeeklyPlanRead): WeeklyPlanResponseDto {
    const { plan } = read;
    return Object.assign(new WeeklyPlanResponseDto(), {
      weekStart: read.weekStart,
      timeZone: read.timeZone,
      plan: plan && {
        version: plan.version,
        originalVersion: 1,
        ...snapshotOf(plan),
      },
    });
  }
}

/** The snapshot fields a plan read and a Version History item share. */
export const SNAPSHOT_FIELDS = [
  'confirmedAt',
  'goals',
  'totalPlannedAttention',
  'unallocated',
  'needsReview',
  'needsReviewReasons',
] as const;

type Snapshot = Pick<PlanVersionRead, (typeof SNAPSHOT_FIELDS)[number]>;

export function snapshotOf(
  version: Snapshot,
): Pick<WeeklyPlanVersionResponseDto, (typeof SNAPSHOT_FIELDS)[number]> {
  return {
    confirmedAt: version.confirmedAt.toISOString(),
    goals: version.goals.map(rowOf),
    totalPlannedAttention: version.totalPlannedAttention,
    unallocated: version.unallocated,
    needsReview: version.needsReview,
    needsReviewReasons: version.needsReviewReasons,
  };
}

function rowOf(goal: PlanGoalRow): WeeklyPlanGoalResponseDto {
  return {
    goalId: goal.goalId,
    plannedAttention: goal.plannedAttention,
    name: goal.name,
    completed: goal.completed,
    archived: goal.archived,
    project: {
      id: goal.project.id,
      name: goal.project.name,
      archived: goal.project.archived,
    },
    causesNeedsReview: goal.causesNeedsReview,
  };
}
