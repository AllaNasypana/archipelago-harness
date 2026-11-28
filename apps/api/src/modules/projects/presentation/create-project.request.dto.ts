import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString } from 'class-validator';
import { normalizeName } from '../../../common/name.js';
import {
  MaxUtf16Length,
  MinUtf16Length,
} from '../../../common/utf16-length.js';
import { NoControlCharacters } from '../../identity/contracts/index.js';
import { PRIORITIES, type Priority } from '../domain/priority.js';
import { NoControlCharactersExceptTabAndLineBreaks } from './project-field.validators.js';

/** `""` after trimming is no description (PRJ-BR-010). */
const trimToNull = ({ value }: { value: unknown }) => {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed;
};

/** Field rules of PRJ-BR-008, PRJ-BR-010, PRJ-BR-011; lengths are UTF-16 units, checked after normalization (ADR-015). */
export class CreateProjectRequestDto {
  @ApiProperty({ minLength: 2, maxLength: 100 })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? normalizeName(value) : value,
  )
  @IsString()
  @NoControlCharacters()
  @MinUtf16Length(2)
  @MaxUtf16Length(100)
  name!: string;

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 1000 })
  @Transform(trimToNull)
  @IsOptional()
  @IsString()
  @NoControlCharactersExceptTabAndLineBreaks()
  @MaxUtf16Length(1000)
  description?: string | null;

  @ApiProperty({ enum: PRIORITIES })
  @IsIn(PRIORITIES)
  priority!: Priority;
}
