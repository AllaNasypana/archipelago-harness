// @vitest-environment node
import { redirectIfSessionEnded } from '@/features/auth';
import { listEligibleGoals } from '@/lib/api/list-eligible-goals';
import { requireEligibleGoals } from './require-eligible-goals';

vi.mock('@/features/auth', () => ({ redirectIfSessionEnded: vi.fn() }));
vi.mock('@/lib/api/list-eligible-goals', () => ({ listEligibleGoals: vi.fn() }));

const read = vi.mocked(listEligibleGoals);
const goals = [
  { goalId: 'goal-1', name: 'Read books', projectId: 'project-1', projectName: 'Learning' },
  { goalId: 'goal-2', name: 'Ship the app', projectId: 'project-1', projectName: 'Work' },
];
const failure = (status: number, code: string) => ({
  ok: false as const,
  status,
  error: { code },
});

beforeEach(() => {
  read.mockReset().mockResolvedValue({ ok: true, data: goals });
  vi.mocked(redirectIfSessionEnded)
    .mockReset()
    .mockImplementation(async (_locale, code) => {
      if (code.startsWith('session_')) throw new Error('NEXT_REDIRECT');
    });
});

describe('requireEligibleGoals (US-06-02-web AC-7)', () => {
  it('reads the eligible Goals once and returns them in order (AC-7)', async () => {
    expect(await requireEligibleGoals('en')).toEqual(goals);
    expect(read).toHaveBeenCalledTimes(1);
    expect(redirectIfSessionEnded).not.toHaveBeenCalled();
  });

  it('returns an empty list as it is (AC-1)', async () => {
    read.mockResolvedValue({ ok: true, data: [] });

    expect(await requireEligibleGoals('uk')).toEqual([]);
  });

  it.each(['session_invalid', 'session_expired'])(
    'runs the session redirect for %s (AC-7)',
    async (code) => {
      read.mockResolvedValue(failure(401, code));

      await expect(requireEligibleGoals('uk')).rejects.toThrow('NEXT_REDIRECT');

      expect(redirectIfSessionEnded).toHaveBeenCalledWith('uk', code);
    },
  );

  it.each([
    ['500', failure(500, 'unexpected')],
    ['400', failure(400, 'validation_failed')],
  ])('answers null, the Load error, for a %s read (AC-7)', async (_name, result) => {
    read.mockResolvedValue(result);

    expect(await requireEligibleGoals('en')).toBeNull();
  });
});
