import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';
import {
  PROJECT_STATUS_FILTERS,
  type ProjectStatusFilter,
} from '../domain/project-status-filter.js';
import { IsProjectCursor } from './project-cursor.validator.js';

/** Only plain decimal digits become a number; everything else stays a string and fails `is_int`. */
const digitsToNumber = ({ value }: { value: unknown }) =>
  typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : value;

export class ListProjectsQueryDto {
  @ApiPropertyOptional({ enum: PROJECT_STATUS_FILTERS, default: 'active' })
  @IsOptional()
  @IsIn(PROJECT_STATUS_FILTERS)
  status?: ProjectStatusFilter;

  @ApiPropertyOptional({
    type: 'integer',
    minimum: 1,
    maximum: 100,
    default: 100,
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
  @IsProjectCursor()
  cursor?: string;
}
