import { contributionVectors } from '@archipelago/shared/validation-vectors';
import { splitMinutes } from '@/lib/utils/split-minutes';
import { toDurationMinutes } from './to-duration-minutes';

/** A vector number as the two texts a user types; a fraction or a negative stays raw text in Hours. */
function typed(value: number): [string, string] {
  if (!Number.isInteger(value) || value < 0) return [String(value), '0'];
  const { hours, minutes } = splitMinutes(value);
  return [String(hours), String(minutes)];
}

describe('toDurationMinutes shared vectors (AC-2, ADR-004)', () => {
  it.each(contributionVectors.durationMinutes.accept.map((v) => [v.note, v.value] as const))(
    'accepts the vector "%s" as Hours and Minutes (AC-2)',
    (_note, value) => {
      const [hours, minutes] = typed(value);

      expect(toDurationMinutes(hours, minutes)).toEqual({ ok: true, minutes: value });
    },
  );

  it.each(contributionVectors.durationMinutes.reject.map((v) => [v.note, v.value] as const))(
    'rejects the vector "%s" with duration_range (AC-2)',
    (_note, value) => {
      const [hours, minutes] = typed(value);

      expect(toDurationMinutes(hours, minutes)).toEqual({ ok: false, code: 'duration_range' });
    },
  );
});

describe('toDurationMinutes oracle (AC-2, C4)', () => {
  it.each([
    ['2', '', 120],
    ['', '30', 30],
    ['24', '00', 1440],
    ['0', '1', 1],
    [' 2 ', ' 30 ', 150],
    ['  ', '45', 45],
  ])('turns %j hours and %j minutes into %d minutes', (hours, minutes, total) => {
    expect(toDurationMinutes(hours, minutes)).toEqual({ ok: true, minutes: total });
  });

  it.each([
    ['24', '01'],
    ['0', ''],
    ['', ''],
    ['2.5', '0'],
    ['1a', '0'],
    ['-1', '0'],
    ['25', '60'],
    ['1', '5x'],
    ['1', '-5'],
    ['99', '0'],
  ])('refuses %j hours and %j minutes with duration_range', (hours, minutes) => {
    expect(toDurationMinutes(hours, minutes)).toEqual({ ok: false, code: 'duration_range' });
  });

  it.each([
    ['1', '60'],
    ['0', '60'],
    ['2', '99'],
  ])('refuses %j hours and %j minutes with minutes_range', (hours, minutes) => {
    expect(toDurationMinutes(hours, minutes)).toEqual({ ok: false, code: 'minutes_range' });
  });
});
