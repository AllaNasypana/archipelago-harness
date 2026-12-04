import { ApiProperty } from '@nestjs/swagger';
import type { ProjectGoalCount } from '../application/goal-repository.js';

export class ProjectGoalCountResponseDto {
  @ApiProperty({ format: 'uuid' })
  projectId!: string;

  @ApiProperty({ type: Number, minimum: 1 })
  goalCount!: number;
}

export class GoalCountsResponseDto {
  @ApiProperty({ type: () => [ProjectGoalCountResponseDto] })
  items!: ProjectGoalCountResponseDto[];

  static from(counts: ProjectGoalCount[]): GoalCountsResponseDto {
    return Object.assign(new GoalCountsResponseDto(), {
      items: counts.map(({ projectId, goalCount }) =>
        Object.assign(new ProjectGoalCountResponseDto(), {
          projectId,
          goalCount,
        }),
      ),
    });
  }
}
