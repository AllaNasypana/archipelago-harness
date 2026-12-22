import { ApiProperty, PickType } from '@nestjs/swagger';
import type { WeeklyPlanVersionsRead } from '../application/weekly-plan-assembler.js';
import {
  SNAPSHOT_FIELDS,
  snapshotOf,
  WeeklyPlanVersionResponseDto,
} from './weekly-plan.response.dto.js';

/** One confirmed version as a whole read-only snapshot (BR-020, D41). */
export class WeeklyPlanVersionItemResponseDto extends PickType(
  WeeklyPlanVersionResponseDto,
  SNAPSHOT_FIELDS,
) {
  @ApiProperty({ type: 'integer', minimum: 1, example: 1 })
  number!: number;

  @ApiProperty({ description: 'The Original Plan: version 1 (BR-020).' })
  original!: boolean;

  @ApiProperty({ description: 'The Current version of the plan (BR-020).' })
  current!: boolean;
}

/** Every version of a week's plan, newest first; `version` is 0 without a plan (D-06-20). */
export class WeeklyPlanVersionsResponseDto {
  @ApiProperty({
    type: String,
    example: '2026-03-16',
    pattern: '^\\d{4}-\\d{2}-\\d{2}$',
  })
  weekStart!: string;

  @ApiProperty({ type: String, example: 'Europe/Kyiv' })
  timeZone!: string;

  @ApiProperty({
    type: 'integer',
    minimum: 0,
    example: 2,
    description: 'The Current version number; 0 for No Confirmed Plan.',
  })
  version!: number;

  @ApiProperty({ type: () => [WeeklyPlanVersionItemResponseDto] })
  items!: WeeklyPlanVersionItemResponseDto[];

  static from(read: WeeklyPlanVersionsRead): WeeklyPlanVersionsResponseDto {
    return Object.assign(new WeeklyPlanVersionsResponseDto(), {
      weekStart: read.weekStart,
      timeZone: read.timeZone,
      version: read.version,
      items: read.versions.map((version) => ({
        number: version.number,
        original: version.original,
        current: version.current,
        ...snapshotOf(version),
      })),
    });
  }
}
