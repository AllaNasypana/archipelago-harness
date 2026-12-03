import { ApiProperty, PickType } from '@nestjs/swagger';
import { IsInt, Max, Min } from 'class-validator';
import { CreateGoalRequestDto } from './create-goal.request.dto.js';

/** The four Goal fields share `CreateGoalRequestDto`'s rules; `version` is the optimistic-concurrency token (ADR-012). */
export class UpdateGoalRequestDto extends PickType(CreateGoalRequestDto, [
  'name',
  'description',
  'priority',
  'deadline',
] as const) {
  @ApiProperty({ minimum: 1, maximum: 2147483647 })
  @IsInt()
  @Min(1)
  @Max(2147483647)
  version!: number;
}
