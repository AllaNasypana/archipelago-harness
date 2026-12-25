import { ApiProperty } from '@nestjs/swagger';
import { pageOf } from '../../../common/page.js';
import type {
  PastWeekItem,
  PastWeekPage,
} from '../application/list-past-weeks.js';
import {
  REFLECTION_STATUSES,
  type ReflectionStatus,
} from '../domain/reflection-status.js';

export class PastWeekResponseDto {
  @ApiProperty({ format: 'date', description: 'Monday, `YYYY-MM-DD`.' })
  weekStart!: string;

  @ApiProperty({ format: 'date', description: 'Sunday, `YYYY-MM-DD`.' })
  weekEnd!: string;

  @ApiProperty({ description: 'IANA zone fixed for the week.' })
  timeZone!: string;

  @ApiProperty({ type: String, enum: REFLECTION_STATUSES })
  status!: ReflectionStatus;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    description: 'UTC, ms precision; `null` while pending.',
  })
  finalizedAt!: string | null;

  static from(item: PastWeekItem): PastWeekResponseDto {
    return Object.assign(new PastWeekResponseDto(), {
      weekStart: item.weekStart,
      weekEnd: item.weekEnd,
      timeZone: item.timeZone,
      status: item.status,
      finalizedAt: item.finalizedAt?.toISOString() ?? null,
    });
  }
}

export class PastWeekPageResponseDto extends pageOf(
  PastWeekResponseDto,
  'PastWeekPageResponseDto',
) {
  @ApiProperty({
    format: 'date',
    description: 'Sunday of the first week of use, `YYYY-MM-DD`.',
  })
  firstWeekEnd!: string;

  static from(page: PastWeekPage): PastWeekPageResponseDto {
    return Object.assign(new PastWeekPageResponseDto(), {
      items: page.items.map((item) => PastWeekResponseDto.from(item)),
      nextCursor: page.nextCursor,
      firstWeekEnd: page.firstWeekEnd,
    });
  }
}
