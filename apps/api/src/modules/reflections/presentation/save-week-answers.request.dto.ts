import { applyDecorators } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsString, Max, Min } from 'class-validator';
import { NoControlCharactersExceptTabAndLineBreaks } from '../../../common/text-fields.js';
import { MaxUtf16Length } from '../../../common/utf16-length.js';
import { MAX_ANSWER_LENGTH } from '../domain/week-answers.js';

/** One answer, taken as sent: never trimmed or converted (BR-031). */
const Answer = (description: string) =>
  applyDecorators(
    ApiProperty({ type: String, maxLength: MAX_ANSWER_LENGTH, description }),
    IsString(),
    NoControlCharactersExceptTabAndLineBreaks(),
    MaxUtf16Length(MAX_ANSWER_LENGTH),
  );

export class SaveWeekAnswersRequestDto {
  @Answer('What went well?')
  wentWell!: string;

  @Answer("What didn't go as planned?")
  didNotGoAsPlanned!: string;

  @Answer('What will I change next week?')
  willChangeNextWeek!: string;

  @ApiProperty({
    type: 'integer',
    minimum: 0,
    maximum: 2147483647,
    description: 'The `version` read; 0 when no answers are stored yet.',
  })
  @IsInt()
  @Min(0)
  @Max(2147483647)
  version!: number;
}
