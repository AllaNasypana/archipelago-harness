import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Activity, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { PAGE_TITLE_ID } from '@/components/ui/page-header';
import { Toaster } from '@/components/ui/toaster';
import { getMessages, I18nProvider, type Locale } from '@/features/i18n';
import type { PlanVersion } from '@/lib/api/get-weekly-plan';
import type { EligibleGoal } from '@/lib/api/list-eligible-goals';
import { getRereadSnapshot } from '@/lib/utils/page-reread-store';
import { planGoal, planVersion } from '@/test/fixtures/weekly-plan';
import { LeaveGuardProvider } from '@/providers/leave-guard-provider';
import { WeeklyPlanEdit } from './weekly-plan-edit';

const refresh = vi.fn();
const push = vi.fn();
const replace = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh, push, replace }) }));
vi.mock('../week-load-error', () => ({ WeekLoadError: () => <p>load-error</p> }));
vi.mock('../../requests/get-expected-attention', () => ({
  getExpectedAttention: vi.fn(async () => ({ kind: 'failed' })),
}));

const WEEK = '2026-11-23';
const ELIGIBLE: EligibleGoal[] = [
  { goalId: 'goal-1', name: 'Read books', projectId: 'project-1', projectName: 'Learning' },
  { goalId: 'goal-2', name: 'Ship the app', projectId: 'project-1', projectName: 'Work' },
  { goalId: 'goal-3', name: 'Run a marathon', projectId: 'project-1', projectName: 'Health' },
  { goalId: 'goal-4', name: 'Save money', projectId: 'project-1', projectName: 'Finance' },
];
const V2 = planVersion({
  version: 2,
  goals: [
    planGoal({ goalId: 'goal-1', plannedAttention: 60 }),
    planGoal({ goalId: 'goal-2', name: 'Ship the app', plannedAttention: 40 }),
  ],
});
const V3 = planVersion({
  version: 3,
  goals: [
    planGoal({ goalId: 'goal-1', plannedAttention: 50 }),
    planGoal({ goalId: 'goal-2', name: 'Ship the app', plannedAttention: 40 }),
  ],
});
const fetchMock = vi.fn<typeof fetch>();
const bff = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status });

const L = {
  en: {
    title: 'Weekly Plan',
    edit: 'Edit Plan',
    badge: 'Editing v2',
    line: 'Saving a change of goals or numbers creates version 3; version 2 and the Original Plan stay as they are. A new order alone is saved without a new version.',
    unchanged: 'Nothing has changed yet.',
    save: /^Save Changes/,
    cancel: 'Cancel',
    conflict:
      'This plan was changed somewhere else and now has a newer version. Your changes were not saved.',
    reload: /^Reload Current Plan/,
    planned: (goal: string) => `Planned Attention: ${goal}`,
    unexpected: 'Something went wrong. Please try again.',
    failed: "Couldn't save the weekly plan",
  },
  uk: {
    title: 'Тижневий план',
    edit: 'Редагувати план',
    badge: 'Редагування v2',
    line: 'Збереження зміни цілей або чисел створить версію 3; версія 2 і початковий план залишаться без змін. Сам лише новий порядок зберігається без нової версії.',
    unchanged: 'Ще нічого не змінено.',
    save: /^Зберегти зміни/,
    cancel: 'Скасувати',
    conflict: 'Цей план змінено в іншому місці, і він має новішу версію. Ваші зміни не збережено.',
    reload: /^Завантажити поточний план/,
    planned: (goal: string) => `Запланована увага: ${goal}`,
    unexpected: 'Щось пішло не так. Спробуйте ще раз.',
    failed: 'Не вдалося зберегти тижневий план',
  },
} as const;

/** What Next does on `router.refresh()`: new props for the same component, in the transition. */
const refreshBridge: {
  apply: (plan: PlanVersion, eligible?: EligibleGoal[] | null) => void;
} = { apply: () => {} };
let mode: 'visible' | 'hidden' = 'visible';
let reading = deferred();
function deferred() {
  let resolve: () => void = () => {};
  const promise = new Promise<void>((done) => (resolve = done));
  return { promise, resolve };
}

type PageProps = { locale: Locale; initial: PlanVersion; initialGoals?: EligibleGoal[] | null };

function Page({ locale, initial, initialGoals = ELIGIBLE }: PageProps) {
  const [plan, setPlan] = useState(initial);
  const [eligible, setEligible] = useState(initialGoals);
  useEffect(() => {
    refreshBridge.apply = (next, goals = eligible) => {
      setPlan(next);
      setEligible(goals);
    };
  }, [eligible]);
  return (
    <I18nProvider locale={locale} messages={getMessages(locale)}>
      <LeaveGuardProvider>
        <QueryClientProvider client={new QueryClient()}>
          <h1 id={PAGE_TITLE_ID} tabIndex={-1}>
            Page title
          </h1>
          <Activity mode={mode}>
            <WeeklyPlanEdit
              title={L[locale].title}
              week={WEEK}
              plan={plan}
              eligibleGoals={eligible}
              badges={<span className="badge">Current v{plan.version}</span>}
              view={<p>Read view v{plan.version}</p>}
            />
          </Activity>
        </QueryClientProvider>
        <Toaster />
      </LeaveGuardProvider>
    </I18nProvider>
  );
}
const renderEdit = (
  locale: Locale = 'en',
  initial: PlanVersion = V2,
  initialGoals: EligibleGoal[] | null = ELIGIBLE,
) => render(<Page locale={locale} initial={initial} initialGoals={initialGoals} />);

const editButton = (locale: Locale = 'en') => screen.getByRole('button', { name: L[locale].edit });
const saveButton = (locale: Locale = 'en') => screen.getByRole('button', { name: L[locale].save });
const cancelButton = (locale: Locale = 'en') =>
  screen.getByRole('button', { name: L[locale].cancel });
const field = (goal: string, locale: Locale = 'en') =>
  screen.getByRole('textbox', { name: L[locale].planned(goal) });
const pageTitle = () => screen.getByRole('heading', { level: 1, name: 'Page title' });
const isHeld = () => getRereadSnapshot().isHeld;
const sentBody = () => JSON.parse((fetchMock.mock.calls[0]?.[1] as RequestInit).body as string);
type User = ReturnType<typeof userEvent.setup>;
/** The Planned field of Read books takes `text`; the draft then differs from the opened plan. */
async function type(user: User, text: string, goal = 'Read books') {
  await user.clear(field(goal));
  await user.type(field(goal), text);
}
/** The page re-read lands: the new props arrive and the transition ends. */
const land = (next: PlanVersion, eligible?: EligibleGoal[] | null) =>
  act(async () => {
    refreshBridge.apply(next, eligible);
    reading.resolve();
  });

beforeEach(() => {
  mode = 'visible';
  reading = deferred();
  refresh.mockReset().mockImplementation(() => reading.promise);
  push.mockReset();
  replace.mockReset();
  fetchMock.mockReset().mockResolvedValue(bff(200));
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(async () => {
  vi.unstubAllGlobals();
  act(() => {
    toast.dismiss();
  });
  await waitFor(() => expect(toast.getToasts()).toHaveLength(0));
});

describe('WeeklyPlanEdit read and edit (US-06-07-web AC-1)', () => {
  it.each(['en', 'uk'] as const)(
    'shows the heading, the badges slot, an enabled Edit Plan and the view, no form in %s (AC-1)',
    (locale) => {
      renderEdit(locale);

      expect(screen.getByRole('heading', { level: 2, name: L[locale].title })).toBeVisible();
      expect(screen.getByText('Current v2')).toBeVisible();
      expect(screen.getByText('Read view v2')).toBeVisible();
      expect(editButton(locale)).toBeEnabled();
      expect(screen.queryByRole('textbox')).toBeNull();
      expect(isHeld()).toBe(false);
    },
  );

  it.each(['en', 'uk'] as const)(
    'opens the form on Edit Plan: badge, line, the opened values and an aria-disabled Save in %s (AC-1)',
    async (locale) => {
      const user = userEvent.setup({ pointerEventsCheck: 0 });
      const { container } = renderEdit(locale);

      await user.click(editButton(locale));

      expect(screen.getByText(L[locale].badge)).toBeVisible();
      expect(screen.getByText(L[locale].line)).toBeVisible();
      expect(container.querySelectorAll('h2')).toHaveLength(1);
      expect(screen.getByRole('heading', { level: 2, name: L[locale].title })).not.toContainElement(
        screen.getByText(L[locale].badge),
      );
      expect(field('Read books', locale)).toHaveValue('60');
      expect(field('Ship the app', locale)).toHaveValue('40');
      expect(saveButton(locale)).toHaveAttribute('aria-disabled', 'true');
      expect(screen.getByText(L[locale].unchanged)).toBeVisible();
      expect(screen.queryByText('Current v2')).toBeNull();
      expect(screen.queryByText('Read view v2')).toBeNull();
      expect(screen.queryByRole('button', { name: L[locale].edit })).toBeNull();
      expect(isHeld()).toBe(true);
      expect(push).not.toHaveBeenCalled();
      expect(replace).not.toHaveBeenCalled();
      expect(refresh).not.toHaveBeenCalled();
    },
  );

  it('focuses Add a goal when the form opens (AC-1)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderEdit();

    await user.click(editButton());

    await waitFor(() =>
      expect(screen.getByRole('combobox', { name: /^Add a goal/, hidden: true })).toHaveFocus(),
    );
  });

  it('closes on Cancel of a changed draft with no question and no request, focus on Edit Plan (AC-1)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderEdit();
    await user.click(editButton());
    await type(user, '50');

    await user.click(cancelButton());

    await waitFor(() => expect(screen.queryByRole('textbox')).toBeNull());
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.getByText('Read view v2')).toBeVisible();
    expect(screen.getByText('Current v2')).toBeVisible();
    await waitFor(() => expect(editButton()).toHaveFocus());
    expect(pageTitle()).not.toHaveFocus();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
    expect(isHeld()).toBe(false);
  });

  it('opens on the live values again after a Cancel, the draft not kept (AC-1)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderEdit();
    await user.click(editButton());
    await type(user, '50');
    await user.click(cancelButton());
    await waitFor(() => expect(screen.queryByRole('textbox')).toBeNull());

    await user.click(editButton());

    expect(field('Read books')).toHaveValue('60');
    expect(saveButton()).toHaveAttribute('aria-disabled', 'true');
  });

  it('closes when Activity hides the page and shows the read view again (AC-1)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const { rerender } = renderEdit();
    await user.click(editButton());
    expect(field('Read books')).toBeVisible();

    mode = 'hidden';
    rerender(<Page locale="en" initial={V2} />);
    mode = 'visible';
    rerender(<Page locale="en" initial={V2} />);

    expect(screen.queryByRole('textbox')).toBeNull();
    expect(editButton()).toBeEnabled();
    expect(isHeld()).toBe(false);
  });
});

describe('WeeklyPlanEdit save (US-06-07-web AC-2, AC-3)', () => {
  it('sends the opened version, stays loading until the re-read lands, then shows the new version with the title focused and no toast (AC-2)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderEdit();
    await user.click(editButton());
    await type(user, '50');

    await user.click(saveButton());

    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
    expect(sentBody()).toEqual({
      version: 2,
      goals: [
        { goalId: 'goal-1', plannedAttention: 50 },
        { goalId: 'goal-2', plannedAttention: 40 },
      ],
    });
    expect(saveButton()).toHaveAttribute('aria-busy', 'true');
    expect(cancelButton()).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByText(L.en.badge)).toBeVisible();
    expect(pageTitle()).not.toHaveFocus();

    await land(V3);

    await waitFor(() => expect(screen.queryByRole('textbox')).toBeNull());
    expect(screen.getByText('Current v3')).toBeVisible();
    expect(screen.getByText('Read view v3')).toBeVisible();
    await waitFor(() => expect(pageTitle()).toHaveFocus());
    expect(toast.getToasts()).toHaveLength(0);
    expect(isHeld()).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('keeps the opened version in the badge and the line while the re-read is pending (AC-2)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderEdit();
    await user.click(editButton());
    await type(user, '50');
    await user.click(saveButton());
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));

    await act(async () => refreshBridge.apply(V3));

    expect(screen.getByText(L.en.badge)).toBeVisible();
    expect(screen.getByText(L.en.line)).toBeVisible();
    await act(async () => reading.resolve());
  });

  it('ends an order-only save as a substantive one: same version, new order, title focus, no toast (AC-3)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderEdit();
    await user.click(editButton());
    act(() => {
      screen.getByRole('button', { name: 'Reorder: Ship the app' }).focus();
    });
    await user.keyboard(' {ArrowUp} ');
    expect(
      screen.getByText('Only the order changed. Saving it does not create a new version.'),
    ).toBeVisible();

    await user.click(saveButton());

    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
    expect(sentBody().version).toBe(2);
    expect(sentBody().goals.map((goal: { goalId: string }) => goal.goalId)).toEqual([
      'goal-2',
      'goal-1',
    ]);
    await land(V2);
    await waitFor(() => expect(screen.queryByRole('textbox')).toBeNull());
    expect(screen.getByText('Current v2')).toBeVisible();
    await waitFor(() => expect(pageTitle()).toHaveFocus());
    expect(toast.getToasts()).toHaveLength(0);
  });

  it('redirects on a session end, with no re-read and no toast (AC-2)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const locationReplace = vi.fn();
    const original = window.location;
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { ...original, href: original.href, replace: locationReplace },
    });
    fetchMock.mockResolvedValue(bff(401, { code: 'session_expired' }));
    renderEdit();
    await user.click(editButton());
    await type(user, '50');

    await user.click(saveButton());

    await waitFor(() => expect(locationReplace).toHaveBeenCalledTimes(1));
    expect(refresh).not.toHaveBeenCalled();
    expect(toast.getToasts()).toHaveLength(0);
    Object.defineProperty(window, 'location', { configurable: true, value: original });
  });

  it('keeps the form and the draft on a 500, with the error toast and no re-read (AC-2)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    fetchMock.mockResolvedValue(bff(500, { code: 'unexpected' }));
    renderEdit();
    await user.click(editButton());
    await type(user, '50');

    await user.click(saveButton());

    expect(
      await within(screen.getByRole('region', { name: 'Notifications' })).findByText(L.en.failed),
    ).toBeVisible();
    expect(field('Read books')).toHaveValue('50');
    expect(refresh).not.toHaveBeenCalled();
    expect(isHeld()).toBe(true);
  });
});

describe('WeeklyPlanEdit refused Goals (US-06-07-web AC-6)', () => {
  it('re-reads the Goals once, keeps the form and the draft, no toast, and never focuses the title (AC-6)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    fetchMock.mockResolvedValue(
      bff(409, { code: 'goal_archived', fieldErrors: { 'goals.2.goalId': ['goal_archived'] } }),
    );
    renderEdit();
    await user.click(editButton());
    await user.click(screen.getByRole('combobox', { name: /^Add a goal/, hidden: true }));
    await user.click(
      within(await screen.findByRole('listbox')).getByRole('option', {
        name: 'Run a marathon — Health',
      }),
    );
    await type(user, '50');
    await user.type(field('Run a marathon'), '10');

    await user.click(saveButton());

    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
    expect(
      screen.getByText('No longer active. Remove it or replace it to save the plan.'),
    ).toBeVisible();
    expect(toast.getToasts()).toHaveLength(0);
    await land(V2);
    expect(field('Read books')).toHaveValue('50');
    expect(field('Run a marathon')).toHaveValue('10');
    expect(screen.getByText(L.en.badge)).toBeVisible();
    expect(pageTitle()).not.toHaveFocus();
    expect(isHeld()).toBe(true);
  });
});

describe('WeeklyPlanEdit conflict (US-06-07-web AC-5)', () => {
  async function conflict(user: User, locale: Locale = 'en') {
    fetchMock.mockResolvedValue(bff(409, { code: 'stale_write' }));
    renderEdit(locale);
    await user.click(editButton(locale));
    await user.clear(field('Read books', locale));
    await user.type(field('Read books', locale), '50');
    await user.keyboard('{Control>}{Enter}{/Control}');
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
  }

  it.each(['en', 'uk'] as const)(
    'shows the warning, keeps the form, re-reads at once, sends nothing again and focuses Save Changes in %s (AC-5)',
    async (locale) => {
      const user = userEvent.setup({ pointerEventsCheck: 0 });

      await conflict(user, locale);

      expect(within(screen.getByRole('alert')).getByText(L[locale].conflict)).toBeVisible();
      expect(field('Read books', locale)).toBeDisabled();
      expect(field('Read books', locale)).toHaveValue('50');
      expect(saveButton(locale)).toHaveAttribute('aria-disabled', 'true');
      await waitFor(() => expect(saveButton(locale)).toHaveFocus());
      expect(cancelButton(locale)).toBeEnabled();
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(refresh).toHaveBeenCalledTimes(1);
      expect(screen.getByRole('button', { name: L[locale].reload })).toHaveAttribute(
        'aria-busy',
        'true',
      );
      await land(V3);
    },
  );

  it('does nothing on Reload while the re-read is pending, then shows the new version with the title focused (AC-5)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await conflict(user);

    await user.click(screen.getByRole('button', { name: L.en.reload }));
    expect(screen.getByRole('alert')).toBeVisible();
    expect(refresh).toHaveBeenCalledTimes(1);

    await land(V3);
    await waitFor(() =>
      expect(screen.getByRole('button', { name: L.en.reload })).not.toHaveAttribute('aria-busy'),
    );
    await user.click(screen.getByRole('button', { name: L.en.reload }));

    await waitFor(() => expect(screen.queryByRole('textbox')).toBeNull());
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByText('Current v3')).toBeVisible();
    expect(screen.getByText('Read view v3')).toBeVisible();
    await waitFor(() => expect(pageTitle()).toHaveFocus());
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(isHeld()).toBe(false);
  });

  it('closes on Cancel with the focus on Edit Plan, and shows the read view of the live plan (AC-5)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await conflict(user);
    await land(V3);

    await user.click(cancelButton());

    await waitFor(() => expect(screen.queryByRole('textbox')).toBeNull());
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByText('Read view v3')).toBeVisible();
    await waitFor(() => expect(editButton()).toHaveFocus());
  });

  it('clears the warning, shows errors.unexpected, makes the draft editable and keeps the focus on Save when the re-read brings the same version (AC-5)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await conflict(user);

    await land(V2);

    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
    expect(
      await within(screen.getByRole('region', { name: 'Notifications' })).findByText(
        L.en.unexpected,
      ),
    ).toBeVisible();
    expect(field('Read books')).toBeEnabled();
    expect(field('Read books')).toHaveValue('50');
    expect(saveButton()).toHaveFocus();
    expect(saveButton()).not.toHaveAttribute('aria-disabled');
    expect(screen.getByText(L.en.badge)).toBeVisible();
  });
});

describe('WeeklyPlanEdit when the eligible Goals could not be read (US-06-07-web AC-6, AC-7)', () => {
  /** Run a marathon is added and refused; the api refuses it, the form stays open. */
  async function refusedMarathon(user: User) {
    fetchMock.mockResolvedValue(
      bff(409, { code: 'goal_archived', fieldErrors: { 'goals.2.goalId': ['goal_archived'] } }),
    );
    renderEdit();
    await user.click(editButton());
    await user.click(screen.getByRole('combobox', { name: /^Add a goal/, hidden: true }));
    await user.click(
      within(await screen.findByRole('listbox')).getByRole('option', {
        name: 'Run a marathon — Health',
      }),
    );
    await type(user, '50');
    await user.type(field('Run a marathon'), '10');
    await user.click(saveButton());
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
  }

  it('shows the heading and one Load error, with no badges, view or Edit Plan, when closed (AC-7)', () => {
    renderEdit('en', V2, null);

    expect(screen.getByRole('heading', { level: 2, name: L.en.title })).toBeVisible();
    expect(screen.getAllByText('load-error')).toHaveLength(1);
    expect(screen.queryByRole('button', { name: L.en.edit })).toBeNull();
    expect(screen.queryByText('Current v2')).toBeNull();
    expect(screen.queryByText('Read view v2')).toBeNull();
  });

  it('keeps the form, the draft and the Select list after refused Goals when the re-read has none (AC-6)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await refusedMarathon(user);

    await land(V2, null);

    expect(field('Read books')).toHaveValue('50');
    expect(field('Run a marathon')).toHaveValue('10');
    expect(screen.queryByText('load-error')).toBeNull();
    expect(toast.getToasts()).toHaveLength(0);
    expect(screen.getByText(L.en.badge)).toBeVisible();
    await user.click(screen.getByRole('combobox', { name: /^Add a goal/, hidden: true }));
    expect(
      within(await screen.findByRole('listbox')).getByRole('option', {
        name: 'Save money — Finance',
      }),
    ).toBeVisible();
  });

  it('puts the focus on the page title on Cancel and shows one Load error, no Edit Plan (AC-1, AC-6, AC-7)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await refusedMarathon(user);
    await land(V2, null);

    await user.click(cancelButton());

    await waitFor(() => expect(screen.queryByRole('textbox')).toBeNull());
    expect(screen.getAllByText('load-error')).toHaveLength(1);
    expect(screen.queryByRole('button', { name: L.en.edit })).toBeNull();
    await waitFor(() => expect(pageTitle()).toHaveFocus());
  });
});

describe('WeeklyPlanEdit an outcome after the page was hidden (US-06-07-web AC-5)', () => {
  it('re-reads only: no warning, no toast, and a new Edit opens clean (AC-5)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    let answer: (response: Response) => void = () => {};
    fetchMock.mockReturnValue(new Promise<Response>((resolve) => (answer = resolve)));
    const { rerender } = renderEdit();
    await user.click(editButton());
    await type(user, '50');
    await user.click(saveButton());
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    mode = 'hidden';
    rerender(<Page locale="en" initial={V2} />);
    mode = 'visible';
    rerender(<Page locale="en" initial={V2} />);
    expect(screen.queryByRole('textbox')).toBeNull();

    await act(async () => answer(bff(409, { code: 'stale_write' })));

    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(toast.getToasts()).toHaveLength(0);
    expect(pageTitle()).not.toHaveFocus();
    await land(V3);
    await user.click(editButton());
    expect(screen.queryByRole('alert')).toBeNull();
    expect(field('Read books')).toBeEnabled();
    expect(field('Read books')).toHaveValue('50');
    expect(saveButton()).toHaveAttribute('aria-disabled', 'true');
  });
});
