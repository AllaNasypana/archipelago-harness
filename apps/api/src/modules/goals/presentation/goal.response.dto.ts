import { ApiProperty } from '@nestjs/swagger';
import { PRIORITIES, type Priority } from '../../../common/priority.js';
import type { GoalView } from '../application/goal-repository.js';

/** D-03-15: the one Goal shape of every Goal endpoint. */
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

  @ApiProperty({ enum: ['active', 'completed'] })
  status!: 'active' | 'completed';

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
    return Object.assign(new GoalResponseDto(), view);
  }
}
