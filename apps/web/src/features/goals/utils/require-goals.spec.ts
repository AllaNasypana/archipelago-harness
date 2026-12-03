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
    version: 1,
    project: { id: 'p-1', name: 'Health Plan', archived: false },
  },
] as const;
const DEFAULT = { view: 'active' } as const;
const PROJECT = '0f8fad5b-d9cb-469f-a165-70867728950e';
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

    expect(await requireGoals('uk', DEFAULT)).toEqual(goals);
  });

  it('returns an empty array as data, not null (AC-4)', async () => {
    read.mockResolvedValue({ ok: true, data: [] });

    expect(await requireGoals('en', DEFAULT)).toEqual([]);
  });

  it.each(SESSION_CODES)('lets the session redirect of %s propagate (AC-6)', async (code) => {
    fail(401, code);

    await expect(requireGoals('en', DEFAULT)).rejects.toThrow('NEXT_REDIRECT');
    expect(redirectIfSessionEnded).toHaveBeenCalledWith('en', code);
  });

  it.each([
    [500, 'unexpected'],
    [403, 'forbidden'],
    [400, 'validation_failed'],
  ])('returns null for %i %s (AC-5)', async (status, code) => {
    fail(status, code);

    expect(await requireGoals('en', DEFAULT)).toBeNull();
  });

  it('shares one adapter call between two callers in one render (AC-5)', async () => {
    read.mockResolvedValue({ ok: true, data: [...goals] });

    await Promise.all([requireGoals('en', DEFAULT), requireGoals('en', DEFAULT)]);

    expect(read).toHaveBeenCalledTimes(1);
  });

  it('reads with the view and every filter it was given (AC-2)', async () => {
    read.mockResolvedValue({ ok: true, data: [] });

    await requireGoals('en', { view: 'archived', status: 'completed', projectId: PROJECT });

    expect(read).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ view: 'archived', status: 'completed', projectId: PROJECT }),
    );
  });

  it('shares one read between callers with equal filters, even as separate objects (AC-2)', async () => {
    read.mockResolvedValue({ ok: true, data: [...goals] });

    await Promise.all([
      requireGoals('en', { view: 'all', status: 'active', priority: '2' }),
      requireGoals('en', { view: 'all', status: 'active', priority: '2' }),
      requireGoals('uk', { view: 'all', status: 'active', priority: '2' }),
    ]);

    expect(read).toHaveBeenCalledTimes(1);
  });

  it.each([
    [{ view: 'all' }, { view: 'archived' }],
    [{ view: 'active' }, { view: 'active', status: 'completed' }],
    [
      { view: 'active', priority: '1' },
      { view: 'active', priority: '2' },
    ],
    [{ view: 'active', projectId: PROJECT }, { view: 'active' }],
  ] as const)('reads again for different filters (AC-2)', async (a, b) => {
    read.mockResolvedValue({ ok: true, data: [] });

    await requireGoals('en', a);
    await requireGoals('en', b);

    expect(read).toHaveBeenCalledTimes(2);
  });
});
