import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';
import { digitsToNumber } from '../../../common/digits-to-number.js';
import { IsProgressEventCursor } from './goal-progress-event-cursor.validator.js';

export class ListGoalProgressEventsQueryDto {
  @ApiPropertyOptional({
    type: 'integer',
    minimum: 1,
    maximum: 100,
    default: 10,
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
  @IsProgressEventCursor()
  cursor?: string;
}
