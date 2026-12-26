import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsString, Matches, Max, Min } from 'class-validator';
import { REVIEW_VERSION_PATTERN } from '../../modules/reflections/contracts/index.js';

/** What the user confirmed: the versions of the review and of the answers, as read. */
export class FinalizeWeekRequestDto {
  @ApiProperty({
    pattern: REVIEW_VERSION_PATTERN.source,
    description: 'The `reviewVersion` of the week review that was confirmed.',
  })
  @IsString()
  @Matches(REVIEW_VERSION_PATTERN)
  reviewVersion!: string;

  @ApiProperty({
    type: 'integer',
    minimum: 0,
    maximum: 2147483647,
    description:
      'The `version` of the answers that were confirmed; 0 when none were saved.',
  })
  @IsInt()
  @Min(0)
  @Max(2147483647)
  answersVersion!: number;
}
