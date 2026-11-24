import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { Allow, IsString } from 'class-validator';
import { MaxUtf16Length } from '../../../common/utf16-length.js';
import { IsEmailAddress } from './account-field.validators.js';

const trimString = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class RequestPasswordResetDto {
  @ApiProperty({
    maxLength: 254,
    pattern:
      "^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$",
  })
  @Transform(trimString)
  @IsString()
  @IsEmailAddress()
  @MaxUtf16Length(254)
  email!: string;

  @ApiPropertyOptional({
    type: String,
    enum: ['en', 'uk'],
    description: 'Language of the reset email; anything else is en.',
  })
  @Allow()
  locale?: unknown;
}
