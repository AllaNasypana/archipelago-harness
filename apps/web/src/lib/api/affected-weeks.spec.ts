// @vitest-environment node
import { parseAffectedWeeks } from './affected-weeks';

const A = { weekStart: '2026-11-23', weekEnd: '2026-11-29' };
const B = { weekStart: '2026-11-30', weekEnd: '2026-12-06' };

describe('parseAffectedWeeks (US-06-21-web AC-1, AC-2)', () => {
  it('returns the Weeks in the api order (AC-1)', () => {
    expect(parseAffectedWeeks([B, A])).toEqual([B, A]);
  });

  it('returns an empty list for an empty array (AC-1)', () => {
    expect(parseAffectedWeeks([])).toEqual([]);
  });

  it('keeps only weekStart and weekEnd of a Week (AC-1)', () => {
    expect(parseAffectedWeeks([{ ...A, extra: true }])).toEqual([A]);
  });

  it.each([
    ['null', null],
    ['text', 'x'],
    ['an object', { weeks: [A] }],
    ['a null item', [A, null]],
    ['a text item', ['2026-11-23']],
    ['an item with no weekEnd', [{ weekStart: '2026-11-23' }]],
    ['an item with no weekStart', [{ weekEnd: '2026-11-29' }]],
    ['a numeric weekStart', [{ weekStart: 20261123, weekEnd: '2026-11-29' }]],
    ['a weekEnd that is not a date shape', [{ weekStart: '2026-11-23', weekEnd: '29.11.2026' }]],
    ['a weekStart with a time', [{ weekStart: '2026-11-23T00:00:00Z', weekEnd: '2026-11-29' }]],
  ])('returns null for %s (AC-1)', (_name, value) => {
    expect(parseAffectedWeeks(value)).toBeNull();
  });
});
