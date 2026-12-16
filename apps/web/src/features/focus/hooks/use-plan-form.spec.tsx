import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import type { EligibleGoal } from '@/lib/api/list-eligible-goals';
import { TestProviders } from '@/test/render-with-i18n';
import type { PlanFormProps } from '../types';
import { usePlanForm } from './use-plan-form';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn(), replace: vi.fn() }),
}));

const GOALS: EligibleGoal[] = [
  { goalId: 'goal-1', name: 'Read books', projectName: 'Learning' },
  { goalId: 'goal-2', name: 'Ship the app', projectName: 'Work' },
  { goalId: 'goal-3', name: 'Run a marathon', projectName: 'Health' },
  { goalId: 'goal-4', name: 'Save money', projectName: 'Finance' },
  { goalId: 'goal-5', name: 'Learn Ukrainian', projectName: 'Languages' },
  { goalId: 'goal-6', name: 'Paint a wall', projectName: 'Home' },
];

function renderPlanForm(eligibleGoals: EligibleGoal[] = GOALS) {
  const props: PlanFormProps = {
    week: '2026-11-23',
    eligibleGoals,
    onConfirmed: vi.fn(),
    onPlanExists: vi.fn(),
    onCancel: vi.fn(),
  };
  const client = new QueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <TestProviders>
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    </TestProviders>
  );
  return renderHook(() => usePlanForm(props), { wrapper });
}
const ids = (rows: { goalId: string }[]) => rows.map((row) => row.goalId);

describe('usePlanForm rows (US-06-02-web AC-1, AC-2)', () => {
  it('starts with no row, every eligible Goal as an option and room to add (AC-1)', () => {
    const { result } = renderPlanForm();

    expect(result.current.rows).toEqual([]);
    expect(result.current.options).toEqual(
      GOALS.map((goal) => ({ value: goal.goalId, label: `${goal.name} — ${goal.projectName}` })),
    );
    expect(result.current.isAtMax).toBe(false);
  });

  it('appends a row with an empty Planned text and drops the Goal from the options (AC-1)', () => {
    const { result } = renderPlanForm();

    act(() => result.current.add('goal-2'));

    expect(result.current.rows).toEqual([
      { goalId: 'goal-2', name: 'Ship the app', projectName: 'Work', plannedAttention: '' },
    ]);
    expect(result.current.options.map((option) => option.value)).toEqual([
      'goal-1',
      'goal-3',
      'goal-4',
      'goal-5',
      'goal-6',
    ]);
  });

  it('keeps the rows in the order they were added (AC-1)', () => {
    const { result } = renderPlanForm();

    act(() => result.current.add('goal-3'));
    act(() => result.current.add('goal-1'));
    act(() => result.current.add('goal-2'));

    expect(ids(result.current.rows)).toEqual(['goal-3', 'goal-1', 'goal-2']);
  });

  it('removes a row and offers its Goal again, in the eligible order (AC-1)', () => {
    const { result } = renderPlanForm();
    act(() => result.current.add('goal-1'));
    act(() => result.current.add('goal-2'));

    act(() => result.current.remove('goal-1'));

    expect(ids(result.current.rows)).toEqual(['goal-2']);
    expect(result.current.options.map((option) => option.value)).toContain('goal-1');
    expect(result.current.options[0]?.value).toBe('goal-1');
  });

  it('adds a Goal that is not eligible, or one already in the plan, never (AC-2)', () => {
    const { result } = renderPlanForm();
    act(() => result.current.add('goal-1'));

    act(() => result.current.add('goal-1'));
    act(() => result.current.add('goal-99'));

    expect(ids(result.current.rows)).toEqual(['goal-1']);
  });

  it('is at the maximum at five rows and adds no sixth (AC-2)', () => {
    const { result } = renderPlanForm();
    for (const id of ['goal-1', 'goal-2', 'goal-3', 'goal-4']) {
      act(() => result.current.add(id));
    }
    expect(result.current.isAtMax).toBe(false);

    act(() => result.current.add('goal-5'));
    expect(result.current.isAtMax).toBe(true);
    act(() => result.current.add('goal-6'));

    expect(ids(result.current.rows)).toHaveLength(5);
    act(() => result.current.remove('goal-3'));
    expect(result.current.isAtMax).toBe(false);
  });

  it('has no option left once every eligible Goal is a row (AC-2)', () => {
    const { result } = renderPlanForm([GOALS[0] as EligibleGoal, GOALS[1] as EligibleGoal]);

    act(() => result.current.add('goal-1'));
    act(() => result.current.add('goal-2'));

    expect(result.current.options).toEqual([]);
    expect(result.current.isAtMax).toBe(false);
  });
});
