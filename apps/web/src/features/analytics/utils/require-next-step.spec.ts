// @vitest-environment node
import { requireEligibleGoals } from '@/features/focus';
import { requireAllProjects, requireHasAnyGoal } from '@/features/goals';
import { requireNextStep } from './require-next-step';

vi.mock('@/features/focus', () => ({ requireEligibleGoals: vi.fn() }));
vi.mock('@/features/goals', () => ({ requireAllProjects: vi.fn(), requireHasAnyGoal: vi.fn() }));

const eligible = vi.mocked(requireEligibleGoals);
const projects = vi.mocked(requireAllProjects);
const anyGoal = vi.mocked(requireHasAnyGoal);

type EligibleGoals = NonNullable<Awaited<ReturnType<typeof requireEligibleGoals>>>;
// Only the number of Goals matters here.
const oneGoal = [{ id: 'goal-1' }] as unknown as EligibleGoals;
const none: EligibleGoals = [];

const active = { id: 'p-1', name: 'Alpha', archived: false };
const other = { id: 'p-3', name: 'Gamma', archived: false };
const archived = { id: 'p-2', name: 'Beta', archived: true };

beforeEach(() => {
  eligible.mockReset().mockResolvedValue(none);
  projects.mockReset().mockResolvedValue([active]);
  anyGoal.mockReset().mockResolvedValue(false);
});

describe('requireNextStep', () => {
  it.each([true, false])(
    'offers the plan for an eligible Goal and reads nothing else, time %s (AC-1, AC-2, AC-6)',
    async (hasTime) => {
      eligible.mockResolvedValue(oneGoal);

      expect(await requireNextStep('uk', hasTime)).toEqual({ kind: 'plan' });
      expect(eligible).toHaveBeenCalledExactlyOnceWith('uk');
      expect(projects).not.toHaveBeenCalled();
      expect(anyGoal).not.toHaveBeenCalled();
    },
  );

  it('offers the first Project when there is none (AC-3, AC-6)', async () => {
    projects.mockResolvedValue([]);

    expect(await requireNextStep('uk', false)).toEqual({ kind: 'first_project' });
    expect(projects).toHaveBeenCalledExactlyOnceWith('uk');
    expect(anyGoal).not.toHaveBeenCalled();
  });

  it.each([true, false])(
    'offers the Projects when none is Active, time %s (AC-1, AC-5, AC-6)',
    async (hasTime) => {
      projects.mockResolvedValue([archived]);
      anyGoal.mockResolvedValue(true);

      expect(await requireNextStep('en', hasTime)).toEqual({ kind: 'projects' });
      expect(anyGoal).not.toHaveBeenCalled();
    },
  );

  it('offers the Goals with time and an Active Project, without asking for any Goal (AC-1, AC-6)', async () => {
    expect(await requireNextStep('en', true)).toEqual({ kind: 'goals' });
    expect(anyGoal).not.toHaveBeenCalled();
  });

  it('offers the Goals without time when a Goal exists, archived ones counted (AC-5)', async () => {
    anyGoal.mockResolvedValue(true);

    expect(await requireNextStep('uk', false)).toEqual({ kind: 'goals' });
    expect(anyGoal).toHaveBeenCalledExactlyOnceWith('uk');
  });

  it('offers the first Goal with the Active Projects alone, id and name (AC-4)', async () => {
    projects.mockResolvedValue([active, archived, other]);

    expect(await requireNextStep('en', false)).toStrictEqual({
      kind: 'first_goal',
      projects: [
        { id: 'p-1', name: 'Alpha' },
        { id: 'p-3', name: 'Gamma' },
      ],
    });
  });

  it.each([true, false])(
    'answers null for a failed read of the eligible Goals, time %s (AC-6)',
    async (hasTime) => {
      eligible.mockResolvedValue(null);

      expect(await requireNextStep('en', hasTime)).toBeNull();
      expect(projects).not.toHaveBeenCalled();
      expect(anyGoal).not.toHaveBeenCalled();
    },
  );

  it.each([true, false])(
    'answers null for a failed read of the Projects, time %s (AC-6)',
    async (hasTime) => {
      projects.mockResolvedValue(null);

      expect(await requireNextStep('en', hasTime)).toBeNull();
      expect(anyGoal).not.toHaveBeenCalled();
    },
  );

  it('answers null for a failed read of any Goal (AC-6)', async () => {
    anyGoal.mockResolvedValue(null);

    expect(await requireNextStep('en', false)).toBeNull();
  });
});
