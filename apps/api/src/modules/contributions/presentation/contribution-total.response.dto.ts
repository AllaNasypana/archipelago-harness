import { ApiProperty } from '@nestjs/swagger';
import type { ContributionTotal } from '../application/get-contribution-total.js';

export class ContributionTotalResponseDto {
  @ApiProperty({
    type: String,
    format: 'date',
    nullable: true,
    description: 'The first day applied; `null` when only `to` was given.',
  })
  from!: string | null;

  @ApiProperty({
    type: String,
    format: 'date',
    nullable: true,
    description: 'The last day applied; `null` when only `from` was given.',
  })
  to!: string | null;

  @ApiProperty({ type: Number, minimum: 0 })
  totalMinutes!: number;

  @ApiProperty({ type: Number, minimum: 0 })
  count!: number;

  static from(total: ContributionTotal): ContributionTotalResponseDto {
    return Object.assign(new ContributionTotalResponseDto(), total);
  }
}
