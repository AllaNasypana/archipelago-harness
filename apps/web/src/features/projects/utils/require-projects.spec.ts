// @vitest-environment node
import { redirectIfSessionEnded } from '@/features/auth';
import { listProjects } from '@/lib/api/list-projects';
import { requireProjects } from './require-projects';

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
  { id: 'p-1', name: 'Health Plan', description: null, priority: 'P1', status: 'active' },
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

describe('requireProjects', () => {
  it.each(['active', 'archived', 'all'] as const)(
    'returns the projects of an ok result and reads them for status %s (AC-1, AC-2)',
    async (status) => {
      read.mockResolvedValue({ ok: true, data: [...projects] });

      expect(await requireProjects('uk', status)).toEqual(projects);
      expect(read).toHaveBeenCalledWith(status);
    },
  );

  it('returns an empty array as data, not null (AC-4)', async () => {
    read.mockResolvedValue({ ok: true, data: [] });

    expect(await requireProjects('en', 'active')).toEqual([]);
  });

  it.each(SESSION_CODES)('lets the session redirect of %s propagate (AC-5c)', async (code) => {
    fail(401, code);

    await expect(requireProjects('en', 'active')).rejects.toThrow('NEXT_REDIRECT');
    expect(redirectIfSessionEnded).toHaveBeenCalledWith('en', code);
  });

  it.each([
    [500, 'unexpected'],
    [403, 'forbidden'],
    [404, 'project_not_found'],
    [400, 'validation_failed'],
  ])('returns null for %i %s (AC-5b)', async (status, code) => {
    fail(status, code);

    expect(await requireProjects('en', 'active')).toBeNull();
  });

  it('shares one adapter call between two callers of the same status in one render (AC-5)', async () => {
    read.mockResolvedValue({ ok: true, data: [...projects] });

    await Promise.all([requireProjects('en', 'all'), requireProjects('en', 'all')]);

    expect(read).toHaveBeenCalledTimes(1);
  });

  it('reads again for a different status (AC-2)', async () => {
    read.mockResolvedValue({ ok: true, data: [...projects] });

    await Promise.all([requireProjects('en', 'all'), requireProjects('en', 'archived')]);

    expect(read).toHaveBeenCalledTimes(2);
  });
});
