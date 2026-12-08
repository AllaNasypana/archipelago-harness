import { ApiProperty } from '@nestjs/swagger';
import type { ContributionView } from '../application/create-contribution.js';

/** The Contribution as the API answers it; `requestId` stays inside (ADR-016 §3). */
export class ContributionResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'uuid' })
  goalId!: string;

  @ApiProperty({ format: 'uuid' })
  projectId!: string;

  @ApiProperty({ type: String, format: 'date' })
  date!: string;

  @ApiProperty({ type: 'integer', minimum: 1, maximum: 1440 })
  durationMinutes!: number;

  @ApiProperty({ type: String, nullable: true })
  note!: string | null;

  @ApiProperty({ type: 'integer' })
  version!: number;

  static from(view: ContributionView): ContributionResponseDto {
    return Object.assign(new ContributionResponseDto(), {
      id: view.id,
      goalId: view.goalId,
      projectId: view.projectId,
      date: view.date,
      durationMinutes: view.durationMinutes,
      note: view.note,
      version: view.version,
    });
  }
}
