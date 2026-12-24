import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { FormEvent, ReactNode, RefObject } from 'react';
import { weeklyPlanVectors } from '@archipelago/shared/validation-vectors';
import { toast } from 'sonner';
import type { EligibleGoal } from '@/lib/api/list-eligible-goals';
import { getDashboardSaves } from '@/lib/utils/dashboard-save-store';
import { QUERY_DEFAULTS } from '@/providers/query-provider';
import { fakeLeaveGuard, guardWrapper } from '@/test/fake-leave-guard';
import { flush, goOffline, goOnline, networkDown, resetOnline, writeCalls } from '@/test/offline';
import { TestProviders } from '@/test/render-with-i18n';
import { planGoal, planVersion } from '@/test/fixtures/weekly-plan';
import type { PlanEdit, PlanFormProps } from '../types';
import { getExpectedAttention } from '../requests/get-expected-attention';
import { usePlanForm } from './use-plan-form';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn(), replace: vi.fn() }),
}));
vi.mock('../requests/get-expected-attention', () => ({ getExpectedAttention: vi.fn() }));

const expectedRead = vi.mocked(getExpectedAttention);

const GOALS: EligibleGoal[] = [
  { goalId: 'goal-1', name: 'Read books', projectId: 'project-1', projectName: 'Learning' },
  { goalId: 'goal-2', name: 'Ship the app', projectId: 'project-1', projectName: 'Work' },
  { goalId: 'goal-3', name: 'Run a marathon', projectId: 'project-1', projectName: 'Health' },
  { goalId: 'goal-4', name: 'Save money', projectId: 'project-1', projectName: 'Finance' },
  { goalId: 'goal-5', name: 'Learn Ukrainian', projectId: 'project-1', projectName: 'Languages' },
  { goalId: 'goal-6', name: 'Paint a wall', projectId: 'project-1', projectName: 'Home' },
];

const MANY: EligibleGoal[] = Array.from({ length: 101 }, (_, index) => ({
  goalId: `many-${index}`,
  name: `Goal ${index}`,
  projectId: 'project-1',
  projectName: 'Work',
}));
const ACCEPTED_COUNTS = weeklyPlanVectors.goals.accept.map(({ value }) => value.length);

function renderPlanForm(eligibleGoals: EligibleGoal[] = GOALS) {
  const props: PlanFormProps = {
    week: '2026-11-23',
    eligibleGoals,
    onConfirmed: vi.fn(),
    onPlanExists: vi.fn(),
    onGoalsRefused: vi.fn(),
    onCancel: vi.fn(),
    onDiscard: vi.fn(),
  };
  const client = new QueryClient();
  const Guard = guardWrapper(fakeLeaveGuard());
  const wrapper = ({ children }: { children: ReactNode }) => (
    <TestProviders>
      <Guard>
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      </Guard>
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

  it.each(ACCEPTED_COUNTS)('keeps every add up to %i rows (AC-1)', (count) => {
    const { result } = renderPlanForm(MANY);

    for (const goal of MANY.slice(0, count)) act(() => result.current.add(goal.goalId));

    expect(result.current.rows).toHaveLength(count);
    expect(result.current.isAtMax).toBe(count === 100);
  });

  it('adds no 101st row and is below the maximum again after a Remove (AC-1)', () => {
    const { result } = renderPlanForm(MANY);
    for (const goal of MANY.slice(0, 99)) act(() => result.current.add(goal.goalId));
    expect(result.current.isAtMax).toBe(false);

    act(() => result.current.add('many-99'));
    expect(result.current.isAtMax).toBe(true);
    act(() => result.current.add('many-100'));

    expect(result.current.rows).toHaveLength(100);
    act(() => result.current.remove('many-50'));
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

describe('usePlanForm edit mode (US-06-07-web AC-1 to AC-6)', () => {
  /** The edit-mode returns of the hook that the plan adds (Changes #15). */
  type EditForm = ReturnType<typeof usePlanForm> & {
    isSaveDisabled: boolean;
    saveRef: RefObject<HTMLButtonElement | null>;
  };
  const edit = (patch: Partial<PlanEdit> = {}): PlanEdit => ({
    current: planVersion({ version: 2 }),
    isStale: false,
    isRereading: false,
    onSaved: vi.fn(),
    onStale: vi.fn(),
    onReload: vi.fn(),
    ...patch,
  });
  /** In edit mode the props carry `edit`, not `onConfirmed` / `onPlanExists` (spec Components). */
  const editProps = (
    current: PlanEdit,
    onGoalsRefused: () => void,
    eligibleGoals: EligibleGoal[],
  ) =>
    ({
      week: '2026-11-23',
      eligibleGoals,
      onGoalsRefused,
      onCancel: vi.fn(),
      edit: current,
    }) as unknown as PlanFormProps;
  function renderEdit(first: PlanEdit = edit(), eligible: EligibleGoal[] = GOALS) {
    const onGoalsRefused = vi.fn();
    const client = new QueryClient();
    const Guard = guardWrapper(fakeLeaveGuard());
    const wrapper = ({ children }: { children: ReactNode }) => (
      <TestProviders>
        <Guard>
          <QueryClientProvider client={client}>{children}</QueryClientProvider>
        </Guard>
      </TestProviders>
    );
    const view = renderHook(
      ({ current }: { current: PlanEdit }) =>
        usePlanForm(editProps(current, onGoalsRefused, eligible)) as EditForm,
      { wrapper, initialProps: { current: first } },
    );
    return { ...view, onGoalsRefused };
  }
  const sent = (call = 0) =>
    JSON.parse((fetchMock.mock.calls[call]?.[1] as RequestInit).body as string);
  const activeGoal = (goalId: string, name: string, plannedAttention: number) =>
    planGoal({ goalId, name, plannedAttention });

  it('starts with the rows of the opened version in its order, as text, and offers the other Goals (AC-1)', () => {
    const { result } = renderEdit();

    expect(result.current.rows).toEqual([
      {
        goalId: 'goal-1',
        name: 'Read books',
        projectName: 'Learning',
        plannedAttention: '60',
        refusal: null,
        retained: null,
      },
      {
        goalId: 'goal-2',
        name: 'Ship the app',
        projectName: 'Learning',
        plannedAttention: '40',
        refusal: null,
        retained: null,
      },
    ]);
    expect(result.current.options.map((option) => option.value)).toEqual([
      'goal-3',
      'goal-4',
      'goal-5',
      'goal-6',
    ]);
  });

  it('keeps Save disabled and sends nothing while the draft equals the opened version (AC-1)', async () => {
    const { result } = renderEdit();
    expect(result.current.rows).toHaveLength(2);
    expect(result.current.isSaveDisabled).toBe(true);

    await submit(result);

    expect(fetchMock).not.toHaveBeenCalled();
    expect(result.current.isSaving).toBe(false);
  });

  it('treats a Goal removed and added back with the same number in the same place as unchanged (AC-1)', () => {
    const { result } = renderEdit();

    act(() => result.current.remove('goal-2'));
    expect(result.current.isSaveDisabled).toBe(false);
    act(() => result.current.add('goal-2'));
    act(() => result.current.change('goal-2', '40'));

    expect(ids(result.current.rows)).toEqual(['goal-1', 'goal-2']);
    expect(result.current.isSaveDisabled).toBe(true);
  });

  it('enables Save for a changed number and sends PUT with the opened version and parsed numbers (AC-2)', async () => {
    const { result } = renderEdit();
    act(() => result.current.change('goal-1', '50'));
    fetchMock.mockResolvedValue(bff(200));

    expect(result.current.isSaveDisabled).toBe(false);
    await submit(result);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('/api/focus/plans/2026-11-23');
    expect(init.method).toBe('PUT');
    expect(sent()).toEqual({
      version: 2,
      goals: [
        { goalId: 'goal-1', plannedAttention: 50 },
        { goalId: 'goal-2', plannedAttention: 40 },
      ],
    });
  });

  it.each([
    [
      'a Goal added',
      (form: EditForm) => {
        form.add('goal-3');
        form.change('goal-3', '10');
      },
    ],
    [
      'a Goal replaced',
      (form: EditForm) => {
        form.remove('goal-2');
        form.add('goal-3');
        form.change('goal-3', '40');
      },
    ],
  ])('sends PUT with the opened version for %s (AC-2)', async (_name, apply) => {
    const opened = planVersion({
      version: 5,
      goals: [activeGoal('goal-1', 'Read books', 50), activeGoal('goal-2', 'Ship the app', 40)],
    });
    const { result } = renderEdit(edit({ current: opened }));
    fetchMock.mockResolvedValue(bff(200));
    act(() => apply(result.current));

    expect(result.current.isSaveDisabled).toBe(false);
    await submit(result);

    expect(sent().version).toBe(5);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('enables Save for a new order alone and sends the same version with the new order (AC-3)', async () => {
    const { result } = renderEdit();
    act(() => result.current.reorder(['goal-2', 'goal-1']));
    fetchMock.mockResolvedValue(bff(200));

    expect(result.current.isSaveDisabled).toBe(false);
    await submit(result);

    expect(sent()).toEqual({
      version: 2,
      goals: [
        { goalId: 'goal-2', plannedAttention: 40 },
        { goalId: 'goal-1', plannedAttention: 60 },
      ],
    });
  });

  it('marks an inactive Goal of the opened version as retained, never blocking, and keeps or removes it (AC-4)', () => {
    const inactive = planGoal({
      goalId: 'goal-2',
      name: 'Ship the app',
      plannedAttention: 40,
      completed: true,
    });
    const { result } = renderEdit(
      edit({ current: planVersion({ version: 2, goals: [planGoal(), inactive] }) }),
    );
    expect(result.current.rows.map((row) => row.retained)).toEqual([null, 'completed']);
    expect(result.current.isSaveDisabled).toBe(true);

    act(() => result.current.change('goal-2', '30'));

    expect(result.current.allocation.isBlocked).toBe(false);
    expect(result.current.isSaveDisabled).toBe(false);
    act(() => result.current.remove('goal-2'));
    expect(result.current.isSaveDisabled).toBe(false);
  });

  it('does not offer a removed inactive Goal again, since the api no longer lists it (AC-4)', () => {
    const inactive = planGoal({
      goalId: 'goal-2',
      name: 'Ship the app',
      plannedAttention: 40,
      archived: true,
    });
    const eligibleWithout = GOALS.filter((goal) => goal.goalId !== 'goal-2');
    const { result } = renderEdit(
      edit({ current: planVersion({ version: 2, goals: [planGoal(), inactive] }) }),
      eligibleWithout,
    );
    expect(result.current.rows[1]?.retained).toBe('archived');

    act(() => result.current.remove('goal-2'));

    expect(ids(result.current.rows)).toEqual(['goal-1']);
    expect(result.current.options.map((option) => option.value)).not.toContain('goal-2');
  });

  it('calls onSaved once on a 200 and holds the lock and the loading until the form closes (AC-2)', async () => {
    const current = edit();
    const { result } = renderEdit(current);
    act(() => result.current.change('goal-1', '50'));
    fetchMock.mockResolvedValue(bff(200));

    await submit(result);
    await submit(result);

    expect(current.onSaved).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(result.current.isSaving).toBe(true);
    expect(toast.getToasts()).toHaveLength(0);
  });

  it('calls onStale once on a 409 stale_write, ends the loading and holds the lock (AC-5)', async () => {
    const current = edit();
    const { result, rerender } = renderEdit(current);
    act(() => result.current.change('goal-1', '50'));
    fetchMock.mockResolvedValue(bff(409, { code: 'stale_write' }));

    await submit(result);

    expect(current.onStale).toHaveBeenCalledTimes(1);
    expect(current.onSaved).not.toHaveBeenCalled();
    expect(result.current.isSaving).toBe(false);
    expect(result.current.rows.map((row) => row.plannedAttention)).toEqual(['50', '40']);
    rerender({ current: { ...current, isStale: true } });
    await submit(result);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('keeps Save disabled while stale and releases the lock when the conflict ends with the form open (AC-5)', async () => {
    const current = edit();
    const { result, rerender } = renderEdit(current);
    act(() => result.current.change('goal-1', '50'));
    fetchMock.mockResolvedValue(bff(409, { code: 'stale_write' }));
    await submit(result);
    rerender({ current: { ...current, isStale: true } });
    expect(result.current.isSaveDisabled).toBe(true);

    rerender({ current: { ...current, isStale: false } });
    expect(result.current.isSaveDisabled).toBe(false);
    fetchMock.mockResolvedValue(bff(200));
    await submit(result);

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('puts the focus on Save Changes when the conflict starts (AC-5)', async () => {
    const current = edit();
    const { result, rerender } = renderEdit(current);
    const save = document.body.appendChild(document.createElement('button'));
    result.current.saveRef.current = save;

    rerender({ current: { ...current, isStale: true } });

    await waitFor(() => expect(save).toHaveFocus());
    save.remove();
  });

  it('marks only the refused new Goal, keeps the draft, calls onGoalsRefused once, no toast, unlocks (AC-6)', async () => {
    const opened = planVersion({
      version: 2,
      goals: [activeGoal('goal-1', 'Read books', 50), activeGoal('goal-2', 'Ship the app', 30)],
    });
    const { result, onGoalsRefused } = renderEdit(edit({ current: opened }));
    act(() => result.current.add('goal-3'));
    act(() => result.current.change('goal-3', '10'));
    fetchMock.mockResolvedValue(
      bff(409, { code: 'goal_archived', fieldErrors: { 'goals.2.goalId': ['goal_archived'] } }),
    );

    await submit(result);

    expect(result.current.rows.map((row) => row.refusal)).toEqual([null, null, 'archived']);
    expect(result.current.rows.map((row) => row.plannedAttention)).toEqual(['50', '30', '10']);
    expect(onGoalsRefused).toHaveBeenCalledTimes(1);
    expect(toast.getToasts()).toHaveLength(0);
    expect(result.current.isSaving).toBe(false);
    expect(result.current.allocation.status).toEqual({ kind: 'refused', count: 1 });
    expect(result.current.isSaveDisabled).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['a 422 week_in_past', 422, { code: 'week_in_past' }],
    ['a 409 week_finalized', 409, { code: 'week_finalized' }],
    ['a 500', 500, { code: 'unexpected' }],
    ['a 400', 400, { code: 'validation_failed' }],
  ])(
    'shows one error toast for %s, keeps the draft, unlocks and never retries (AC-6)',
    async (_name, status, json) => {
      const current = edit();
      const { result } = renderEdit(current);
      act(() => result.current.change('goal-1', '50'));
      fetchMock.mockResolvedValue(bff(status, json));

      await submit(result);

      await waitFor(() => expect(toast.getToasts()).toHaveLength(1));
      expect(result.current.rows.map((row) => row.plannedAttention)).toEqual(['50', '40']);
      expect(result.current.isSaving).toBe(false);
      expect(current.onSaved).not.toHaveBeenCalled();
      expect(current.onStale).not.toHaveBeenCalled();
      expect(fetchMock).toHaveBeenCalledTimes(1);
    },
  );
});

describe('usePlanForm while a save is pending (US-06-07-web AC-2)', () => {
  const never = () => fetchMock.mockReturnValue(new Promise<Response>(() => {}));
  const begin = (hook: ReturnType<typeof renderPlanForm>['result']) =>
    act(() => {
      void hook.current.onSubmit({
        preventDefault: vi.fn(),
      } as unknown as FormEvent<HTMLFormElement>);
    });

  it('ignores add, remove and change in create mode, and keeps the rows as sent (AC-2)', () => {
    never();
    const { result } = renderPlanForm();
    act(() => result.current.add('goal-1'));
    act(() => result.current.change('goal-1', '100'));
    begin(result);
    expect(result.current.isSaving).toBe(true);

    act(() => result.current.add('goal-2'));
    act(() => result.current.change('goal-1', '10'));
    act(() => result.current.remove('goal-1'));

    expect(result.current.rows.map((row) => [row.goalId, row.plannedAttention])).toEqual([
      ['goal-1', '100'],
    ]);
  });

  it('ignores add, remove and change in edit mode too (AC-2)', async () => {
    const opened = planVersion({ version: 2 });
    const current: PlanEdit = {
      current: opened,
      isStale: false,
      isRereading: false,
      onSaved: vi.fn(),
      onStale: vi.fn(),
      onReload: vi.fn(),
    };
    const client = new QueryClient();
    const Guard = guardWrapper(fakeLeaveGuard());
    const wrapper = ({ children }: { children: ReactNode }) => (
      <TestProviders>
        <Guard>
          <QueryClientProvider client={client}>{children}</QueryClientProvider>
        </Guard>
      </TestProviders>
    );
    const props = {
      week: '2026-11-23',
      eligibleGoals: GOALS,
      onGoalsRefused: vi.fn(),
      onCancel: vi.fn(),
      onDiscard: vi.fn(),
      edit: current,
    } as unknown as PlanFormProps;
    const { result } = renderHook(() => usePlanForm(props), { wrapper });
    act(() => result.current.change('goal-1', '50'));
    never();
    begin(result);

    act(() => result.current.add('goal-3'));
    act(() => result.current.change('goal-1', '10'));
    act(() => result.current.remove('goal-2'));

    expect(result.current.rows.map((row) => [row.goalId, row.plannedAttention])).toEqual([
      ['goal-1', '50'],
      ['goal-2', '40'],
    ]);
  });
});

describe('usePlanForm edit save while offline (US-00-36-web AC-1, AC-2, AC-3, AC-5)', () => {
  function renderOffline() {
    const current: PlanEdit = {
      current: planVersion({ version: 2 }),
      isStale: false,
      isRereading: false,
      onSaved: vi.fn(),
      onStale: vi.fn(),
      onReload: vi.fn(),
    };
    const onCancel = vi.fn();
    const client = new QueryClient({ defaultOptions: QUERY_DEFAULTS });
    const Guard = guardWrapper(fakeLeaveGuard());
    const wrapper = ({ children }: { children: ReactNode }) => (
      <TestProviders>
        <Guard>
          <QueryClientProvider client={client}>{children}</QueryClientProvider>
        </Guard>
      </TestProviders>
    );
    const props = {
      week: '2026-11-23',
      eligibleGoals: GOALS,
      onGoalsRefused: vi.fn(),
      onCancel,
      onDiscard: vi.fn(),
      edit: current,
    } as unknown as PlanFormProps;
    return { current, onCancel, ...renderHook(() => usePlanForm(props), { wrapper }) };
  }
  const press = (hook: ReturnType<typeof renderOffline>['result']) =>
    act(() => {
      void hook.current.onSubmit({
        preventDefault: vi.fn(),
      } as unknown as FormEvent<HTMLFormElement>);
    });
  const amounts = (hook: ReturnType<typeof renderOffline>['result']) =>
    hook.current.rows.map((row) => row.plannedAttention);

  afterEach(resetOnline);

  it('fails the save at once with the save toast, keeps the values and sends nothing when the connection returns (AC-1, AC-2, AC-3)', async () => {
    fetchMock.mockImplementation(networkDown);
    const { result, current, onCancel } = renderOffline();
    act(() => result.current.change('goal-1', '50'));
    goOffline();

    press(result);

    await waitFor(() => expect(toast.getToasts()).toHaveLength(1));
    expect(writeCalls(fetchMock)).toHaveLength(1);
    expect(writeCalls(fetchMock)[0]?.[1]?.method).toBe('PUT');
    expect(result.current.isSaving).toBe(false);
    expect(amounts(result)).toEqual(['50', '40']);
    expect(current.onSaved).not.toHaveBeenCalled();
    await act(async () => result.current.handleCancel());
    expect(onCancel).toHaveBeenCalledTimes(1);
    goOnline();
    await act(flush);
    expect(writeCalls(fetchMock)).toHaveLength(1);
  });

  it('sends a second PUT when the user submits again (AC-1, AC-3)', async () => {
    fetchMock.mockImplementation(networkDown);
    const { result } = renderOffline();
    act(() => result.current.change('goal-1', '50'));
    goOffline();
    press(result);
    await waitFor(() => expect(result.current.isSaving).toBe(false));
    await waitFor(() => expect(writeCalls(fetchMock)).toHaveLength(1));

    press(result);

    await waitFor(() => expect(writeCalls(fetchMock)).toHaveLength(2));
  });

  it('saves a changed edit once online under the shared defaults (AC-5)', async () => {
    fetchMock.mockResolvedValue(bff(200));
    const { result, current } = renderOffline();
    act(() => result.current.change('goal-1', '50'));

    press(result);

    await waitFor(() => expect(current.onSaved).toHaveBeenCalledTimes(1));
    expect(writeCalls(fetchMock)).toHaveLength(1);
  });
});

describe('usePlanForm leave guard (US-06-08-web AC-1 to AC-6)', () => {
  /** A promise that stays pending until `finish`, as a history pop that is still going on. */
  function slowLeave() {
    let finish: () => void = () => {};
    const leave = vi.fn(() => new Promise<void>((done) => (finish = done)));
    return { leave, finish: () => act(async () => finish()) };
  }
  const edit = (patch: Partial<PlanEdit> = {}): PlanEdit => ({
    current: planVersion({ version: 2 }),
    isStale: false,
    isRereading: false,
    onSaved: vi.fn(),
    onStale: vi.fn(),
    onReload: vi.fn(),
    ...patch,
  });
  function renderGuarded(current?: PlanEdit, leave?: () => Promise<void>) {
    const guard = fakeLeaveGuard(leave ? { leave } : {});
    const base = {
      week: '2026-11-23',
      eligibleGoals: GOALS,
      onGoalsRefused: vi.fn(),
      onCancel: vi.fn(),
      onDiscard: vi.fn(),
    };
    const props = (current
      ? { ...base, edit: current }
      : { ...base, onConfirmed: vi.fn(), onPlanExists: vi.fn() }) as unknown as PlanFormProps & {
      onConfirmed: () => void;
      onPlanExists: () => void;
    };
    const client = new QueryClient();
    const Guard = guardWrapper(guard);
    const wrapper = ({ children }: { children: ReactNode }) => (
      <TestProviders>
        <Guard>
          <QueryClientProvider client={client}>{children}</QueryClientProvider>
        </Guard>
      </TestProviders>
    );
    return { guard, props, ...renderHook(() => usePlanForm(props), { wrapper }) };
  }
  const submitPending = (hook: ReturnType<typeof renderGuarded>['result']) =>
    act(async () => {
      void hook.current.onSubmit({
        preventDefault: vi.fn(),
      } as unknown as FormEvent<HTMLFormElement>);
    });

  it('arms with onDiscard once a Create row exists and not before (AC-1, AC-3)', () => {
    const { result, guard, props } = renderGuarded();
    expect(guard.arm).not.toHaveBeenCalled();

    act(() => result.current.add('goal-1'));

    expect(guard.arm).toHaveBeenCalledTimes(1);
    vi.mocked(guard.arm).mock.calls[0]?.[0]();
    expect(props.onDiscard).toHaveBeenCalledTimes(1);
  });

  it('arms an Edit only once the draft differs from the opened version (AC-1, AC-3)', () => {
    const { result, guard } = renderGuarded(edit());
    expect(guard.arm).not.toHaveBeenCalled();

    act(() => result.current.change('goal-1', '50'));
    expect(guard.arm).toHaveBeenCalledTimes(1);
  });

  it('lets the guard go before it calls onCancel on a changed draft (AC-3)', async () => {
    const { leave, finish } = slowLeave();
    const { result, props } = renderGuarded(undefined, leave);
    act(() => result.current.add('goal-1'));
    leave.mockClear();

    act(() => void result.current.handleCancel());

    expect(leave).toHaveBeenCalledTimes(1);
    expect(props.onCancel).not.toHaveBeenCalled();
    await finish();
    expect(props.onCancel).toHaveBeenCalledTimes(1);
  });

  it('does not let the guard go nor cancel while the save is pending (AC-3, AC-6)', async () => {
    const { result, guard, props } = renderGuarded();
    act(() => result.current.add('goal-1'));
    act(() => result.current.change('goal-1', '100'));
    fetchMock.mockImplementation(() => new Promise<Response>(() => {}));
    await submitPending(result);
    vi.mocked(guard.leave).mockClear();

    await act(async () => result.current.handleCancel());

    expect(guard.leave).not.toHaveBeenCalled();
    expect(props.onCancel).not.toHaveBeenCalled();
  });

  async function awaitsLeave(
    status: number,
    body: unknown,
    current: PlanEdit | undefined,
    called: (props: ReturnType<typeof renderGuarded>['props']) => ReturnType<typeof vi.fn>,
  ) {
    const { leave, finish } = slowLeave();
    const view = renderGuarded(current, leave);
    if (current) act(() => view.result.current.change('goal-1', '50'));
    else act(() => view.result.current.add('goal-1'));
    if (!current) act(() => view.result.current.change('goal-1', '100'));
    fetchMock.mockResolvedValue(bff(status, body));
    leave.mockClear();

    await submitPending(view.result);
    await waitFor(() => expect(leave).toHaveBeenCalledTimes(1));
    const spy = called(view.props);
    expect(spy).not.toHaveBeenCalled();
    await finish();
    expect(spy).toHaveBeenCalledTimes(1);
  }

  it('lets the guard go before onConfirmed after a 201 (AC-3)', async () => {
    await awaitsLeave(201, undefined, undefined, (props) => vi.mocked(props.onConfirmed));
  });

  it('shows the toast, then lets the guard go before onPlanExists (AC-3)', async () => {
    await awaitsLeave(409, { code: 'stale_write' }, undefined, (props) => {
      expect(toast.getToasts()).toHaveLength(1);
      return vi.mocked(props.onPlanExists);
    });
  });

  it('lets the guard go before edit.onSaved after a 200 (AC-3)', async () => {
    const current = edit();
    await awaitsLeave(200, undefined, current, () => vi.mocked(current.onSaved));
  });

  it('Reload lets the guard go before edit.onReload (AC-5)', async () => {
    const current = edit({ isStale: true });
    const { leave, finish } = slowLeave();
    const { result } = renderGuarded(current, leave);
    leave.mockClear();

    act(() => void result.current.handleReload());

    expect(leave).toHaveBeenCalledTimes(1);
    expect(current.onReload).not.toHaveBeenCalled();
    await finish();
    expect(current.onReload).toHaveBeenCalledTimes(1);
  });

  it('keeps the guard on a stale_write, a refusal and a failure (AC-5, AC-6)', async () => {
    const current = edit();
    const { result, guard } = renderGuarded(current);
    act(() => result.current.change('goal-1', '50'));
    vi.mocked(guard.leave).mockClear();

    for (const response of [
      bff(409, { code: 'stale_write' }),
      bff(422, { code: 'week_in_past' }),
      bff(500),
    ]) {
      fetchMock.mockResolvedValue(response);
      await submit(result);
      act(() => {
        toast.dismiss();
      });
    }

    expect(guard.leave).not.toHaveBeenCalled();
    expect(guard.disarm).not.toHaveBeenCalled();
  });
});

describe('usePlanForm opened on a carried plan (US-06-09-web AC-1, AC-2, AC-5)', () => {
  const OPENING = [
    planGoal({ goalId: 'goal-2', name: 'Ship the app', plannedAttention: 40 }),
    planGoal({ goalId: 'goal-1', plannedAttention: 60, completed: true }),
  ];
  function renderOpened(overrides: Partial<PlanFormProps> = {}) {
    const onSavingChange = vi.fn();
    const onDirtyChange = vi.fn();
    const guard = fakeLeaveGuard();
    const props: PlanFormProps = {
      week: '2026-11-23',
      eligibleGoals: GOALS,
      onConfirmed: vi.fn(),
      onPlanExists: vi.fn(),
      onGoalsRefused: vi.fn(),
      onCancel: vi.fn(),
      onDiscard: vi.fn(),
      opening: OPENING,
      isPageOpened: true,
      onSavingChange,
      onDirtyChange,
      ...overrides,
    } as PlanFormProps;
    const Guard = guardWrapper(guard);
    const wrapper = ({ children }: { children: ReactNode }) => (
      <TestProviders>
        <Guard>
          <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
        </Guard>
      </TestProviders>
    );
    return {
      guard,
      onSavingChange,
      onDirtyChange,
      ...renderHook(() => usePlanForm(props), { wrapper }),
    };
  }

  it('seeds the rows from the opening in order, with the refusal of an inactive Goal (AC-1, AC-2)', () => {
    const { result } = renderOpened();

    expect(result.current.rows).toEqual([
      {
        goalId: 'goal-2',
        name: 'Ship the app',
        projectName: 'Learning',
        plannedAttention: '40',
        refusal: null,
      },
      {
        goalId: 'goal-1',
        name: 'Read books',
        projectName: 'Learning',
        plannedAttention: '60',
        refusal: 'completed',
      },
    ]);
    expect(result.current.allocation.isBlocked).toBe(true);
  });

  it('has no Edit change in a create form: planChange stays null (AC-1)', () => {
    const { result } = renderOpened();

    expect(result.current.planChange).toBeNull();
    expect(result.current.isSaveDisabled).toBe(true);
  });

  it('arms the leave guard on no change of the opening and arms it on a value, an add, a remove and an order (AC-5)', () => {
    const { result, guard } = renderOpened();
    expect(guard.arm).not.toHaveBeenCalled();

    act(() => result.current.change('goal-2', '45'));
    expect(guard.arm).toHaveBeenCalledTimes(1);
    act(() => result.current.change('goal-2', '40'));
    expect(guard.disarm).toHaveBeenCalled();
    guard.arm = vi.fn();

    act(() => result.current.reorder(['goal-1', 'goal-2']));
    expect(guard.arm).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['a Goal added', (r: ReturnType<typeof renderOpened>['result']) => r.current.add('goal-3')],
    [
      'a Goal removed',
      (r: ReturnType<typeof renderOpened>['result']) => r.current.remove('goal-1'),
    ],
  ])('arms the leave guard for %s (AC-5)', (name, change) => {
    const { result, guard } = renderOpened();

    act(() => change(result));

    expect(result.current.rows).toHaveLength(name === 'a Goal added' ? 3 : 1);
    expect(guard.arm).toHaveBeenCalledTimes(1);
  });

  it('tells its owner the saving state: true when Confirm starts, false when it fails (AC-3)', async () => {
    fetchMock.mockResolvedValue(bff(500, { code: 'unexpected' }));
    const { result, onSavingChange } = renderOpened();
    act(() => result.current.remove('goal-1'));

    await submit(result);

    expect(onSavingChange.mock.calls).toEqual([[true], [false]]);
  });

  it('posts version 0 with the remaining carried rows in order (AC-1)', async () => {
    fetchMock.mockResolvedValue(bff(201));
    const { result } = renderOpened();
    act(() => result.current.remove('goal-1'));

    await submit(result);

    const body = JSON.parse((fetchMock.mock.calls[0]?.[1] as RequestInit).body as string);
    expect(body).toEqual({ version: 0, goals: [{ goalId: 'goal-2', plannedAttention: 40 }] });
  });

  it('reports dirty to its owner: true on a change of the opening, false once undone (AC-5)', () => {
    const { result, onDirtyChange } = renderOpened();
    expect(onDirtyChange).toHaveBeenLastCalledWith(false);

    act(() => result.current.change('goal-2', '45'));
    expect(onDirtyChange).toHaveBeenLastCalledWith(true);

    act(() => result.current.change('goal-2', '40'));
    expect(onDirtyChange).toHaveBeenLastCalledWith(false);
  });

  it('reports dirty for the order alone, a Goal added and a Goal removed (AC-5)', () => {
    const { result, onDirtyChange } = renderOpened();

    act(() => result.current.reorder(['goal-1', 'goal-2']));
    expect(onDirtyChange).toHaveBeenLastCalledWith(true);
    act(() => result.current.reorder(['goal-2', 'goal-1']));
    expect(onDirtyChange).toHaveBeenLastCalledWith(false);
    act(() => result.current.remove('goal-1'));
    expect(onDirtyChange).toHaveBeenLastCalledWith(true);
  });

  it('reports dirty of a form without an opening once it has a row (AC-5)', () => {
    const { result, onDirtyChange } = renderOpened({ opening: undefined });
    expect(onDirtyChange).toHaveBeenLastCalledWith(false);

    act(() => result.current.add('goal-3'));

    expect(onDirtyChange).toHaveBeenLastCalledWith(true);
  });

  it('reports not dirty when the form goes away, so a closed form holds nothing (AC-5)', () => {
    const { result, onDirtyChange, unmount } = renderOpened();
    act(() => result.current.change('goal-2', '45'));
    expect(onDirtyChange).toHaveBeenLastCalledWith(true);

    unmount();

    expect(onDirtyChange).toHaveBeenLastCalledWith(false);
  });
});

describe('the save signal of the Dashboard (US-07-08-web AC-1, AC-2)', () => {
  async function submitted(
    hook: Pick<ReturnType<typeof renderPlanForm>, 'result'>,
    response: Response,
  ) {
    act(() => {
      if (hook.result.current.rows.length === 0) hook.result.current.add('goal-1');
    });
    act(() => hook.result.current.change('goal-1', '100'));
    fetchMock.mockResolvedValue(response);
    const before = getDashboardSaves();
    await submit(hook.result);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    return getDashboardSaves() - before;
  }

  it.each([
    ['a confirmed plan', 1, () => bff(201)],
    ['a refusal', 0, () => bff(422, { code: 'week_in_past' })],
    ['a plan that exists', 0, () => bff(409, { code: 'stale_write' })],
    ['a failure', 0, () => bff(500, { code: 'unexpected' })],
  ])('raises it on Confirm for %s %i times', async (_name, raised, response) => {
    expect(await submitted(renderPlanForm(), response())).toBe(raised);
  });

  it.each([
    ['a saved plan', 1, () => bff(200)],
    ['a conflict', 0, () => bff(409, { code: 'stale_write' })],
    ['a refusal', 0, () => bff(422, { code: 'week_in_past' })],
    ['a failure', 0, () => bff(500, { code: 'unexpected' })],
  ])('raises it on Save Changes for %s %i times', async (_name, raised, response) => {
    const edit: PlanEdit = {
      current: planVersion({
        version: 2,
        goals: [planGoal({ goalId: 'goal-1', plannedAttention: 60 })],
      }),
      isStale: false,
      isRereading: false,
      onSaved: vi.fn(),
      onStale: vi.fn(),
      onReload: vi.fn(),
    };
    const client = new QueryClient();
    const Guard = guardWrapper(fakeLeaveGuard());
    const props = {
      week: '2026-11-23',
      eligibleGoals: GOALS,
      onGoalsRefused: vi.fn(),
      onCancel: vi.fn(),
      edit,
    } as unknown as PlanFormProps;
    const hook = renderHook(() => usePlanForm(props), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <TestProviders>
          <Guard>
            <QueryClientProvider client={client}>{children}</QueryClientProvider>
          </Guard>
        </TestProviders>
      ),
    });

    expect(await submitted(hook, response())).toBe(raised);
  });
});
