import { ApiProperty } from '@nestjs/swagger';
import { pageOf, type Page } from '../../../common/page.js';
import { PRIORITIES, type Priority } from '../../../common/priority.js';
import type { EligibleGoal } from '../../goals/contracts/index.js';

export class EligibleGoalProjectResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty({ enum: PRIORITIES })
  priority!: Priority;
}

/** A Goal that can newly join a plan: Active, not archived, of an Active Project (BR-022). */
export class EligibleGoalResponseDto {
  @ApiProperty({ format: 'uuid' })
  goalId!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty({ enum: PRIORITIES })
  priority!: Priority;

  @ApiProperty({ type: () => EligibleGoalProjectResponseDto })
  project!: EligibleGoalProjectResponseDto;

  static from(goal: EligibleGoal): EligibleGoalResponseDto {
    return Object.assign(new EligibleGoalResponseDto(), {
      goalId: goal.goalId,
      name: goal.name,
      priority: goal.priority,
      project: {
        id: goal.project.id,
        name: goal.project.name,
        priority: goal.project.priority,
      },
    });
  }
}

export class EligibleGoalPageResponseDto extends pageOf(
  EligibleGoalResponseDto,
  'EligibleGoalPageResponseDto',
) {
  static from(page: Page<EligibleGoal>): EligibleGoalPageResponseDto {
    return Object.assign(new EligibleGoalPageResponseDto(), {
      items: page.items.map((item) => EligibleGoalResponseDto.from(item)),
      nextCursor: page.nextCursor,
    });
  }
}
