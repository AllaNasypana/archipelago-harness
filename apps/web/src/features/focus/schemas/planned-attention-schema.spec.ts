import { weeklyPlanVectors } from '@archipelago/shared/validation-vectors';
import { plannedAttentionSchema } from './planned-attention-schema';

const { accept, reject } = weeklyPlanVectors.plannedAttention;

describe('plannedAttentionSchema (US-06-04-web AC-1, ADR-004)', () => {
  it.each(accept.map(({ value, note }) => [value, note] as const))(
    'accepts the vector %j (%s) typed as text and returns the integer (AC-1)',
    (value) => {
      expect(plannedAttentionSchema.safeParse(String(value))).toMatchObject({
        success: true,
        data: value,
      });
    },
  );

  it.each(reject.map(({ value, note }) => [value, note] as const))(
    'rejects the vector %j (%s) typed as text with planned_attention_range (AC-1)',
    (value) => {
      const result = plannedAttentionSchema.safeParse(String(value));

      expect(result.success).toBe(false);
      expect(result.error?.issues.map((issue) => issue.message)).toEqual([
        'planned_attention_range',
      ]);
    },
  );

  it.each([
    [' 7 ', 7],
    ['050', 50],
    ['100', 100],
    ['1', 1],
  ])('trims the text and reads %j as %i (AC-1)', (text, expected) => {
    expect(plannedAttentionSchema.safeParse(text)).toMatchObject({ success: true, data: expected });
  });

  it.each(['', '   ', '0', '101', '0.5', '5%', 'abc', '-3', '+3', '1e2', '٣', '5 5', '１２'])(
    'rejects the text %j (AC-1)',
    (text) => {
      expect(plannedAttentionSchema.safeParse(text).success).toBe(false);
    },
  );
});
