// @vitest-environment node
import { redirectIfSessionEnded } from '@/features/auth';
import { getToday } from '@/lib/api/get-today';
import { preloadToday, requireToday, requireTodayWeek } from './require-today';

vi.mock('@/lib/api/get-today', () => ({ getToday: vi.fn() }));
vi.mock('@/features/auth', () => ({ redirectIfSessionEnded: vi.fn() }));

// React `cache` only dedupes inside a server render; this stand-in memoizes by arguments per test.
const memo = vi.hoisted(() => new Map<string, unknown>());
vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react')>()),
  cache:
    <A extends unknown[], R>(fn: (...args: A) => R) =>
    (...args: A): R => {
      const key = JSON.stringify(args);
      if (!memo.has(key)) memo.set(key, fn(...args));
      return memo.get(key) as R;
    },
}));

const read = vi.mocked(getToday);
const SESSION_CODES = ['session_invalid', 'session_expired', 'session_missing'];
const today = { today: '2026-11-28', weekStart: '2026-11-23', weekEnd: '2026-11-29' };

beforeEach(() => {
  memo.clear();
  read.mockReset();
  vi.mocked(redirectIfSessionEnded)
    .mockReset()
    .mockImplementation(async (_locale, code) => {
      if (SESSION_CODES.includes(code)) throw new Error('NEXT_REDIRECT');
    });
});

const fail = (status: number, code: string) =>
  read.mockResolvedValue({ ok: false, status, error: { code } });

describe('requireToday (AC-2, D-04-16)', () => {
  it('returns the api date of an ok result with one getToday call per call (AC-2)', async () => {
    read.mockResolvedValue({ ok: true, data: today });

    expect(await requireToday('uk')).toBe('2026-11-28');
    expect(read).toHaveBeenCalledOnce();
  });

  it.each(SESSION_CODES)('lets the session redirect of %s propagate (AC-2)', async (code) => {
    fail(401, code);

    await expect(requireToday('en')).rejects.toThrow('NEXT_REDIRECT');
    expect(redirectIfSessionEnded).toHaveBeenCalledExactlyOnceWith('en', code);
  });

  it.each([
    [500, 'unexpected'],
    [429, 'rate_limited'],
    [403, 'forbidden'],
  ])('returns null for %i %s, after checking the session (AC-2)', async (status, code) => {
    fail(status, code);

    expect(await requireToday('en')).toBeNull();
    expect(redirectIfSessionEnded).toHaveBeenCalledExactlyOnceWith('en', code);
  });
});

describe('requireTodayWeek (US-04-09-web AC-2, AC-6c)', () => {
  it('returns today and the week bounds of an ok result with one getToday call (AC-2)', async () => {
    read.mockResolvedValue({ ok: true, data: today });

    expect(await requireTodayWeek('uk')).toEqual(today);
    expect(read).toHaveBeenCalledOnce();
  });

  it.each(SESSION_CODES)('lets the session redirect of %s propagate (AC-2)', async (code) => {
    fail(401, code);

    await expect(requireTodayWeek('en')).rejects.toThrow('NEXT_REDIRECT');
    expect(redirectIfSessionEnded).toHaveBeenCalledExactlyOnceWith('en', code);
  });

  it.each([
    [500, 'unexpected'],
    [429, 'rate_limited'],
  ])('returns null for %i %s, after checking the session (AC-6c)', async (status, code) => {
    fail(status, code);

    expect(await requireTodayWeek('en')).toBeNull();
    expect(redirectIfSessionEnded).toHaveBeenCalledExactlyOnceWith('en', code);
  });
});

describe('preloadToday (US-04-11-web AC-5)', () => {
  it('starts the api today read and returns nothing (AC-5)', () => {
    read.mockResolvedValue({ ok: true, data: today });

    expect(preloadToday()).toBeUndefined();

    expect(read).toHaveBeenCalledTimes(1);
  });

  it('lets the later requireToday reuse the same read, with no second call (AC-5)', async () => {
    read.mockResolvedValue({ ok: true, data: today });

    preloadToday();
    const result = await requireToday('en');

    expect(result).toBe('2026-11-28');
    expect(read).toHaveBeenCalledTimes(1);
  });

  it('does not throw when the read failed, and requireToday still answers null (AC-5)', async () => {
    fail(500, 'unexpected');

    expect(() => preloadToday()).not.toThrow();

    expect(await requireToday('en')).toBeNull();
    expect(read).toHaveBeenCalledTimes(1);
  });
});
