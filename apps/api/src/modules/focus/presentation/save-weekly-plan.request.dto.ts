import { ApiProperty } from '@nestjs/swagger';
import { IsInt, Max, Min } from 'class-validator';
import { WeeklyPlanGoalsRequestDto } from './confirm-weekly-plan.request.dto.js';

/** A save of a confirmed plan (D-06-09): `version` is the Current one the client read. */
export class SaveWeeklyPlanRequestDto extends WeeklyPlanGoalsRequestDto {
  @ApiProperty({ type: 'integer', minimum: 1, maximum: 2147483647 })
  @IsInt()
  @Min(1)
  @Max(2147483647)
  version!: number;
}
