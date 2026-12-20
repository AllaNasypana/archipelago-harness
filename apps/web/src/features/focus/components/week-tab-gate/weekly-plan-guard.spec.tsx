import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useEffect, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { GuardedLink } from '@/components/ui/guarded-link';
import { PAGE_TITLE_ID } from '@/components/ui/page-header';
import { Toaster } from '@/components/ui/toaster';
import { getMessages, I18nProvider } from '@/features/i18n';
import type { PlanVersion } from '@/lib/api/get-weekly-plan';
import type { EligibleGoal } from '@/lib/api/list-eligible-goals';
import type { CarriedPlan } from '../../types';
import { LeaveGuardProvider } from '@/providers/leave-guard-provider';
import { planGoal, planVersion } from '@/test/fixtures/weekly-plan';
import { WeekMarkedLink } from '../week-marked-link';
import { WeeklyPlanCreate } from './weekly-plan-create';
import { WeeklyPlanEdit } from './weekly-plan-edit';

const refresh = vi.fn();
const push = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh, push, replace: vi.fn() }),
}));
vi.mock('../week-load-error', () => ({ WeekLoadError: () => <p>load-error</p> }));
vi.mock('../../requests/get-expected-attention', () => ({
  getExpectedAttention: vi.fn(async () => ({ kind: 'failed' })),
}));

const WEEK = '2026-11-23';
const GOALS: EligibleGoal[] = [
  { goalId: 'goal-1', name: 'Read books', projectId: 'project-1', projectName: 'Learning' },
  { goalId: 'goal-2', name: 'Ship the app', projectId: 'project-1', projectName: 'Work' },
  { goalId: 'goal-3', name: 'Run a marathon', projectId: 'project-1', projectName: 'Health' },
];
const V2 = planVersion({
  version: 2,
  goals: [
    planGoal({ goalId: 'goal-1', plannedAttention: 60 }),
    planGoal({ goalId: 'goal-2', name: 'Ship the app', plannedAttention: 40 }),
  ],
});
const fetchMock = vi.fn<typeof fetch>();
const bff = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status });
type User = ReturnType<typeof userEvent.setup>;

/** What Next does on `router.refresh()`: new props for the same component. */
const refreshBridge: { apply: (plan: PlanVersion) => void } = { apply: () => {} };
let reading = deferred();
function deferred() {
  let resolve: () => void = () => {};
  const promise = new Promise<void>((done) => (resolve = done));
  return { promise, resolve };
}

/** The page: a title in `main`, links outside the plan block, the real guard and its dialog. */
function Page({ children }: { children: ReactNode }) {
  return (
    <I18nProvider locale="en" messages={getMessages('en')}>
      <LeaveGuardProvider>
        <QueryClientProvider client={new QueryClient()}>
          <nav>
            <GuardedLink href="/en/projects">Projects</GuardedLink>
            <WeekMarkedLink href="/en/weekly-focus?tab=comparison" mark="tab">
              Comparison
            </WeekMarkedLink>
            <WeekMarkedLink href="/en/weekly-focus?week=2026-11-16" mark="previous">
              Previous week
            </WeekMarkedLink>
          </nav>
          <main>
            <h1 id={PAGE_TITLE_ID} tabIndex={-1}>
              Page title
            </h1>
            {children}
          </main>
        </QueryClientProvider>
        <Toaster />
      </LeaveGuardProvider>
    </I18nProvider>
  );
}

function EditPage() {
  const [plan, setPlan] = useState(V2);
  useEffect(() => {
    refreshBridge.apply = setPlan;
  }, []);
  return (
    <Page>
      <WeeklyPlanEdit
        title="Weekly Plan"
        week={WEEK}
        plan={plan}
        eligibleGoals={GOALS}
        badges={<span>Current v{plan.version}</span>}
        view={<p>Read view v{plan.version}</p>}
      />
    </Page>
  );
}
const renderCreate = () =>
  render(
    <Page>
      <WeeklyPlanCreate
        title="Weekly Plan"
        week={WEEK}
        eligibleGoals={GOALS}
        carry={{ carried: null }}
      />
    </Page>,
  );
const renderEdit = () => render(<EditPage />);

const link = (name = 'Projects') => screen.getByRole('link', { name });
const stay = () => screen.findByRole('button', { name: 'Stay on Page' });
const discard = () => screen.findByRole('button', { name: 'Discard Changes' });
const noDialog = () => expect(screen.queryByRole('button', { name: 'Stay on Page' })).toBeNull();
const createButton = () => screen.getByRole('button', { name: 'Create Weekly Plan' });
const editButton = () => screen.getByRole('button', { name: 'Edit Plan' });
const cancelButton = () => screen.getByRole('button', { name: 'Cancel' });
const field = (goal: string) => screen.getByRole('textbox', { name: `Planned Attention: ${goal}` });
const unloadPrevented = () => {
  const event = new Event('beforeunload', { cancelable: true });
  window.dispatchEvent(event);
  return event.defaultPrevented;
};
const LONG = { timeout: 3000 };

async function addGoal(user: User, label: string) {
  await user.click(screen.getByRole('combobox', { name: /^Add a goal/, hidden: true }));
  const listbox = await screen.findByRole('listbox');
  await user.click(within(listbox).getByRole('option', { name: label }));
}
/** Create opened with one Goal row: a changed draft. */
async function openCreateWithRow(user: User) {
  renderCreate();
  await user.click(createButton());
  await addGoal(user, 'Read books — Learning');
}
/** Edit opened and a number changed: a changed draft. */
async function openEditChanged(user: User) {
  renderEdit();
  await user.click(editButton());
  await user.clear(field('Read books'));
  await user.type(field('Read books'), '50');
}
/** The page re-read lands: the new props arrive and the transition ends. */
const land = (next: PlanVersion) =>
  act(async () => {
    refreshBridge.apply(next);
    reading.resolve();
  });

beforeEach(() => {
  reading = deferred();
  refresh.mockReset().mockImplementation(() => reading.promise);
  push.mockReset();
  fetchMock.mockReset().mockResolvedValue(bff(200));
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(async () => {
  vi.unstubAllGlobals();
  await act(async () => reading.resolve());
  act(() => {
    toast.dismiss();
  });
  await waitFor(() => expect(toast.getToasts()).toHaveLength(0));
});

describe('Create asks before a changed draft is lost (AC-1)', () => {
  it('asks on a link, Stay keeps the row and its value, Discard shows the Empty state and leaves (AC-1)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await openCreateWithRow(user);
    await user.type(field('Read books'), '70');

    await user.click(link());
    await user.click(await stay());

    noDialog();
    expect(field('Read books')).toHaveValue('70');
    expect(push).not.toHaveBeenCalled();
    await user.click(link());
    await user.click(await discard());
    await waitFor(() => expect(push).toHaveBeenCalledTimes(1), LONG);
    expect(push).toHaveBeenCalledWith('/en/projects');
    expect(createButton()).toBeVisible();
    expect(createButton()).not.toHaveFocus();
    expect(screen.queryByRole('textbox')).toBeNull();
  });

  it('drops the draft for good: Create pressed again opens a form with no row (AC-1)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await openCreateWithRow(user);
    await user.click(link());
    await user.click(await discard());
    await waitFor(() => expect(push).toHaveBeenCalledTimes(1), LONG);

    await user.click(createButton());

    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.getByRole('combobox', { name: /^Add a goal/, hidden: true })).toBeVisible();
  });
});

describe('Edit asks before a changed draft is lost (AC-1)', () => {
  it('asks on a link with a changed number; Stay keeps it; Discard shows the read view and leaves (AC-1)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await openEditChanged(user);

    await user.click(link());
    await user.click(await stay());
    noDialog();
    expect(field('Read books')).toHaveValue('50');
    expect(push).not.toHaveBeenCalled();
    await user.click(link());
    await user.click(await discard());

    await waitFor(() => expect(push).toHaveBeenCalledTimes(1), LONG);
    expect(screen.getByText('Read view v2')).toBeVisible();
    expect(editButton()).not.toHaveFocus();
  });

  it('shows the opened plan, not the dropped change, when Edit Plan is pressed again (AC-1)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await openEditChanged(user);
    await user.click(link());
    await user.click(await discard());
    await waitFor(() => expect(push).toHaveBeenCalledTimes(1), LONG);

    await user.click(editButton());

    expect(field('Read books')).toHaveValue('60');
    expect(field('Ship the app')).toHaveValue('40');
  });

  it('asks on a link when only the order changed (AC-1)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderEdit();
    await user.click(editButton());
    act(() => {
      screen.getByRole('button', { name: 'Reorder: Ship the app' }).focus();
    });
    await user.keyboard(' {ArrowUp} ');

    await user.click(link());
    await user.click(await discard());

    await waitFor(() => expect(push).toHaveBeenCalledTimes(1), LONG);
    await user.click(editButton());
    const names = screen.getAllByRole('textbox').map((box) => box.getAttribute('aria-label'));
    expect(names).toEqual(['Planned Attention: Read books', 'Planned Attention: Ship the app']);
  });

  it('opens the dialog on browser Back with a changed draft, and Stay puts the sentinel back (AC-1)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await openEditChanged(user);

    act(() => {
      window.history.replaceState({}, '');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    await user.click(await stay());

    noDialog();
    expect(field('Read books')).toHaveValue('50');
    expect(
      (window.history.state as { leaveGuardSentinel?: boolean } | null)?.leaveGuardSentinel,
    ).toBe(true);
  });

  it.each([
    ['a tab', 'Comparison'],
    ['Previous week', 'Previous week'],
  ])('holds a click on %s: the dialog opens and nothing is pushed (AC-1)', async (_kind, name) => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await openEditChanged(user);

    await user.click(link(name));

    await stay();
    expect(push).not.toHaveBeenCalled();
  });

  it('returns the focus to the control that started the exit after Stay (AC-4)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await openEditChanged(user);

    await user.click(link('Comparison'));
    await user.click(await stay());

    await waitFor(() => expect(link('Comparison')).toHaveFocus());
  });
});

describe('Nothing is asked when nothing is lost (AC-2, AC-3)', () => {
  it('prevents beforeunload for a changed draft and not after Cancel (AC-2)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await openEditChanged(user);
    expect(unloadPrevented()).toBe(true);

    await user.click(cancelButton());

    await waitFor(() => expect(unloadPrevented()).toBe(false));
  });

  it('Cancel on a changed draft asks nothing and closes the form (AC-3)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await openCreateWithRow(user);

    expect(unloadPrevented()).toBe(true);

    await user.click(cancelButton());

    await waitFor(() => expect(createButton()).toBeVisible());
    noDialog();
    expect(unloadPrevented()).toBe(false);
    await user.click(link());
    noDialog();
  });

  it('asks nothing on a link for an untouched Create, nor after a row is added and removed (AC-3)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderCreate();
    await user.click(createButton());
    await user.click(link());
    noDialog();
    await addGoal(user, 'Read books — Learning');
    expect(unloadPrevented()).toBe(true);
    await user.click(screen.getByRole('button', { name: /^Remove/ }));

    await user.click(link());

    noDialog();
    expect(unloadPrevented()).toBe(false);
  });

  it('asks nothing when a Goal is removed and added back at the same place (AC-3)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderEdit();
    await user.click(editButton());
    await user.click(screen.getByRole('button', { name: /^Remove.*Ship the app/ }));
    await addGoal(user, 'Ship the app — Work');
    await user.type(field('Ship the app'), '40');
    expect(unloadPrevented()).toBe(false);

    await user.click(link());

    noDialog();
    await user.clear(field('Ship the app'));
    await user.type(field('Ship the app'), '30');
    expect(unloadPrevented()).toBe(true);
  });
});

describe('A save during the dialog (AC-3, D-02-25; AC-6)', () => {
  it('closes the dialog and drops the held exit when the create lands (AC-3)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    let answer: (response: Response) => void = () => {};
    fetchMock.mockImplementation(() => new Promise<Response>((done) => (answer = done)));
    await openCreateWithRow(user);
    await user.type(field('Read books'), '100');
    await user.keyboard('{Control>}{Enter}{/Control}');
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));

    await user.click(link());
    await stay();
    await act(async () => answer(bff(201)));

    await waitFor(() => noDialog());
    expect(push).not.toHaveBeenCalled();
  });

  it('closes the dialog and drops the held exit when the save of an edit lands (AC-3)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    let answer: (response: Response) => void = () => {};
    fetchMock.mockImplementation(() => new Promise<Response>((done) => (answer = done)));
    await openEditChanged(user);
    await user.keyboard('{Control>}{Enter}{/Control}');
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));

    await user.click(link());
    await stay();
    await act(async () => answer(bff(200)));
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
    await land(V2);

    await waitFor(() => noDialog());
    expect(push).not.toHaveBeenCalled();
  });

  it('still asks while the save is pending (AC-6)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    fetchMock.mockImplementation(() => new Promise<Response>(() => {}));
    await openEditChanged(user);
    await user.keyboard('{Control>}{Enter}{/Control}');
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));

    await user.click(link());

    await stay();
    expect(push).not.toHaveBeenCalled();
  });

  it.each([
    [
      'goals_refused',
      bff(409, { code: 'goal_archived', fieldErrors: { 'goals.0.goalId': ['goal_archived'] } }),
    ],
    ['week_refused', bff(422, { code: 'week_in_past' })],
    ['failed', bff(500)],
  ])('still asks after the save ends as %s (AC-6)', async (_outcome, response) => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    fetchMock.mockResolvedValue(response);
    await openCreateWithRow(user);
    await user.type(field('Read books'), '100');
    await user.keyboard('{Control>}{Enter}{/Control}');
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    await act(async () => reading.resolve());

    await user.click(link());

    await stay();
    expect(push).not.toHaveBeenCalled();
  });
});

describe('The conflict state (AC-5)', () => {
  async function conflict(user: User) {
    fetchMock.mockResolvedValue(bff(409, { code: 'stale_write' }));
    await openEditChanged(user);
    await user.keyboard('{Control>}{Enter}{/Control}');
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
  }

  it('asks on a link in the conflict, before and after the re-read that ends on the opened version (AC-5)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await conflict(user);
    await user.click(link());
    await user.click(await stay());

    await land(V2);
    await waitFor(() => expect(field('Read books')).toBeEnabled());
    await user.click(link());

    await stay();
    expect(push).not.toHaveBeenCalled();
  });

  it('Reload Current Plan asks nothing and closes the form (AC-5)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await conflict(user);
    expect(unloadPrevented()).toBe(true);
    await land(planVersion({ version: 3 }));
    const reload = () => screen.getByRole('button', { name: /^Reload Current Plan/ });
    await waitFor(() => expect(reload()).not.toHaveAttribute('aria-busy'));

    await user.click(reload());

    await waitFor(() => expect(screen.queryByRole('textbox')).toBeNull());
    noDialog();
    expect(unloadPrevented()).toBe(false);
  });
});

const CARRIED: CarriedPlan = {
  weekStart: '2026-11-16',
  weekEnd: '2026-11-22',
  version: 2,
  goals: [
    planGoal({ goalId: 'goal-2', name: 'Ship the app', plannedAttention: 40 }),
    planGoal({ goalId: 'goal-1', name: 'Read books', plannedAttention: 60 }),
  ],
};
const renderCarried = () =>
  render(
    <Page>
      <WeeklyPlanCreate
        title="Weekly Plan"
        week={WEEK}
        eligibleGoals={GOALS}
        carry={{ carried: CARRIED }}
      />
    </Page>,
  );
const startEmpty = () => screen.getByRole('button', { name: 'Start from Empty Plan' });

describe('The carried draft asks only when its rows changed (US-06-09-web AC-5)', () => {
  it('asks nothing on a link and leaves when the draft is untouched (AC-5)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderCarried();
    expect(banner()).toBeVisible();

    await user.click(link());

    noDialog();
    expect(unloadPrevented()).toBe(false);
  });

  it('lets the browser unload and Back through, with no prevented unload, when untouched (AC-5)', () => {
    renderCarried();

    expect(banner()).toBeVisible();
    expect(unloadPrevented()).toBe(false);
  });

  it.each([
    [
      'a changed value',
      async (user: User) => {
        await user.clear(field('Read books'));
        await user.type(field('Read books'), '55');
      },
    ],
    [
      'a Goal added',
      async (user: User) => {
        await addGoal(user, 'Run a marathon — Health');
      },
    ],
    [
      'a Goal removed',
      async (user: User) => {
        await user.click(screen.getByRole('button', { name: 'Remove: Read books' }));
      },
    ],
    [
      'the order alone',
      async (user: User) => {
        act(() => {
          screen.getByRole('button', { name: 'Reorder: Read books' }).focus();
        });
        await user.keyboard(' {ArrowUp} ');
      },
    ],
  ])('asks on a link after %s; Stay keeps the draft (AC-5)', async (_name, change) => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderCarried();
    await change(user);

    await user.click(link());
    await user.click(await stay());

    noDialog();
    expect(push).not.toHaveBeenCalled();
    expect(banner()).toBeVisible();
    expect(unloadPrevented()).toBe(true);
  });

  it('does not ask again once a changed value is typed back to the carried one (AC-5)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderCarried();
    await user.clear(field('Read books'));
    await user.type(field('Read books'), '55');
    await user.clear(field('Read books'));
    await user.type(field('Read books'), '60');

    await user.click(link());

    noDialog();
    expect(unloadPrevented()).toBe(false);
  });

  it('asks nothing after Start from Empty Plan, until a row is added (AC-5)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderCarried();
    await user.click(startEmpty());
    await waitFor(() => expect(screen.queryByRole('textbox')).toBeNull());

    await user.click(link());

    noDialog();
    expect(unloadPrevented()).toBe(false);
  });

  it('asks once a row is added after Start from Empty Plan (AC-5)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderCarried();
    await user.click(startEmpty());
    await waitFor(() => expect(screen.queryByRole('textbox')).toBeNull());
    await addGoal(user, 'Read books — Learning');

    await user.click(link());

    await user.click(await stay());
    noDialog();
    expect(push).not.toHaveBeenCalled();
  });

  it('Discard Changes after an edit leaves and shows the Empty state with Carry Forward Last Plan (AC-5)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderCarried();
    await user.type(field('Read books'), '5');

    await user.click(link());
    await user.click(await discard());

    await waitFor(() => expect(push).toHaveBeenCalledTimes(1), LONG);
    expect(screen.getByRole('button', { name: 'Carry Forward Last Plan' })).toBeVisible();
    expect(screen.queryByRole('textbox')).toBeNull();
  });
});
/** The carried banner: the one status region with a heading (the form's lines have none). */
function queryBanner() {
  return screen.queryAllByRole('status').find((node) => node.querySelector('h2')) ?? null;
}
function banner() {
  const node = queryBanner();
  if (!node) throw new Error('no carried banner');
  return node;
}
