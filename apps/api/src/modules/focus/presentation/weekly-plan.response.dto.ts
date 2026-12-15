import { ApiProperty } from '@nestjs/swagger';
import type { ConfirmedPlan } from '../application/confirm-first-plan.js';
import {
  MAX_PLANNED_ATTENTION,
  MIN_PLANNED_ATTENTION,
} from '../domain/weekly-plan.js';

export class WeeklyPlanGoalResponseDto {
  @ApiProperty({ format: 'uuid' })
  goalId!: string;

  @ApiProperty({
    type: 'integer',
    minimum: MIN_PLANNED_ATTENTION,
    maximum: MAX_PLANNED_ATTENTION,
  })
  plannedAttention!: number;
}

/** The current version of a week's plan, Goals in plan order (BR-019, BR-020, D41). */
export class WeeklyPlanResponseDto {
  @ApiProperty({
    type: String,
    example: '2026-03-16',
    pattern: '^\\d{4}-\\d{2}-\\d{2}$',
  })
  weekStart!: string;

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
    description: 'The total is below 100 (BR-019); derived, not stored.',
  })
  needsReview!: boolean;

  static from(plan: ConfirmedPlan): WeeklyPlanResponseDto {
    return Object.assign(new WeeklyPlanResponseDto(), {
      weekStart: plan.weekStart,
      version: plan.version,
      originalVersion: 1,
      confirmedAt: plan.confirmedAt.toISOString(),
      goals: plan.goals.map((goal) => ({
        goalId: goal.goalId,
        plannedAttention: goal.plannedAttention,
      })),
      totalPlannedAttention: plan.totalPlannedAttention,
      unallocated: plan.unallocated,
      needsReview: plan.needsReview,
    });
  }
}
