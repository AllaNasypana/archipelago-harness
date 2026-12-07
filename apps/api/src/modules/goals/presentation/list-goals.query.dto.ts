import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsUUID, Max, Min } from 'class-validator';
import { digitsToNumber } from '../../../common/digits-to-number.js';
import { PRIORITIES, type Priority } from '../../../common/priority.js';
import {
  GOAL_STATUSES,
  GOAL_VIEWS,
  type GoalArchiveView,
  type GoalStatus,
} from '../domain/goal-filters.js';
import { IsGoalCursor } from './goal-cursor.validator.js';

export class ListGoalsQueryDto {
  @ApiPropertyOptional({ enum: GOAL_VIEWS, default: 'active' })
  @IsOptional()
  @IsIn(GOAL_VIEWS)
  view?: GoalArchiveView;

  @ApiPropertyOptional({ enum: GOAL_STATUSES })
  @IsOptional()
  @IsIn(GOAL_STATUSES)
  status?: GoalStatus;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  projectId?: string;

  @ApiPropertyOptional({ enum: PRIORITIES })
  @IsOptional()
  @IsIn(PRIORITIES)
  priority?: Priority;

  @ApiPropertyOptional({
    type: 'integer',
    minimum: 1,
    maximum: 100,
    default: 100,
  })
  @Transform(digitsToNumber)
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;

  @ApiPropertyOptional({
    description: 'Opaque `nextCursor` of the previous page.',
  })
  @IsOptional()
  @IsGoalCursor()
  cursor?: string;
}
