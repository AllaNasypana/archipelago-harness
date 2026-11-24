import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Allow, IsString, Matches } from 'class-validator';
import { MaxUtf16Length, MinUtf16Length } from '../../common/utf16-length.js';

// Machine values made by the BFF: never trimmed or normalized, lengths in UTF-16 units.
const CODE_PATTERN = /^[\x21-\x7E]+$/;
const CODE_VERIFIER_PATTERN = /^[A-Za-z0-9\-._~]{43,128}$/;
const NONCE_PATTERN = /^[A-Za-z0-9\-._~]{22,128}$/;

export class GoogleSignInRequestDto {
  @ApiProperty({
    minLength: 1,
    maxLength: 2048,
    pattern: CODE_PATTERN.source,
    description: 'Authorization code from Google; opaque.',
  })
  @IsString()
  @MinUtf16Length(1)
  @MaxUtf16Length(2048)
  @Matches(CODE_PATTERN)
  code!: string;

  @ApiProperty({
    minLength: 43,
    maxLength: 128,
    pattern: CODE_VERIFIER_PATTERN.source,
    description: 'PKCE `code_verifier` (RFC 7636 §4.1).',
  })
  @IsString()
  @Matches(CODE_VERIFIER_PATTERN)
  codeVerifier!: string;

  @ApiProperty({
    pattern: NONCE_PATTERN.source,
    description:
      'The nonce the BFF sent to Google; must equal the ID token `nonce`.',
  })
  @IsString()
  @Matches(NONCE_PATTERN)
  nonce!: string;

  @ApiPropertyOptional({
    type: String,
    description:
      'IANA time zone for a new account; anything `Intl` does not accept as a name is stored as UTC.',
  })
  @Allow()
  timeZone?: unknown;

  @ApiPropertyOptional({
    type: String,
    enum: ['en', 'uk'],
    description: 'Language of the outbox event; anything else is en.',
  })
  @Allow()
  locale?: unknown;
}
