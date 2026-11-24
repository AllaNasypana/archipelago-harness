import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { Allow, Equals, IsString } from 'class-validator';
import { MaxUtf16Length, MinUtf16Length } from '../../common/utf16-length.js';
import {
  IsEmailAddress,
  MatchesPassword,
  MeetsPasswordPolicy,
  NoControlCharacters,
} from '../../modules/identity/contracts/index.js';

const trimString = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

/** Field rules of D-01-11; lengths are UTF-16 units (C1). */
export class RegisterRequestDto {
  @ApiProperty({ minLength: 2, maxLength: 100 })
  @Transform(trimString)
  @IsString()
  @MinUtf16Length(2)
  @MaxUtf16Length(100)
  @NoControlCharacters()
  fullName!: string;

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

  /** Never trimmed or normalized (ADR-009). */
  @ApiProperty({ minLength: 8, maxLength: 128 })
  @IsString()
  @MinUtf16Length(8)
  @MaxUtf16Length(128)
  @MeetsPasswordPolicy()
  password!: string;

  @ApiProperty({ description: 'Must equal `password` exactly.' })
  @IsString()
  @MatchesPassword()
  passwordConfirmation!: string;

  @ApiProperty({ enum: [true] })
  @Equals(true)
  acceptTerms!: true;

  @ApiPropertyOptional({
    type: String,
    description:
      'IANA time zone; anything `Intl` does not accept as a name is stored as UTC.',
  })
  @Allow()
  timeZone?: unknown;

  @ApiPropertyOptional({
    type: String,
    enum: ['en', 'uk'],
    description: 'Language of the verification email; anything else is en.',
  })
  @Allow()
  locale?: unknown;
}
