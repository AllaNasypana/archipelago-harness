// @vitest-environment node
import { redirectIfSessionEnded } from '@/features/auth';
import { listWeeklyPlanVersions } from '@/lib/api/list-weekly-plan-versions';
import { planHistory } from '@/test/fixtures/weekly-plan';
import { requirePlanHistory } from './require-plan-history';

vi.mock('@/features/auth', () => ({ redirectIfSessionEnded: vi.fn() }));
vi.mock('@/lib/api/list-weekly-plan-versions', () => ({ listWeeklyPlanVersions: vi.fn() }));

const read = vi.mocked(listWeeklyPlanVersions);
const failure = (status: number, code: string) => ({
  ok: false as const,
  status,
  error: { code },
});

beforeEach(() => {
  read.mockReset().mockResolvedValue({ ok: true, data: planHistory() });
  vi.mocked(redirectIfSessionEnded)
    .mockReset()
    .mockImplementation(async (_locale, code) => {
      if (code.startsWith('session_')) throw new Error('NEXT_REDIRECT');
    });
});

describe('requirePlanHistory (US-06-10-web AC-6)', () => {
  it('reads the versions of the week and returns them (AC-6)', async () => {
    expect(await requirePlanHistory('en', '2026-11-23')).toEqual(planHistory());
    expect(read).toHaveBeenCalledExactlyOnceWith('2026-11-23');
    expect(redirectIfSessionEnded).not.toHaveBeenCalled();
  });

  it('returns a read without items as it is (AC-4)', async () => {
    const none = planHistory({ items: [] });
    read.mockResolvedValue({ ok: true, data: none });

    expect(await requirePlanHistory('uk', '2026-11-23')).toEqual(none);
  });

  it.each(['session_invalid', 'session_expired'])(
    'runs the session redirect for %s (AC-6)',
    async (code) => {
      read.mockResolvedValue(failure(401, code));

      await expect(requirePlanHistory('uk', '2026-11-23')).rejects.toThrow('NEXT_REDIRECT');

      expect(redirectIfSessionEnded).toHaveBeenCalledWith('uk', code);
    },
  );

  it.each([
    ['500', failure(500, 'unexpected')],
    ['400', failure(400, 'validation_failed')],
    ['429', failure(429, 'rate_limited')],
  ])('answers null, the Load error, for a %s read (AC-6)', async (_name, result) => {
    read.mockResolvedValue(result);

    expect(await requirePlanHistory('en', '2026-11-23')).toBeNull();
  });
});
