import { ApiProperty } from '@nestjs/swagger';

export class SignInResponseDto {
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
