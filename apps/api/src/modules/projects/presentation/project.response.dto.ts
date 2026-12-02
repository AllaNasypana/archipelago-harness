import { ApiProperty } from '@nestjs/swagger';
import type { ProjectView } from '../application/project-repository.js';
import { PRIORITIES, type Priority } from '../../../common/priority.js';

/** D-02-10: the one Project shape of every Project endpoint. */
export class ProjectResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty({ type: String, nullable: true })
  description!: string | null;

  @ApiProperty({ enum: PRIORITIES })
  priority!: Priority;

  @ApiProperty({ enum: ['active', 'archived'] })
  status!: 'active' | 'archived';

  @ApiProperty({ type: 'integer' })
  version!: number;

  @ApiProperty({ format: 'date-time' })
  createdAt!: Date;

  static from(view: ProjectView): ProjectResponseDto {
    return Object.assign(new ProjectResponseDto(), view);
  }
}
