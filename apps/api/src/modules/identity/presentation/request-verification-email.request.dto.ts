import { ApiPropertyOptional } from '@nestjs/swagger';
import { Allow } from 'class-validator';

export class RequestVerificationEmailDto {
  @ApiPropertyOptional({
    type: String,
    enum: ['en', 'uk'],
    description: 'Language of the verification email; anything else is en.',
  })
  @Allow()
  locale?: unknown;
}
