import { deviationTone } from './deviation-tone';

describe('deviationTone (AC-1)', () => {
  it.each([
    [15, 'text-info'],
    [1, 'text-info'],
    [0.05, 'text-info'],
    [100 / 3, 'text-info'],
    [-1, 'text-warning-text'],
    [-10, 'text-warning-text'],
    [-0.05, 'text-warning-text'],
    [-100 / 3, 'text-warning-text'],
    [0, 'text-muted-foreground'],
    [0.04, 'text-muted-foreground'],
    [-0.04, 'text-muted-foreground'],
  ])('tones %d as %s (AC-1)', (value, tone) => {
    expect(deviationTone(value).split(' ')).toContain(tone);
  });

  it('takes a muted value to the foreground on a hovered row (AC-1)', () => {
    expect(deviationTone(0).split(' ')).toContain('group-hover:text-foreground');
  });
});
