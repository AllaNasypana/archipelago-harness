import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsUUID } from 'class-validator';
import { ContributionFilterQueryDto } from './contribution-filter.query.dto.js';

export class GetContributionTotalQueryDto extends ContributionFilterQueryDto {
  @ApiPropertyOptional({
    format: 'uuid',
    description:
      'A Contribution to leave out of the total (Edit counts the entry with its new values).',
  })
  @IsOptional()
  @IsUUID()
  excludeId?: string;
}
