import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Activity, useState, type ReactNode } from 'react';
import { hydrateRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { toast } from 'sonner';
import { GuardedLink } from '@/components/ui/guarded-link';
import { PAGE_TITLE_ID } from '@/components/ui/page-header';
import { Toaster } from '@/components/ui/toaster';
import { formatCalendarRange, getMessages, I18nProvider, type Locale } from '@/features/i18n';
import type { EligibleGoal } from '@/lib/api/list-eligible-goals';
import type { CarriedPlan, CarryForward } from '../../types';
import { getRereadSnapshot } from '@/lib/utils/page-reread-store';
import { LeaveGuardProvider } from '@/providers/leave-guard-provider';
import { planGoal } from '@/test/fixtures/weekly-plan';
import { getExpectedAttention } from '../../requests/get-expected-attention';
import { WeeklyPlanCreate } from './weekly-plan-create';

const refresh = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh, push: vi.fn(), replace: vi.fn() }),
}));
vi.mock('../week-load-error', () => ({ WeekLoadError: () => <p>load-error</p> }));
vi.mock('../../requests/get-expected-attention', () => ({
  getExpectedAttention: vi.fn(async () => ({ kind: 'failed' })),
}));

const WEEK = '2026-11-23';
const GOALS: EligibleGoal[] = [
  { goalId: 'goal-1', name: 'Read books', projectId: 'project-1', projectName: 'Learning' },
  { goalId: 'goal-2', name: 'Ship the app', projectId: 'project-1', projectName: 'Work' },
];
const fetchMock = vi.fn<typeof fetch>();
const locationReplace = vi.fn();
const originalLocation = window.location;
const bff = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status });

const L = {
  en: {
    title: 'Weekly Plan',
    badge: 'Draft · not saved',
    emptyTitle: 'No weekly plan yet',
    emptyText:
      'Choose one or more goals for this week and decide how much of your attention each one gets.',
    create: 'Create Weekly Plan',
    addGoal: /^Add a goal/,
    noGoalsLeft: 'All your active goals are in the plan.',
    cancel: 'Cancel',
    confirm: /^Confirm Weekly Plan/,
    exists: 'This week already has a confirmed plan',
  },
  uk: {
    title: 'Тижневий план',
    badge: 'Чернетка · не збережено',
    emptyTitle: 'Тижневого плану ще немає',
    emptyText:
      'Оберіть одну чи кілька цілей на цей тиждень і визначте, скільки уваги отримає кожна.',
    create: 'Створити тижневий план',
    addGoal: /^Додати ціль/,
    noGoalsLeft: 'Усі ваші активні цілі вже в плані.',
    cancel: 'Скасувати',
    confirm: /^Підтвердити тижневий план/,
    exists: 'Цей тиждень уже має підтверджений план',
  },
} as const;

/** The gate renders this inside the page: the title lives outside, the plan replaces the block. */
function Page({ locale, children }: { locale: Locale; children: ReactNode }) {
  return (
    <I18nProvider locale={locale} messages={getMessages(locale)}>
      <LeaveGuardProvider>
        <QueryClientProvider client={new QueryClient()}>
          <h1 id={PAGE_TITLE_ID} tabIndex={-1}>
            Page title
          </h1>
          {children}
        </QueryClientProvider>
        <Toaster />
      </LeaveGuardProvider>
    </I18nProvider>
  );
}
const block = (eligibleGoals: EligibleGoal[], locale: Locale) => (
  <Page locale={locale}>
    <WeeklyPlanCreate
      title={L[locale].title}
      week={WEEK}
      eligibleGoals={eligibleGoals}
      carry={{ carried: null }}
    />
  </Page>
);
const swapped = (locale: Locale) => (
  <Page locale={locale}>
    <p>confirmed view</p>
  </Page>
);
function renderCreate(locale: Locale = 'en', eligibleGoals: EligibleGoal[] = GOALS) {
  return render(block(eligibleGoals, locale));
}

const createButton = (locale: Locale = 'en') =>
  screen.getByRole('button', { name: L[locale].create });
const trigger = (locale: Locale = 'en') =>
  screen.getByRole('combobox', { name: L[locale].addGoal, hidden: true });
const cancelButton = (locale: Locale = 'en') =>
  screen.getByRole('button', { name: L[locale].cancel });
const confirmButton = (locale: Locale = 'en') =>
  screen.getByRole('button', { name: L[locale].confirm });
const pageTitle = () => screen.getByRole('heading', { level: 1, name: 'Page title' });
const isHeld = () => getRereadSnapshot().isHeld;

async function addGoal(user: ReturnType<typeof userEvent.setup>, label: string) {
  await user.click(trigger());
  const listbox = await screen.findByRole('listbox');
  await user.click(within(listbox).getByRole('option', { name: label }));
}

beforeEach(() => {
  refresh.mockReset();
  fetchMock.mockReset().mockResolvedValue(bff(201));
  locationReplace.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  Object.defineProperty(window, 'location', {
    configurable: true,
    value: { ...originalLocation, href: originalLocation.href, replace: locationReplace },
  });
});
afterEach(async () => {
  vi.unstubAllGlobals();
  Object.defineProperty(window, 'location', { configurable: true, value: originalLocation });
  act(() => {
    toast.dismiss();
  });
  await waitFor(() => expect(toast.getToasts()).toHaveLength(0));
});

describe('WeeklyPlanCreate Empty and open (US-06-02-web AC-1, AC-6)', () => {
  it.each(['en', 'uk'] as const)(
    'shows the heading and the Empty state with an enabled Create button and no form in %s (AC-1)',
    (locale) => {
      renderCreate(locale);

      expect(screen.getByRole('heading', { level: 2, name: L[locale].title })).toBeVisible();
      expect(screen.getByText(L[locale].emptyTitle)).toBeVisible();
      expect(screen.getByText(L[locale].emptyText)).toBeVisible();
      expect(createButton(locale)).toBeEnabled();
      expect(screen.queryByText(L[locale].badge)).toBeNull();
      expect(screen.queryByRole('combobox', { hidden: true })).toBeNull();
      expect(isHeld()).toBe(false);
    },
  );

  it.each(['en', 'uk'] as const)(
    'opens the form on Create: the Draft badge, Add a goal focused, the Empty block gone in %s (AC-1)',
    async (locale) => {
      const user = userEvent.setup({ pointerEventsCheck: 0 });
      renderCreate(locale);

      await user.click(createButton(locale));

      expect(screen.getByText(L[locale].badge)).toBeVisible();
      expect(screen.getByRole('heading', { level: 2, name: L[locale].title })).toBeVisible();
      expect(screen.queryByText(L[locale].emptyTitle)).toBeNull();
      expect(screen.queryByRole('button', { name: L[locale].create })).toBeNull();
      await waitFor(() => expect(trigger(locale)).toHaveFocus());
      expect(cancelButton(locale)).toBeVisible();
      expect(confirmButton(locale)).toBeEnabled();
    },
  );

  it('keeps the Draft badge out of the h2 name (AC-1)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderCreate();

    await user.click(createButton());

    expect(screen.getByRole('heading', { level: 2, name: 'Weekly Plan' })).not.toContainElement(
      screen.getByText('Draft · not saved'),
    );
  });

  it.each(['en', 'uk'] as const)(
    'opens with the "all goals are in the plan" hint and focuses Cancel when no Goal is eligible in %s (AC-1)',
    async (locale) => {
      const user = userEvent.setup({ pointerEventsCheck: 0 });
      renderCreate(locale, []);

      await user.click(createButton(locale));

      expect(screen.getByText(L[locale].noGoalsLeft)).toBeVisible();
      expect(screen.queryByRole('combobox', { hidden: true })).toBeNull();
      await waitFor(() => expect(cancelButton(locale)).toHaveFocus());
      expect(screen.getByText(L[locale].badge)).toBeVisible();
    },
  );

  it('holds the page re-read while the form is open and releases it on Cancel (AC-6)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderCreate();
    expect(isHeld()).toBe(false);

    await user.click(createButton());
    await waitFor(() => expect(isHeld()).toBe(true));

    await user.click(cancelButton());
    await waitFor(() => expect(isHeld()).toBe(false));
  });
});

describe('WeeklyPlanCreate Cancel (AC-6)', () => {
  it('returns the Empty state with no question, no request and focus on Create (AC-6)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderCreate();
    await user.click(createButton());
    await addGoal(user, 'Read books — Learning');

    await user.click(cancelButton());

    expect(await screen.findByText('No weekly plan yet')).toBeVisible();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(screen.queryByText('Draft · not saved')).toBeNull();
    expect(screen.queryByRole('table')).toBeNull();
    await waitFor(() => expect(createButton()).toHaveFocus());
    expect(fetchMock).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
    expect(toast.getToasts()).toHaveLength(0);
  });

  it('opens an empty form on a new Create, nothing of the cancelled draft kept (AC-6)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderCreate();
    await user.click(createButton());
    await addGoal(user, 'Read books — Learning');
    await user.click(cancelButton());
    await screen.findByText('No weekly plan yet');

    await user.click(createButton());

    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.queryByRole('textbox')).toBeNull();
    await user.click(trigger());
    const listbox = await screen.findByRole('listbox');
    expect(listbox).toHaveTextContent('Read books — Learning');
  });

  it('does not move the focus to the page title on Cancel (AC-6)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderCreate();
    await user.click(createButton());

    await user.click(cancelButton());

    await waitFor(() => expect(createButton()).toHaveFocus());
    expect(pageTitle()).not.toHaveFocus();
  });
});

describe('WeeklyPlanCreate confirm (AC-3, AC-5)', () => {
  it('refreshes the page once on a 201, stays Saving, shows no notification (AC-3)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderCreate();
    await user.click(createButton());
    await addGoal(user, 'Read books — Learning');
    await user.type(screen.getByRole('textbox', { name: 'Planned Attention: Read books' }), '60');

    await user.click(confirmButton());

    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(toast.getToasts()).toHaveLength(0);
    expect(confirmButton()).toHaveAttribute('aria-disabled', 'true');
    expect(confirmButton()).toHaveAttribute('aria-busy', 'true');
    expect(cancelButton()).toHaveAttribute('aria-disabled', 'true');
    expect(isHeld()).toBe(true);
    expect(pageTitle()).not.toHaveFocus();
  });

  it('moves the focus to the page title once the confirmed view replaces the form (AC-3)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const { rerender } = renderCreate();
    await user.click(createButton());
    await addGoal(user, 'Read books — Learning');
    await user.type(screen.getByRole('textbox', { name: 'Planned Attention: Read books' }), '60');
    await user.click(confirmButton());
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));

    rerender(swapped('en'));

    await waitFor(() => expect(pageTitle()).toHaveFocus());
    expect(toast.getToasts()).toHaveLength(0);
    await waitFor(() => expect(isHeld()).toBe(false));
  });

  it('does not focus the page title when the block goes away without a stored plan (AC-3)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const { rerender } = renderCreate();
    await user.click(createButton());

    rerender(swapped('en'));

    expect(pageTitle()).not.toHaveFocus();
  });

  it('shows the warning toast, then refreshes, then focuses the title on a 409 stale_write (AC-5)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    let toastsAtRefresh = -1;
    refresh.mockImplementation(() => {
      toastsAtRefresh = toast.getToasts().length;
    });
    fetchMock.mockResolvedValue(bff(409, { code: 'stale_write' }));
    const { rerender } = renderCreate();
    await user.click(createButton());
    await addGoal(user, 'Ship the app — Work');
    await user.type(screen.getByRole('textbox', { name: 'Planned Attention: Ship the app' }), '60');

    await user.click(confirmButton());

    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
    expect(toastsAtRefresh).toBe(1);
    expect(await screen.findByText(L.en.exists)).toBeVisible();
    expect(pageTitle()).not.toHaveFocus();
    rerender(swapped('en'));
    await waitFor(() => expect(pageTitle()).toHaveFocus());
  });

  it('refreshes nothing and shows no toast on a session end, and redirects (AC-5)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    fetchMock.mockResolvedValue(bff(401, { code: 'session_expired' }));
    renderCreate();
    await user.click(createButton());
    await addGoal(user, 'Read books — Learning');
    await user.type(screen.getByRole('textbox', { name: 'Planned Attention: Read books' }), '60');

    await user.click(confirmButton());

    await waitFor(() => expect(locationReplace).toHaveBeenCalledTimes(1));
    expect(refresh).not.toHaveBeenCalled();
    expect(toast.getToasts()).toHaveLength(0);
  });

  it('keeps the form and refreshes nothing on a failed save (AC-4)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    fetchMock.mockResolvedValue(bff(500, { code: 'unexpected' }));
    renderCreate();
    await user.click(createButton());
    await addGoal(user, 'Read books — Learning');
    await user.type(screen.getByRole('textbox', { name: 'Planned Attention: Read books' }), '60');

    await user.click(confirmButton());

    expect(await screen.findByText("Couldn't save the weekly plan")).toBeVisible();
    expect(refresh).not.toHaveBeenCalled();
    expect(screen.getByRole('textbox', { name: 'Planned Attention: Read books' })).toBeVisible();
    expect(isHeld()).toBe(true);
  });
});

describe('WeeklyPlanCreate refused Goals (US-06-04-web AC-4)', () => {
  const refuseFirst = () =>
    fetchMock.mockResolvedValue(
      bff(409, { code: 'goal_archived', fieldErrors: { 'goals.0.goalId': ['goal_archived'] } }),
    );

  it('re-reads the Goals once, keeps the draft and shows no toast (AC-4)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    refuseFirst();
    const { rerender } = renderCreate();
    await user.click(createButton());
    await addGoal(user, 'Read books — Learning');
    await user.type(screen.getByRole('textbox', { name: 'Planned Attention: Read books' }), '60');

    await user.click(confirmButton());

    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
    expect(toast.getToasts()).toHaveLength(0);
    rerender(block([GOALS[1] as EligibleGoal], 'en'));
    expect(screen.getByRole('textbox', { name: 'Planned Attention: Read books' })).toHaveValue(
      '60',
    );
    expect(screen.getByText('Draft · not saved')).toBeVisible();
    expect(isHeld()).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('does not focus the page title, not even when the block is later replaced (AC-4)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    refuseFirst();
    const { rerender } = renderCreate();
    await user.click(createButton());
    await addGoal(user, 'Read books — Learning');
    await user.type(screen.getByRole('textbox', { name: 'Planned Attention: Read books' }), '60');

    await user.click(confirmButton());
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(screen.getByRole('textbox', { name: 'Planned Attention: Read books' })).toHaveFocus(),
    );
    rerender(swapped('en'));

    expect(pageTitle()).not.toHaveFocus();
  });
});

// ---- US-06-09-web: the carried draft -------------------------------------------------------

const getExpected = vi.mocked(getExpectedAttention);
const CARRIED: CarriedPlan = {
  weekStart: '2026-11-16',
  weekEnd: '2026-11-22',
  version: 2,
  goals: [
    planGoal({ goalId: 'goal-2', name: 'Ship the app', plannedAttention: 40 }),
    planGoal({ goalId: 'goal-1', name: 'Read books', plannedAttention: 60 }),
  ],
};
const MARATHON: EligibleGoal = {
  goalId: 'goal-3',
  name: 'Run a marathon',
  projectId: 'project-1',
  projectName: 'Health',
};
const THREE: EligibleGoal[] = [...GOALS, MARATHON];
/** Read books is Completed; the marathon is of an archived Project. */
const MIXED: CarriedPlan = {
  ...CARRIED,
  goals: [
    planGoal({ goalId: 'goal-2', name: 'Ship the app', plannedAttention: 40 }),
    planGoal({ goalId: 'goal-1', name: 'Read books', plannedAttention: 30, completed: true }),
    planGoal({
      goalId: 'goal-3',
      name: 'Run a marathon',
      plannedAttention: 20,
      project: { name: 'Health', archived: true },
    }),
  ],
};
const CARRY_TEXT = {
  en: {
    title: (range: string) => `Carried forward from ${range} (v2)`,
    text: 'The goals and numbers of your last plan are filled in. Nothing is saved until you confirm the plan.',
    startEmpty: 'Start from Empty Plan',
    carryForward: 'Carry Forward Last Plan',
    refusedGoal: 'No longer active. Remove it or replace it to confirm the plan.',
    refused2: '2 goals can no longer be planned. Remove or replace them to confirm the plan.',
    unchanged: 'Nothing has changed yet.',
  },
  uk: {
    title: (range: string) => `Перенесено з ${range} (v2)`,
    text: 'Цілі й числа вашого останнього плану вже заповнено. Нічого не зберігається, доки ви не підтвердите план.',
    startEmpty: 'Почати з порожнього плану',
    carryForward: 'Перенести останній план',
    refusedGoal: 'Більше не активна. Вилучіть або замініть її, щоб підтвердити план.',
    refused2: '',
    unchanged: '',
  },
} as const;
const rangeOf = (locale: Locale, plan: CarriedPlan = CARRIED) =>
  formatCalendarRange(locale, plan.weekStart, plan.weekEnd);

/** What a test hands the block: a plan, `null` for nothing to carry, `'failed'` for a failure. */
type Read = CarriedPlan | null | 'failed';
type CarriedProps = { carry: CarryForward | null; eligible: EligibleGoal[] };
const carryOf = (read: Read): CarryForward | null => (read === 'failed' ? null : { carried: read });
let mode: 'visible' | 'hidden' = 'visible';
function CarriedPage({ locale, props }: { locale: Locale; props: CarriedProps }) {
  const [client] = useState(() => new QueryClient());
  return (
    <I18nProvider locale={locale} messages={getMessages(locale)}>
      <LeaveGuardProvider>
        <QueryClientProvider client={client}>
          <h1 id={PAGE_TITLE_ID} tabIndex={-1}>
            Page title
          </h1>
          <nav>
            <GuardedLink href="/en/projects">Projects</GuardedLink>
          </nav>
          <Activity mode={mode}>
            <WeeklyPlanCreate
              title={L[locale].title}
              week={WEEK}
              eligibleGoals={props.eligible}
              carry={props.carry}
            />
          </Activity>
        </QueryClientProvider>
        <Toaster />
      </LeaveGuardProvider>
    </I18nProvider>
  );
}
function renderCarried(
  carried: Read = CARRIED,
  eligible: EligibleGoal[] = THREE,
  locale: Locale = 'en',
) {
  mode = 'visible';
  let current: CarriedProps = { carry: carryOf(carried), eligible };
  const view = render(<CarriedPage locale={locale} props={current} />);
  return {
    ...view,
    /** A re-render with the props so far; `carried` hands a new read, as a re-read does. */
    update: (next: { carried?: Read; eligible?: EligibleGoal[] }) => {
      current = {
        carry: next.carried === undefined ? current.carry : carryOf(next.carried),
        eligible: next.eligible ?? current.eligible,
      };
      view.rerender(<CarriedPage locale={locale} props={current} />);
    },
  };
}

const startEmptyButton = (locale: Locale = 'en') =>
  screen.getByRole('button', { name: CARRY_TEXT[locale].startEmpty });
const carryButton = (locale: Locale = 'en') =>
  screen.getByRole('button', { name: CARRY_TEXT[locale].carryForward });
const planned = (goal: string, locale: Locale = 'en') =>
  screen.getByRole('textbox', {
    name: locale === 'en' ? `Planned Attention: ${goal}` : `Запланована увага: ${goal}`,
  });
const valuesInOrder = () =>
  screen
    .getAllByRole('textbox')
    .map((box) => [box.getAttribute('aria-label'), (box as HTMLInputElement).value]);
const CARRIED_VALUES = [
  ['Planned Attention: Ship the app', '40'],
  ['Planned Attention: Read books', '60'],
];
const noQuestion = () => {
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(screen.queryByRole('alertdialog')).toBeNull();
  expect(screen.queryByRole('button', { name: 'Stay on Page' })).toBeNull();
};
const postBody = () => JSON.parse((fetchMock.mock.calls[0]?.[1] as RequestInit).body as string);
const settle = () => act(async () => {});
const rowNamed = (goal: string) =>
  screen.getByRole('rowheader', { name: new RegExp(goal) }).closest('tr') as HTMLElement;

/** The carried banner: the one status region with a heading (the form's lines have none). */
function queryBanner() {
  return screen.queryAllByRole('status').find((node) => node.querySelector('h2')) ?? null;
}
function banner() {
  const node = queryBanner();
  if (!node) throw new Error('no carried banner');
  return node;
}

describe('WeeklyPlanCreate carried draft (US-06-09-web AC-1)', () => {
  beforeEach(() => {
    getExpected.mockReset().mockImplementation(async () => ({ kind: 'failed' }));
  });

  it.each(['en', 'uk'] as const)(
    'opens on the form with the Draft badge, Start from Empty Plan, the banner naming the week and version, and the rows in source order in %s (AC-1)',
    async (locale) => {
      renderCarried(CARRIED, THREE, locale);

      const carriedBanner = banner();
      expect(within(carriedBanner).getByRole('heading', { level: 2 })).toHaveTextContent(
        CARRY_TEXT[locale].title(rangeOf(locale)),
      );
      expect(within(carriedBanner).getByText(CARRY_TEXT[locale].text)).toBeVisible();
      expect(screen.getByText(L[locale].badge)).toBeVisible();
      expect(screen.getByRole('heading', { level: 2, name: L[locale].title })).toBeVisible();
      expect(startEmptyButton(locale)).toBeEnabled();
      expect(startEmptyButton(locale)).toHaveAttribute('type', 'button');
      expect(planned('Ship the app', locale)).toHaveValue('40');
      expect(planned('Read books', locale)).toHaveValue('60');
      expect(screen.getAllByRole('textbox').map((box) => box.getAttribute('aria-label'))).toEqual([
        locale === 'en' ? 'Planned Attention: Ship the app' : 'Запланована увага: Ship the app',
        locale === 'en' ? 'Planned Attention: Read books' : 'Запланована увага: Read books',
      ]);
      expect(screen.queryByText(L[locale].emptyTitle)).toBeNull();
      expect(screen.queryByRole('button', { name: L[locale].create })).toBeNull();
    },
  );

  it('sends no request and re-reads nothing on open, and does not hold the page re-read (AC-1, AC-2)', async () => {
    renderCarried();
    await settle();

    expect(valuesInOrder()).toEqual(CARRIED_VALUES);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
    expect(isHeld()).toBe(false);
  });

  it('moves no focus on open: Add a goal, Cancel and the first field stay unfocused (AC-1)', async () => {
    renderCarried();
    await settle();
    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(document.body).toHaveFocus();
    expect(trigger()).not.toHaveFocus();
    expect(cancelButton()).not.toHaveFocus();
  });

  it('shows Confirm enabled and no Edit hint on the untouched draft (AC-1)', () => {
    renderCarried();

    expect(confirmButton()).toBeEnabled();
    expect(confirmButton()).not.toHaveAttribute('aria-disabled', 'true');
    expect(screen.queryByText(CARRY_TEXT.en.unchanged)).toBeNull();
    expect(screen.queryByText(/Only the order changed/)).toBeNull();
  });

  it('posts version 0 with the carried Goals and values in source order on Confirm of the untouched draft (AC-1)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderCarried();

    await user.click(confirmButton());

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('/api/focus/plans/2026-11-23');
    expect(init.method).toBe('POST');
    expect(postBody()).toEqual({
      version: 0,
      goals: [
        { goalId: 'goal-2', plannedAttention: 40 },
        { goalId: 'goal-1', plannedAttention: 60 },
      ],
    });
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
  });

  it('keeps the carried Goals out of Add a goal and offers the others (AC-1)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderCarried();

    await user.click(trigger());

    const listbox = await screen.findByRole('listbox');
    expect(within(listbox).getAllByRole('option')).toHaveLength(1);
    expect(listbox).toHaveTextContent('Run a marathon — Health');
  });

  it('reads Expected for the carried Goal IDs in source order, an ineligible one included, and shows what the read answers (AC-1, D-06-15)', async () => {
    getExpected.mockImplementation(async (ids: string[]) => ({
      kind: 'expected',
      items: ids.map((goalId) => ({ goalId, expectedAttention: goalId === 'goal-2' ? 71 : 29 })),
    }));
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderCarried(MIXED, THREE);

    await waitFor(() =>
      expect(getExpected).toHaveBeenLastCalledWith(['goal-2', 'goal-1', 'goal-3']),
    );
    await waitFor(() =>
      expect(within(rowNamed('Ship the app')).getAllByText(/71/).length).toBeGreaterThan(0),
    );
    expect(within(rowNamed('Read books')).getAllByText(/29/).length).toBeGreaterThan(0);
    expect(within(rowNamed('Run a marathon')).getAllByText(/29/).length).toBeGreaterThan(0);
    expect(within(rowNamed('Ship the app')).queryByText(/40%/)).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Remove: Read books' }));
    await waitFor(() => expect(getExpected).toHaveBeenLastCalledWith(['goal-2', 'goal-3']));
  });
});

describe('WeeklyPlanCreate carried draft with inactive Goals (US-06-09-web AC-2)', () => {
  it('marks each inactive carried row with its state badge and warning, counts them and blocks Confirm (AC-2)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderCarried(MIXED);

    expect(within(rowNamed('Read books')).getByText('Completed')).toBeVisible();
    expect(within(rowNamed('Read books')).getByText(CARRY_TEXT.en.refusedGoal)).toBeVisible();
    expect(within(rowNamed('Run a marathon')).getByText('Project archived')).toBeVisible();
    expect(within(rowNamed('Run a marathon')).getByText(CARRY_TEXT.en.refusedGoal)).toBeVisible();
    expect(within(rowNamed('Ship the app')).queryByText(CARRY_TEXT.en.refusedGoal)).toBeNull();
    expect(screen.getByText(CARRY_TEXT.en.refused2)).toBeVisible();
    expect(confirmButton()).toHaveAttribute('aria-disabled', 'true');

    await user.click(confirmButton());

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('keeps the inactive rows in the carried order and shows an archived Goal as Archived (AC-2)', () => {
    renderCarried({
      ...CARRIED,
      goals: [
        planGoal({ goalId: 'goal-1', name: 'Read books', archived: true }),
        ...CARRIED.goals.slice(0, 1),
      ],
    });

    expect(within(rowNamed('Read books')).getByText('Archived')).toBeVisible();
    expect(screen.getAllByRole('textbox').map((box) => box.getAttribute('aria-label'))).toEqual([
      'Planned Attention: Read books',
      'Planned Attention: Ship the app',
    ]);
  });

  it('allows Confirm once every inactive row is removed and posts version 0 with the rows in order (AC-2)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderCarried(MIXED);

    await user.click(screen.getByRole('button', { name: 'Remove: Read books' }));
    expect(confirmButton()).toHaveAttribute('aria-disabled', 'true');
    await user.click(screen.getByRole('button', { name: 'Remove: Run a marathon' }));
    expect(confirmButton()).not.toHaveAttribute('aria-disabled', 'true');
    await user.click(confirmButton());

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(postBody()).toEqual({
      version: 0,
      goals: [{ goalId: 'goal-2', plannedAttention: 40 }],
    });
  });

  it('shows the Ukrainian warning on an inactive row (AC-2)', () => {
    renderCarried(MIXED, THREE, 'uk');

    expect(within(rowNamed('Read books')).getByText(CARRY_TEXT.uk.refusedGoal)).toBeVisible();
  });
});

describe('WeeklyPlanCreate Start from Empty Plan (US-06-09-web AC-3)', () => {
  it.each([
    ['untouched', false],
    ['edited', true],
  ])(
    'opens the empty Create form with no question, no banner, no button and no row when the rows are %s (AC-3)',
    async (_name, edit) => {
      const user = userEvent.setup({ pointerEventsCheck: 0 });
      renderCarried();
      if (edit) await user.type(planned('Read books'), '5');

      await user.click(startEmptyButton());

      noQuestion();
      await waitFor(() => expect(screen.queryByRole('textbox')).toBeNull());
      expect(queryBanner()).toBeNull();
      expect(screen.queryByRole('button', { name: CARRY_TEXT.en.startEmpty })).toBeNull();
      expect(screen.queryByText(CARRY_TEXT.en.text)).toBeNull();
      expect(screen.getByText(L.en.badge)).toBeVisible();
      expect(screen.getByRole('heading', { level: 2, name: 'Weekly Plan' })).toBeVisible();
      expect(cancelButton()).toBeVisible();
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it('puts the focus on Add a goal, with every Goal offered again (AC-3)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderCarried();

    await user.click(startEmptyButton());

    await waitFor(() => expect(trigger()).toHaveFocus());
    await user.click(trigger());
    expect(within(await screen.findByRole('listbox')).getAllByRole('option')).toHaveLength(3);
  });

  it('puts the focus on Cancel when no Goal is offered (AC-3)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderCarried({ ...CARRIED, goals: [planGoal({ completed: true })] }, []);

    await user.click(startEmptyButton());

    await waitFor(() => expect(cancelButton()).toHaveFocus());
    expect(screen.getByText(L.en.noGoalsLeft)).toBeVisible();
  });

  it('confirms an empty plan as blocked, like a new Create form (AC-3)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderCarried();
    await user.click(startEmptyButton());

    await user.click(confirmButton());

    expect(confirmButton()).toHaveAttribute('aria-disabled', 'true');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('is disabled while the plan is saving (AC-3)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    fetchMock.mockReturnValue(new Promise(() => {}));
    renderCarried();

    await user.click(confirmButton());

    await waitFor(() => expect(startEmptyButton()).toHaveAttribute('aria-disabled', 'true'));
    await user.click(startEmptyButton());
    expect(planned('Read books')).toBeVisible();
    expect(banner()).toBeVisible();
  });

  it('shows the Ukrainian button text (AC-3)', () => {
    renderCarried(CARRIED, THREE, 'uk');

    expect(startEmptyButton('uk')).toBeVisible();
  });
});

describe('WeeklyPlanCreate Cancel and Carry Forward Last Plan (US-06-09-web AC-4)', () => {
  it.each(['en', 'uk'] as const)(
    'Cancel from the carried draft shows the Empty state with Create and Carry Forward Last Plan, in this order, and focuses Create in %s (AC-4)',
    async (locale) => {
      const user = userEvent.setup({ pointerEventsCheck: 0 });
      renderCarried(CARRIED, THREE, locale);

      await user.click(cancelButton(locale));

      noQuestion();
      expect(await screen.findByText(L[locale].emptyTitle)).toBeVisible();
      expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual([
        L[locale].create,
        CARRY_TEXT[locale].carryForward,
      ]);
      await waitFor(() => expect(createButton(locale)).toHaveFocus());
      expect(queryBanner()).toBeNull();
      expect(screen.queryByRole('textbox')).toBeNull();
      expect(fetchMock).not.toHaveBeenCalled();
      expect(isHeld()).toBe(false);
    },
  );

  it('Cancel after an edit asks nothing in the component and drops the edit (AC-4)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderCarried();
    await user.type(planned('Read books'), '7');

    await user.click(cancelButton());
    await user.click(await screen.findByRole('button', { name: CARRY_TEXT.en.carryForward }));

    expect(valuesInOrder()).toEqual(CARRIED_VALUES);
  });

  it('Create Weekly Plan from that Empty state opens the empty Create form with the Draft badge (AC-4)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderCarried();
    await user.click(cancelButton());

    await user.click(createButton());

    expect(screen.queryByRole('textbox')).toBeNull();
    expect(queryBanner()).toBeNull();
    expect(screen.queryByRole('button', { name: CARRY_TEXT.en.startEmpty })).toBeNull();
    expect(screen.getByText(L.en.badge)).toBeVisible();
    await waitFor(() => expect(trigger()).toHaveFocus());
  });

  it('Carry Forward Last Plan opens the carried draft again with banner, Start from Empty Plan and rows, focus on Add a goal, no request (AC-4)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderCarried();
    await user.click(cancelButton());

    await user.click(carryButton());

    expect(banner()).toHaveTextContent(CARRY_TEXT.en.title(rangeOf('en')));
    expect(startEmptyButton()).toBeVisible();
    expect(valuesInOrder()).toEqual(CARRIED_VALUES);
    await waitFor(() => expect(trigger()).toHaveFocus());
    expect(fetchMock).not.toHaveBeenCalled();
    await waitFor(() => expect(isHeld()).toBe(true));
  });

  it('Carry Forward Last Plan focuses Cancel when no Goal is offered (AC-4)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderCarried(CARRIED, GOALS);
    await user.click(cancelButton());

    await user.click(carryButton());

    await waitFor(() => expect(cancelButton()).toHaveFocus());
  });

  it('after Start from Empty Plan and Cancel, Carry Forward Last Plan brings back the carried values, not an empty form (AC-4)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderCarried();
    await user.click(startEmptyButton());
    await waitFor(() => expect(screen.queryByRole('textbox')).toBeNull());
    await user.click(cancelButton());
    expect(await screen.findByText(L.en.emptyTitle)).toBeVisible();

    await user.click(carryButton());

    expect(valuesInOrder()).toEqual(CARRIED_VALUES);
    expect(banner()).toBeVisible();
  });

  it('offers Create Weekly Plan only when nothing is carried: no Carry Forward Last Plan, no banner (AC-4)', () => {
    renderCarried(null);

    expect(createButton()).toBeEnabled();
    expect(screen.queryByRole('button', { name: CARRY_TEXT.en.carryForward })).toBeNull();
    expect(queryBanner()).toBeNull();
  });

  it('Carry Forward Last Plan is the secondary button: Create is the default one (AC-4)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderCarried();
    await user.click(cancelButton());

    expect(createButton().className).not.toBe(carryButton().className);
  });
});

describe('WeeklyPlanCreate carried draft and Activity (US-06-09-web AC-4)', () => {
  const cycle = async (view: ReturnType<typeof renderCarried>) => {
    mode = 'hidden';
    view.update({});
    await settle();
    mode = 'visible';
    view.update({});
    await settle();
  };
  const expectCarriedDraft = () => {
    expect(banner()).toHaveTextContent(CARRY_TEXT.en.title(rangeOf('en')));
    expect(startEmptyButton()).toBeVisible();
    expect(valuesInOrder()).toEqual(CARRIED_VALUES);
    expect(trigger()).not.toHaveFocus();
    expect(cancelButton()).not.toHaveFocus();
    expect(document.body).toHaveFocus();
  };

  it('shows the carried draft again after the page is hidden and shown, untouched (AC-4)', async () => {
    const view = renderCarried();

    await cycle(view);

    expectCarriedDraft();
  });

  it('shows it again after Cancel (AC-4)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const view = renderCarried();
    await user.click(cancelButton());
    await screen.findByText(L.en.emptyTitle);
    (document.activeElement as HTMLElement | null)?.blur();

    await cycle(view);

    expectCarriedDraft();
    expect(screen.queryByText(L.en.emptyTitle)).toBeNull();
  });

  it('shows it again after Start from Empty Plan (AC-4)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const view = renderCarried();
    await user.click(startEmptyButton());
    await waitFor(() => expect(screen.queryByRole('textbox')).toBeNull());
    (document.activeElement as HTMLElement | null)?.blur();

    await cycle(view);

    expectCarriedDraft();
  });

  it('shows it again with the carried values after an edit (AC-4)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const view = renderCarried();
    await user.clear(planned('Read books'));
    await user.type(planned('Read books'), '15');
    (document.activeElement as HTMLElement | null)?.blur();

    await cycle(view);

    expectCarriedDraft();
  });

  it('shows it again after Discard Changes in the leave question (AC-4)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const view = renderCarried();
    await user.type(planned('Read books'), '5');
    await user.click(screen.getByRole('link', { name: 'Projects' }));
    await user.click(await screen.findByRole('button', { name: 'Discard Changes' }));
    expect(await screen.findByText(L.en.emptyTitle)).toBeVisible();
    (document.activeElement as HTMLElement | null)?.blur();

    await cycle(view);

    expectCarriedDraft();
  });

  it('keeps an open draft, its banner and its opening when a new carried plan arrives (AC-4)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const view = renderCarried();
    await user.clear(planned('Read books'));
    await user.type(planned('Read books'), '15');

    view.update({
      carried: {
        weekStart: '2026-11-09',
        weekEnd: '2026-11-15',
        version: 5,
        goals: [planGoal({ goalId: 'goal-3', name: 'Run a marathon', plannedAttention: 90 })],
      },
    });
    await settle();

    expect(banner()).toHaveTextContent(CARRY_TEXT.en.title(rangeOf('en')));
    expect(valuesInOrder()).toEqual([CARRIED_VALUES[0], ['Planned Attention: Read books', '15']]);
    expect(screen.queryByRole('textbox', { name: /Run a marathon/ })).toBeNull();
  });
});

describe('WeeklyPlanCreate carried draft on the server (US-06-09-web AC-1)', () => {
  it('renders to HTML with the banner and rows and hydrates with no mismatch and no focus move (AC-1)', async () => {
    getExpected.mockReset().mockImplementation(async () => ({ kind: 'failed' }));
    const tree = (
      <I18nProvider locale="en" messages={getMessages('en')}>
        <LeaveGuardProvider>
          <QueryClientProvider client={new QueryClient()}>
            <WeeklyPlanCreate
              title="Weekly Plan"
              week={WEEK}
              eligibleGoals={THREE}
              carry={{ carried: CARRIED }}
            />
          </QueryClientProvider>
        </LeaveGuardProvider>
      </I18nProvider>
    );
    const container = document.createElement('div');
    container.innerHTML = renderToString(tree);
    document.body.append(container);
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    let root: Root | undefined;
    try {
      expect(container).toHaveTextContent(CARRY_TEXT.en.title(rangeOf('en')));
      expect(within(container).getAllByRole('textbox')).toHaveLength(2);

      await act(async () => {
        root = hydrateRoot(container, tree);
      });

      expect(within(container).getAllByRole('textbox')).toHaveLength(2);
      expect(consoleError).not.toHaveBeenCalled();
      expect(document.body).toHaveFocus();
    } finally {
      consoleError.mockRestore();
      act(() => root?.unmount());
      container.remove();
    }
  });
});

describe('WeeklyPlanCreate carried plan of a later re-read (US-06-09-web AC-2, AC-4)', () => {
  /** The re-read brings v3: Read books has been archived since the page opened. */
  const REREAD: CarriedPlan = {
    ...CARRIED,
    version: 3,
    goals: [
      planGoal({ goalId: 'goal-2', name: 'Ship the app', plannedAttention: 40 }),
      planGoal({ goalId: 'goal-1', name: 'Read books', plannedAttention: 60, archived: true }),
    ],
  };
  const expectRereadDraft = () => {
    expect(banner()).toHaveTextContent(`Carried forward from ${rangeOf('en')} (v3)`);
    expect(within(rowNamed('Read books')).getByText('Archived')).toBeVisible();
    expect(within(rowNamed('Read books')).getByText(CARRY_TEXT.en.refusedGoal)).toBeVisible();
    expect(confirmButton()).toHaveAttribute('aria-disabled', 'true');
  };

  it('Carry Forward Last Plan after Cancel opens the plan of the latest read (AC-2, AC-4)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const view = renderCarried();
    await user.click(cancelButton());
    await screen.findByText(L.en.emptyTitle);

    view.update({ carried: REREAD });
    await settle();
    await user.click(carryButton());

    expectRereadDraft();
    await user.click(confirmButton());
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('an Activity return opens the plan of the latest read (AC-2, AC-4)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const view = renderCarried();
    await user.clear(planned('Read books'));
    await user.type(planned('Read books'), '15');
    view.update({ carried: REREAD });
    await settle();
    (document.activeElement as HTMLElement | null)?.blur();

    mode = 'hidden';
    view.update({ carried: REREAD });
    await settle();
    mode = 'visible';
    view.update({ carried: REREAD });
    await settle();

    expectRereadDraft();
    expect(valuesInOrder()).toEqual(CARRIED_VALUES);
  });
});

describe('WeeklyPlanCreate carried draft hidden by Activity during a save (US-06-09-web AC-1, AC-4)', () => {
  const cycle = async (view: ReturnType<typeof renderCarried>) => {
    mode = 'hidden';
    view.update({});
    await settle();
    mode = 'visible';
    view.update({});
    await settle();
  };

  it('keeps the Saving draft when the page is hidden while Confirm is in flight (AC-1, AC-4)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    fetchMock.mockReturnValue(new Promise(() => {}));
    const view = renderCarried();
    await user.click(confirmButton());
    await waitFor(() => expect(startEmptyButton()).toHaveAttribute('aria-disabled', 'true'));

    await cycle(view);

    expect(startEmptyButton()).toHaveAttribute('aria-disabled', 'true');
    await user.click(confirmButton());
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('shows no enabled carried draft again once the plan is stored (AC-1, AC-4)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const view = renderCarried();
    await user.click(confirmButton());
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));

    await cycle(view);

    expect(startEmptyButton()).toHaveAttribute('aria-disabled', 'true');
    await user.click(confirmButton());
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

// ---- US-06-09-web: the re-read of the carry forward (spec v6) -----------------------------

/** The same version as CARRIED, with Read books archived since. */
const ARCHIVED_READ: CarriedPlan = {
  ...CARRIED,
  goals: [CARRIED.goals[0]!, { ...CARRIED.goals[1]!, archived: true }],
};
const NEWER_READ: CarriedPlan = {
  weekStart: '2026-11-09',
  weekEnd: '2026-11-15',
  version: 3,
  goals: [planGoal({ goalId: 'goal-3', name: 'Run a marathon', plannedAttention: 90 })],
};
const copyOf = (plan: CarriedPlan): CarriedPlan => ({
  ...plan,
  goals: plan.goals.map((goal) => ({ ...goal, project: { ...goal.project } })),
});
const expectArchivedRead = () => {
  expect(within(rowNamed('Read books')).getByText('Archived')).toBeVisible();
  expect(within(rowNamed('Read books')).getByText(CARRY_TEXT.en.refusedGoal)).toBeVisible();
  expect(confirmButton()).toHaveAttribute('aria-disabled', 'true');
};
const loadError = () => screen.queryAllByText('load-error');
const retype = async (user: ReturnType<typeof userEvent.setup>, value: string) => {
  await user.clear(planned('Read books'));
  await user.type(planned('Read books'), value);
};

describe('WeeklyPlanCreate re-read of the untouched page-opened carried draft (US-06-09-web AC-2)', () => {
  beforeEach(() => {
    getExpected.mockReset().mockImplementation(async () => ({ kind: 'failed' }));
  });

  it('shows a Goal that turned inactive at the same version: badge, warning, Confirm blocked (AC-2)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const view = renderCarried();

    view.update({ carried: ARCHIVED_READ });
    await settle();

    expect(banner()).toHaveTextContent(CARRY_TEXT.en.title(rangeOf('en')));
    expectArchivedRead();
    await user.click(confirmButton());
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('draws the banner and the rows of a newer version (AC-2)', async () => {
    const view = renderCarried();

    view.update({ carried: NEWER_READ });
    await settle();

    expect(banner()).toHaveTextContent(`Carried forward from ${rangeOf('en', NEWER_READ)} (v3)`);
    expect(valuesInOrder()).toEqual([['Planned Attention: Run a marathon', '90']]);
    expect(refresh).not.toHaveBeenCalled();
  });

  it('shows the new name of a renamed Goal at the same version (AC-2)', async () => {
    const view = renderCarried();

    view.update({
      carried: {
        ...CARRIED,
        goals: [CARRIED.goals[0]!, { ...CARRIED.goals[1]!, name: 'Read more' }],
      },
    });
    await settle();

    expect(planned('Read more')).toHaveValue('60');
    expect(screen.queryByRole('textbox', { name: /Read books/ })).toBeNull();
  });

  it('shows the new name of a renamed Project at the same version (AC-2)', async () => {
    const view = renderCarried();

    view.update({
      carried: {
        ...CARRIED,
        goals: [
          CARRIED.goals[0]!,
          { ...CARRIED.goals[1]!, project: { name: 'Reading', archived: false } },
        ],
      },
    });
    await settle();

    expect(rowNamed('Read books')).toHaveTextContent('Reading');
  });

  it('leaves the draft as it is on an equal read: same fields, same banner (AC-2)', async () => {
    const view = renderCarried();
    const field = planned('Read books');

    view.update({ carried: copyOf(CARRIED) });
    await settle();

    expect(planned('Read books')).toBe(field);
    expect(banner()).toHaveTextContent(CARRY_TEXT.en.title(rangeOf('en')));
  });

  it('becomes the Empty state with Create Weekly Plan only when nothing is carried any more (AC-2, AC-6)', async () => {
    const view = renderCarried();
    expect(banner()).toBeVisible();

    view.update({ carried: null });
    await settle();

    expect(createButton()).toBeEnabled();
    expect(screen.queryByRole('button', { name: CARRY_TEXT.en.carryForward })).toBeNull();
    expect(queryBanner()).toBeNull();
    expect(screen.queryByRole('textbox')).toBeNull();
  });

  it('moves the focus to the page title when it was inside the drawn rows (AC-2)', async () => {
    const view = renderCarried();
    act(() => planned('Read books').focus());

    view.update({ carried: ARCHIVED_READ });

    await waitFor(() => expect(pageTitle()).toHaveFocus());
    expectArchivedRead();
  });

  it('leaves the focus where it was when it was outside the drawn rows (AC-2)', async () => {
    const view = renderCarried();
    const link = screen.getByRole('link', { name: 'Projects' });
    act(() => link.focus());

    view.update({ carried: ARCHIVED_READ });
    await settle();

    expectArchivedRead();
    expect(link).toHaveFocus();
  });

  it('keeps an edited draft, then draws the read that arrived once the edit is undone, with no further read (AC-2)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const view = renderCarried();
    await retype(user, '15');

    view.update({ carried: ARCHIVED_READ });
    await settle();
    expect(valuesInOrder()).toEqual([CARRIED_VALUES[0], ['Planned Attention: Read books', '15']]);
    expect(within(rowNamed('Read books')).queryByText('Archived')).toBeNull();
    await retype(user, '60');

    await waitFor(expectArchivedRead);
    expect(valuesInOrder()).toEqual(CARRIED_VALUES);
    expect(refresh).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
    const field = planned('Read books');
    view.update({ carried: copyOf(ARCHIVED_READ) });
    await settle();
    expect(planned('Read books')).toBe(field);
  });

  it('keeps the draft while Confirm is in flight, draws the read that arrived when it fails, with no further read (AC-2)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    let finish: (response: Response) => void = () => {};
    fetchMock.mockReturnValue(new Promise<Response>((resolve) => (finish = resolve)));
    const view = renderCarried();
    await user.click(confirmButton());
    await waitFor(() => expect(startEmptyButton()).toHaveAttribute('aria-disabled', 'true'));

    view.update({ carried: ARCHIVED_READ });
    await settle();
    expect(within(rowNamed('Read books')).queryByText('Archived')).toBeNull();
    await act(async () => finish(bff(500, { code: 'unexpected' })));

    await waitFor(expectArchivedRead);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(refresh).not.toHaveBeenCalled();
  });

  it('keeps the same fields when an equal read arrives during a Confirm that then fails (AC-2)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    let finish: (response: Response) => void = () => {};
    fetchMock.mockReturnValue(new Promise<Response>((resolve) => (finish = resolve)));
    const view = renderCarried();
    const field = planned('Read books');
    await user.click(confirmButton());
    await waitFor(() => expect(startEmptyButton()).toHaveAttribute('aria-disabled', 'true'));

    view.update({ carried: copyOf(CARRIED) });
    await act(async () => finish(bff(500, { code: 'unexpected' })));

    expect(await screen.findByText("Couldn't save the weekly plan")).toBeVisible();
    expect(planned('Read books')).toBe(field);
  });
});

describe('WeeklyPlanCreate holds the page re-read only while it must (US-06-09-web AC-1, AC-2, AC-3)', () => {
  it('holds it after the first edit and releases it when the edit is undone (AC-2)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderCarried();
    expect(isHeld()).toBe(false);

    await retype(user, '15');
    await waitFor(() => expect(isHeld()).toBe(true));
    await retype(user, '60');

    await waitFor(() => expect(isHeld()).toBe(false));
  });

  it('holds it while Confirm is in flight (AC-1)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    fetchMock.mockReturnValue(new Promise(() => {}));
    renderCarried();

    await user.click(confirmButton());

    await waitFor(() => expect(isHeld()).toBe(true));
  });

  it('holds it in a form opened by a click: Carry Forward Last Plan and Start from Empty Plan (AC-3, AC-4)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderCarried();
    await user.click(cancelButton());
    expect(isHeld()).toBe(false);

    await user.click(carryButton());
    await waitFor(() => expect(isHeld()).toBe(true));
    await user.click(cancelButton());
    await waitFor(() => expect(isHeld()).toBe(false));
    await user.click(carryButton());
    await user.click(startEmptyButton());

    await waitFor(() => expect(screen.queryByRole('textbox')).toBeNull());
    expect(isHeld()).toBe(true);
  });
});

describe('WeeklyPlanCreate when a read fails or comes back (US-06-09-web AC-7)', () => {
  it('shows the heading and one Load error with no Empty state, no button, no form after a failed first read (AC-7)', () => {
    renderCarried('failed');

    expect(screen.getByRole('heading', { level: 2, name: L.en.title })).toBeVisible();
    expect(loadError()).toHaveLength(1);
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.queryByRole('combobox', { hidden: true })).toBeNull();
    expect(screen.queryByText(L.en.emptyTitle)).toBeNull();
    expect(screen.queryByText(L.en.badge)).toBeNull();
  });

  it('opens the carried draft as a first load when a read then succeeds, moving no focus (AC-7)', async () => {
    const view = renderCarried('failed');

    view.update({ carried: CARRIED });
    await settle();

    expect(loadError()).toHaveLength(0);
    expect(banner()).toHaveTextContent(CARRY_TEXT.en.title(rangeOf('en')));
    expect(valuesInOrder()).toEqual(CARRIED_VALUES);
    expect(document.body).toHaveFocus();
  });

  it('opens the Empty state, Create only, when a read then succeeds on nothing to carry (AC-7)', async () => {
    const view = renderCarried('failed');
    expect(loadError()).toHaveLength(1);

    view.update({ carried: null });
    await settle();

    expect(loadError()).toHaveLength(0);
    expect(createButton()).toBeEnabled();
    expect(screen.queryByRole('button', { name: CARRY_TEXT.en.carryForward })).toBeNull();
  });

  it.each([
    ['an untouched carried draft', 'untouched'],
    ['an edited carried draft', 'edited'],
    ['the Create form', 'create'],
  ] as const)('changes nothing for %s when a later read fails (AC-7)', async (_name, kind) => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const view = renderCarried(kind === 'create' ? null : CARRIED);
    if (kind === 'edited') await retype(user, '15');
    if (kind === 'create') await user.click(createButton());

    view.update({ carried: 'failed' });
    await settle();

    expect(loadError()).toHaveLength(0);
    if (kind === 'create') {
      expect(trigger()).toBeVisible();
      expect(screen.getByText(L.en.badge)).toBeVisible();
    } else {
      expect(banner()).toHaveTextContent(CARRY_TEXT.en.title(rangeOf('en')));
      expect(planned('Read books')).toHaveValue(kind === 'edited' ? '15' : '60');
    }
  });

  it('shows the Load error in place of the Empty state, focus to the page title, then opens as a first load (AC-7)', async () => {
    const view = renderCarried(null);
    act(() => createButton().focus());

    view.update({ carried: 'failed' });

    await waitFor(() => expect(pageTitle()).toHaveFocus());
    expect(loadError()).toHaveLength(1);
    expect(screen.queryByRole('button', { name: L.en.create })).toBeNull();
    view.update({ carried: CARRIED });
    await settle();
    expect(loadError()).toHaveLength(0);
    expect(banner()).toHaveTextContent(CARRY_TEXT.en.title(rangeOf('en')));
    expect(pageTitle()).toHaveFocus();
  });

  it('shows the Load error after Cancel too, then opens a later successful read as a first load (AC-7)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const view = renderCarried();
    await user.click(cancelButton());

    view.update({ carried: 'failed' });
    await settle();

    expect(loadError()).toHaveLength(1);
    view.update({ carried: ARCHIVED_READ });
    await settle();
    expect(loadError()).toHaveLength(0);
    expect(screen.queryByRole('button', { name: L.en.create })).toBeNull();
    expect(banner()).toHaveTextContent(CARRY_TEXT.en.title(rangeOf('en')));
    expectArchivedRead();
    expect(pageTitle()).toHaveFocus();
  });

  it('keeps the Load error when the page is hidden and shown again (AC-4, AC-7)', async () => {
    const view = renderCarried('failed');

    mode = 'hidden';
    view.update({});
    await settle();
    mode = 'visible';
    view.update({});
    await settle();

    expect(loadError()).toHaveLength(1);
    expect(screen.queryByText(L.en.emptyTitle)).toBeNull();
    expect(screen.queryByRole('textbox')).toBeNull();
  });
});

describe('WeeklyPlanCreate Empty state across re-reads (US-06-09-web AC-4, AC-7)', () => {
  it('removes Carry Forward Last Plan when a read has nothing to carry, the focus going to Create Weekly Plan (AC-4)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const view = renderCarried();
    await user.click(cancelButton());
    act(() => carryButton().focus());

    view.update({ carried: null });

    await waitFor(() => expect(createButton()).toHaveFocus());
    expect(screen.queryByRole('button', { name: CARRY_TEXT.en.carryForward })).toBeNull();
    expect(screen.queryByRole('textbox')).toBeNull();
  });

  it('adds Carry Forward Last Plan when a read carries a plan, opening no form and moving no focus (AC-4)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const view = renderCarried(null);

    view.update({ carried: CARRIED });
    await settle();

    expect(carryButton()).toBeVisible();
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(document.body).toHaveFocus();
    await user.click(carryButton());
    expect(banner()).toHaveTextContent(CARRY_TEXT.en.title(rangeOf('en')));
    expect(valuesInOrder()).toEqual(CARRIED_VALUES);
  });

  it('leaves the focus on Carry Forward Last Plan when a read still carries a plan (AC-4)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const view = renderCarried();
    await user.click(cancelButton());
    act(() => carryButton().focus());

    view.update({ carried: ARCHIVED_READ });
    await settle();

    expect(carryButton()).toHaveFocus();
  });
});
