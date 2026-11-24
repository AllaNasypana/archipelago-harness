import { ApiProperty } from '@nestjs/swagger';

/** The sign-in credentials plus whether this call created the account (GOOG-06). */
export class GoogleSignInResponseDto {
  @ApiProperty({ description: 'HS256 JWT' })
  accessToken!: string;

  @ApiProperty({ format: 'date-time' })
  accessTokenExpiresAt!: string;

  @ApiProperty({ description: 'Opaque; only its SHA-256 is stored' })
  refreshToken!: string;

  @ApiProperty({
    format: 'date-time',
    description: 'Absolute session deadline',
  })
  sessionExpiresAt!: string;

  @ApiProperty({
    description: '`true` only when this call created the account.',
  })
  isNewAccount!: boolean;
}
