import { remainingSeconds } from './remaining-seconds';

const now = new Date('2026-11-14T12:00:00.000Z');
const at = (offsetMs: number) => new Date(now.getTime() + offsetMs);

describe('remainingSeconds', () => {
  it.each([
    ['1 ms left', 1, 1],
    ['exactly at the deadline', 0, 0],
    ['1 ms past the deadline', -1, 0],
    ['29 001 ms left', 29_001, 30],
    ['30 000 ms left', 30_000, 30],
  ])('with %s returns %d seconds (AC-4)', (_name, offsetMs, expected) => {
    expect(remainingSeconds(at(offsetMs), now)).toBe(expected);
  });
});
