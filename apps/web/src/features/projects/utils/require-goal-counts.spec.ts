// @vitest-environment node
import { redirectIfSessionEnded } from '@/features/auth';
import { countGoals } from '@/lib/api/count-goals';
import { requireGoalCounts } from './require-goal-counts';

vi.mock('@/lib/api/count-goals', () => ({ countGoals: vi.fn() }));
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

const read = vi.mocked(countGoals);
const SESSION_CODES = ['session_invalid', 'session_expired'];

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

describe('requireGoalCounts', () => {
  it('returns a Map of projectId to goalCount (AC-1)', async () => {
    read.mockResolvedValue({
      ok: true,
      data: [
        { projectId: 'p-1', goalCount: 3 },
        { projectId: 'p-2', goalCount: 1 },
      ],
    });

    const counts = await requireGoalCounts('uk');

    expect(counts).toBeInstanceOf(Map);
    expect(counts?.get('p-1')).toBe(3);
    expect(counts?.get('p-2')).toBe(1);
    expect(counts?.get('p-3')).toBeUndefined();
  });

  it('returns an empty Map, not null, for no counts (AC-1)', async () => {
    read.mockResolvedValue({ ok: true, data: [] });

    const counts = await requireGoalCounts('en');

    expect(counts).toBeInstanceOf(Map);
    expect(counts?.size).toBe(0);
  });

  it.each(SESSION_CODES)('lets the session redirect of %s propagate (AC-3)', async (code) => {
    fail(401, code);

    await expect(requireGoalCounts('en')).rejects.toThrow('NEXT_REDIRECT');
    expect(redirectIfSessionEnded).toHaveBeenCalledWith('en', code);
  });

  it.each([
    [500, 'unexpected'],
    [403, 'forbidden'],
  ])('returns null for %i %s (AC-3)', async (status, code) => {
    fail(status, code);

    expect(await requireGoalCounts('en')).toBeNull();
  });

  it('shares one adapter call between two callers in one render (AC-1)', async () => {
    read.mockResolvedValue({ ok: true, data: [] });

    await Promise.all([requireGoalCounts('en'), requireGoalCounts('en')]);

    expect(read).toHaveBeenCalledTimes(1);
  });
});
