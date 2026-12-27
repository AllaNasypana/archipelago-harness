import { redirect } from 'next/navigation';
import { redirectIfSessionEnded } from '@/features/auth';
import { getWeekReview } from '@/lib/api/get-week-review';
import { weekReview } from '@/test/fixtures/week-review';
import { requireWeekReview } from './require-week-review';

vi.mock('next/navigation', () => ({
  redirect: vi.fn(() => {
    throw new Error('NEXT_REDIRECT');
  }),
  RedirectType: { push: 'push', replace: 'replace' },
}));
vi.mock('@/features/auth', () => ({ redirectIfSessionEnded: vi.fn() }));
vi.mock('@/lib/api/get-week-review', () => ({ getWeekReview: vi.fn() }));

const read = vi.mocked(getWeekReview);
const failure = (status: number, code: string, fieldErrors?: Record<string, string[]>) => ({
  ok: false as const,
  status,
  error: { code, fieldErrors },
});

beforeEach(() => {
  vi.mocked(redirect).mockClear();
  read.mockReset().mockResolvedValue({ ok: true, data: weekReview() });
  vi.mocked(redirectIfSessionEnded)
    .mockReset()
    .mockImplementation(async (_locale, code) => {
      if (code.startsWith('session_')) throw new Error('NEXT_REDIRECT');
    });
});

describe('requireWeekReview', () => {
  it('reads the asked week and returns it (AC-1)', async () => {
    expect(await requireWeekReview('en', '2026-11-16')).toEqual(weekReview());
    expect(read).toHaveBeenCalledExactlyOnceWith('2026-11-16');
    expect(redirect).not.toHaveBeenCalled();
  });

  it.each([
    ['en', 'calendar_date'],
    ['en', 'monday'],
    ['uk', 'week_not_reviewable'],
  ] as const)('replaces the %s page with the overview for %s (AC-5)', async (locale, code) => {
    read.mockResolvedValue(failure(400, 'validation_failed', { week: [code] }));

    await expect(requireWeekReview(locale, '2026-11-17')).rejects.toThrow('NEXT_REDIRECT');

    expect(redirect).toHaveBeenCalledWith(`/${locale}/reflection`, 'replace');
  });

  it.each(['session_invalid', 'session_expired', 'session_missing'])(
    'runs the session redirect for %s (AC-6)',
    async (code) => {
      read.mockResolvedValue(failure(401, code));

      await expect(requireWeekReview('uk', '2026-11-16')).rejects.toThrow('NEXT_REDIRECT');

      expect(redirectIfSessionEnded).toHaveBeenCalledWith('uk', code);
      expect(redirect).not.toHaveBeenCalled();
    },
  );

  it('answers null, the Load error, for any other failure (AC-6)', async () => {
    read.mockResolvedValue(failure(500, 'unexpected'));

    expect(await requireWeekReview('en', '2026-11-16')).toBeNull();
    expect(redirect).not.toHaveBeenCalled();
  });
});
