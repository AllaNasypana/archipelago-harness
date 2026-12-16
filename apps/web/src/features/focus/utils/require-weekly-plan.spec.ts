// @vitest-environment node
import { redirectIfSessionEnded } from '@/features/auth';
import { getWeeklyPlan } from '@/lib/api/get-weekly-plan';
import { weeklyPlan } from '@/test/fixtures/weekly-plan';
import { requireWeeklyPlan } from './require-weekly-plan';

vi.mock('@/features/auth', () => ({ redirectIfSessionEnded: vi.fn() }));
vi.mock('@/lib/api/get-weekly-plan', () => ({ getWeeklyPlan: vi.fn() }));

const read = vi.mocked(getWeeklyPlan);
const failure = (status: number, code: string) => ({
  ok: false as const,
  status,
  error: { code },
});

beforeEach(() => {
  read.mockReset().mockResolvedValue({ ok: true, data: weeklyPlan() });
  vi.mocked(redirectIfSessionEnded)
    .mockReset()
    .mockImplementation(async (_locale, code) => {
      if (code.startsWith('session_')) throw new Error('NEXT_REDIRECT');
    });
});

describe('requireWeeklyPlan (US-06-03-web AC-6)', () => {
  it('reads the plan of the week and returns it (AC-6)', async () => {
    expect(await requireWeeklyPlan('en', '2026-11-23')).toEqual(weeklyPlan());
    expect(read).toHaveBeenCalledExactlyOnceWith('2026-11-23');
    expect(redirectIfSessionEnded).not.toHaveBeenCalled();
  });

  it('returns a read without a plan as it is (AC-4)', async () => {
    const none = weeklyPlan({ plan: null });
    read.mockResolvedValue({ ok: true, data: none });

    expect(await requireWeeklyPlan('uk', '2026-11-23')).toEqual(none);
  });

  it.each(['session_invalid', 'session_expired'])(
    'runs the session redirect for %s (AC-6)',
    async (code) => {
      read.mockResolvedValue(failure(401, code));

      await expect(requireWeeklyPlan('uk', '2026-11-23')).rejects.toThrow('NEXT_REDIRECT');

      expect(redirectIfSessionEnded).toHaveBeenCalledWith('uk', code);
    },
  );

  it.each([
    ['500', failure(500, 'unexpected')],
    ['400', failure(400, 'validation_failed')],
    ['429', failure(429, 'rate_limited')],
  ])('answers null, the Load error, for a %s read (AC-6)', async (_name, result) => {
    read.mockResolvedValue(result);

    expect(await requireWeeklyPlan('en', '2026-11-23')).toBeNull();
  });
});
