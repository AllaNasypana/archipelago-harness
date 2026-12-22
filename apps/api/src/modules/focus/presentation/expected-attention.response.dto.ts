import { ApiProperty } from '@nestjs/swagger';

export class ExpectedAttentionItemResponseDto {
  @ApiProperty({ format: 'uuid' })
  goalId!: string;

  @ApiProperty({ type: 'integer' })
  expectedAttention!: number;
}

/** The recommended share of each chosen Goal, in request order (BR-023, D-06-15). */
export class ExpectedAttentionResponseDto {
  @ApiProperty({ type: () => [ExpectedAttentionItemResponseDto] })
  items!: ExpectedAttentionItemResponseDto[];

  static from(
    items: { goalId: string; expectedAttention: number }[],
  ): ExpectedAttentionResponseDto {
    return Object.assign(new ExpectedAttentionResponseDto(), {
      items: items.map(({ goalId, expectedAttention }) =>
        Object.assign(new ExpectedAttentionItemResponseDto(), {
          goalId,
          expectedAttention,
        }),
      ),
    });
  }
}
