// @vitest-environment node
import { redirectIfSessionEnded } from '@/features/auth';
import { listGoals } from '@/lib/api/list-goals';
import { preloadGoals } from './preload-goals';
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
const PROJECT = '0f8fad5b-d9cb-469f-a165-70867728950e';
const FILTERS = { view: 'all', projectId: PROJECT } as const;

beforeEach(() => {
  memo.clear();
  read.mockReset();
  vi.mocked(redirectIfSessionEnded).mockReset();
});

describe('preloadGoals', () => {
  it('starts the Goals read with the filters and returns nothing (AC-5)', () => {
    read.mockResolvedValue({ ok: true, data: [] });

    expect(preloadGoals(FILTERS)).toBeUndefined();

    expect(read).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ view: 'all', projectId: PROJECT }),
    );
  });

  it('lets the later requireGoals reuse the same read, with no second call (AC-5)', async () => {
    read.mockResolvedValue({ ok: true, data: [] });

    preloadGoals(FILTERS);
    const goals = await requireGoals('en', FILTERS);

    expect(goals).toEqual([]);
    expect(read).toHaveBeenCalledTimes(1);
  });

  it('does not throw when the read failed, and requireGoals still answers null (AC-5)', async () => {
    read.mockResolvedValue({ ok: false, status: 500, error: { code: 'unexpected' } });

    expect(() => preloadGoals(FILTERS)).not.toThrow();

    expect(await requireGoals('en', FILTERS)).toBeNull();
    expect(read).toHaveBeenCalledTimes(1);
  });
});
