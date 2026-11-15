// @vitest-environment node
import { needsRenewal } from './renewal';

const now = new Date('2026-11-15T10:00:00.000Z');
const ahead = (ms: number) => new Date(now.getTime() + ms);

describe('needsRenewal', () => {
  it.each([
    ['an unknown expiry (null)', null, true],
    ['exactly 30 000 ms left', ahead(30_000), false],
    ['29 999 ms left', ahead(29_999), true],
    ['30 001 ms left', ahead(30_001), false],
    ['0 ms left', ahead(0), true],
    ['an expiry in the past', ahead(-1), true],
    ['15 minutes left', ahead(900_000), false],
  ])('%s (AC-1)', (_name, expiresAt, expected) => {
    expect(needsRenewal(expiresAt, now)).toBe(expected);
  });
});
