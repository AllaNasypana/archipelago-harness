import { ExpectedAttentionResponseDto } from './expected-attention.response.dto.js';

const A = '1c2d3e4f-8a6f-4c52-9b1a-2f7f2d0a1c22';
const B = '2c2d3e4f-8a6f-4c52-9b1a-2f7f2d0a1c22';
const plain = (dto: object): unknown => JSON.parse(JSON.stringify(dto));

describe('ExpectedAttentionResponseDto.from (US-06-05-api AC-1, AC-2)', () => {
  it('maps the items in order to exactly `goalId` and `expectedAttention` (AC-1)', () => {
    const dto = ExpectedAttentionResponseDto.from([
      { goalId: B, expectedAttention: 27 },
      { goalId: A, expectedAttention: 73 },
    ]);

    expect(plain(dto)).toEqual({
      items: [
        { goalId: B, expectedAttention: 27 },
        { goalId: A, expectedAttention: 73 },
      ],
    });
    expect(Object.keys(dto)).toEqual(['items']);
    expect(dto.items.map((item) => Object.keys(item).sort())).toEqual([
      ['expectedAttention', 'goalId'],
      ['expectedAttention', 'goalId'],
    ]);
  });

  it('keeps a whole percent of one Goal as 100 (AC-2)', () => {
    expect(
      plain(
        ExpectedAttentionResponseDto.from([
          { goalId: A, expectedAttention: 100 },
        ]),
      ),
    ).toEqual({ items: [{ goalId: A, expectedAttention: 100 }] });
  });
});
