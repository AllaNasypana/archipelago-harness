import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { FormEvent, ReactNode } from 'react';
import { toast } from 'sonner';
import type { EligibleGoal } from '@/lib/api/list-eligible-goals';
import { TestProviders } from '@/test/render-with-i18n';
import type { PlanFormProps } from '../types';
import { getExpectedAttention } from '../requests/get-expected-attention';
import { usePlanForm } from './use-plan-form';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn(), replace: vi.fn() }),
}));
vi.mock('../requests/get-expected-attention', () => ({ getExpectedAttention: vi.fn() }));

const expectedRead = vi.mocked(getExpectedAttention);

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
    onGoalsRefused: vi.fn(),
    onCancel: vi.fn(),
  };
  const client = new QueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <TestProviders>
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    </TestProviders>
  );
  return { props, ...renderHook(() => usePlanForm(props), { wrapper }) };
}
const submit = (hook: ReturnType<typeof renderPlanForm>['result']) =>
  act(() =>
    hook.current.onSubmit({ preventDefault: vi.fn() } as unknown as FormEvent<HTMLFormElement>),
  );
const bff = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status });
const fetchMock = vi.fn<typeof fetch>();
beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  expectedRead.mockReset().mockResolvedValue({ kind: 'failed' });
});
afterEach(async () => {
  vi.unstubAllGlobals();
  act(() => {
    toast.dismiss();
  });
  await waitFor(() => expect(toast.getToasts()).toHaveLength(0));
});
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
      {
        goalId: 'goal-2',
        name: 'Ship the app',
        projectName: 'Work',
        plannedAttention: '',
        refusal: null,
      },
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

describe('usePlanForm allocation and submit (US-06-04-web AC-2, AC-3)', () => {
  it('returns the allocation of the rows as typed (AC-2)', () => {
    const { result } = renderPlanForm();
    expect(result.current.allocation).toEqual({
      total: 0,
      status: { kind: 'no_goals' },
      isBlocked: true,
    });

    act(() => result.current.add('goal-1'));
    act(() => result.current.add('goal-2'));
    act(() => result.current.change('goal-1', '40'));
    act(() => result.current.change('goal-2', '30'));

    expect(result.current.allocation).toEqual({
      total: 70,
      status: { kind: 'needs_review', unallocated: 30 },
      isBlocked: false,
    });
  });

  it('makes no call and keeps the shown toast when the plan is blocked (AC-3)', async () => {
    const { result } = renderPlanForm();
    act(() => result.current.add('goal-1'));
    act(() => result.current.change('goal-1', '40'));
    fetchMock.mockResolvedValue(bff(500, { code: 'unexpected' }));
    await submit(result);
    await waitFor(() => expect(toast.getToasts()).toHaveLength(1));
    act(() => result.current.change('goal-1', ''));

    await submit(result);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(toast.getToasts()).toHaveLength(1);
    expect(result.current.isSaving).toBe(false);
  });

  it('makes no call for a plan with no row (AC-3)', async () => {
    const { result } = renderPlanForm();

    await submit(result);

    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('usePlanForm refusals (US-06-04-web AC-4)', () => {
  it('marks the refused rows, calls onGoalsRefused once, shows no toast and unlocks (AC-4)', async () => {
    const { result, props } = renderPlanForm();
    act(() => result.current.add('goal-1'));
    act(() => result.current.add('goal-2'));
    act(() => result.current.change('goal-1', '40'));
    act(() => result.current.change('goal-2', '30'));
    fetchMock.mockResolvedValue(
      bff(409, { code: 'goal_archived', fieldErrors: { 'goals.1.goalId': ['goal_archived'] } }),
    );

    await submit(result);

    expect(result.current.rows.map((row) => row.refusal)).toEqual([null, 'archived']);
    expect(result.current.rows.map((row) => row.plannedAttention)).toEqual(['40', '30']);
    expect(props.onGoalsRefused).toHaveBeenCalledTimes(1);
    expect(props.onConfirmed).not.toHaveBeenCalled();
    expect(toast.getToasts()).toHaveLength(0);
    expect(result.current.isSaving).toBe(false);
    expect(result.current.allocation.status).toEqual({ kind: 'refused', count: 1 });
    expect(result.current.allocation.isBlocked).toBe(true);
  });

  it('unblocks once the refused row is removed (AC-4)', async () => {
    const { result } = renderPlanForm();
    act(() => result.current.add('goal-1'));
    act(() => result.current.add('goal-2'));
    act(() => result.current.change('goal-1', '40'));
    act(() => result.current.change('goal-2', '30'));
    fetchMock.mockResolvedValue(
      bff(409, { code: 'goal_completed', fieldErrors: { 'goals.1.goalId': ['goal_completed'] } }),
    );
    await submit(result);

    act(() => result.current.remove('goal-2'));

    expect(result.current.allocation.isBlocked).toBe(false);
    expect(result.current.allocation.status).toEqual({ kind: 'needs_review', unallocated: 60 });
  });
});

describe('usePlanForm Expected Attention (US-06-05-web AC-1, AC-2, AC-3)', () => {
  it('reads nothing with no row (AC-1)', async () => {
    renderPlanForm();
    await act(async () => {});

    expect(expectedRead).not.toHaveBeenCalled();
  });

  it('reads the IDs of the rows in row order, again on every add and remove (AC-2)', async () => {
    const { result } = renderPlanForm();

    act(() => result.current.add('goal-3'));
    await waitFor(() => expect(expectedRead).toHaveBeenLastCalledWith(['goal-3']));
    act(() => result.current.add('goal-1'));
    await waitFor(() => expect(expectedRead).toHaveBeenLastCalledWith(['goal-3', 'goal-1']));
    act(() => result.current.remove('goal-3'));
    await waitFor(() => expect(expectedRead).toHaveBeenLastCalledWith(['goal-1']));

    expect(expectedRead).toHaveBeenCalledTimes(3);
  });

  it('gives each row its api number and shows loading until it arrives (AC-1)', async () => {
    expectedRead.mockResolvedValue({
      kind: 'expected',
      items: [
        { goalId: 'goal-1', expectedAttention: 60 },
        { goalId: 'goal-2', expectedAttention: 40 },
      ],
    });
    const { result } = renderPlanForm();

    act(() => result.current.add('goal-1'));
    act(() => result.current.add('goal-2'));

    expect(result.current.expectedOf('goal-1')).toEqual({ kind: 'loading' });
    await waitFor(() =>
      expect(result.current.expectedOf('goal-1')).toEqual({ kind: 'value', percent: 60 }),
    );
    expect(result.current.expectedOf('goal-2')).toEqual({ kind: 'value', percent: 40 });
  });

  it('is unavailable for each row when the read failed (AC-3)', async () => {
    const { result } = renderPlanForm();
    act(() => result.current.add('goal-1'));

    await waitFor(() =>
      expect(result.current.expectedOf('goal-1')).toEqual({ kind: 'unavailable' }),
    );
  });

  it('never reads again for a typed Planned value or a refused row, and never changes it (AC-2, AC-3)', async () => {
    expectedRead.mockResolvedValue({
      kind: 'expected',
      items: [
        { goalId: 'goal-1', expectedAttention: 60 },
        { goalId: 'goal-2', expectedAttention: 40 },
      ],
    });
    const { result } = renderPlanForm();
    act(() => result.current.add('goal-1'));
    act(() => result.current.add('goal-2'));
    await waitFor(() => expect(expectedRead).toHaveBeenCalledTimes(2));
    await waitFor(() =>
      expect(result.current.expectedOf('goal-2')).toEqual({ kind: 'value', percent: 40 }),
    );

    act(() => result.current.change('goal-1', '40'));
    act(() => result.current.change('goal-2', '30'));
    fetchMock.mockResolvedValue(
      bff(409, { code: 'goal_archived', fieldErrors: { 'goals.1.goalId': ['goal_archived'] } }),
    );
    await submit(result);
    await act(async () => {});

    expect(result.current.rows.map((row) => row.refusal)).toEqual([null, 'archived']);
    expect(result.current.rows.map((row) => row.plannedAttention)).toEqual(['40', '30']);
    expect(expectedRead).toHaveBeenCalledTimes(2);
  });
});

describe('usePlanForm reorder (US-06-06-web AC-3)', () => {
  function withRows() {
    const view = renderPlanForm();
    for (const id of ['goal-1', 'goal-2', 'goal-3']) act(() => view.result.current.add(id));
    act(() => view.result.current.change('goal-1', '40'));
    act(() => view.result.current.change('goal-2', '35'));
    act(() => view.result.current.change('goal-3', '25'));
    return view;
  }

  it('puts the rows in the given order and keeps their typed values (AC-3)', () => {
    const { result } = withRows();

    act(() => result.current.reorder(['goal-3', 'goal-1', 'goal-2']));

    expect(ids(result.current.rows)).toEqual(['goal-3', 'goal-1', 'goal-2']);
    expect(result.current.rows.map((row) => row.plannedAttention)).toEqual(['25', '40', '35']);
  });

  it('ignores an unknown id (AC-3)', () => {
    const { result } = withRows();

    act(() => result.current.reorder(['goal-2', 'goal-99', 'goal-3', 'goal-1']));

    expect(ids(result.current.rows)).toEqual(['goal-2', 'goal-3', 'goal-1']);
  });

  it('sends the Goals of the confirm body in the new order (AC-3)', async () => {
    const { result } = withRows();
    act(() => result.current.reorder(['goal-2', 'goal-3', 'goal-1']));
    fetchMock.mockResolvedValue(bff(201));

    await submit(result);

    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(JSON.parse(init.body as string)).toEqual({
      version: 0,
      goals: [
        { goalId: 'goal-2', plannedAttention: 35 },
        { goalId: 'goal-3', plannedAttention: 25 },
        { goalId: 'goal-1', plannedAttention: 40 },
      ],
    });
  });

  it('reads Expected again with the Goal ids in the new order (AC-3)', async () => {
    const { result } = withRows();
    await waitFor(() =>
      expect(expectedRead).toHaveBeenLastCalledWith(['goal-1', 'goal-2', 'goal-3']),
    );

    act(() => result.current.reorder(['goal-3', 'goal-1', 'goal-2']));

    await waitFor(() =>
      expect(expectedRead).toHaveBeenLastCalledWith(['goal-3', 'goal-1', 'goal-2']),
    );
  });
});
