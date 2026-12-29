import { ApiProperty } from '@nestjs/swagger';
import type { StoredAnswers } from '../application/reflection-answers-repository.js';

/** The answers of a past week as stored (FR-042). */
export class WeekAnswersResponseDto {
  @ApiProperty()
  wentWell!: string;

  @ApiProperty()
  didNotGoAsPlanned!: string;

  @ApiProperty()
  willChangeNextWeek!: string;

  @ApiProperty({
    type: 'integer',
    minimum: 0,
    description: '0 when no answers are stored yet.',
  })
  version!: number;

  static from(answers: StoredAnswers): WeekAnswersResponseDto {
    return Object.assign(new WeekAnswersResponseDto(), answers);
  }
}
