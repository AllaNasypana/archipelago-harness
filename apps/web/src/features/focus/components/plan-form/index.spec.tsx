import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { weeklyPlanVectors } from '@archipelago/shared/validation-vectors';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/toaster';
import { formatPercent, getMessages, I18nProvider, type Locale } from '@/features/i18n';
import { LeaveGuardProvider } from '@/providers/leave-guard-provider';
import type { EligibleGoal } from '@/lib/api/list-eligible-goals';
import { getExpectedAttention } from '../../requests/get-expected-attention';
import { planGoal, planVersion } from '@/test/fixtures/weekly-plan';
import type { ExpectedAttentionOutcome, PlanEdit, PlanFormProps } from '../../types';
import { WEEK_TAB_TITLE_ID } from '../../constants';
import { PlanForm } from './index';

vi.mock('../../requests/get-expected-attention', () => ({ getExpectedAttention: vi.fn() }));

const WEEK = '2026-11-23';
const GOALS: EligibleGoal[] = [
  { goalId: 'goal-1', name: 'Read books', projectId: 'project-1', projectName: 'Learning' },
  { goalId: 'goal-2', name: 'Ship the app', projectId: 'project-1', projectName: 'Work' },
  { goalId: 'goal-3', name: 'Run a marathon', projectId: 'project-1', projectName: 'Health' },
  { goalId: 'goal-4', name: 'Save money', projectId: 'project-1', projectName: 'Finance' },
  { goalId: 'goal-5', name: 'Learn Ukrainian', projectId: 'project-1', projectName: 'Languages' },
  { goalId: 'goal-6', name: 'Paint a wall', projectId: 'project-1', projectName: 'Home' },
];
const fetchMock = vi.fn<typeof fetch>();
const expectedRead = vi.mocked(getExpectedAttention);
const locationReplace = vi.fn();
const originalLocation = window.location;
type User = ReturnType<typeof userEvent.setup>;

const L = {
  en: {
    addGoal: /^Add a goal/,
    placeholder: 'Choose an active goal',
    hint: (count: number) =>
      `Goals selected: ${count}. Only active goals of active projects are listed.`,
    maxGoals: 'This plan cannot take more goals. Remove one to add another.',
    noGoalsLeft: 'All your active goals are in the plan.',
    planned: (goal: string) => `Planned Attention: ${goal}`,
    remove: (goal: string) => `Remove: ${goal}`,
    cancel: 'Cancel',
    confirm: /^Confirm Weekly Plan/,
    failed: "Couldn't save the weekly plan",
    failedText: 'Your numbers are kept. Try again.',
    exists: 'This week already has a confirmed plan',
    existsText: 'It was confirmed elsewhere and is shown instead of your draft.',
  },
  uk: {
    addGoal: /^Додати ціль/,
    placeholder: 'Оберіть активну ціль',
    hint: (count: number) =>
      `Обрано цілей: ${count}. У списку лише активні цілі активних проєктів.`,
    maxGoals: 'До цього плану більше не можна додати цілей. Вилучіть одну, щоб додати іншу.',
    noGoalsLeft: 'Усі ваші активні цілі вже в плані.',
    planned: (goal: string) => `Запланована увага: ${goal}`,
    remove: (goal: string) => `Вилучити: ${goal}`,
    cancel: 'Скасувати',
    confirm: /^Підтвердити тижневий план/,
    failed: 'Не вдалося зберегти тижневий план',
    failedText: 'Ваші числа збережено у формі. Спробуйте ще раз.',
    exists: 'Цей тиждень уже має підтверджений план',
    existsText: 'Його підтверджено в іншому місці, і він показаний замість вашої чернетки.',
  },
} as const;

function renderForm(locale: Locale = 'en', eligibleGoals: EligibleGoal[] = GOALS) {
  const props = {
    week: WEEK,
    eligibleGoals,
    onConfirmed: vi.fn(),
    onPlanExists: vi.fn(),
    onGoalsRefused: vi.fn(),
    onCancel: vi.fn(),
    onDiscard: vi.fn(),
  };
  const view = render(
    <I18nProvider locale={locale} messages={getMessages(locale)}>
      <LeaveGuardProvider>
        <QueryClientProvider client={new QueryClient()}>
          <PlanForm {...props} />
        </QueryClientProvider>
        <Toaster />
      </LeaveGuardProvider>
    </I18nProvider>,
  );
  return { ...view, ...props };
}

const trigger = (locale: Locale = 'en') =>
  screen.getByRole('combobox', { name: L[locale].addGoal, hidden: true });
const field = (goal: string, locale: Locale = 'en') =>
  screen.getByRole('textbox', { name: L[locale].planned(goal) });
const removeButton = (goal: string, locale: Locale = 'en') =>
  screen.getByRole('button', { name: L[locale].remove(goal) });
const confirmButton = (locale: Locale = 'en') =>
  screen.getByRole('button', { name: L[locale].confirm });
const cancelButton = (locale: Locale = 'en') =>
  screen.getByRole('button', { name: L[locale].cancel });
const optionNames = () =>
  within(screen.getByRole('listbox'))
    .getAllByRole('option')
    .map((option) => option.textContent);

/** The Add a goal select is a Radix listbox: open it, click the option by its name. */
async function choose(user: User, goal: EligibleGoal, locale: Locale = 'en') {
  await user.click(trigger(locale));
  const listbox = await screen.findByRole('listbox');
  await user.click(
    within(listbox).getByRole('option', { name: `${goal.name} — ${goal.projectName}` }),
  );
}
async function addGoals(user: User, ...goals: EligibleGoal[]) {
  for (const goal of goals) await choose(user, goal);
}
const sentBody = (call = 0) =>
  JSON.parse((fetchMock.mock.calls[call]?.[1] as RequestInit).body as string);
const bff = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status });
function pendingFetch() {
  let answer!: (response: Response) => void;
  fetchMock.mockReturnValue(
    new Promise<Response>((resolve) => {
      answer = resolve;
    }),
  );
  return (response: Response) => answer(response);
}
const notifications = (locale: Locale = 'en') =>
  screen.getByRole('region', { name: locale === 'en' ? 'Notifications' : 'Сповіщення' });
const [GOAL_1, GOAL_2, GOAL_3, GOAL_4, GOAL_5, GOAL_6] = GOALS as [
  EligibleGoal,
  EligibleGoal,
  EligibleGoal,
  EligibleGoal,
  EligibleGoal,
  EligibleGoal,
];

beforeEach(() => {
  fetchMock.mockReset().mockResolvedValue(bff(201));
  expectedRead.mockReset().mockResolvedValue({ kind: 'failed' });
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

describe('PlanForm start state (US-06-02-web AC-1)', () => {
  it.each(['en', 'uk'] as const)(
    'shows no row, Add a goal with its placeholder and hint, Cancel and an aria-disabled Confirm in %s (AC-1)',
    (locale) => {
      const { container } = renderForm(locale);

      expect(screen.queryByRole('table')).toBeNull();
      expect(trigger(locale)).toHaveTextContent(L[locale].placeholder);
      expect(screen.getByText(L[locale].hint(0))).toBeVisible();
      expect(cancelButton(locale)).toBeEnabled();
      expect(confirmButton(locale)).toHaveAttribute('aria-disabled', 'true');
      expect(confirmButton(locale)).not.toBeDisabled();
      expect(confirmButton(locale)).not.toHaveAttribute('aria-busy');
      expect(confirmButton(locale)).toHaveAttribute('type', 'submit');
      expect(container.querySelector('form')).toHaveAttribute('novalidate');
    },
  );

  it('lists every eligible Goal as "Goal — Project" in the order given (AC-1)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();

    await user.click(trigger());
    await screen.findByRole('listbox');

    expect(optionNames()).toEqual(GOALS.map((goal) => `${goal.name} — ${goal.projectName}`));
  });

  it('appends a row for the chosen Goal, leaves the Goal out of the list and focuses its field (AC-1)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();

    await choose(user, GOAL_2);

    await waitFor(() => expect(field('Ship the app')).toHaveFocus());
    expect(field('Ship the app')).toHaveValue('');
    expect(screen.getByText(L.en.hint(1))).toBeVisible();
    expect(trigger()).toHaveTextContent(L.en.placeholder);
    await user.click(trigger());
    await screen.findByRole('listbox');
    expect(optionNames()).not.toContain('Ship the app — Work');
    expect(optionNames()).toContain('Read books — Learning');
  });

  it.each(['en', 'uk'] as const)(
    'shows a row with the Goal as row header, the Project, a numeric field with %, and Remove in %s (AC-1)',
    async (locale) => {
      const user = userEvent.setup({ pointerEventsCheck: 0 });
      renderForm(locale);
      await choose(user, GOAL_1, locale);

      const rowHeader = screen.getByRole('rowheader', { name: /Read books/ });
      expect(rowHeader).toHaveAttribute('scope', 'row');
      expect(within(rowHeader).getByText('Learning')).toBeVisible();
      expect(field('Read books', locale)).toHaveAttribute('inputmode', 'numeric');
      expect(field('Read books', locale)).toHaveAttribute('type', 'text');
      expect(screen.getByText('%')).toHaveAttribute('aria-hidden', 'true');
      expect(removeButton('Read books', locale)).toHaveAttribute('type', 'button');
      expect(screen.getByRole('table')).toBeVisible();
    },
  );

  it('adds the rows in the order they were chosen (AC-1)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();

    await addGoals(user, GOAL_3, GOAL_1, GOAL_2);

    const order = screen
      .getAllByRole('rowheader')
      .map((header) => GOALS.find((goal) => header.textContent?.startsWith(goal.name))?.name);
    expect(order).toEqual(['Run a marathon', 'Read books', 'Ship the app']);
  });

  it('removes a row, focuses the next row field, and offers the Goal again (AC-1)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await addGoals(user, GOAL_1, GOAL_2, GOAL_3);

    await user.click(removeButton('Ship the app'));

    expect(screen.queryByRole('textbox', { name: L.en.planned('Ship the app') })).toBeNull();
    await waitFor(() => expect(field('Run a marathon')).toHaveFocus());
    await user.click(trigger());
    await screen.findByRole('listbox');
    expect(optionNames()).toContain('Ship the app — Work');
  });

  it('focuses Add a goal when the removed row was the last one (AC-1)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await addGoals(user, GOAL_1, GOAL_2);

    await user.click(removeButton('Ship the app'));

    await waitFor(() => expect(trigger()).toHaveFocus());
    await user.click(removeButton('Read books'));
    await waitFor(() => expect(trigger()).toHaveFocus());
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('keeps the typed values of the other rows after a Remove (AC-1)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await addGoals(user, GOAL_1, GOAL_2);
    await user.type(field('Read books'), '40');
    await user.type(field('Ship the app'), '25');

    await user.click(removeButton('Read books'));

    expect(field('Ship the app')).toHaveValue('25');
  });

  it.each(['en', 'uk'] as const)(
    'shows the "all goals are in the plan" hint and no Select when no Goal is eligible in %s (AC-1)',
    (locale) => {
      renderForm(locale, []);

      expect(screen.getByText(L[locale].noGoalsLeft)).toBeVisible();
      expect(screen.queryByRole('combobox', { hidden: true })).toBeNull();
      expect(cancelButton(locale)).toBeEnabled();
      expect(confirmButton(locale)).toHaveAttribute('aria-disabled', 'true');
    },
  );
});

/** `count` eligible Goals with names that are not a prefix of one another. */
const manyGoals = (count: number, prefix = 'Pick'): EligibleGoal[] =>
  Array.from({ length: count }, (_, index) => ({
    goalId: `${prefix}-${index}`,
    name: `${prefix} ${index}.`,
    projectId: 'project-1',
    projectName: 'Work',
  }));
const rowsOfPlan = (count: number) =>
  planVersion({
    goals: Array.from({ length: count }, (_, index) =>
      planGoal({ goalId: `row-${index}`, name: `Row ${index}.`, plannedAttention: 1 }),
    ),
    totalPlannedAttention: count,
    unallocated: 100 - count,
    needsReview: true,
  });

describe('PlanForm limits (AC-1)', () => {
  it.each(['en', 'uk'] as const)(
    'still offers the Select and the counter after the sixth Goal in %s (AC-1)',
    async (locale) => {
      const user = userEvent.setup({ pointerEventsCheck: 0 });
      const goals = manyGoals(8);
      renderForm(locale, goals);
      for (const goal of goals.slice(0, 5)) await choose(user, goal, locale);
      expect(screen.queryAllByRole('combobox', { hidden: true })).not.toHaveLength(0);

      await choose(user, goals[5] as EligibleGoal, locale);

      expect(trigger(locale)).toBeInTheDocument();
      expect(screen.getByText(L[locale].hint(6))).toBeVisible();
      expect(screen.queryByText(L[locale].maxGoals)).toBeNull();
    },
  );

  it.each(['en', 'uk'] as const)(
    'replaces Add a goal by the limit hint at the 100th Goal and focuses its field in %s (AC-1)',
    async (locale) => {
      const user = userEvent.setup({ pointerEventsCheck: 0 });
      const extra = manyGoals(2, 'Extra');
      renderEditForm(locale, editOf({ current: rowsOfPlan(99) }), extra);
      expect(screen.getByText(L[locale].hint(99))).toBeVisible();

      await choose(user, extra[0] as EligibleGoal, locale);

      expect(screen.getByText(L[locale].maxGoals)).toBeVisible();
      expect(screen.queryByRole('combobox', { hidden: true })).toBeNull();
      expect(screen.queryByText(L[locale].hint(100))).toBeNull();
      await waitFor(() => expect(field('Extra 0.', locale)).toHaveFocus());
    },
  );

  it('offers Add a goal again after a Remove at 100 rows (AC-1)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderEditForm('en', editOf({ current: rowsOfPlan(100) }), manyGoals(1, 'Extra'));
    expect(screen.getByText(L.en.maxGoals)).toBeVisible();

    await user.click(removeButton('Row 99.'));

    expect(screen.queryByText(L.en.maxGoals)).toBeNull();
    expect(trigger()).toBeInTheDocument();
    expect(screen.getByText(L.en.hint(99))).toBeVisible();
  });

  it.each(['en', 'uk'] as const)(
    'shows the limit hint, not the none-left hint, at 100 rows with no Goal left in %s (AC-1)',
    (locale) => {
      renderEditForm(locale, editOf({ current: rowsOfPlan(100) }), []);

      expect(screen.getByText(L[locale].maxGoals)).toBeVisible();
      expect(screen.queryByText(L[locale].noGoalsLeft)).toBeNull();
      expect(screen.queryByRole('combobox', { hidden: true })).toBeNull();
    },
  );

  it.each(['en', 'uk'] as const)(
    'replaces Add a goal by the "all goals are in the plan" hint when none is left in %s (AC-1)',
    async (locale) => {
      const user = userEvent.setup({ pointerEventsCheck: 0 });
      renderForm(locale, [GOAL_1, GOAL_2]);
      for (const goal of [GOAL_1, GOAL_2]) {
        await user.click(trigger(locale));
        const listbox = await screen.findByRole('listbox');
        await user.click(
          within(listbox).getByRole('option', { name: `${goal.name} — ${goal.projectName}` }),
        );
      }

      expect(screen.getByText(L[locale].noGoalsLeft)).toBeVisible();
      expect(screen.queryByRole('combobox', { hidden: true })).toBeNull();
      expect(screen.queryByText(L[locale].maxGoals)).toBeNull();
    },
  );

  it('lists no Goal twice: a chosen Goal is not in the list (AC-2)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await addGoals(user, GOAL_1, GOAL_6);

    await user.click(trigger());
    await screen.findByRole('listbox');

    expect(optionNames()).toHaveLength(4);
    expect(optionNames()).not.toContain('Read books — Learning');
    expect(optionNames()).not.toContain('Paint a wall — Home');
  });
});

describe('PlanForm confirm (AC-3)', () => {
  it('posts version 0 and the goals in row order, a whole-number text as an integer (AC-3)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await addGoals(user, GOAL_2, GOAL_1);
    await user.type(field('Ship the app'), '50');
    await user.type(field('Read books'), '25');

    await user.click(confirmButton());

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('/api/focus/plans/2026-11-23');
    expect(init.method).toBe('POST');
    expect(sentBody()).toEqual({
      version: 0,
      goals: [
        { goalId: 'goal-2', plannedAttention: 50 },
        { goalId: 'goal-1', plannedAttention: 25 },
      ],
    });
  });

  it('posts six Goals in row order and reads their Expected in that order (AC-2)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const order = [GOAL_3, GOAL_1, GOAL_2, GOAL_6, GOAL_5, GOAL_4];
    const shares = {
      'goal-3': 5,
      'goal-1': 10,
      'goal-2': 15,
      'goal-6': 20,
      'goal-5': 25,
      'goal-4': 25,
    };
    expectedRead.mockImplementation(answerFrom(shares));
    const { onConfirmed } = renderForm();
    for (const goal of order.slice(0, 5)) await choose(user, goal);
    expect(screen.queryAllByRole('combobox', { hidden: true })).not.toHaveLength(0);
    await choose(user, order[5] as EligibleGoal);
    for (const goal of order) await user.type(field(goal.name), '10');

    await waitFor(() => expect(expectedRead).toHaveBeenLastCalledWith(order.map((g) => g.goalId)));
    for (const goal of order) {
      const share = shares[goal.goalId as keyof typeof shares];
      await waitFor(() =>
        expect(within(expectedCell(goal.name)).getByText(pct('en', share))).toBeInTheDocument(),
      );
    }
    await user.click(confirmButton());

    await waitFor(() => expect(onConfirmed).toHaveBeenCalledTimes(1));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(sentBody()).toEqual({
      version: 0,
      goals: order.map((goal) => ({ goalId: goal.goalId, plannedAttention: 10 })),
    });
  });

  it.each([
    [' 7 ', 7],
    ['050', 50],
  ])('sends the typed text %j as %j (AC-3)', async (text, sent) => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await addGoals(user, GOAL_1);
    await user.type(field('Read books'), text);

    await user.click(confirmButton());

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(sentBody().goals).toEqual([{ goalId: 'goal-1', plannedAttention: sent }]);
  });

  it('sends no request for a plan with no row, Confirm being aria-disabled (AC-3, C2)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();

    await user.click(confirmButton());

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('sends no request for an untouched field (AC-1, AC-3, C2)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await addGoals(user, GOAL_1);

    await user.click(confirmButton());

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('shows Saving while the confirm runs: spinner, aria-disabled Confirm and Cancel (AC-3)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const { onCancel } = renderForm();
    await addGoals(user, GOAL_1);
    await user.type(field('Read books'), '60');
    pendingFetch();

    await user.click(confirmButton());

    await waitFor(() => expect(confirmButton()).toHaveAttribute('aria-disabled', 'true'));
    expect(confirmButton()).toHaveAttribute('aria-busy', 'true');
    expect(confirmButton()).not.toBeDisabled();
    expect(cancelButton()).toHaveAttribute('aria-disabled', 'true');
    expect(cancelButton()).not.toBeDisabled();
    await user.click(cancelButton());
    expect(onCancel).not.toHaveBeenCalled();
  });

  it('sends one request for a double press (AC-3)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await addGoals(user, GOAL_1);
    await user.type(field('Read books'), '60');
    pendingFetch();

    await user.click(confirmButton());
    await user.click(confirmButton());
    await user.click(confirmButton());

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('calls onConfirmed once on a 201, keeps Saving, shows no notification and no error (AC-3)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const { onConfirmed, onPlanExists, onCancel } = renderForm();
    await addGoals(user, GOAL_1);
    await user.type(field('Read books'), '60');

    await user.click(confirmButton());

    await waitFor(() => expect(onConfirmed).toHaveBeenCalledTimes(1));
    expect(onPlanExists).not.toHaveBeenCalled();
    expect(toast.getToasts()).toHaveLength(0);
    expect(confirmButton()).toHaveAttribute('aria-disabled', 'true');
    expect(confirmButton()).toHaveAttribute('aria-busy', 'true');
    expect(cancelButton()).toHaveAttribute('aria-disabled', 'true');
    await user.click(confirmButton());
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(onCancel).not.toHaveBeenCalled();
  });

  it('does not submit on Enter in a field (FR-051, AC-3)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await addGoals(user, GOAL_1);
    await user.type(field('Read books'), '60{Enter}');

    expect(fetchMock).not.toHaveBeenCalled();
    expect(field('Read books')).toHaveValue('60');
  });

  it('submits on Ctrl+Enter and on Cmd+Enter in a field (FR-051, AC-3)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await addGoals(user, GOAL_1);

    await user.type(field('Read books'), '60{Control>}{Enter}{/Control}');
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(sentBody().goals).toEqual([{ goalId: 'goal-1', plannedAttention: 60 }]);
  });

  it('submits on Cmd+Enter in a field (FR-051, AC-3)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await addGoals(user, GOAL_1);

    await user.type(field('Read books'), '60{Meta>}{Enter}{/Meta}');

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
  });
});

describe('PlanForm save failed (AC-4)', () => {
  it.each([
    ['a 500', () => fetchMock.mockResolvedValue(bff(500, { code: 'unexpected' }))],
    ['a 400', () => fetchMock.mockResolvedValue(bff(400, { code: 'validation_failed' }))],
    ['a 403', () => fetchMock.mockResolvedValue(bff(403, { code: 'forbidden' }))],
    [
      'an unreadable body',
      () => fetchMock.mockResolvedValue(new Response('<html>', { status: 502 })),
    ],
    ['a network error', () => fetchMock.mockRejectedValue(new TypeError('network'))],
  ])(
    'shows one destructive toast for %s and keeps every Goal and value (AC-4)',
    async (_n, arrange) => {
      const user = userEvent.setup({ pointerEventsCheck: 0 });
      const { onConfirmed, onPlanExists } = renderForm();
      await addGoals(user, GOAL_1, GOAL_2);
      await user.type(field('Read books'), '60');
      await user.type(field('Ship the app'), '30');
      arrange();

      await user.click(confirmButton());

      expect(await within(notifications()).findByText(L.en.failed)).toBeVisible();
      expect(within(notifications()).getByText(L.en.failedText)).toBeVisible();
      expect(screen.getByText(L.en.failed).closest('[class*="border-destructive"]')).not.toBeNull();
      expect(toast.getToasts()).toHaveLength(1);
      expect(field('Read books')).toHaveValue('60');
      expect(field('Ship the app')).toHaveValue('30');
      expect(onConfirmed).not.toHaveBeenCalled();
      expect(onPlanExists).not.toHaveBeenCalled();
    },
  );

  it.each(['en', 'uk'] as const)(
    'shows the %s toast text, and Confirm and Cancel are usable again (AC-4)',
    async (locale) => {
      const user = userEvent.setup({ pointerEventsCheck: 0 });
      const { onCancel } = renderForm(locale);
      await choose(user, GOAL_1, locale);
      await user.type(field('Read books', locale), '60');
      fetchMock.mockResolvedValue(bff(500, { code: 'unexpected' }));

      await user.click(confirmButton(locale));

      expect(await within(notifications(locale)).findByText(L[locale].failed)).toBeVisible();
      expect(within(notifications(locale)).getByText(L[locale].failedText)).toBeVisible();
      expect(confirmButton(locale)).not.toHaveAttribute('aria-disabled');
      expect(confirmButton(locale)).not.toHaveAttribute('aria-busy');
      expect(cancelButton(locale)).not.toHaveAttribute('aria-disabled');
      await user.click(cancelButton(locale));
      await waitFor(() => expect(onCancel).toHaveBeenCalledTimes(1));
    },
  );

  it('resends nothing by itself and never refreshes (AC-4)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const { onConfirmed, onPlanExists } = renderForm();
    await addGoals(user, GOAL_1);
    await user.type(field('Read books'), '60');
    fetchMock.mockResolvedValue(bff(500, { code: 'unexpected' }));

    await user.click(confirmButton());
    await within(notifications()).findByText(L.en.failed);
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(onConfirmed).not.toHaveBeenCalled();
    expect(onPlanExists).not.toHaveBeenCalled();
  });

  it('dismisses the toast on the next press and sends the same body again (AC-4)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await addGoals(user, GOAL_1);
    await user.type(field('Read books'), '60');
    fetchMock.mockResolvedValue(bff(500, { code: 'unexpected' }));
    await user.click(confirmButton());
    await within(notifications()).findByText(L.en.failed);
    const resolve = pendingFetch();

    await user.click(confirmButton());

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(toast.getToasts()).toHaveLength(0));
    expect(sentBody(1)).toEqual(sentBody(0));
    resolve(bff(500, { code: 'unexpected' }));
    await within(notifications()).findByText(L.en.failed);
    expect(toast.getToasts()).toHaveLength(1);
  });
});

describe('PlanForm plan exists and session ended (AC-5)', () => {
  it.each(['en', 'uk'] as const)(
    'shows the %s warning toast and then hands over with onPlanExists on a 409 stale_write (AC-5)',
    async (locale) => {
      const user = userEvent.setup({ pointerEventsCheck: 0 });
      const { onPlanExists, onConfirmed } = renderForm(locale);
      await choose(user, GOAL_1, locale);
      await user.type(field('Read books', locale), '60');
      let toastsAtHandOver = -1;
      onPlanExists.mockImplementation(() => {
        toastsAtHandOver = toast.getToasts().length;
      });
      fetchMock.mockResolvedValue(bff(409, { code: 'stale_write' }));

      await user.click(confirmButton(locale));

      await waitFor(() => expect(onPlanExists).toHaveBeenCalledTimes(1));
      expect(toastsAtHandOver).toBe(1);
      expect(await within(notifications(locale)).findByText(L[locale].exists)).toBeVisible();
      expect(within(notifications(locale)).getByText(L[locale].existsText)).toBeVisible();
      expect(
        screen.getByText(L[locale].exists).closest('[class*="border-warning"]'),
      ).not.toBeNull();
      expect(onConfirmed).not.toHaveBeenCalled();
      expect(fetchMock).toHaveBeenCalledTimes(1);
    },
  );

  it('keeps Saving after a 409 stale_write until the form is replaced (AC-5)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await addGoals(user, GOAL_1);
    await user.type(field('Read books'), '60');
    fetchMock.mockResolvedValue(bff(409, { code: 'stale_write' }));

    await user.click(confirmButton());

    await waitFor(() => expect(confirmButton()).toHaveAttribute('aria-disabled', 'true'));
    await user.click(confirmButton());
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each(['session_expired', 'session_invalid'])(
    'takes the session-ended redirect for %s with no toast and no callback (AC-5)',
    async (code) => {
      const user = userEvent.setup({ pointerEventsCheck: 0 });
      const { onConfirmed, onPlanExists } = renderForm();
      await addGoals(user, GOAL_1);
      await user.type(field('Read books'), '60');
      fetchMock.mockResolvedValue(bff(401, { code }));

      await user.click(confirmButton());

      await waitFor(() => expect(locationReplace).toHaveBeenCalledTimes(1));
      expect(toast.getToasts()).toHaveLength(0);
      expect(onConfirmed).not.toHaveBeenCalled();
      expect(onPlanExists).not.toHaveBeenCalled();
    },
  );
});

describe('PlanForm Cancel (AC-6)', () => {
  it('calls onCancel once, with no request and no toast (AC-6)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const { onCancel } = renderForm();
    await addGoals(user, GOAL_1);

    await user.click(cancelButton());

    await waitFor(() => expect(onCancel).toHaveBeenCalledTimes(1));
    expect(fetchMock).not.toHaveBeenCalled();
    expect(toast.getToasts()).toHaveLength(0);
  });
});

const T = {
  en: {
    range: 'Enter a whole number from 1 to 100.',
    total: 'Total:',
    refusedGoal: 'No longer active. Remove it or replace it to confirm the plan.',
    noGoals: 'Choose one or more goals and give each a share of your attention, from 1% to 100%.',
    over: (total: string) =>
      `The total is ${total}. Reduce it to 100% or less to confirm the plan.`,
    refused: (count: number) =>
      count === 1
        ? '1 goal can no longer be planned. Remove or replace it to confirm the plan.'
        : `${count} goals can no longer be planned. Remove or replace them to confirm the plan.`,
    missing: 'Enter the planned attention of every goal.',
    needsReview: (rest: string) =>
      `${rest} of your attention is not allocated. You can confirm the plan; it will be marked Needs Review.`,
    full: 'Your attention is fully allocated.',
    week: {
      week_in_past: 'This week is in the past and can no longer be planned.',
      week_beyond_planning_range:
        'This week cannot be planned yet. You can plan up to 4 weeks ahead.',
      week_finalized: 'This week is finalized. Its plan cannot be changed.',
    },
    archived: 'Archived',
    completed: 'Completed',
  },
  uk: {
    range: 'Введіть ціле число від 1 до 100.',
    total: 'Усього:',
    refusedGoal: 'Більше не активна. Вилучіть або замініть її, щоб підтвердити план.',
    noGoals: 'Оберіть одну чи кілька цілей і призначте кожній частку уваги від 1% до 100%.',
    over: (total: string) => `Разом ${total}. Зменште до 100% або менше, щоб підтвердити план.`,
    refused: (count: number) =>
      `${count} ${count === 1 ? 'ціль' : count < 5 ? 'цілі' : 'цілей'} більше не можна планувати. Вилучіть або замініть, щоб підтвердити план.`,
    missing: 'Введіть заплановану увагу для кожної цілі.',
    needsReview: (rest: string) =>
      `${rest} уваги не розподілено. План можна підтвердити; він матиме позначку «Потребує перегляду».`,
    full: 'Увагу розподілено повністю.',
    week: {
      week_in_past: 'Цей тиждень уже минув, і його більше не можна планувати.',
      week_beyond_planning_range:
        'Цей тиждень ще не можна планувати. Планувати можна щонайбільше на 4 тижні вперед.',
      week_finalized: 'Цей тиждень фіналізовано. Його план не можна змінити.',
    },
  },
} as const;

const rowOf = (goal: string) => {
  const header = screen.getByRole('rowheader', { name: new RegExp(goal) });
  return header.closest('tr') as HTMLElement;
};
const hasStatusAncestor = (element: HTMLElement) => element.closest('[role="status"]') !== null;
/** Adds the Goals in order and types a value in each field. */
async function fill(user: User, entries: [EligibleGoal, string][], locale: Locale = 'en') {
  for (const [goal] of entries) await choose(user, goal, locale);
  for (const [goal, text] of entries) {
    if (text !== '') await user.type(field(goal.name, locale), text);
  }
}
const refuse = (code: string, indexes: number[]) =>
  fetchMock.mockResolvedValue(
    bff(409, {
      code,
      fieldErrors: Object.fromEntries(indexes.map((index) => [`goals.${index}.goalId`, [code]])),
    }),
  );

describe('PlanForm Planned field check (US-06-04-web AC-1)', () => {
  it.each(weeklyPlanVectors.plannedAttention.reject.map(({ value }) => String(value)))(
    'shows one message under the Goal name for the text %j, the field invalid and described by it (AC-1)',
    async (text) => {
      const user = userEvent.setup({ pointerEventsCheck: 0 });
      renderForm();
      await addGoals(user, GOAL_1);

      await user.type(field('Read books'), text);

      expect(within(rowOf('Read books')).getAllByText(T.en.range)).toHaveLength(1);
      expect(screen.getAllByText(T.en.range)).toHaveLength(1);
      expect(field('Read books')).toHaveAttribute('aria-invalid', 'true');
      expect(field('Read books')).toHaveAccessibleDescription(T.en.range);
    },
  );

  it.each(['5%', 'abc', '٣', '１２', ' 0 '])(
    'shows the message for the typed text %j (AC-1)',
    async (text) => {
      const user = userEvent.setup({ pointerEventsCheck: 0 });
      renderForm();
      await addGoals(user, GOAL_1);

      await user.type(field('Read books'), text);

      expect(screen.getByText(T.en.range)).toBeVisible();
      expect(field('Read books')).toHaveAttribute('aria-invalid', 'true');
    },
  );

  it.each(weeklyPlanVectors.plannedAttention.accept.map(({ value }) => String(value)))(
    'shows no message for the text %j (AC-1)',
    async (text) => {
      const user = userEvent.setup({ pointerEventsCheck: 0 });
      renderForm();
      await addGoals(user, GOAL_1);

      await user.type(field('Read books'), text);

      expect(screen.queryByText(T.en.range)).toBeNull();
      expect(field('Read books')).not.toHaveAttribute('aria-invalid', 'true');
    },
  );

  it('shows no message and no invalid mark for an empty or a blank field (AC-1)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await addGoals(user, GOAL_1);

    expect(screen.queryByText(T.en.range)).toBeNull();
    expect(field('Read books')).not.toHaveAttribute('aria-invalid', 'true');
    await user.type(field('Read books'), '   ');
    expect(screen.queryByText(T.en.range)).toBeNull();
    expect(field('Read books')).not.toHaveAttribute('aria-invalid', 'true');
  });

  it('removes the message at once when the value becomes valid, or empty (AC-1)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await addGoals(user, GOAL_1);
    await user.type(field('Read books'), '0');
    expect(screen.getByText(T.en.range)).toBeVisible();

    await user.clear(field('Read books'));
    await user.type(field('Read books'), '5');
    expect(screen.queryByText(T.en.range)).toBeNull();
    expect(field('Read books')).not.toHaveAttribute('aria-invalid', 'true');

    await user.type(field('Read books'), 'x');
    expect(screen.getByText(T.en.range)).toBeVisible();
    await user.clear(field('Read books'));
    expect(screen.queryByText(T.en.range)).toBeNull();
  });

  it('marks only the field of the row that is invalid (AC-1)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await fill(user, [
      [GOAL_1, '50'],
      [GOAL_2, '101'],
    ]);

    expect(field('Read books')).not.toHaveAttribute('aria-invalid', 'true');
    expect(field('Ship the app')).toHaveAttribute('aria-invalid', 'true');
    expect(within(rowOf('Ship the app')).getByText(T.en.range)).toBeVisible();
    expect(within(rowOf('Read books')).queryByText(T.en.range)).toBeNull();
  });

  it('shows the Ukrainian message (AC-1)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm('uk');
    await choose(user, GOAL_1, 'uk');

    await user.type(field('Read books', 'uk'), '101');

    expect(screen.getByText(T.uk.range)).toBeVisible();
    expect(field('Read books', 'uk')).toHaveAccessibleDescription(T.uk.range);
  });
});

describe('PlanForm Total and status line (AC-2)', () => {
  it.each(['en', 'uk'] as const)(
    'shows no Total and the no-goals line, in a status region, with no row in %s (AC-2)',
    (locale) => {
      renderForm(locale);

      expect(screen.queryByText(T[locale].total)).toBeNull();
      expect(screen.getByText(T[locale].noGoals)).toBeVisible();
      expect(hasStatusAncestor(screen.getByText(T[locale].noGoals))).toBe(true);
    },
  );

  it.each(['en', 'uk'] as const)(
    'shows the Total of the valid values only as a status in %s (AC-2)',
    async (locale) => {
      const user = userEvent.setup({ pointerEventsCheck: 0 });
      renderForm(locale);
      await choose(user, GOAL_1, locale);
      await choose(user, GOAL_2, locale);
      await user.type(field('Read books', locale), '40');
      await user.type(field('Ship the app', locale), 'abc');

      const label = screen.getByText(T[locale].total);
      const total = label.closest('[role="status"]') as HTMLElement;
      expect(total).not.toBeNull();
      expect(total).toHaveTextContent('40%');
      expect(total).not.toHaveClass('text-destructive');
    },
  );

  it('shows the over-100 line and a destructive Total, and marks no field for it (AC-2)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await fill(user, [
      [GOAL_1, '60'],
      [GOAL_2, '41'],
    ]);

    const line = screen.getByText(T.en.over('101%'));
    expect(hasStatusAncestor(line)).toBe(true);
    const total = screen.getByText(T.en.total).closest('[role="status"]') as HTMLElement;
    expect(within(total).getByText('101%')).toHaveClass('text-destructive');
    expect(field('Read books')).not.toHaveAttribute('aria-invalid', 'true');
    expect(field('Ship the app')).not.toHaveAttribute('aria-invalid', 'true');
  });

  it.each(weeklyPlanVectors.total.reject.map(({ value }) => [value]))(
    'shows the over-100 line for the sums %j (AC-2)',
    async (values) => {
      const user = userEvent.setup({ pointerEventsCheck: 0 });
      renderForm();
      const entries = values.map(
        (value, index) => [GOALS[index] as EligibleGoal, String(value)] as [EligibleGoal, string],
      );
      await fill(user, entries);

      const sum = values.reduce((a, b) => a + b, 0);
      expect(screen.getByText(T.en.over(`${sum}%`))).toBeVisible();
    },
  );

  it.each(weeklyPlanVectors.total.accept.map(({ value }) => [value]))(
    'shows no over-100 line for the sums %j (AC-2)',
    async (values) => {
      const user = userEvent.setup({ pointerEventsCheck: 0 });
      renderForm();
      const entries = values.map(
        (value, index) => [GOALS[index] as EligibleGoal, String(value)] as [EligibleGoal, string],
      );
      await fill(user, entries);

      expect(screen.queryByText(/^The total is /)).toBeNull();
      expect(screen.getByText(T.en.total)).toBeVisible();
    },
  );

  it.each(['en', 'uk'] as const)(
    'names a missing or invalid value, in %s (AC-2)',
    async (locale) => {
      const user = userEvent.setup({ pointerEventsCheck: 0 });
      renderForm(locale);
      await choose(user, GOAL_1, locale);
      await choose(user, GOAL_2, locale);
      await user.type(field('Read books', locale), '40');

      expect(screen.getByText(T[locale].missing)).toBeVisible();
      await user.type(field('Ship the app', locale), 'x');
      expect(screen.getByText(T[locale].missing)).toBeVisible();
      expect(hasStatusAncestor(screen.getByText(T[locale].missing))).toBe(true);
    },
  );

  it.each(['en', 'uk'] as const)(
    'names the unallocated rest under 100 and still allows Confirm, in %s (AC-2)',
    async (locale) => {
      const user = userEvent.setup({ pointerEventsCheck: 0 });
      renderForm(locale);
      await choose(user, GOAL_1, locale);
      await user.type(field('Read books', locale), '70');

      expect(screen.getByText(T[locale].needsReview('30%'))).toBeVisible();
      expect(confirmButton(locale)).not.toHaveAttribute('aria-disabled');
    },
  );

  it.each(['en', 'uk'] as const)(
    'says the attention is fully allocated at exactly 100 in %s (AC-2)',
    async (locale) => {
      const user = userEvent.setup({ pointerEventsCheck: 0 });
      renderForm(locale);
      await choose(user, GOAL_1, locale);
      await choose(user, GOAL_2, locale);
      await user.type(field('Read books', locale), '60');
      await user.type(field('Ship the app', locale), '40');

      expect(screen.getByText(T[locale].full)).toBeVisible();
      expect(confirmButton(locale)).not.toHaveAttribute('aria-disabled');
    },
  );

  it('swaps the line inside one status region that stays mounted (AC-2)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    const region = screen.getByText(T.en.noGoals).closest('[role="status"]');

    await choose(user, GOAL_1);
    await user.type(field('Read books'), '70');

    expect(screen.getByText(T.en.needsReview('30%')).closest('[role="status"]')).toBe(region);
  });

  it.each([
    ['en', 1],
    ['en', 2],
    ['uk', 1],
    ['uk', 2],
    ['uk', 5],
  ] as const)('counts the refused Goals in %s for %i (AC-2, AC-4)', async (locale, count) => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm(locale);
    const entries = GOALS.slice(0, count).map((goal) => [goal, '10'] as [EligibleGoal, string]);
    for (const [goal] of entries) await choose(user, goal, locale);
    for (const [goal, text] of entries) await user.type(field(goal.name, locale), text);
    refuse(
      'goal_archived',
      entries.map((_e, index) => index),
    );

    await user.click(confirmButton(locale));

    expect(await screen.findByText(T[locale].refused(count))).toBeVisible();
  });
});

describe('PlanForm blocked Confirm (AC-3)', () => {
  it('is aria-disabled, focusable and not busy for a blocked plan, and sends nothing on a click, Enter or Space (AC-3)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await addGoals(user, GOAL_1);
    await user.type(field('Read books'), 'abc');

    expect(confirmButton()).toHaveAttribute('aria-disabled', 'true');
    expect(confirmButton()).not.toBeDisabled();
    expect(confirmButton()).not.toHaveAttribute('aria-busy');
    act(() => confirmButton().focus());
    expect(confirmButton()).toHaveFocus();
    await user.keyboard('{Enter}');
    await user.keyboard(' ');
    await user.click(confirmButton());

    expect(fetchMock).not.toHaveBeenCalled();
    expect(confirmButton()).toHaveFocus();
  });

  it('sends nothing on Ctrl+Enter or Cmd+Enter in a field, and keeps the focus there (AC-3)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await addGoals(user, GOAL_1);

    await user.type(field('Read books'), '{Control>}{Enter}{/Control}');
    await user.type(field('Read books'), '{Meta>}{Enter}{/Meta}');

    expect(fetchMock).not.toHaveBeenCalled();
    expect(field('Read books')).toHaveFocus();
  });

  it.each([
    ['no row', async () => {}],
    [
      'a total over 100',
      async (user: User) => {
        await fill(user, [
          [GOAL_1, '60'],
          [GOAL_2, '41'],
        ]);
      },
    ],
    [
      'an empty field',
      async (user: User) => {
        await fill(user, [
          [GOAL_1, '60'],
          [GOAL_2, ''],
        ]);
      },
    ],
    [
      'an invalid value',
      async (user: User) => {
        await fill(user, [
          [GOAL_1, '60'],
          [GOAL_2, '0'],
        ]);
      },
    ],
  ])('blocks Confirm for %s (AC-3)', async (_name, arrange) => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await arrange(user);

    expect(confirmButton()).toHaveAttribute('aria-disabled', 'true');
    await user.click(confirmButton());
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('leaves a shown toast alone when the blocked Confirm is pressed (AC-3)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await addGoals(user, GOAL_1);
    await user.type(field('Read books'), '60');
    fetchMock.mockResolvedValue(bff(500, { code: 'unexpected' }));
    await user.click(confirmButton());
    await within(notifications()).findByText(L.en.failed);
    await user.clear(field('Read books'));

    await user.click(confirmButton());

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(toast.getToasts()).toHaveLength(1);
  });

  it('enables Confirm once the state clears and posts the integers (AC-3)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await fill(user, [
      [GOAL_1, 'abc'],
      [GOAL_2, '30'],
    ]);
    expect(confirmButton()).toHaveAttribute('aria-disabled', 'true');

    await user.clear(field('Read books'));
    await user.type(field('Read books'), ' 7 ');
    expect(confirmButton()).not.toHaveAttribute('aria-disabled');
    await user.click(confirmButton());

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(sentBody()).toEqual({
      version: 0,
      goals: [
        { goalId: 'goal-1', plannedAttention: 7 },
        { goalId: 'goal-2', plannedAttention: 30 },
      ],
    });
  });
});

describe('PlanForm refused Goals (AC-4)', () => {
  it('marks each refused row by its index, counts them, focuses the first in row order and keeps the draft (AC-4)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const { onGoalsRefused, onConfirmed, onPlanExists } = renderForm();
    await fill(user, [
      [GOAL_1, '40'],
      [GOAL_2, '30'],
      [GOAL_3, '20'],
    ]);
    refuse('goal_archived', [2, 1]);

    await user.click(confirmButton());

    await waitFor(() => expect(onGoalsRefused).toHaveBeenCalledTimes(1));
    for (const name of ['Ship the app', 'Run a marathon']) {
      expect(within(rowOf(name)).getByText(T.en.archived)).toBeVisible();
      expect(within(rowOf(name)).getByText(T.en.refusedGoal)).toBeVisible();
    }
    expect(within(rowOf('Read books')).queryByText(T.en.refusedGoal)).toBeNull();
    expect(screen.getByText(T.en.refused(2))).toBeVisible();
    await waitFor(() => expect(field('Ship the app')).toHaveFocus());
    expect(field('Ship the app')).toHaveAccessibleDescription(T.en.refusedGoal);
    expect(toast.getToasts()).toHaveLength(0);
    expect(field('Read books')).toHaveValue('40');
    expect(field('Ship the app')).toHaveValue('30');
    expect(field('Run a marathon')).toHaveValue('20');
    expect(onConfirmed).not.toHaveBeenCalled();
    expect(onPlanExists).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['project_archived', 'Project archived'],
    ['goal_archived', 'Archived'],
    ['goal_completed', 'Completed'],
  ])('shows the state badge of a refused Goal for %s (AC-4)', async (code, badge) => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await fill(user, [[GOAL_1, '40']]);
    refuse(code, [0]);

    await user.click(confirmButton());

    expect(await within(rowOf('Read books')).findByText(badge)).toBeVisible();
    expect(within(rowOf('Read books')).getByText(T.en.refusedGoal)).toBeVisible();
  });

  it('keeps Confirm blocked until every refused row is removed, then allows it (AC-4)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await fill(user, [
      [GOAL_1, '40'],
      [GOAL_2, '30'],
    ]);
    refuse('goal_completed', [1]);
    await user.click(confirmButton());
    await screen.findByText(T.en.refused(1));

    expect(confirmButton()).toHaveAttribute('aria-disabled', 'true');
    await user.click(confirmButton());
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await user.click(removeButton('Ship the app'));

    expect(screen.queryByText(T.en.refusedGoal)).toBeNull();
    expect(confirmButton()).not.toHaveAttribute('aria-disabled');
    expect(field('Read books')).toHaveValue('40');
  });

  it('shows the Ukrainian warning on a refused row (AC-4)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm('uk');
    await choose(user, GOAL_1, 'uk');
    await user.type(field('Read books', 'uk'), '40');
    refuse('goal_archived', [0]);

    await user.click(confirmButton('uk'));

    expect(await screen.findByText(T.uk.refusedGoal)).toBeVisible();
  });
});

describe('PlanForm refused week (AC-5)', () => {
  it.each(
    (['en', 'uk'] as const).flatMap((locale) =>
      (
        [
          ['week_in_past', 422],
          ['week_beyond_planning_range', 422],
          ['week_finalized', 409],
        ] as const
      ).map(([code, status]) => [locale, code, status] as const),
    ),
  )(
    'shows one destructive toast in %s for %s, keeps the draft and nothing is refreshed (AC-5)',
    async (locale, code, status) => {
      const user = userEvent.setup({ pointerEventsCheck: 0 });
      const { onGoalsRefused, onPlanExists, onConfirmed, onCancel } = renderForm(locale);
      await choose(user, GOAL_1, locale);
      await choose(user, GOAL_2, locale);
      await user.type(field('Read books', locale), '60');
      await user.type(field('Ship the app', locale), '30');
      fetchMock.mockResolvedValue(bff(status, { code }));

      await user.click(confirmButton(locale));

      expect(await within(notifications(locale)).findByText(L[locale].failed)).toBeVisible();
      expect(within(notifications(locale)).getByText(T[locale].week[code])).toBeVisible();
      expect(
        screen.getByText(L[locale].failed).closest('[class*="border-destructive"]'),
      ).not.toBeNull();
      expect(toast.getToasts()).toHaveLength(1);
      expect(field('Read books', locale)).toHaveValue('60');
      expect(field('Ship the app', locale)).toHaveValue('30');
      expect(confirmButton(locale)).not.toHaveAttribute('aria-disabled');
      expect(confirmButton(locale)).not.toHaveAttribute('aria-busy');
      expect(cancelButton(locale)).not.toHaveAttribute('aria-disabled');
      expect(onGoalsRefused).not.toHaveBeenCalled();
      expect(onPlanExists).not.toHaveBeenCalled();
      expect(onConfirmed).not.toHaveBeenCalled();
      expect(fetchMock).toHaveBeenCalledTimes(1);
      await user.click(cancelButton(locale));
      await waitFor(() => expect(onCancel).toHaveBeenCalledTimes(1));
    },
  );
});

describe('PlanForm Enter in a Planned field (AC-6)', () => {
  it('moves the focus to the next Planned field and submits nothing (AC-6)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await fill(user, [
      [GOAL_1, '40'],
      [GOAL_2, '30'],
    ]);

    await user.click(field('Read books'));
    await user.keyboard('{Enter}');

    expect(field('Ship the app')).toHaveFocus();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('moves from the last Planned field to Add a goal when it is shown (AC-6)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await fill(user, [[GOAL_1, '40']]);

    await user.click(field('Read books'));
    await user.keyboard('{Enter}');

    expect(trigger()).toHaveFocus();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('moves from the last Planned field to an aria-disabled Confirm when no Add a goal is shown (AC-6)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm('en', [GOAL_1, GOAL_2]);
    await addGoals(user, GOAL_1, GOAL_2);

    await user.click(field('Ship the app'));
    await user.keyboard('{Enter}');

    expect(confirmButton()).toHaveAttribute('aria-disabled', 'true');
    expect(confirmButton()).toHaveFocus();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('submits a plan that is not blocked on Ctrl+Enter (AC-6)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await fill(user, [[GOAL_1, '60']]);

    await user.click(field('Read books'));
    await user.keyboard('{Control>}{Enter}{/Control}');

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(sentBody().goals).toEqual([{ goalId: 'goal-1', plannedAttention: 60 }]);
  });
});

const E = {
  en: {
    line: (percent: string) => `Expected: ${percent}`,
    unavailable: 'Expected: not available',
    hint: 'Expected is a recommendation from the priorities of the goals and their projects. It never changes your numbers.',
  },
  uk: {
    line: (percent: string) => `Очікувана: ${percent}`,
    unavailable: 'Очікувана: недоступна',
    hint: 'Очікувана увага — це рекомендація за пріоритетами цілей та їхніх проєктів. Вона ніколи не змінює ваші числа.',
  },
} as const;
const EXPECTED_HEADER = { en: 'Expected', uk: 'Очікувана' } as const;
const ORDER_HEADER = { en: 'Order', uk: 'Порядок' } as const;
const SHARES: Record<string, number> = { 'goal-1': 33, 'goal-2': 67, 'goal-3': 21 };
const pct = (locale: Locale, value: number) => formatPercent(locale, value).replace(/\s/g, ' ');
const answerFrom = (shares: Record<string, number>) => async (ids: string[]) =>
  ({
    kind: 'expected',
    items: ids.map((goalId) => ({ goalId, expectedAttention: shares[goalId] ?? 0 })),
  }) satisfies ExpectedAttentionOutcome;
const neverAnswers = () => expectedRead.mockReturnValue(new Promise(() => {}));
/** The read the test answers by hand. */
function pendingRead() {
  let resolve!: (outcome: ExpectedAttentionOutcome) => void;
  expectedRead.mockReturnValue(
    new Promise((done) => {
      resolve = done;
    }),
  );
  return (outcome: ExpectedAttentionOutcome) => act(() => resolve(outcome));
}
const expectedCell = (goal: string) => rowOf(goal).querySelectorAll('td')[1] as HTMLElement;
const liveRegions = () =>
  [...document.querySelectorAll<HTMLElement>('[aria-live], [role="status"], [role="alert"]')].map(
    (element) => element.textContent ?? '',
  );

describe('PlanForm Expected Attention column (US-06-05-web AC-1)', () => {
  it.each(['en', 'uk'] as const)(
    'puts an Expected column header between Goal and Planned in %s (AC-1)',
    async (locale) => {
      const user = userEvent.setup({ pointerEventsCheck: 0 });
      renderForm(locale);
      const { columns, form } = getMessages(locale).focus.plan;

      await choose(user, GOAL_1, locale);

      expect(screen.getAllByRole('columnheader').map((header) => header.textContent)).toEqual([
        ORDER_HEADER[locale],
        columns.goal,
        EXPECTED_HEADER[locale],
        form.planned,
        form.actions,
      ]);
    },
  );

  it.each(['en', 'uk'] as const)(
    'reads the Goals in row order and shows each row its api number in the column and on its line in %s (AC-1)',
    async (locale) => {
      const user = userEvent.setup({ pointerEventsCheck: 0 });
      expectedRead.mockImplementation(answerFrom(SHARES));
      renderForm(locale);

      await choose(user, GOAL_2, locale);
      await choose(user, GOAL_1, locale);

      await waitFor(() =>
        expect(within(rowOf('Ship the app')).getByText(pct(locale, 67))).toBeInTheDocument(),
      );
      expect(expectedRead).toHaveBeenLastCalledWith(['goal-2', 'goal-1']);
      expect(within(expectedCell('Ship the app')).getByText(pct(locale, 67))).toBeInTheDocument();
      expect(
        within(rowOf('Ship the app')).getByText(E[locale].line(pct(locale, 67))),
      ).toBeInTheDocument();
      expect(within(expectedCell('Read books')).getByText(pct(locale, 33))).toBeInTheDocument();
      expect(
        within(rowOf('Read books')).getByText(E[locale].line(pct(locale, 33))),
      ).toBeInTheDocument();
    },
  );

  it('shows a row whose Planned value is invalid its Expected as well (AC-1)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    expectedRead.mockImplementation(answerFrom(SHARES));
    renderForm();

    await fill(user, [[GOAL_1, '0']]);

    expect(within(rowOf('Read books')).getByText(T.en.range)).toBeInTheDocument();
    await waitFor(() =>
      expect(within(expectedCell('Read books')).getByText(pct('en', 33))).toBeInTheDocument(),
    );
  });
});

describe('PlanForm Expected Attention selection (US-06-05-web AC-2)', () => {
  it('shows no number of another selection: adding a Goal reads again and the rows wait (AC-2)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    expectedRead.mockImplementation(answerFrom({ 'goal-1': 100 }));
    renderForm();
    await addGoals(user, GOAL_1);
    await waitFor(() =>
      expect(within(expectedCell('Read books')).getByText(pct('en', 100))).toBeInTheDocument(),
    );
    const answerTwo = pendingRead();

    await addGoals(user, GOAL_2);

    expect(expectedRead).toHaveBeenLastCalledWith(['goal-1', 'goal-2']);
    expect(within(rowOf('Read books')).queryByText(pct('en', 100))).toBeNull();
    expect(within(rowOf('Read books')).getAllByText(E.en.unavailable)).toHaveLength(2);
    expect(within(rowOf('Ship the app')).getAllByText(E.en.unavailable)).toHaveLength(2);
    answerTwo({
      kind: 'expected',
      items: [
        { goalId: 'goal-1', expectedAttention: 33 },
        { goalId: 'goal-2', expectedAttention: 67 },
      ],
    });
    await waitFor(() =>
      expect(within(expectedCell('Read books')).getByText(pct('en', 33))).toBeInTheDocument(),
    );
    expect(within(expectedCell('Ship the app')).getByText(pct('en', 67))).toBeInTheDocument();
  });

  it('reads again when a Goal is removed (AC-2)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    expectedRead.mockImplementation(answerFrom(SHARES));
    renderForm();
    await addGoals(user, GOAL_1, GOAL_2);
    await waitFor(() => expect(expectedRead).toHaveBeenLastCalledWith(['goal-1', 'goal-2']));

    await user.click(removeButton('Read books'));

    await waitFor(() => expect(expectedRead).toHaveBeenLastCalledWith(['goal-2']));
  });
});

describe('PlanForm Expected Attention is not a Planned value (US-06-05-web AC-3)', () => {
  it('leaves the fields as typed, empty or filled, and sends a body with no Expected (AC-3)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const answer = pendingRead();
    renderForm();
    await addGoals(user, GOAL_1, GOAL_2);
    await user.type(field('Read books'), '25');

    answer({
      kind: 'expected',
      items: [
        { goalId: 'goal-1', expectedAttention: 33 },
        { goalId: 'goal-2', expectedAttention: 67 },
      ],
    });

    await waitFor(() =>
      expect(within(expectedCell('Ship the app')).getByText(pct('en', 67))).toBeInTheDocument(),
    );
    expect(field('Read books')).toHaveValue('25');
    expect(field('Ship the app')).toHaveValue('');
    screen.getAllByRole('button').forEach((button) => {
      expect(button).not.toHaveAccessibleName(/expected/i);
    });
    await user.type(field('Ship the app'), '75');
    await user.click(confirmButton());
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(sentBody()).toEqual({
      version: 0,
      goals: [
        { goalId: 'goal-1', plannedAttention: 25 },
        { goalId: 'goal-2', plannedAttention: 75 },
      ],
    });
  });
});

describe('PlanForm Expected Attention while loading and when unavailable (US-06-05-web AC-4, AC-5)', () => {
  it.each(['en', 'uk'] as const)(
    'shows a dash with its accessible text on the busy cell and on the line in %s (AC-4)',
    async (locale) => {
      const user = userEvent.setup({ pointerEventsCheck: 0 });
      neverAnswers();
      renderForm(locale);

      await choose(user, GOAL_1, locale);

      const cell = expectedCell('Read books');
      expect(cell.tagName).toBe('TD');
      expect(cell).toHaveAttribute('aria-busy', 'true');
      expect(cell).toHaveTextContent('—');
      expect(within(cell).getByText(E[locale].unavailable)).toBeInTheDocument();
      expect(within(rowOf('Read books')).getAllByText(E[locale].unavailable)).toHaveLength(2);
      expect(within(rowOf('Read books')).queryByText(pct(locale, 33))).toBeNull();
    },
  );

  it.each(['en', 'uk'] as const)(
    'shows the same dash without aria-busy, and no toast, error or Retry, once the read failed in %s (AC-5)',
    async (locale) => {
      const user = userEvent.setup({ pointerEventsCheck: 0 });
      renderForm(locale);

      await choose(user, GOAL_1, locale);

      await waitFor(() => expect(expectedCell('Read books')).not.toHaveAttribute('aria-busy'));
      expect(expectedCell('Read books')).toHaveTextContent('—');
      expect(within(rowOf('Read books')).getAllByText(E[locale].unavailable)).toHaveLength(2);
      expect(rowOf('Read books').querySelector('[aria-busy]')).toBeNull();
      expect(toast.getToasts()).toHaveLength(0);
      expect(screen.queryByRole('alert')).toBeNull();
      expect(screen.queryByRole('button', { name: /retry|повторити|ще раз/i })).toBeNull();
    },
  );

  it('still posts Confirm after the read failed (AC-5)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await fill(user, [[GOAL_1, '100']]);
    await waitFor(() => expect(expectedCell('Read books')).not.toHaveAttribute('aria-busy'));
    expect(within(rowOf('Read books')).getAllByText(E.en.unavailable)).toHaveLength(2);

    await user.click(confirmButton());

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(sentBody().goals).toEqual([{ goalId: 'goal-1', plannedAttention: 100 }]);
    expect(toast.getToasts()).toHaveLength(0);
  });

  it('posts Confirm at once while the read never answers (AC-5)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    neverAnswers();
    renderForm();
    await fill(user, [[GOAL_1, '100']]);
    expect(expectedCell('Read books')).toHaveAttribute('aria-busy', 'true');

    await user.click(confirmButton());

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('/api/focus/plans/2026-11-23');
    expect(init.method).toBe('POST');
    expect(sentBody().goals).toEqual([{ goalId: 'goal-1', plannedAttention: 100 }]);
  });
});

describe('PlanForm Expected hint and live regions (US-06-05-web AC-6)', () => {
  it.each(['en', 'uk'] as const)(
    'shows the hint with a row while the read runs and after it failed, and not with no row in %s (AC-6)',
    async (locale) => {
      const user = userEvent.setup({ pointerEventsCheck: 0 });
      neverAnswers();
      renderForm(locale);
      expect(screen.queryByText(E[locale].hint)).toBeNull();

      await choose(user, GOAL_1, locale);

      expect(screen.getByText(E[locale].hint)).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: L[locale].remove('Read books') }));
      expect(screen.queryByText(E[locale].hint)).toBeNull();
    },
  );

  it('shows the hint beside the values (AC-6)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    expectedRead.mockImplementation(answerFrom(SHARES));
    renderForm();

    await addGoals(user, GOAL_1);

    await waitFor(() =>
      expect(within(expectedCell('Read books')).getByText(pct('en', 33))).toBeInTheDocument(),
    );
    expect(screen.getByText(E.en.hint)).toBeInTheDocument();
  });

  it('shows the hint after a failed read (AC-6)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();

    await addGoals(user, GOAL_1);

    await waitFor(() => expect(expectedCell('Read books')).not.toHaveAttribute('aria-busy'));
    expect(within(rowOf('Read books')).getAllByText(E.en.unavailable)).toHaveLength(2);
    expect(screen.getByText(E.en.hint)).toBeInTheDocument();
  });

  it.each([
    ['loading', () => neverAnswers(), 'unavailable'],
    ['a value', () => expectedRead.mockImplementation(answerFrom(SHARES)), 'value'],
    ['a failure', () => expectedRead.mockResolvedValue({ kind: 'failed' }), 'unavailable'],
  ] as const)(
    'puts no Expected text in a live region, in the state of %s (AC-6)',
    async (_name, arrange, shown) => {
      const user = userEvent.setup({ pointerEventsCheck: 0 });
      arrange();
      renderForm();

      await addGoals(user, GOAL_1, GOAL_2);

      if (shown === 'value') {
        await waitFor(() =>
          expect(within(expectedCell('Read books')).getByText(pct('en', 33))).toBeInTheDocument(),
        );
      } else {
        expect(within(rowOf('Read books')).getAllByText(E.en.unavailable)).toHaveLength(2);
      }
      for (const text of liveRegions()) {
        expect(text).not.toMatch(/Expected|—|33|67/);
      }
    },
  );
});

const R = {
  en: {
    order: 'Order',
    handle: (goal: string) => `Reorder: ${goal}`,
    help: 'Press Space or Enter to pick the goal up, the arrow keys to move it, Space or Enter to drop it, Escape to cancel.',
    moving: (goal: string, position: number, count: number) =>
      `Moving "${goal}": position ${position} of ${count}. Use the arrow keys to move it, Space or Enter to drop it, Esc to cancel.`,
    dropped: (goal: string, position: number, count: number) =>
      `Dropped "${goal}": position ${position} of ${count}.`,
    cancelled: (goal: string, position: number, count: number) =>
      `Move cancelled. "${goal}" is back at position ${position} of ${count}.`,
  },
  uk: {
    order: 'Порядок',
    handle: (goal: string) => `Змінити порядок: ${goal}`,
    help: 'Натисніть пробіл або Enter, щоб узяти ціль, стрілки — щоб перемістити, пробіл або Enter — щоб відпустити, Escape — щоб скасувати.',
    moving: (goal: string, position: number, count: number) =>
      `Переміщення «${goal}»: позиція ${position} з ${count}. Стрілки переміщують, пробіл або Enter відпускає, Esc скасовує.`,
    dropped: (goal: string, position: number, count: number) =>
      `«${goal}» відпущено: позиція ${position} з ${count}.`,
    cancelled: (goal: string, position: number, count: number) =>
      `Переміщення скасовано. «${goal}» знову на позиції ${position} з ${count}.`,
  },
} as const;

const handle = (goal: string, locale: Locale = 'en') =>
  screen.getByRole('button', { name: R[locale].handle(goal) });
const rowNames = () =>
  screen
    .getAllByRole('rowheader')
    .map((header) => GOALS.find((goal) => header.textContent?.startsWith(goal.name))?.name);
const focusOn = (element: HTMLElement) =>
  act(() => {
    element.focus();
  });
/** The reorder line: the only empty `role="status"` of the form while nothing was said. */
function reorderLine() {
  const empty = [...document.querySelectorAll<HTMLElement>('form [role="status"]')].filter(
    (element) => element.textContent === '',
  );
  expect(empty).toHaveLength(1);
  return empty[0] as HTMLElement;
}
const settle = () => act(async () => {});
const readCount = () => expectedRead.mock.calls.length;
/** Adds the Goals in order, types their values and lets the Expected read settle. */
async function plan(user: User, goals: EligibleGoal[], values: string[] = []) {
  expectedRead.mockImplementation(answerFrom(SHARES));
  await addGoals(user, ...goals);
  for (const [index, goal] of goals.entries()) {
    const text = values[index];
    if (text) await user.type(field(goal.name), text);
  }
  await settle();
}

describe('PlanForm reorder handle (US-06-06-web AC-1)', () => {
  it.each(['en', 'uk'] as const)(
    'gives each row a type="button" handle named after its Goal and described by the help in %s (AC-1)',
    async (locale) => {
      const user = userEvent.setup({ pointerEventsCheck: 0 });
      renderForm(locale);
      await choose(user, GOAL_1, locale);
      await choose(user, GOAL_2, locale);

      for (const goal of [GOAL_1, GOAL_2]) {
        const button = handle(goal.name, locale);
        expect(button).toHaveAttribute('type', 'button');
        expect(button).toHaveAccessibleDescription(R[locale].help);
        expect(button).not.toHaveAttribute('aria-pressed');
      }
    },
  );

  it('disables the handle natively with one row and enables both with two (AC-1)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();

    await addGoals(user, GOAL_1);
    expect(handle('Read books')).toBeDisabled();
    await choose(user, GOAL_2);

    expect(handle('Read books')).toBeEnabled();
    expect(handle('Ship the app')).toBeEnabled();
  });

  it('makes the handle aria-disabled, focusable and inert while a confirm runs (AC-1)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await plan(user, [GOAL_1, GOAL_2], ['50', '50']);
    pendingFetch();
    await user.click(confirmButton());
    await waitFor(() => expect(confirmButton()).toHaveAttribute('aria-busy', 'true'));

    const button = handle('Read books');
    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(button).not.toBeDisabled();
    focusOn(button);
    expect(button).toHaveFocus();
    await user.keyboard(' ');
    await user.keyboard('{ArrowDown}');
    await user.click(button);

    expect(button).not.toHaveAttribute('aria-pressed');
    expect(rowNames()).toEqual(['Read books', 'Ship the app']);
  });

  it('keeps the handle of a single row natively disabled while a confirm runs (AC-1, F8)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await plan(user, [GOAL_1], ['100']);
    pendingFetch();
    await user.click(confirmButton());
    await waitFor(() => expect(confirmButton()).toHaveAttribute('aria-busy', 'true'));

    expect(handle('Read books')).toBeDisabled();
    expect(handle('Read books')).not.toHaveAttribute('aria-disabled');
  });
});

describe('PlanForm reorder from the keyboard (US-06-06-web AC-2)', () => {
  it.each([
    ['Space', ' '],
    ['Enter', '{Enter}'],
  ])('picks the row up on %s, with no request (AC-2)', async (_name, keys) => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await plan(user, [GOAL_1, GOAL_2, GOAL_3], ['30', '30', '40']);
    const reads = readCount();
    focusOn(handle('Ship the app'));

    await user.keyboard(keys);

    expect(handle('Ship the app')).toHaveAttribute('aria-pressed', 'true');
    expect(handle('Ship the app')).toHaveFocus();
    expect(readCount()).toBe(reads);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('picks up on a click and drops in place on a second click, with no read (AC-2, AC-3)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await plan(user, [GOAL_1, GOAL_2]);
    const reads = readCount();

    await user.click(handle('Read books'));
    expect(handle('Read books')).toHaveAttribute('aria-pressed', 'true');
    await user.click(handle('Read books'));
    await settle();

    expect(handle('Read books')).not.toHaveAttribute('aria-pressed');
    expect(rowNames()).toEqual(['Read books', 'Ship the app']);
    expect(readCount()).toBe(reads);
  });

  it('moves the row with the arrows, keeps the focus and the pick-up, stops at the ends (AC-2)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await plan(user, [GOAL_1, GOAL_2, GOAL_3]);
    focusOn(handle('Ship the app'));
    await user.keyboard(' ');
    const expectStep = (order: string[]) => {
      expect(rowNames()).toEqual(order);
      expect(handle('Ship the app')).toHaveAttribute('aria-pressed', 'true');
      expect(document.activeElement).toBe(handle('Ship the app'));
    };

    await user.keyboard('{ArrowDown}');
    expectStep(['Read books', 'Run a marathon', 'Ship the app']);
    await user.keyboard('{ArrowDown}');
    expectStep(['Read books', 'Run a marathon', 'Ship the app']);
    await user.keyboard('{ArrowUp}{ArrowUp}');
    expectStep(['Ship the app', 'Read books', 'Run a marathon']);
    await user.keyboard('{ArrowUp}{ArrowLeft}{ArrowRight}');
    expectStep(['Ship the app', 'Read books', 'Run a marathon']);
  });

  it('drops with Space or Enter: the new order, the focus on the handle (AC-2)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await plan(user, [GOAL_1, GOAL_2, GOAL_3]);
    focusOn(handle('Read books'));
    await user.keyboard(' {ArrowDown}{ArrowDown} ');

    expect(rowNames()).toEqual(['Ship the app', 'Run a marathon', 'Read books']);
    expect(handle('Read books')).not.toHaveAttribute('aria-pressed');
    expect(handle('Read books')).toHaveFocus();

    await user.keyboard('{Enter}{ArrowUp}{Enter}');

    expect(rowNames()).toEqual(['Ship the app', 'Read books', 'Run a marathon']);
    expect(handle('Read books')).toHaveFocus();
  });

  it.each(['en', 'uk'] as const)(
    'says every step in the one reorder line, which stays mounted, in %s (AC-2)',
    async (locale) => {
      const user = userEvent.setup({ pointerEventsCheck: 0 });
      renderForm(locale);
      expectedRead.mockImplementation(answerFrom(SHARES));
      for (const goal of [GOAL_1, GOAL_2, GOAL_3]) await choose(user, goal, locale);
      const line = reorderLine();
      const t = R[locale];
      focusOn(handle('Ship the app', locale));

      await user.keyboard(' ');
      expect(line).toHaveTextContent(t.moving('Ship the app', 2, 3));
      await user.keyboard('{ArrowDown}');
      expect(line).toHaveTextContent(t.moving('Ship the app', 3, 3));
      await user.keyboard(' ');
      expect(line).toHaveTextContent(t.dropped('Ship the app', 3, 3));
      await user.keyboard(' ');
      await user.keyboard('{ArrowUp}{Escape}');
      expect(line).toHaveTextContent(t.cancelled('Ship the app', 3, 3));
      expect(line.isConnected).toBe(true);
      expect(line).toHaveAttribute('role', 'status');
    },
  );

  it('cancels on Esc: the order before the pick-up returns, no read, the handle keeps the focus (AC-2, AC-3)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await plan(user, [GOAL_1, GOAL_2, GOAL_3]);
    const reads = readCount();
    focusOn(handle('Read books'));

    await user.keyboard(' {ArrowDown}{ArrowDown}{Escape}');
    await settle();

    expect(rowNames()).toEqual(['Read books', 'Ship the app', 'Run a marathon']);
    expect(handle('Read books')).not.toHaveAttribute('aria-pressed');
    expect(handle('Read books')).toHaveFocus();
    expect(readCount()).toBe(reads);
  });

  it('drops on Tab without moving the focus, and the next Tab reaches the Planned field (AC-2)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await plan(user, [GOAL_1, GOAL_2]);
    const line = reorderLine();
    focusOn(handle('Read books'));
    await user.keyboard(' {ArrowDown}');

    await user.tab();

    expect(line).toHaveTextContent(R.en.dropped('Read books', 2, 2));
    expect(handle('Read books')).toHaveFocus();
    expect(handle('Read books')).not.toHaveAttribute('aria-pressed');
    expect(rowNames()).toEqual(['Ship the app', 'Read books']);
    await user.tab();
    expect(field('Read books')).toHaveFocus();
  });

  it('drops on Shift+Tab without moving the focus, and the next one reaches the previous control (AC-2)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await plan(user, [GOAL_1, GOAL_2]);
    const line = reorderLine();
    focusOn(handle('Read books'));
    await user.keyboard(' {ArrowDown}');

    await user.tab({ shift: true });

    expect(line).toHaveTextContent(R.en.dropped('Read books', 2, 2));
    expect(handle('Read books')).toHaveFocus();
    await user.tab({ shift: true });
    expect(removeButton('Ship the app')).toHaveFocus();
  });

  it.each([
    ['Ctrl+Enter', '{Control>}{Enter}{/Control}'],
    ['Meta+Enter', '{Meta>}{Enter}{/Meta}'],
  ])('does nothing on %s on the handle: no pick-up, no submit (AC-2)', async (_name, keys) => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await plan(user, [GOAL_1, GOAL_2], ['50', '50']);
    focusOn(handle('Read books'));

    await user.keyboard(keys);

    expect(handle('Read books')).not.toHaveAttribute('aria-pressed');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('sends no request on Enter on the handle (AC-2)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await plan(user, [GOAL_1, GOAL_2], ['50', '50']);
    focusOn(handle('Read books'));

    await user.keyboard('{Enter}');

    expect(handle('Read books')).toHaveAttribute('aria-pressed', 'true');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('cancels a pick-up when the focus moves to a field: order back, no read, line empty (AC-2, AC-3)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await plan(user, [GOAL_1, GOAL_2]);
    const line = reorderLine();
    const reads = readCount();
    focusOn(handle('Read books'));
    await user.keyboard(' {ArrowDown}');

    await user.click(field('Ship the app'));

    await waitFor(() => expect(rowNames()).toEqual(['Read books', 'Ship the app']));
    expect(handle('Read books')).not.toHaveAttribute('aria-pressed');
    expect(line).toHaveTextContent('');
    expect(readCount()).toBe(reads);
  });

  it('empties the line when the focus leaves the handle after a drop (AC-2)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await plan(user, [GOAL_1, GOAL_2]);
    const line = reorderLine();
    focusOn(handle('Read books'));
    await user.keyboard(' {ArrowDown} ');
    expect(line).toHaveTextContent(R.en.dropped('Read books', 2, 2));

    await user.click(field('Ship the app'));

    await waitFor(() => expect(line).toHaveTextContent(''));
  });
});

/** Presses the main button on a control and holds it: pointerdown, mousedown, the focus move. */
const press = (user: User, target: Element) => user.pointer({ keys: '[MouseLeft>]', target });
/** Ends that press on the same control: pointerup, mouseup, then the click. */
const release = (user: User, target: Element) => user.pointer({ keys: '[/MouseLeft]', target });
const PRESSED = {
  Confirm: () => confirmButton(),
  Cancel: () => cancelButton(),
  Remove: () => removeButton('Ship the app'),
} as const;

describe('PlanForm reorder and a press on another control (US-06-06-web AC-1, AC-2)', () => {
  it.each(['Confirm', 'Cancel', 'Remove'] as const)(
    'keeps the moved rows and the line while %s is held, and ends the pick-up after its click (AC-2)',
    async (name) => {
      const user = userEvent.setup({ pointerEventsCheck: 0 });
      const { onCancel } = renderForm();
      await plan(user, [GOAL_1, GOAL_2, GOAL_3], ['20', '30', '50']);
      const line = reorderLine();
      focusOn(handle('Read books'));
      await user.keyboard(' {ArrowDown}');
      const target = PRESSED[name]();

      await press(user, target);
      expect(rowNames()).toEqual(['Ship the app', 'Read books', 'Run a marathon']);
      expect(line).toHaveTextContent(R.en.moving('Read books', 2, 3));

      await release(user, target);
      if (name === 'Confirm') {
        await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
        expect(sentBody().goals.map((goal: { goalId: string }) => goal.goalId)).toEqual([
          'goal-1',
          'goal-2',
          'goal-3',
        ]);
      }
      if (name === 'Cancel') await waitFor(() => expect(onCancel).toHaveBeenCalledTimes(1));
      const order =
        name === 'Remove'
          ? ['Read books', 'Run a marathon']
          : ['Read books', 'Ship the app', 'Run a marathon'];
      await waitFor(() => expect(rowNames()).toEqual(order));
      expect(handle('Read books')).not.toHaveAttribute('aria-pressed');
      expect(line).toHaveTextContent('');
    },
  );

  it.each(['Confirm', 'Cancel', 'Remove'] as const)(
    'keeps the drop line while %s is held after a drop, and empties it after the click (AC-1, AC-2)',
    async (name) => {
      const user = userEvent.setup({ pointerEventsCheck: 0 });
      const { onCancel } = renderForm();
      await plan(user, [GOAL_1, GOAL_2, GOAL_3], ['20', '30', '50']);
      const line = reorderLine();
      focusOn(handle('Read books'));
      await user.keyboard(' {ArrowDown} ');
      await settle();
      const target = PRESSED[name]();

      await press(user, target);
      expect(line).toHaveTextContent(R.en.dropped('Read books', 2, 3));

      await release(user, target);
      if (name === 'Confirm') {
        await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
        expect(sentBody().goals.map((goal: { goalId: string }) => goal.goalId)).toEqual([
          'goal-2',
          'goal-1',
          'goal-3',
        ]);
      }
      if (name === 'Cancel') await waitFor(() => expect(onCancel).toHaveBeenCalledTimes(1));
      if (name === 'Remove') expect(rowNames()).toEqual(['Read books', 'Run a marathon']);
      await waitFor(() => expect(line).toHaveTextContent(''));
    },
  );

  it('drops the row when its focused handle is clicked again and blurs on the press, as in Safari (AC-2)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await plan(user, [GOAL_1, GOAL_2, GOAL_3]);
    const line = reorderLine();
    const reads = readCount();
    await user.click(handle('Read books'));
    await user.keyboard('{ArrowDown}');
    const button = handle('Read books');

    await press(user, button);
    act(() => button.blur());
    await release(user, button);
    await settle();

    expect(button).not.toHaveAttribute('aria-pressed');
    expect(line).toHaveTextContent(R.en.dropped('Read books', 2, 3));
    expect(rowNames()).toEqual(['Ship the app', 'Read books', 'Run a marathon']);
    await waitFor(() => expect(readCount()).toBe(reads + 1));
    expect(expectedRead).toHaveBeenLastCalledWith(['goal-2', 'goal-1', 'goal-3']);
  });

  it('still cancels a pick-up after a click on a spot that takes no focus (AC-2)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await plan(user, [GOAL_1, GOAL_2, GOAL_3]);
    const line = reorderLine();
    focusOn(handle('Read books'));
    await user.keyboard(' {ArrowDown}');

    await user.click(screen.getByRole('rowheader', { name: /Run a marathon/ }));

    await waitFor(() =>
      expect(rowNames()).toEqual(['Read books', 'Ship the app', 'Run a marathon']),
    );
    expect(handle('Read books')).not.toHaveAttribute('aria-pressed');
    expect(line).toHaveTextContent('');
  });

  it('cancels the pick-up and picks up the clicked other handle (AC-2)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await plan(user, [GOAL_1, GOAL_2, GOAL_3]);
    const line = reorderLine();
    focusOn(handle('Read books'));
    await user.keyboard(' {ArrowDown}');

    await user.click(handle('Run a marathon'));

    await waitFor(() => expect(handle('Run a marathon')).toHaveAttribute('aria-pressed', 'true'));
    expect(handle('Read books')).not.toHaveAttribute('aria-pressed');
    expect(rowNames()).toEqual(['Read books', 'Ship the app', 'Run a marathon']);
    expect(line).toHaveTextContent(R.en.moving('Run a marathon', 3, 3));
  });
});

describe('PlanForm reorder keys the read and the confirm (US-06-06-web AC-3)', () => {
  it('reads Expected once more in the new order and confirms in it (AC-3)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await plan(user, [GOAL_1, GOAL_2, GOAL_3], ['20', '30', '50']);
    const reads = readCount();
    focusOn(handle('Run a marathon'));

    await user.keyboard(' {ArrowUp} ');

    await waitFor(() => expect(readCount()).toBe(reads + 1));
    expect(expectedRead).toHaveBeenLastCalledWith(['goal-1', 'goal-3', 'goal-2']);
    await waitFor(() =>
      expect(within(expectedCell('Read books')).getByText(pct('en', 33))).toBeInTheDocument(),
    );
    await user.click(confirmButton());
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(sentBody()).toEqual({
      version: 0,
      goals: [
        { goalId: 'goal-1', plannedAttention: 20 },
        { goalId: 'goal-3', plannedAttention: 50 },
        { goalId: 'goal-2', plannedAttention: 30 },
      ],
    });
  });

  it('sends no read for a pick-up, a move, an Esc or a drop at the original place (AC-3)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await plan(user, [GOAL_1, GOAL_2, GOAL_3]);
    const reads = readCount();
    focusOn(handle('Ship the app'));

    await user.keyboard(' {ArrowDown}{Escape}');
    await user.keyboard(' {ArrowDown}{ArrowUp} ');
    await settle();

    expect(readCount()).toBe(reads);
    expect(rowNames()).toEqual(['Read books', 'Ship the app', 'Run a marathon']);
  });

  it('confirms the last dropped order when Confirm is clicked in the middle of a move (AC-3)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await plan(user, [GOAL_1, GOAL_2, GOAL_3], ['20', '30', '50']);
    focusOn(handle('Run a marathon'));
    await user.keyboard(' {ArrowUp} ');
    focusOn(handle('Read books'));
    await user.keyboard(' {ArrowDown}');

    await user.click(confirmButton());

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(sentBody().goals.map((goal: { goalId: string }) => goal.goalId)).toEqual([
      'goal-1',
      'goal-3',
      'goal-2',
    ]);
  });
});

describe('PlanForm reorder keeps a native table (US-06-06-web AC-4)', () => {
  it('starts each row with the handle cell, then the row header (AC-4)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await addGoals(user, GOAL_1, GOAL_2);

    for (const goal of ['Read books', 'Ship the app']) {
      const [first, second] = (rowOf(goal) as HTMLTableRowElement).cells;
      expect(first?.tagName).toBe('TD');
      expect(within(first as HTMLElement).getByRole('button', { name: R.en.handle(goal) })).toBe(
        handle(goal),
      );
      expect(second).toBe(screen.getByRole('rowheader', { name: new RegExp(goal) }));
    }
  });

  it('changes the display of a table part only below 400 px, where every part names its role, and hides only the Expected cells (AC-4)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await addGoals(user, GOAL_1, GOAL_2, GOAL_3);

    expect(screen.getAllByRole('columnheader')).toHaveLength(5);
    const parts = [...document.querySelectorAll('table, thead, tbody, tr, th, td')];
    const roles: Record<string, string[]> = {
      TABLE: ['table'],
      THEAD: ['rowgroup'],
      TBODY: ['rowgroup'],
      TR: ['row'],
      TH: ['columnheader', 'rowheader'],
      TD: ['cell'],
    };
    for (const part of parts) {
      expect(part.className).not.toMatch(/(^|\s)(max-sm:|sm:)?(block|grid|flex|inline-flex)(\s|$)/);
      expect(roles[part.tagName]).toContain(part.getAttribute('role'));
    }
    const stacked = parts.filter((part) => /(^|\s)\S+:(block|grid)(\s|$)/.test(part.className));
    expect(stacked.map((part) => part.tagName)).toEqual(['TABLE', 'TBODY', 'TR', 'TR', 'TR']);
    for (const part of stacked) expect(part.className).toMatch(/max-\[400px\]:(block|grid)(\s|$)/);
    const hidden = parts.filter((part) => part.classList.contains('hidden'));
    expect(hidden).toHaveLength(4);
    for (const part of hidden) expect(part.classList.contains('sm:table-cell')).toBe(true);
  });
});

const ED = {
  en: {
    save: /^Save Changes/,
    unchanged: 'Nothing has changed yet.',
    orderOnly: 'Only the order changed. Saving it does not create a new version.',
    retained: 'No longer active. It can stay in the plan because it was already confirmed.',
    refused: 'No longer active. Remove it or replace it to save the plan.',
    refusedStatus: '1 goal can no longer be planned. Remove or replace it to save the plan.',
    over: (percent: string, max: string) =>
      `The total is ${percent}. Reduce it to ${max} or less to save the plan.`,
    needsReview: (percent: string) =>
      `${percent} of your attention is not allocated. You can save the plan; it will be marked Needs Review.`,
    conflict:
      'This plan was changed somewhere else and now has a newer version. Your changes were not saved.',
    reload: /^Reload Current Plan/,
    completed: 'Completed',
    cancel: 'Cancel',
    confirm: /^Confirm Weekly Plan/,
  },
  uk: {
    save: /^Зберегти зміни/,
    unchanged: 'Ще нічого не змінено.',
    orderOnly: 'Змінено лише порядок. Його збереження не створює нової версії.',
    retained: 'Більше не активна. Може залишитися в плані, бо вже була підтверджена.',
    refused: 'Більше не активна. Вилучіть або замініть її, щоб зберегти план.',
    refusedStatus: '1 ціль більше не можна планувати. Вилучіть або замініть, щоб зберегти план.',
    over: (percent: string, max: string) =>
      `Разом ${percent}. Зменште до ${max} або менше, щоб зберегти план.`,
    needsReview: (percent: string) =>
      `${percent} уваги не розподілено. План можна зберегти; він матиме позначку «Потребує перегляду».`,
    conflict: 'Цей план змінено в іншому місці, і він має новішу версію. Ваші зміни не збережено.',
    reload: /^Завантажити поточний план/,
    completed: 'Виконана',
    cancel: 'Скасувати',
    confirm: /^Підтвердити тижневий план/,
  },
} as const;

const OPENED = planVersion({
  version: 2,
  goals: [
    planGoal({ goalId: 'goal-1', plannedAttention: 60 }),
    planGoal({ goalId: 'goal-2', name: 'Ship the app', plannedAttention: 40 }),
  ],
});

function editOf(patch: Partial<PlanEdit> = {}): PlanEdit {
  return {
    current: OPENED,
    isStale: false,
    isRereading: false,
    onSaved: vi.fn(),
    onStale: vi.fn(),
    onReload: vi.fn(),
    ...patch,
  };
}

function renderEditForm(
  locale: Locale = 'en',
  edit: PlanEdit = editOf(),
  eligibleGoals: EligibleGoal[] = GOALS,
) {
  const onGoalsRefused = vi.fn();
  const onCancel = vi.fn();
  const tree = (current: PlanEdit) => {
    const props = {
      week: WEEK,
      eligibleGoals,
      onGoalsRefused,
      onCancel,
      edit: current,
    } as unknown as PlanFormProps;
    return (
      <I18nProvider locale={locale} messages={getMessages(locale)}>
        <LeaveGuardProvider>
          <QueryClientProvider client={new QueryClient()}>
            <h2 id={WEEK_TAB_TITLE_ID}>Weekly Plan</h2>
            <PlanForm {...props} />
          </QueryClientProvider>
          <Toaster />
        </LeaveGuardProvider>
      </I18nProvider>
    );
  };
  const view = render(tree(edit));
  return {
    ...view,
    onGoalsRefused,
    onCancel,
    setEdit: (next: PlanEdit) => view.rerender(tree(next)),
  };
}
const saveButton = (locale: Locale = 'en') => screen.getByRole('button', { name: ED[locale].save });
describe('PlanForm edit mode start (US-06-07-web AC-1)', () => {
  it.each(['en', 'uk'] as const)(
    'shows the rows of the opened version, Save Changes with its icon aria-disabled and the unchanged hint in %s (AC-1)',
    (locale) => {
      renderEditForm(locale);

      expect(field('Read books', locale)).toHaveValue('60');
      expect(field('Ship the app', locale)).toHaveValue('40');
      expect(rowNames()).toEqual(['Read books', 'Ship the app']);
      expect(saveButton(locale)).toHaveAttribute('type', 'submit');
      expect(saveButton(locale)).toHaveAttribute('aria-disabled', 'true');
      expect(saveButton(locale).querySelector('svg.lucide-save')).toHaveAttribute(
        'aria-hidden',
        'true',
      );
      expect(screen.getByText(ED[locale].unchanged)).toBeVisible();
      expect(screen.queryByRole('button', { name: ED[locale].confirm })).toBeNull();
      expect(cancelButton(locale)).toBeEnabled();
    },
  );

  it('opens on Add a goal, offering only the Goals that are not rows (AC-1)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderEditForm();
    expect(rowNames()).toHaveLength(2);

    await waitFor(() => expect(trigger()).toHaveFocus());
    await user.click(trigger());
    await screen.findByRole('listbox');

    expect(optionNames()).toEqual(
      GOALS.slice(2).map((goal) => `${goal.name} — ${goal.projectName}`),
    );
  });

  it('enables Save and drops the hint once a number differs (AC-1, AC-2)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderEditForm();

    await user.clear(field('Read books'));
    await user.type(field('Read books'), '50');

    expect(saveButton()).not.toHaveAttribute('aria-disabled');
    expect(screen.queryByText(ED.en.unchanged)).toBeNull();
    expect(screen.queryByText(ED.en.orderOnly)).toBeNull();
  });

  it('is unchanged again when a Goal is removed and added back with the same number (AC-1)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderEditForm();

    await user.click(removeButton('Ship the app'));
    expect(saveButton()).not.toHaveAttribute('aria-disabled');
    await choose(user, GOAL_2);
    await user.type(field('Ship the app'), '40');

    expect(rowNames()).toEqual(['Read books', 'Ship the app']);
    expect(saveButton()).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByText(ED.en.unchanged)).toBeVisible();
  });

  it('sends nothing on Ctrl+Enter and on a click while unchanged (AC-1)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderEditForm();
    expect(saveButton()).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByText(ED.en.unchanged)).toBeVisible();

    await user.click(field('Read books'));
    await user.keyboard('{Control>}{Enter}{/Control}');
    await user.keyboard('{Meta>}{Enter}{/Meta}');
    await user.click(saveButton());

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('calls onCancel on Cancel, also for a changed draft, with no request (AC-1)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const { onCancel } = renderEditForm();
    await user.type(field('Read books'), '1');

    await user.click(cancelButton());

    await waitFor(() => expect(onCancel).toHaveBeenCalledTimes(1));
    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('PlanForm edit mode order only (US-06-07-web AC-3)', () => {
  it.each(['en', 'uk'] as const)(
    'enables Save with the order-only hint, and no hint once a number changes too, in %s (AC-3)',
    async (locale) => {
      const user = userEvent.setup({ pointerEventsCheck: 0 });
      renderEditForm(locale);
      focusOn(handle('Ship the app', locale));

      await user.keyboard(' {ArrowUp} ');

      expect(rowNames()).toEqual(['Ship the app', 'Read books']);
      expect(saveButton(locale)).not.toHaveAttribute('aria-disabled');
      expect(screen.getByText(ED[locale].orderOnly)).toBeVisible();
      expect(screen.queryByText(ED[locale].unchanged)).toBeNull();
      await user.clear(field('Read books', locale));
      await user.type(field('Read books', locale), '55');
      expect(screen.queryByText(ED[locale].orderOnly)).toBeNull();
      expect(saveButton(locale)).not.toHaveAttribute('aria-disabled');
    },
  );

  it('sends the opened version and the new order, and calls onSaved on a 200 (AC-3)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    fetchMock.mockResolvedValue(bff(200));
    const edit = editOf();
    renderEditForm('en', edit);
    focusOn(handle('Ship the app'));
    await user.keyboard(' {ArrowUp} ');

    await user.click(saveButton());

    await waitFor(() => expect(edit.onSaved).toHaveBeenCalledTimes(1));
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('/api/focus/plans/2026-11-23');
    expect(init.method).toBe('PUT');
    expect(sentBody()).toEqual({
      version: 2,
      goals: [
        { goalId: 'goal-2', plannedAttention: 40 },
        { goalId: 'goal-1', plannedAttention: 60 },
      ],
    });
  });
});

describe('PlanForm edit mode save (US-06-07-web AC-2, AC-6)', () => {
  it('sends the opened version and the parsed numbers, then stays loading with Cancel disabled (AC-2)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    fetchMock.mockResolvedValue(bff(200));
    const edit = editOf();
    renderEditForm('en', edit);
    await user.clear(field('Read books'));
    await user.type(field('Read books'), '50');

    await user.click(saveButton());

    await waitFor(() => expect(edit.onSaved).toHaveBeenCalledTimes(1));
    expect(sentBody()).toEqual({
      version: 2,
      goals: [
        { goalId: 'goal-1', plannedAttention: 50 },
        { goalId: 'goal-2', plannedAttention: 40 },
      ],
    });
    expect(saveButton()).toHaveAttribute('aria-busy', 'true');
    expect(saveButton()).toHaveAttribute('aria-disabled', 'true');
    expect(cancelButton()).toHaveAttribute('aria-disabled', 'true');
    expect(toast.getToasts()).toHaveLength(0);
  });

  it('sends the opened version and six Goals in row order, then calls onSaved (AC-2)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    fetchMock.mockResolvedValue(bff(200));
    const edit = editOf();
    renderEditForm('en', edit);
    for (const goal of [GOAL_3, GOAL_4, GOAL_5]) await choose(user, goal);
    expect(screen.queryAllByRole('combobox', { hidden: true })).not.toHaveLength(0);
    await choose(user, GOAL_6);
    for (const name of ['Read books', 'Ship the app']) {
      await user.clear(field(name));
      await user.type(field(name), '10');
    }
    for (const goal of [GOAL_3, GOAL_4, GOAL_5, GOAL_6]) await user.type(field(goal.name), '20');

    await user.click(saveButton());

    await waitFor(() => expect(edit.onSaved).toHaveBeenCalledTimes(1));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(sentBody()).toEqual({
      version: 2,
      goals: [
        { goalId: 'goal-1', plannedAttention: 10 },
        { goalId: 'goal-2', plannedAttention: 10 },
        { goalId: 'goal-3', plannedAttention: 20 },
        { goalId: 'goal-4', plannedAttention: 20 },
        { goalId: 'goal-5', plannedAttention: 20 },
        { goalId: 'goal-6', plannedAttention: 20 },
      ],
    });
  });

  it('submits on Ctrl+Enter from a field once a number differs (AC-2)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    fetchMock.mockResolvedValue(bff(200));
    renderEditForm();
    await user.type(field('Read books'), '5');
    await user.clear(field('Read books'));
    await user.type(field('Read books'), '55');

    await user.keyboard('{Control>}{Enter}{/Control}');

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(sentBody().goals[0]).toEqual({ goalId: 'goal-1', plannedAttention: 55 });
  });

  it('marks a refused new Goal with its state and the save wording, focuses its field, no toast (AC-6)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const opened = planVersion({
      version: 2,
      goals: [
        planGoal({ goalId: 'goal-1', plannedAttention: 50 }),
        planGoal({ goalId: 'goal-2', name: 'Ship the app', plannedAttention: 30 }),
      ],
    });
    fetchMock.mockResolvedValue(
      bff(409, { code: 'goal_archived', fieldErrors: { 'goals.2.goalId': ['goal_archived'] } }),
    );
    const { onGoalsRefused } = renderEditForm('en', editOf({ current: opened }));
    await choose(user, GOAL_3);
    await user.type(field('Run a marathon'), '10');

    await user.click(saveButton());

    await waitFor(() => expect(onGoalsRefused).toHaveBeenCalledTimes(1));
    expect(screen.getByText(ED.en.refused)).toBeVisible();
    expect(screen.getByText('Archived')).toBeVisible();
    expect(screen.getByText(ED.en.refusedStatus)).toBeVisible();
    expect(field('Run a marathon')).toHaveValue('10');
    await waitFor(() => expect(field('Run a marathon')).toHaveFocus());
    expect(saveButton()).toHaveAttribute('aria-disabled', 'true');
    expect(toast.getToasts()).toHaveLength(0);
  });

  it.each([
    [
      'a 422 week_in_past',
      422,
      { code: 'week_in_past' },
      'This week is in the past and can no longer be planned.',
    ],
    [
      'a 409 week_finalized',
      409,
      { code: 'week_finalized' },
      'This week is finalized. Its plan cannot be changed.',
    ],
    ['a 500', 500, { code: 'unexpected' }, 'Your numbers are kept. Try again.'],
  ])(
    'shows the error toast saveFailed for %s and keeps the draft (AC-6)',
    async (_n, status, json, description) => {
      const user = userEvent.setup({ pointerEventsCheck: 0 });
      fetchMock.mockResolvedValue(bff(status, json));
      renderEditForm();
      await user.type(field('Read books'), '1');
      await user.clear(field('Read books'));
      await user.type(field('Read books'), '50');

      await user.click(saveButton());

      const region = notifications();
      expect(await within(region).findByText("Couldn't save the weekly plan")).toBeVisible();
      expect(within(region).getByText(description)).toBeVisible();
      expect(field('Read books')).toHaveValue('50');
      expect(saveButton()).not.toHaveAttribute('aria-busy');
      expect(fetchMock).toHaveBeenCalledTimes(1);
    },
  );

  it('redirects on a session end and shows no toast (AC-6)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    fetchMock.mockResolvedValue(bff(401, { code: 'session_expired' }));
    renderEditForm();
    await user.clear(field('Read books'));
    await user.type(field('Read books'), '50');

    await user.click(saveButton());

    await waitFor(() => expect(locationReplace).toHaveBeenCalledTimes(1));
    expect(toast.getToasts()).toHaveLength(0);
  });
});

describe('PlanForm edit mode retained Goals and status lines (US-06-07-web AC-4, AC-6)', () => {
  const INACTIVE = planVersion({
    version: 2,
    goals: [
      planGoal({ goalId: 'goal-1', plannedAttention: 60 }),
      planGoal({ goalId: 'goal-2', name: 'Ship the app', plannedAttention: 40, completed: true }),
    ],
  });

  it.each(['en', 'uk'] as const)(
    'shows the state badge and the retained warning of an inactive Goal, without blocking Save, in %s (AC-4)',
    async (locale) => {
      const user = userEvent.setup({ pointerEventsCheck: 0 });
      renderEditForm(locale, editOf({ current: INACTIVE }));

      expect(screen.getByText(ED[locale].completed)).toBeVisible();
      expect(screen.getAllByText(ED[locale].retained)).toHaveLength(1);
      expect(screen.queryByText(ED[locale].refused)).toBeNull();
      await user.clear(field('Ship the app', locale));
      await user.type(field('Ship the app', locale), '30');
      expect(saveButton(locale)).not.toHaveAttribute('aria-disabled');
    },
  );

  it('gives the retained warning icon the shared box and the warning tone (US-06-28-web AC-1, AC-3)', () => {
    renderEditForm('en', editOf({ current: INACTIVE }));

    const icon = screen.getByText(ED.en.retained).querySelector('svg');
    expect(icon).toHaveAttribute('aria-hidden', 'true');
    expect(icon).toHaveClass('line-icon', 'text-warning');
  });

  it('lets the retained Goal be removed and does not offer it back (AC-4)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderEditForm(
      'en',
      editOf({ current: INACTIVE }),
      GOALS.filter((goal) => goal.goalId !== 'goal-2'),
    );

    await user.click(removeButton('Ship the app'));
    expect(rowNames()).toEqual(['Read books']);
    expect(saveButton()).not.toHaveAttribute('aria-disabled');
    await user.click(trigger());
    await screen.findByRole('listbox');

    expect(optionNames()).not.toContain('Ship the app — Work');
  });

  it.each(['en', 'uk'] as const)(
    'says why Save is blocked in the save wording when the total is over, in %s (AC-6)',
    async (locale) => {
      const user = userEvent.setup({ pointerEventsCheck: 0 });
      renderEditForm(locale);

      await user.clear(field('Read books', locale));
      await user.type(field('Read books', locale), '70');

      expect(
        screen.getByText(ED[locale].over(formatPercent(locale, 110), formatPercent(locale, 100))),
      ).toBeVisible();
      expect(saveButton(locale)).toHaveAttribute('aria-disabled', 'true');
    },
  );

  it.each(['en', 'uk'] as const)(
    'says the save wording for the unallocated rest in %s (AC-6)',
    async (locale) => {
      const user = userEvent.setup({ pointerEventsCheck: 0 });
      renderEditForm(locale);

      await user.clear(field('Read books', locale));
      await user.type(field('Read books', locale), '50');

      expect(screen.getByText(ED[locale].needsReview(formatPercent(locale, 10)))).toBeVisible();
    },
  );
});

describe('PlanForm edit mode conflict (US-06-07-web AC-5)', () => {
  it.each(['en', 'uk'] as const)(
    'shows one warning alert with Reload Current Plan and disables the draft, not Cancel, in %s (AC-5)',
    (locale) => {
      renderEditForm(locale, editOf({ isStale: true }));

      const alert = screen.getByRole('alert');
      expect(within(alert).getByText(ED[locale].conflict)).toBeVisible();
      expect(within(alert).getByRole('button', { name: ED[locale].reload })).toBeEnabled();
      expect(screen.getAllByRole('alert')).toHaveLength(1);
      expect(field('Read books', locale)).toBeDisabled();
      expect(field('Ship the app', locale)).toBeDisabled();
      expect(removeButton('Read books', locale)).toBeDisabled();
      expect(handle('Read books', locale)).toBeDisabled();
      expect(trigger(locale)).toBeDisabled();
      expect(saveButton(locale)).toHaveAttribute('aria-disabled', 'true');
      expect(cancelButton(locale)).toBeEnabled();
    },
  );

  it('shows no conflict alert while the plan is not stale (AC-5)', () => {
    renderEditForm();

    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByRole('button', { name: ED.en.reload })).toBeNull();
  });

  it('calls onReload on Reload and shows Reload loading while the re-read is pending (AC-5)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const edit = editOf({ isStale: true });
    const { setEdit } = renderEditForm('en', edit);

    await user.click(screen.getByRole('button', { name: ED.en.reload }));
    expect(edit.onReload).toHaveBeenCalledTimes(1);

    setEdit({ ...edit, isRereading: true });
    expect(screen.getByRole('button', { name: ED.en.reload })).toHaveAttribute('aria-busy', 'true');
  });

  it('calls onStale on a 409 stale_write and puts the focus on Save Changes when the conflict starts (AC-5)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    fetchMock.mockResolvedValue(bff(409, { code: 'stale_write' }));
    const edit = editOf();
    const { setEdit } = renderEditForm('en', edit);
    await user.clear(field('Read books'));
    await user.type(field('Read books'), '50');

    await user.keyboard('{Control>}{Enter}{/Control}');

    await waitFor(() => expect(edit.onStale).toHaveBeenCalledTimes(1));
    expect(sentBody().version).toBe(2);
    setEdit({ ...edit, isStale: true });
    expect(field('Read books')).toBeDisabled();
    await waitFor(() => expect(saveButton()).toHaveFocus());
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('sends nothing from a click on Save Changes or Ctrl+Enter while stale (AC-5)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderEditForm('en', editOf({ isStale: true }));
    expect(screen.getByRole('alert')).toBeVisible();

    await user.click(saveButton());
    await user.keyboard('{Control>}{Enter}{/Control}');

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('makes the draft editable again and keeps the values when the conflict ends with the same version (AC-5)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const edit = editOf();
    const { setEdit } = renderEditForm('en', edit);
    await user.clear(field('Read books'));
    await user.type(field('Read books'), '50');
    setEdit({ ...edit, isStale: true });
    expect(field('Read books')).toBeDisabled();

    setEdit({ ...edit, isStale: false });

    expect(field('Read books')).toBeEnabled();
    expect(field('Read books')).toHaveValue('50');
    expect(saveButton()).not.toHaveAttribute('aria-disabled');
    expect(screen.queryByRole('alert')).toBeNull();
  });
});

describe('PlanForm freezes the draft while a save is pending (US-06-07-web AC-2)', () => {
  /** What the form shows during the save: edit mode has Save Changes, create has Confirm. */
  const MODES = [
    {
      name: 'edit',
      submit: () => saveButton(),
      render: () => renderEditForm(),
      prepare: async (user: User) => {
        await user.clear(field('Read books'));
        await user.type(field('Read books'), '50');
      },
    },
    {
      name: 'create',
      submit: () => confirmButton(),
      render: () => renderForm(),
      prepare: async (user: User) => {
        await addGoals(user, GOAL_1, GOAL_2);
        await user.type(field('Read books'), '60');
        await user.type(field('Ship the app'), '40');
      },
    },
  ] as const;

  it.each(MODES)(
    'makes the Planned field readOnly with its focus, Remove aria-disabled and the handles aria-disabled in $name mode (AC-2)',
    async ({ submit, render, prepare }) => {
      const user = userEvent.setup({ pointerEventsCheck: 0 });
      pendingFetch();
      render();
      await prepare(user);
      await user.click(submit());
      await waitFor(() => expect(submit()).toHaveAttribute('aria-busy', 'true'));
      const before = (field('Read books') as HTMLInputElement).value;
      act(() => field('Read books').focus());

      await user.keyboard('9');

      expect(field('Read books')).toHaveAttribute('readonly');
      expect(field('Read books')).toBeEnabled();
      expect(field('Read books')).toHaveFocus();
      expect(field('Read books')).toHaveValue(before);
      expect(removeButton('Ship the app')).toHaveAttribute('aria-disabled', 'true');
      expect(handle('Ship the app')).toHaveAttribute('aria-disabled', 'true');
      await user.click(removeButton('Ship the app'));
      expect(rowNames()).toEqual(['Read books', 'Ship the app']);
    },
  );

  it.each(MODES)(
    'disables Add a goal while saving in $name mode, and a click on Remove keeps its focus (AC-2)',
    async ({ submit, render, prepare }) => {
      const user = userEvent.setup({ pointerEventsCheck: 0 });
      pendingFetch();
      render();
      await prepare(user);
      await user.click(submit());
      await waitFor(() => expect(submit()).toHaveAttribute('aria-busy', 'true'));

      expect(trigger()).toBeDisabled();
      act(() => removeButton('Ship the app').focus());
      await user.click(removeButton('Ship the app'));
      expect(removeButton('Ship the app')).toHaveFocus();
    },
  );

  it.each(MODES)(
    'hands the focus of Add a goal to the submit button when a keyboard submit starts in $name mode (AC-2)',
    async ({ submit, render, prepare }) => {
      const user = userEvent.setup({ pointerEventsCheck: 0 });
      pendingFetch();
      render();
      await prepare(user);
      act(() => trigger().focus());
      expect(trigger()).toHaveFocus();

      await user.keyboard('{Control>}{Enter}{/Control}');

      await waitFor(() => expect(submit()).toHaveAttribute('aria-busy', 'true'));
      expect(submit()).toHaveFocus();
    },
  );
});

describe('PlanForm texts name no limit of five (AC-4)', () => {
  const FIVE = /1–5|at most 5|щонайбільше 5|(^|\s)(of|з) 5(?!\d)/;
  const strings = (node: unknown): string[] =>
    typeof node === 'string'
      ? [node]
      : node !== null && typeof node === 'object'
        ? Object.values(node).flatMap(strings)
        : [];

  it.each(['en', 'uk'] as const)(
    'has no "1–5", "of 5" or "at most 5" under focus.plan in %s (AC-4)',
    (locale) => {
      const texts = strings(getMessages(locale).focus.plan);

      expect(texts.length).toBeGreaterThan(50);
      expect(texts.filter((text) => FIVE.test(text))).toEqual([]);
    },
  );
});
