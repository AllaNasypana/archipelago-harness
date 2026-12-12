import { ApiProperty } from '@nestjs/swagger';
import { pageOf } from '../../../common/page.js';
import type {
  ProgressEventItem,
  ProgressEventPage,
} from '../application/list-goal-progress-events.js';

export class GoalProgressEventResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ type: 'integer', minimum: 0, maximum: 100 })
  previousProgress!: number;

  @ApiProperty({ type: 'integer', minimum: 0, maximum: 100 })
  newProgress!: number;

  @ApiProperty({ type: String, nullable: true })
  note!: string | null;

  @ApiProperty({ format: 'date-time', description: 'UTC, ms precision.' })
  occurredAt!: string;

  @ApiProperty({
    format: 'date',
    description: 'Monday of the Event week, `YYYY-MM-DD`.',
  })
  weekStart!: string;

  @ApiProperty({ description: 'IANA zone that owns `occurredAt`.' })
  timeZone!: string;

  @ApiProperty({ description: 'The Event week is finalized.' })
  finalized!: boolean;

  static from(item: ProgressEventItem): GoalProgressEventResponseDto {
    return Object.assign(new GoalProgressEventResponseDto(), {
      id: item.id,
      previousProgress: item.previousProgress,
      newProgress: item.newProgress,
      note: item.note,
      occurredAt: item.occurredAt.toISOString(),
      weekStart: item.weekStart,
      timeZone: item.timeZone,
      finalized: item.finalized,
    });
  }
}

export class GoalProgressEventPageResponseDto extends pageOf(
  GoalProgressEventResponseDto,
  'GoalProgressEventPageResponseDto',
) {
  @ApiProperty({
    type: 'integer',
    minimum: 0,
    description: 'All Events of the Goal, whatever the cursor.',
  })
  totalCount!: number;

  static from(page: ProgressEventPage): GoalProgressEventPageResponseDto {
    return Object.assign(new GoalProgressEventPageResponseDto(), {
      items: page.items.map((item) => GoalProgressEventResponseDto.from(item)),
      nextCursor: page.nextCursor,
      totalCount: page.totalCount,
    });
  }
}
