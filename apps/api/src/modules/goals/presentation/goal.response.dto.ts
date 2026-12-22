import { ApiProperty } from '@nestjs/swagger';
import { PRIORITIES, type Priority } from '../../../common/priority.js';
import { GOAL_STATUSES, type GoalStatus } from '../domain/goal-filters.js';
import type {
  GoalDetailsView,
  GoalReadView,
  GoalView,
} from '../application/goal-repository.js';

/** D-03-15: the base Goal shape; Create answers with it, single-Goal reads add `project` (D-03-17). */
export class GoalResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'uuid' })
  projectId!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty({ type: String, nullable: true })
  description!: string | null;

  @ApiProperty({ enum: PRIORITIES })
  priority!: Priority;

  @ApiProperty({ enum: GOAL_STATUSES })
  status!: GoalStatus;

  @ApiProperty()
  archived!: boolean;

  @ApiProperty({ type: 'integer', minimum: 0, maximum: 100 })
  progress!: number;

  @ApiProperty({ type: String, format: 'date', nullable: true })
  deadline!: string | null;

  @ApiProperty({ type: 'integer' })
  version!: number;

  @ApiProperty({ format: 'date-time' })
  createdAt!: Date;

  static from(view: GoalView): GoalResponseDto {
    return Object.assign(new GoalResponseDto(), {
      id: view.id,
      projectId: view.projectId,
      name: view.name,
      description: view.description,
      priority: view.priority,
      status: view.status,
      archived: view.archived,
      progress: view.progress,
      deadline: view.deadline,
      version: view.version,
      createdAt: view.createdAt,
    });
  }
}

export class GoalProjectDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  archived!: boolean;
}

export class GoalDetailsResponseDto extends GoalResponseDto {
  @ApiProperty({ type: GoalProjectDto })
  project!: GoalProjectDto;

  @ApiProperty({
    description:
      'true only for a Goal archived together with its Project (restored by Restore Project); false for one archived on its own and for one not archived',
  })
  archivedWithProject!: boolean;

  static override from(view: GoalDetailsView): GoalDetailsResponseDto {
    return Object.assign(
      new GoalDetailsResponseDto(),
      GoalResponseDto.from(view),
      {
        archivedWithProject: view.archivedWithProject,
        project: {
          id: view.project.id,
          name: view.project.name,
          archived: view.project.archived,
        },
      },
    );
  }
}

/** FR-021, D-03-34: only the Goal by ID read carries `overdue`. */
export class GoalReadResponseDto extends GoalDetailsResponseDto {
  @ApiProperty()
  overdue!: boolean;

  static override from(view: GoalReadView): GoalReadResponseDto {
    return Object.assign(
      new GoalReadResponseDto(),
      GoalDetailsResponseDto.from(view),
      {
        overdue: view.overdue,
      },
    );
  }
}
