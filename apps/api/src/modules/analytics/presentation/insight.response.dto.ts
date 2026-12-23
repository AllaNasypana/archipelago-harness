import { ApiProperty } from '@nestjs/swagger';

export class MissingActivityInsightResponseDto {
  @ApiProperty({ type: String, enum: ['missing_activity'] })
  kind!: 'missing_activity';
}

export class UnderallocatedPlanInsightResponseDto {
  @ApiProperty({ type: String, enum: ['underallocated_plan'] })
  kind!: 'underallocated_plan';

  @ApiProperty({
    type: 'integer',
    minimum: 1,
    maximum: 99,
    description: '100 minus the Planned Attention total of the version.',
  })
  unallocated!: number;
}

export class UnplannedAttentionInsightResponseDto {
  @ApiProperty({ type: String, enum: ['unplanned_attention'] })
  kind!: 'unplanned_attention';

  @ApiProperty({
    type: Number,
    description: "The version's unrounded Unplanned share, above 0.",
  })
  unplanned!: number;
}

export class DeviationInsightResponseDto {
  @ApiProperty({ type: String, enum: ['deviation'] })
  kind!: 'deviation';

  @ApiProperty({ type: String, format: 'uuid' })
  goalId!: string;

  @ApiProperty({ type: 'integer', minimum: 1, maximum: 100 })
  plannedAttention!: number;

  @ApiProperty({ type: Number, description: 'Unrounded Actual share.' })
  actual!: number;

  @ApiProperty({
    type: Number,
    description:
      'Unrounded `actual − plannedAttention` in percentage points, at least 10 either way.',
  })
  deviation!: number;
}
