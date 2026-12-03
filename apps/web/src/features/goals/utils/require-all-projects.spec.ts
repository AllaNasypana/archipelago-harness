// @vitest-environment node
import { redirectIfSessionEnded } from '@/features/auth';
import { listProjects } from '@/lib/api/list-projects';
import { requireAllProjects } from './require-all-projects';

vi.mock('@/lib/api/list-projects', () => ({ listProjects: vi.fn() }));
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

const read = vi.mocked(listProjects);
const projects = [
  { id: 'p-2', name: 'Zeta', description: 'x', priority: 'P2', status: 'active' },
  { id: 'p-1', name: 'Alpha', description: null, priority: 'P1', status: 'archived' },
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

describe('requireAllProjects', () => {
  it("asks for status 'all' (AC-1, AC-4)", async () => {
    read.mockResolvedValue({ ok: true, data: [] });

    await requireAllProjects('en');

    expect(read).toHaveBeenCalledExactlyOnceWith('all');
  });

  it('returns id, name and archived in the order the api gave (AC-1)', async () => {
    read.mockResolvedValue({ ok: true, data: [...projects] });

    expect(await requireAllProjects('en')).toEqual([
      { id: 'p-2', name: 'Zeta', archived: false },
      { id: 'p-1', name: 'Alpha', archived: true },
    ]);
  });

  it('returns an empty array as data, not null (AC-1)', async () => {
    read.mockResolvedValue({ ok: true, data: [] });

    expect(await requireAllProjects('en')).toEqual([]);
  });

  it('shares one read between two callers in one render (AC-4)', async () => {
    read.mockResolvedValue({ ok: true, data: [...projects] });

    await Promise.all([requireAllProjects('en'), requireAllProjects('en')]);

    expect(read).toHaveBeenCalledTimes(1);
  });

  it.each([
    [500, 'unexpected'],
    [403, 'forbidden'],
  ])('returns null for %i %s (AC-4)', async (status, code) => {
    fail(status, code);

    expect(await requireAllProjects('en')).toBeNull();
  });

  it.each(SESSION_CODES)('lets the session redirect of %s propagate (AC-5)', async (code) => {
    fail(401, code);

    await expect(requireAllProjects('uk')).rejects.toThrow('NEXT_REDIRECT');
    expect(redirectIfSessionEnded).toHaveBeenCalledWith('uk', code);
  });
});
