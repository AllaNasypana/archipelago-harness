import { ApiProperty } from '@nestjs/swagger';

/** The same body as sign-in, so the BFF can start a session without a second call (REG-04). */
export class RegisterResponseDto {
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
}
