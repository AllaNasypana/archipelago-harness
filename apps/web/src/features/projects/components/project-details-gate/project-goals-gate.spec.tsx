import type { ReactElement } from 'react';
import { GoalListError, GoalTable, requireGoals } from '@/features/goals';
import { ProjectGoalsEmpty } from './project-goals-empty';
import { ProjectGoalsGate } from './project-goals-gate';
import { ProjectGoalsSection } from './project-goals-section';

vi.mock('@/features/goals', () => ({
  requireGoals: vi.fn(),
  GoalTable: () => null,
  GoalListError: () => null,
}));
vi.mock('./project-goals-section', () => ({ ProjectGoalsSection: () => null }));
vi.mock('./project-goals-empty', () => ({ ProjectGoalsEmpty: () => null }));

const read = vi.mocked(requireGoals);
const goals = [
  {
    id: 'g-1',
    name: 'Run a marathon',
    description: null,
    priority: 'P1',
    status: 'active',
    archived: false,
    progress: 40,
    deadline: null,
    version: 1,
    project: { id: 'p-1', name: 'Health Plan', archived: false },
  },
  {
    id: 'g-2',
    name: 'Alpha',
    description: null,
    priority: 'P2',
    status: 'completed',
    archived: true,
    progress: 100,
    deadline: null,
    version: 2,
    project: { id: 'p-1', name: 'Health Plan', archived: false },
  },
] as const;

type Child = ReactElement<Record<string, unknown>>;
type Section = ReactElement<{ children: Child } & Record<string, unknown>>;

const gate = async (locale: 'en' | 'uk' = 'en', isArchived = false) =>
  (await ProjectGoalsGate({ locale, projectId: 'p-1', isArchived })) as Section;

beforeEach(() => {
  read.mockReset().mockResolvedValue([...goals]);
});

describe('ProjectGoalsGate', () => {
  it.each(['en', 'uk'] as const)(
    'reads every archive view of the Project once and lists the Goals in API order for %s (AC-1)',
    async (locale) => {
      const element = await gate(locale);

      expect(read).toHaveBeenCalledExactlyOnceWith(locale, { view: 'all', projectId: 'p-1' });
      expect(element.type).toBe(ProjectGoalsSection);
      expect(element.props).toMatchObject({
        locale,
        projectId: 'p-1',
        canCreate: true,
        layout: 'table',
      });
      const table = element.props.children;
      expect(table.type).toBe(GoalTable);
      expect(table.props).toMatchObject({
        locale,
        goals,
        inProject: true,
        showArchivedBadge: true,
      });
    },
  );

  it('lists the Goals of an archived Project the same way, without Create Goal (AC-1, AC-2)', async () => {
    const element = await gate('en', true);

    expect(element.type).toBe(ProjectGoalsSection);
    expect(element.props).toMatchObject({ canCreate: false, layout: 'table' });
    expect(element.props.children.type).toBe(GoalTable);
    expect(element.props.children.props.goals).toEqual(goals);
  });

  it.each([false, true])(
    'shows the empty block for no Goals, isArchived=%s, as the block layout (AC-3)',
    async (isArchived) => {
      read.mockResolvedValue([]);

      const element = await gate('en', isArchived);

      expect(element.type).toBe(ProjectGoalsSection);
      expect(element.props).toMatchObject({ layout: 'block', projectId: 'p-1' });
      expect(element.props.children.type).toBe(ProjectGoalsEmpty);
      expect(element.props.children.props).toMatchObject({
        locale: 'en',
        projectId: 'p-1',
        isArchived,
      });
    },
  );

  it.each([
    [false, true],
    [true, false],
  ] as const)(
    'shows the inline error inside the table section, isArchived=%s, keeping Create Goal only on an Active Project (AC-5)',
    async (isArchived, canCreate) => {
      read.mockResolvedValue(null);

      const element = await gate('en', isArchived);

      expect(element.type).toBe(ProjectGoalsSection);
      expect(element.props).toMatchObject({ layout: 'table', canCreate });
      expect(element.props.children.type).toBe(GoalListError);
      expect(element.props.children.props).toEqual({ inline: true });
    },
  );

  it('lets the session redirect propagate and renders nothing (AC-5)', async () => {
    read.mockRejectedValue(new Error('NEXT_REDIRECT'));

    await expect(gate()).rejects.toThrow('NEXT_REDIRECT');
  });
});
