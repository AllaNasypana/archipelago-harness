// @vitest-environment node
import { redirectIfSessionEnded } from '@/features/auth';
import { listGoals } from '@/lib/api/list-goals';
import { requireGoals } from './require-goals';

vi.mock('@/lib/api/list-goals', () => ({ listGoals: vi.fn() }));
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

const read = vi.mocked(listGoals);
const goals = [
  {
    id: 'g-1',
    name: 'Run a marathon',
    description: null,
    priority: 'P1',
    status: 'active',
    archived: false,
    progress: 40,
    deadline: null,
    project: { id: 'p-1', name: 'Health Plan', archived: false },
  },
] as const;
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

const fail = (status: number, code: string) =>
  read.mockResolvedValue({ ok: false, status, error: { code } });

describe('requireGoals', () => {
  it('returns the Goals of an ok result (AC-1)', async () => {
    read.mockResolvedValue({ ok: true, data: [...goals] });

    expect(await requireGoals('uk')).toEqual(goals);
  });

  it('returns an empty array as data, not null (AC-4)', async () => {
    read.mockResolvedValue({ ok: true, data: [] });

    expect(await requireGoals('en')).toEqual([]);
  });

  it.each(SESSION_CODES)('lets the session redirect of %s propagate (AC-6)', async (code) => {
    fail(401, code);

    await expect(requireGoals('en')).rejects.toThrow('NEXT_REDIRECT');
    expect(redirectIfSessionEnded).toHaveBeenCalledWith('en', code);
  });

  it.each([
    [500, 'unexpected'],
    [403, 'forbidden'],
    [400, 'validation_failed'],
  ])('returns null for %i %s (AC-5)', async (status, code) => {
    fail(status, code);

    expect(await requireGoals('en')).toBeNull();
  });

  it('shares one adapter call between two callers in one render (AC-5)', async () => {
    read.mockResolvedValue({ ok: true, data: [...goals] });

    await Promise.all([requireGoals('en'), requireGoals('en')]);

    expect(read).toHaveBeenCalledTimes(1);
  });
});
