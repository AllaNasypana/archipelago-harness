import { formatPercentagePoints } from '@/features/i18n';
import { deviationTone } from './deviation-tone';

describe('deviationTone (AC-1)', () => {
  it.each([
    [15, 'text-info', '+'],
    [0.05, 'text-info', '+'],
    [100 / 3, 'text-info', '+'],
    [-10, 'text-warning-text', '−'],
    [-0.05, 'text-warning-text', '−'],
    [-100 / 3, 'text-warning-text', '−'],
    [0, 'text-muted-foreground', '0'],
    [0.04, 'text-muted-foreground', '0'],
    [-0.04, 'text-muted-foreground', '0'],
  ])('tones %d as %s, as its shown sign says (AC-1)', (value, tone, first) => {
    expect(deviationTone(value).split(' ')).toContain(tone);
    for (const locale of ['en', 'uk'] as const) {
      expect(formatPercentagePoints(locale, value)[0]).toBe(first);
    }
  });

  it('takes a muted value to the foreground on a hovered row (AC-1)', () => {
    expect(deviationTone(0).split(' ')).toContain('group-hover:text-foreground');
  });
});
