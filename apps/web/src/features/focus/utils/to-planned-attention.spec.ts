import { toPlannedAttention } from './to-planned-attention';

describe('toPlannedAttention (US-06-02-web AC-3)', () => {
  it.each([
    ['50', 50],
    [' 7 ', 7],
    ['050', 50],
    ['0', 0],
    ['100', 100],
  ])('turns the whole number text %j into the integer %i (AC-3)', (text, expected) => {
    expect(toPlannedAttention(text)).toBe(expected);
  });

  it.each(['', '   ', '0.5', '5%', 'abc', '-3', '+3', '1e2', '٣', '5 5', '１２'])(
    'returns the text %j as typed (AC-3)',
    (text) => {
      expect(toPlannedAttention(text)).toBe(text);
    },
  );
});
