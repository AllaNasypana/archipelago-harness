import { ApiProperty, PickType } from '@nestjs/swagger';
import { IsInt, Max, Min } from 'class-validator';
import { CreateContributionRequestDto } from './create-contribution.request.dto.js';

/** The editable fields share `CreateContributionRequestDto`'s rules; `version` is the optimistic-concurrency token (ADR-012). */
export class UpdateContributionRequestDto extends PickType(
  CreateContributionRequestDto,
  ['date', 'durationMinutes', 'note'] as const,
) {
  @ApiProperty({ minimum: 1, maximum: 2147483647 })
  @IsInt()
  @Min(1)
  @Max(2147483647)
  version!: number;
}
