import { ApiProperty } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsInt,
  IsUUID,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import {
  MAX_FOCUS_GOALS,
  MAX_PLANNED_ATTENTION,
  MIN_FOCUS_GOALS,
  MIN_PLANNED_ATTENTION,
} from '../domain/weekly-plan.js';
import { MaxPlannedAttentionTotal } from './max-planned-attention-total.validator.js';

/** Equal `goalId`s are equal UUIDs whatever their letter case: the item itself if it has none. */
const goalIdOf = (item: unknown): unknown => {
  const goalId = (item as { goalId?: unknown } | null)?.goalId;
  return typeof goalId === 'string' ? goalId : item;
};

export class PlanGoalDto {
  @ApiProperty({ format: 'uuid' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.toLowerCase() : value,
  )
  @IsUUID()
  goalId!: string;

  @ApiProperty({
    type: 'integer',
    minimum: MIN_PLANNED_ATTENTION,
    maximum: MAX_PLANNED_ATTENTION,
  })
  @IsInt()
  @Min(MIN_PLANNED_ATTENTION)
  @Max(MAX_PLANNED_ATTENTION)
  plannedAttention!: number;
}

/** The Goals of a plan write (BR-019, D-06-10), shared by the confirm and the save. */
export class WeeklyPlanGoalsRequestDto {
  @ApiProperty({
    type: () => [PlanGoalDto],
    minItems: MIN_FOCUS_GOALS,
    maxItems: MAX_FOCUS_GOALS,
    description:
      'In plan order; distinct Goals; the total of `plannedAttention` is at most 100.',
  })
  @IsArray()
  @ArrayMinSize(MIN_FOCUS_GOALS)
  @ArrayMaxSize(MAX_FOCUS_GOALS)
  @ArrayUnique(goalIdOf)
  @MaxPlannedAttentionTotal()
  @ValidateNested({ each: true })
  @Type(() => PlanGoalDto)
  // A distinct non-object, not null: goalIdOf then adds no array_unique and the total counts 0.
  @Transform(
    ({ value }: { value: unknown }) =>
      Array.isArray(value)
        ? value.map((item: unknown) =>
            Array.isArray(item) ? Symbol('nested-array') : item,
          )
        : value,
    { toClassOnly: true },
  )
  goals!: PlanGoalDto[];
}

/** The first plan of a week (BR-019, D-06-09, D-06-10): `version` is `0`, a plan not yet stored. */
export class ConfirmWeeklyPlanRequestDto extends WeeklyPlanGoalsRequestDto {
  @ApiProperty({ type: 'integer', minimum: 0, maximum: 0 })
  @IsInt()
  @Min(0)
  @Max(0)
  version!: number;
}
