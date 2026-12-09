import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';
import { digitsToNumber } from '../../../common/digits-to-number.js';
import { IsContributionCursor } from './contribution-cursor.validator.js';
import { ContributionFilterQueryDto } from './contribution-filter.query.dto.js';

export class ListContributionsQueryDto extends ContributionFilterQueryDto {
  @ApiPropertyOptional({
    type: 'integer',
    minimum: 1,
    maximum: 100,
    default: 25,
  })
  @Transform(digitsToNumber)
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;

  @ApiPropertyOptional({
    description: 'Opaque `nextCursor` of the previous page.',
  })
  @IsOptional()
  @IsContributionCursor()
  cursor?: string;
}
