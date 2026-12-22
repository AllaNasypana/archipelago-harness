// @vitest-environment node
import { redirect } from 'next/navigation';
import { redirectIfSessionEnded } from '@/features/auth';
import { getGoal, type GoalRead } from '@/lib/api/get-goal';
import { requireWizardGoal } from './require-wizard-goal';

vi.mock('@/lib/api/get-goal', () => ({ getGoal: vi.fn() }));
vi.mock('@/features/auth', () => ({ redirectIfSessionEnded: vi.fn() }));
vi.mock('next/navigation', () => ({
  redirect: vi.fn(() => {
    throw new Error('NEXT_REDIRECT');
  }),
  RedirectType: { push: 'push', replace: 'replace' },
}));

const read = vi.mocked(getGoal);
const goal: GoalRead = {
  id: 'g-1',
  name: 'Run a marathon',
  description: null,
  priority: 'P2',
  status: 'active',
  archived: false,
  progress: 0,
  deadline: null,
  version: 2,
  overdue: false,
  archivedWithProject: false,
  project: { id: 'p-1', name: 'Fitness', archived: false },
};
const SESSION_CODES = ['session_invalid', 'session_expired', 'session_missing'];

beforeEach(() => {
  read.mockReset();
  vi.mocked(redirect).mockClear();
  vi.mocked(redirectIfSessionEnded)
    .mockReset()
    .mockImplementation(async (_locale, code) => {
      if (SESSION_CODES.includes(code)) throw new Error('SESSION_REDIRECT');
    });
});

const fail = (status: number, code: string) =>
  read.mockResolvedValue({ ok: false, status, error: { code } });

describe.each(['en', 'uk'] as const)('requireWizardGoal in %s (US-06-15-web AC-6)', (locale) => {
  it('returns an Active Goal of the Project, read by its id (AC-5)', async () => {
    read.mockResolvedValue({ ok: true, data: goal });

    expect(await requireWizardGoal(locale, 'g-1', 'p-1')).toEqual(goal);
    expect(read).toHaveBeenCalledExactlyOnceWith('g-1');
    expect(redirect).not.toHaveBeenCalled();
  });

  it.each([
    ['an archived Goal', { archived: true }],
    ['a Completed Goal', { status: 'completed' as const }],
    ['a Goal of an archived Project', { project: { ...goal.project, archived: true } }],
    ['a Goal of another Project', { project: { ...goal.project, id: 'p-2' } }],
  ])('replaces the URL with the Dashboard for %s (AC-6)', async (_name, change) => {
    read.mockResolvedValue({ ok: true, data: { ...goal, ...change } });

    await expect(requireWizardGoal(locale, 'g-1', 'p-1')).rejects.toThrow('NEXT_REDIRECT');
    expect(redirect).toHaveBeenCalledExactlyOnceWith(`/${locale}/dashboard`, 'replace');
  });

  it.each([
    [403, 'forbidden'],
    [404, 'goal_not_found'],
    [400, 'validation_failed'],
  ])('replaces the URL with the Dashboard for %i %s (AC-6)', async (status, code) => {
    fail(status, code);

    await expect(requireWizardGoal(locale, 'g-1', 'p-1')).rejects.toThrow('NEXT_REDIRECT');
    expect(redirect).toHaveBeenCalledExactlyOnceWith(`/${locale}/dashboard`, 'replace');
  });

  it.each(SESSION_CODES)(
    'lets the session redirect of %s propagate, no Dashboard (AC-6)',
    async (code) => {
      fail(401, code);

      await expect(requireWizardGoal(locale, 'g-1', 'p-1')).rejects.toThrow('SESSION_REDIRECT');
      expect(redirectIfSessionEnded).toHaveBeenCalledExactlyOnceWith(locale, code);
      expect(redirect).not.toHaveBeenCalled();
    },
  );

  it.each([
    [500, 'unexpected'],
    [429, 'rate_limited'],
  ])('returns null for %i %s, the Load error (AC-5)', async (status, code) => {
    fail(status, code);

    expect(await requireWizardGoal(locale, 'g-1', 'p-1')).toBeNull();
    expect(redirect).not.toHaveBeenCalled();
  });
});
