import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { toast } from 'sonner';
import { PAGE_TITLE_ID } from '@/components/ui/page-header';
import { Toaster } from '@/components/ui/toaster';
import { getMessages, I18nProvider, type Locale } from '@/features/i18n';
import type { EligibleGoal } from '@/lib/api/list-eligible-goals';
import { getRereadSnapshot } from '@/lib/utils/page-reread-store';
import { LeaveGuardProvider } from '@/providers/leave-guard-provider';
import { WeeklyPlanCreate } from './weekly-plan-create';

const refresh = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh, push: vi.fn(), replace: vi.fn() }),
}));
vi.mock('../../requests/get-expected-attention', () => ({
  getExpectedAttention: vi.fn(async () => ({ kind: 'failed' })),
}));

const WEEK = '2026-11-23';
const GOALS: EligibleGoal[] = [
  { goalId: 'goal-1', name: 'Read books', projectName: 'Learning' },
  { goalId: 'goal-2', name: 'Ship the app', projectName: 'Work' },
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
      'Choose 1–5 goals for this week and decide how much of your attention each one gets.',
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
    emptyText: 'Оберіть 1–5 цілей на цей тиждень і визначте, скільки уваги отримає кожна.',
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
    <WeeklyPlanCreate title={L[locale].title} week={WEEK} eligibleGoals={eligibleGoals} />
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
    expect(isHeld()).toBe(true);

    await user.click(cancelButton());
    expect(isHeld()).toBe(false);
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
    expect(isHeld()).toBe(false);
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
