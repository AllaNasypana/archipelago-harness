import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsUUID,
} from 'class-validator';
import { MAX_FOCUS_GOALS, MIN_FOCUS_GOALS } from '../domain/weekly-plan.js';

/** Equal UUIDs are equal whatever their letter case; a non-string is kept for `is_uuid`. */
const lowerCased = (item: unknown): unknown =>
  typeof item === 'string' ? item.toLowerCase() : item;

export class ExpectedAttentionQueryDto {
  @ApiProperty({
    type: [String],
    format: 'uuid',
    minItems: MIN_FOCUS_GOALS,
    maxItems: MAX_FOCUS_GOALS,
    description: 'In plan order; distinct Goals.',
  })
  @Transform(({ value }: { value: unknown }) => {
    if (typeof value === 'string') return [value.toLowerCase()];
    return Array.isArray(value) ? value.map(lowerCased) : value;
  })
  @IsArray()
  @ArrayMinSize(MIN_FOCUS_GOALS)
  @ArrayMaxSize(MAX_FOCUS_GOALS)
  @ArrayUnique()
  @IsUUID(undefined, { each: true })
  goalId!: string[];
}
