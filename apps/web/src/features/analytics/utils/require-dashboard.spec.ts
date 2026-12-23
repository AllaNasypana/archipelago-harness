// @vitest-environment node
import { redirect } from 'next/navigation';
import { redirectIfSessionEnded } from '@/features/auth';
import { getDashboard } from '@/lib/api/get-dashboard';
import { dashboardWeek } from '@/test/fixtures/dashboard-week';
import { requireDashboard } from './require-dashboard';

vi.mock('next/navigation', () => ({
  redirect: vi.fn(() => {
    throw new Error('NEXT_REDIRECT');
  }),
  RedirectType: { push: 'push', replace: 'replace' },
}));
vi.mock('@/features/auth', () => ({ redirectIfSessionEnded: vi.fn() }));
vi.mock('@/lib/api/get-dashboard', () => ({ getDashboard: vi.fn() }));
// React `cache` only dedupes inside a server render.
vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react')>()),
  cache: <T>(fn: T) => fn,
}));

const read = vi.mocked(getDashboard);
const failure = (status: number, code: string) => ({
  ok: false as const,
  status,
  error: { code },
});

beforeEach(() => {
  vi.mocked(redirect).mockClear();
  read.mockReset().mockResolvedValue({ ok: true, data: dashboardWeek() });
  vi.mocked(redirectIfSessionEnded)
    .mockReset()
    .mockImplementation(async (_locale, code) => {
      if (code.startsWith('session_')) throw new Error('NEXT_REDIRECT');
    });
});

describe('requireDashboard', () => {
  it.each(['en', 'uk'] as const)(
    'replaces an invalid period with the bare %s path and reads nothing (AC-7)',
    async (locale) => {
      await expect(requireDashboard(locale, null)).rejects.toThrow('NEXT_REDIRECT');

      expect(redirect).toHaveBeenCalledWith(`/${locale}/dashboard`, 'replace');
      expect(read).not.toHaveBeenCalled();
    },
  );

  it.each([
    [undefined, 'current'],
    ['current', 'current'],
    ['previous', 'previous'],
  ] as const)('reads the period %s as %s and returns the week (AC-1)', async (period, asked) => {
    expect(await requireDashboard('en', period)).toEqual(dashboardWeek());
    expect(read).toHaveBeenCalledExactlyOnceWith(asked);
    expect(redirect).not.toHaveBeenCalled();
  });

  it.each(['session_invalid', 'session_expired', 'session_missing'])(
    'runs the session redirect for %s (AC-6)',
    async (code) => {
      read.mockResolvedValue(failure(401, code));

      await expect(requireDashboard('uk', 'current')).rejects.toThrow('NEXT_REDIRECT');

      expect(redirectIfSessionEnded).toHaveBeenCalledWith('uk', code);
    },
  );

  it.each([
    ['500', failure(500, 'unexpected')],
    ['400', failure(400, 'validation_failed')],
  ])('answers null, the Load error, for a %s read (AC-6)', async (_name, result) => {
    read.mockResolvedValue(result);

    expect(await requireDashboard('en', 'current')).toBeNull();
  });
});
