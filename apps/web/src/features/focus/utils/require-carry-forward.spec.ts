// @vitest-environment node
import { redirectIfSessionEnded } from '@/features/auth';
import { getCarryForward } from '@/lib/api/get-carry-forward';
import { getWeekOf } from '@/lib/api/get-week-of';
import { planGoal, planVersion } from '@/test/fixtures/weekly-plan';
import { requireCarryForward } from './require-carry-forward';

vi.mock('@/features/auth', () => ({ redirectIfSessionEnded: vi.fn() }));
vi.mock('@/lib/api/get-carry-forward', () => ({ getCarryForward: vi.fn() }));
vi.mock('@/lib/api/get-week-of', () => ({ getWeekOf: vi.fn() }));

const carry = vi.mocked(getCarryForward);
const weekOf = vi.mocked(getWeekOf);
const PLAN = planVersion({
  version: 3,
  goals: [
    planGoal({ goalId: 'goal-2', name: 'Ship the app', plannedAttention: 40 }),
    planGoal({ goalId: 'goal-1', plannedAttention: 60 }),
  ],
});
const failure = (status: number, code: string) => ({
  ok: false as const,
  status,
  error: { code },
});

beforeEach(() => {
  carry.mockReset().mockResolvedValue({ ok: true, data: { weekStart: '2026-11-16', plan: PLAN } });
  weekOf
    .mockReset()
    .mockResolvedValue({ ok: true, data: { weekStart: '2026-11-16', weekEnd: '2026-11-22' } });
  vi.mocked(redirectIfSessionEnded)
    .mockReset()
    .mockImplementation(async (_locale, code) => {
      if (code.startsWith('session_')) throw new Error('NEXT_REDIRECT');
    });
});

describe('requireCarryForward (US-06-09-web AC-1, AC-6, AC-7)', () => {
  it('reads the carry for the week, then the range of the source week, and returns the plan in its order (AC-1)', async () => {
    expect(await requireCarryForward('en', '2026-11-23')).toEqual({
      carried: {
        weekStart: '2026-11-16',
        weekEnd: '2026-11-22',
        version: 3,
        goals: PLAN.goals,
      },
    });
    expect(carry).toHaveBeenCalledExactlyOnceWith('2026-11-23');
    expect(weekOf).toHaveBeenCalledExactlyOnceWith('2026-11-16');
    expect(redirectIfSessionEnded).not.toHaveBeenCalled();
  });

  it('answers carried null and reads no week when there is nothing to carry (AC-6)', async () => {
    carry.mockResolvedValue({ ok: true, data: { weekStart: '2026-11-16', plan: null } });

    expect(await requireCarryForward('en', '2026-11-23')).toEqual({ carried: null });
    expect(weekOf).not.toHaveBeenCalled();
  });

  it.each([
    ['500', failure(500, 'unexpected')],
    ['400', failure(400, 'validation_failed')],
  ])(
    'answers null, the Load error, for a %s carry read, with no week read (AC-7)',
    async (_n, result) => {
      carry.mockResolvedValue(result);

      expect(await requireCarryForward('en', '2026-11-23')).toBeNull();
      expect(weekOf).not.toHaveBeenCalled();
    },
  );

  it('answers null, the Load error, when the source week cannot be read (AC-7)', async () => {
    weekOf.mockResolvedValue(failure(500, 'unexpected'));

    expect(await requireCarryForward('en', '2026-11-23')).toBeNull();
  });

  it.each(['session_invalid', 'session_expired'])(
    'runs the session redirect for %s of the carry read (AC-7)',
    async (code) => {
      carry.mockResolvedValue(failure(401, code));

      await expect(requireCarryForward('uk', '2026-11-23')).rejects.toThrow('NEXT_REDIRECT');

      expect(redirectIfSessionEnded).toHaveBeenCalledWith('uk', code);
    },
  );

  it.each(['session_invalid', 'session_expired'])(
    'runs the session redirect for %s of the source-week read (AC-7)',
    async (code) => {
      weekOf.mockResolvedValue(failure(401, code));

      await expect(requireCarryForward('uk', '2026-11-23')).rejects.toThrow('NEXT_REDIRECT');

      expect(redirectIfSessionEnded).toHaveBeenCalledWith('uk', code);
    },
  );
});
