// @vitest-environment node
import { redirectIfSessionEnded } from '@/features/auth';
import { hasAnyGoal } from '@/lib/api/list-goals';
import { requireHasAnyGoal } from './require-has-any-goal';

vi.mock('@/lib/api/list-goals', () => ({ hasAnyGoal: vi.fn() }));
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

const read = vi.mocked(hasAnyGoal);
const SESSION_CODES = ['session_invalid', 'session_expired', 'session_missing'];

beforeEach(() => {
  memo.clear();
  read.mockReset();
  vi.mocked(redirectIfSessionEnded)
    .mockReset()
    .mockImplementation(async (_locale, code) => {
      if (SESSION_CODES.includes(code)) throw new Error('NEXT_REDIRECT');
    });
});

describe('requireHasAnyGoal', () => {
  it.each([true, false])('returns %s as read (AC-5)', async (value) => {
    read.mockResolvedValue({ ok: true, data: value });

    expect(await requireHasAnyGoal('en')).toBe(value);
  });

  it('returns null when the read failed (AC-5)', async () => {
    read.mockResolvedValue({ ok: false, status: 500, error: { code: 'unexpected' } });

    expect(await requireHasAnyGoal('en')).toBeNull();
  });

  it.each(SESSION_CODES)('lets the session redirect of %s propagate (AC-5)', async (code) => {
    read.mockResolvedValue({ ok: false, status: 401, error: { code } });

    await expect(requireHasAnyGoal('uk')).rejects.toThrow('NEXT_REDIRECT');
    expect(redirectIfSessionEnded).toHaveBeenCalledWith('uk', code);
  });

  it('shares one read between two callers in one render (AC-5)', async () => {
    read.mockResolvedValue({ ok: true, data: true });

    await Promise.all([requireHasAnyGoal('en'), requireHasAnyGoal('en')]);

    expect(read).toHaveBeenCalledTimes(1);
  });
});
