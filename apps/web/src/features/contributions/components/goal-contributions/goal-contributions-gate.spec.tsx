import { cleanup, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { requireGoal, requireToday } from '@/features/goals';
import type { GoalRead } from '@/lib/api/get-goal';
import { GoalContributionsGate } from './goal-contributions-gate';

vi.mock('@/features/goals', () => ({ requireGoal: vi.fn(), requireToday: vi.fn() }));
vi.mock('./goal-contributions-view', () => ({
  GoalContributionsView: ({
    goalId,
    projectId,
    today,
    action,
    notice,
  }: {
    goalId: string;
    projectId: string | null;
    today: string | null;
    action?: ReactNode;
    notice?: ReactNode;
  }) => (
    <div
      data-testid="view"
      data-goal-id={goalId}
      data-project-id={String(projectId)}
      data-today={today ?? 'null'}
    >
      <div data-testid="action">{action}</div>
      <div data-testid="notice">{notice}</div>
    </div>
  ),
}));
vi.mock('../add-contribution-trigger', () => ({
  AddContributionTrigger: ({ variant, className }: { variant?: string; className?: string }) => (
    <button type="button" data-variant={variant} className={className}>
      Add Contribution
    </button>
  ),
}));
vi.mock('./goal-contribution-locked', () => ({
  GoalContributionLocked: () => <p>Locked line</p>,
}));
vi.mock('../delete-contribution', () => ({
  DeleteContribution: ({
    children,
    latest,
  }: {
    children: ReactNode;
    latest?: { goalId: string; to: string };
  }) => (
    <div
      data-testid="delete-owner"
      data-goal-id={latest?.goalId ?? 'none'}
      data-to={latest?.to ?? 'none'}
    >
      {children}
    </div>
  ),
}));
vi.mock('../edit-contribution', () => ({
  EditContribution: ({
    children,
    today,
    latest,
  }: {
    children: ReactNode;
    today: string | null;
    latest?: { goalId: string; to: string };
  }) => (
    <div
      data-testid="edit-owner"
      data-today={today ?? 'null'}
      data-goal-id={latest?.goalId ?? 'none'}
      data-to={latest?.to ?? 'none'}
    >
      {children}
    </div>
  ),
}));
vi.mock('./goal-contribution-dialog', () => ({
  GoalContributionDialog: ({ form }: { form: unknown }) => (
    <div data-testid="dialog">{JSON.stringify(form)}</div>
  ),
}));

const readGoal = vi.mocked(requireGoal);
const readToday = vi.mocked(requireToday);
const params = (locale: string, id = 'g-1') => Promise.resolve({ locale, id });
const GOAL: GoalRead = {
  id: 'g-9',
  name: 'Run',
  description: null,
  priority: 'P1',
  status: 'active',
  archived: false,
  progress: 0,
  deadline: null,
  version: 1,
  overdue: false,
  archivedWithProject: false,
  project: { id: 'p-1', name: 'Health Plan', archived: false },
};
const TODAY = '2026-12-10';
const show = async (locale = 'en', id = 'g-9') =>
  render(await GoalContributionsGate({ params: params(locale, id) }));
const trigger = () => screen.queryByRole('button', { name: 'Add Contribution' });
const locked = () => screen.queryByText('Locked line');
const dialogForm = () => JSON.parse(screen.getByTestId('dialog').textContent ?? '') as unknown;

beforeEach(() => {
  readGoal.mockReset().mockResolvedValue(GOAL);
  readToday.mockReset().mockResolvedValue(TODAY);
});

describe('GoalContributionsGate (US-04-12-web AC-1, AC-4, AC-6)', () => {
  it.each(['en', 'uk'] as const)(
    'reads the Goal and the api today for %s and renders the view with the Goal id and today (AC-1)',
    async (locale) => {
      await show(locale, 'g-9');

      expect(readGoal).toHaveBeenCalledExactlyOnceWith(locale, 'g-9');
      expect(readToday).toHaveBeenCalledExactlyOnceWith(locale);
      expect(screen.getByTestId('view')).toHaveAttribute('data-goal-id', 'g-9');
      expect(screen.getByTestId('view')).toHaveAttribute('data-today', TODAY);
    },
  );

  it('gives the view the Project id of the Goal, archived Project or not (AC-1, AC-4)', async () => {
    await show();
    expect(screen.getByTestId('view')).toHaveAttribute('data-project-id', 'p-1');
    cleanup();

    readGoal.mockResolvedValue({
      ...GOAL,
      project: { id: 'p-1', name: 'Health Plan', archived: true },
    });
    await show();
    expect(screen.getByTestId('view')).toHaveAttribute('data-project-id', 'p-1');
  });

  it('gives the view a null Project id when the Goal could not be read (AC-5)', async () => {
    readGoal.mockResolvedValue(null);

    await show();

    expect(screen.getByTestId('view')).toHaveAttribute('data-project-id', 'null');
  });

  it('gives an Active Goal the outline trigger, full width below xs, and no line (AC-1)', async () => {
    await show();

    expect(screen.getByTestId('action')).toContainElement(trigger());
    expect(trigger()).toHaveAttribute('data-variant', 'outline');
    expect(trigger()).toHaveClass('w-full', 'xs:w-auto');
    expect(locked()).toBeNull();
  });

  it('gives a Completed Goal the locked line as the notice and no trigger (AC-4)', async () => {
    readGoal.mockResolvedValue({ ...GOAL, status: 'completed' });

    await show();

    expect(screen.getByTestId('notice')).toContainElement(locked());
    expect(trigger()).toBeNull();
  });

  it('gives a Completed Goal the line even when today is unreadable (AC-4)', async () => {
    readGoal.mockResolvedValue({ ...GOAL, status: 'completed' });
    readToday.mockResolvedValue(null);

    await show();

    expect(locked()).toBeVisible();
    expect(trigger()).toBeNull();
  });

  it.each([
    ['a Goal', { archived: true }],
    ['a Project', { project: { id: 'p-1', name: 'Health Plan', archived: true } }],
  ])('gives an archived %s neither the trigger nor the line (AC-4)', async (_name, patch) => {
    readGoal.mockResolvedValue({ ...GOAL, ...patch });

    await show();

    expect(trigger()).toBeNull();
    expect(locked()).toBeNull();
    expect(screen.getByTestId('view')).toBeVisible();
    expect(screen.getByTestId('dialog')).toBeInTheDocument();
  });

  it('gives no trigger when today is unreadable, and still renders the view (AC-1)', async () => {
    readToday.mockResolvedValue(null);

    await show();

    expect(trigger()).toBeNull();
    expect(locked()).toBeNull();
    expect(screen.getByTestId('view')).toHaveAttribute('data-today', 'null');
    expect(screen.getByTestId('dialog')).toBeInTheDocument();
  });

  it('gives neither the trigger nor the line when the Goal could not be read (AC-1, AC-4)', async () => {
    readGoal.mockResolvedValue(null);

    await show();

    expect(trigger()).toBeNull();
    expect(locked()).toBeNull();
    expect(screen.getByTestId('view')).toBeVisible();
    expect(screen.getByTestId('dialog')).toBeInTheDocument();
  });

  it('always renders the dialog, so a refresh after a refusal never unmounts it (AC-6)', async () => {
    await show();
    expect(dialogForm()).toEqual({
      today: TODAY,
      goal: { id: 'g-9', name: 'Run', projectName: 'Health Plan' },
    });
  });

  it.each([
    ['a Completed Goal', { status: 'completed' as const }, TODAY],
    ['an archived Goal', { archived: true }, TODAY],
    ['an unreadable today', {}, null],
    ['an unreadable Goal', null, TODAY],
  ])('renders the dialog for %s (AC-6)', async (_name, patch, today) => {
    readGoal.mockResolvedValue(patch === null ? null : { ...GOAL, ...patch });
    readToday.mockResolvedValue(today);

    await show();

    expect(screen.getByTestId('dialog')).toBeInTheDocument();
  });

  it('wraps the view, not the Add dialog, in the Delete owner keyed by the Goal and today (US-05-18-web AC-3, AC-4)', async () => {
    await show();

    const owner = screen.getByTestId('delete-owner');
    expect(owner).toContainElement(screen.getByTestId('view'));
    expect(owner).not.toContainElement(screen.getByTestId('dialog'));
    expect(owner).toHaveAttribute('data-goal-id', 'g-9');
    expect(owner).toHaveAttribute('data-to', TODAY);
  });

  it('keys the Delete owner with an empty to when today is unreadable (US-05-18-web AC-3, AC-4)', async () => {
    readToday.mockResolvedValue(null);

    await show();

    const owner = screen.getByTestId('delete-owner');
    expect(owner).toContainElement(screen.getByTestId('view'));
    expect(owner).toHaveAttribute('data-goal-id', 'g-9');
    expect(owner).toHaveAttribute('data-to', '');
  });

  it('lets a session redirect propagate and returns nothing (AC-1)', async () => {
    readGoal.mockRejectedValue(new Error('NEXT_REDIRECT'));

    await expect(GoalContributionsGate({ params: params('en') })).rejects.toThrow('NEXT_REDIRECT');
  });

  it('wraps the Delete owner and the view, not the Add dialog, in the Edit owner, which wraps Delete (US-05-19-web AC-1, AC-3)', async () => {
    await show();

    const owner = screen.getByTestId('edit-owner');
    expect(owner).toContainElement(screen.getByTestId('delete-owner'));
    expect(owner).toContainElement(screen.getByTestId('view'));
    expect(owner).not.toContainElement(screen.getByTestId('dialog'));
    expect(screen.getByTestId('delete-owner')).not.toContainElement(owner);
  });

  it('gives the Edit owner the api today and the section row source keyed by the Goal and today (US-05-19-web AC-3, AC-4)', async () => {
    await show('en', 'g-9');

    const owner = screen.getByTestId('edit-owner');
    expect(owner).toHaveAttribute('data-today', TODAY);
    expect(owner).toHaveAttribute('data-goal-id', 'g-9');
    expect(owner).toHaveAttribute('data-to', TODAY);
  });

  it('keys the Edit owner with an empty to and a null today when today is unreadable (US-05-19-web AC-3)', async () => {
    readToday.mockResolvedValue(null);

    await show();

    const owner = screen.getByTestId('edit-owner');
    expect(owner).toHaveAttribute('data-today', 'null');
    expect(owner).toHaveAttribute('data-goal-id', 'g-9');
    expect(owner).toHaveAttribute('data-to', '');
    expect(owner).toContainElement(screen.getByTestId('view'));
  });
});
