import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/toaster';
import { getMessages, I18nProvider, type Locale } from '@/features/i18n';
import { LeaveGuardProvider } from '@/providers/leave-guard-provider';
import type { EligibleGoal } from '@/lib/api/list-eligible-goals';
import { PlanForm } from './plan-form';

const WEEK = '2026-11-23';
const GOALS: EligibleGoal[] = [
  { goalId: 'goal-1', name: 'Read books', projectName: 'Learning' },
  { goalId: 'goal-2', name: 'Ship the app', projectName: 'Work' },
  { goalId: 'goal-3', name: 'Run a marathon', projectName: 'Health' },
  { goalId: 'goal-4', name: 'Save money', projectName: 'Finance' },
  { goalId: 'goal-5', name: 'Learn Ukrainian', projectName: 'Languages' },
  { goalId: 'goal-6', name: 'Paint a wall', projectName: 'Home' },
];
const fetchMock = vi.fn<typeof fetch>();
const locationReplace = vi.fn();
const originalLocation = window.location;
type User = ReturnType<typeof userEvent.setup>;

const L = {
  en: {
    addGoal: /^Add a goal/,
    placeholder: 'Choose an active goal',
    hint: (count: number) =>
      `${count} of 5 goals selected. Only active goals of active projects are listed.`,
    maxGoals: 'A weekly plan has at most 5 goals. Remove one to add another.',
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
      `Обрано ${count} з 5 цілей. У списку лише активні цілі активних проєктів.`,
    maxGoals: 'Тижневий план містить щонайбільше 5 цілей. Вилучіть одну, щоб додати іншу.',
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
    onCancel: vi.fn(),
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
    'shows no row, Add a goal with its placeholder and hint, Cancel and an enabled Confirm in %s (AC-1)',
    (locale) => {
      const { container } = renderForm(locale);

      expect(screen.queryByRole('table')).toBeNull();
      expect(trigger(locale)).toHaveTextContent(L[locale].placeholder);
      expect(screen.getByText(L[locale].hint(0))).toBeVisible();
      expect(cancelButton(locale)).toBeEnabled();
      expect(confirmButton(locale)).toBeEnabled();
      expect(confirmButton(locale)).not.toHaveAttribute('aria-disabled');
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
      expect(confirmButton(locale)).toBeEnabled();
    },
  );
});

describe('PlanForm limits (AC-2)', () => {
  it.each(['en', 'uk'] as const)(
    'replaces Add a goal by the "at most 5" hint at five rows in %s (AC-2)',
    async (locale) => {
      const user = userEvent.setup({ pointerEventsCheck: 0 });
      renderForm(locale);
      for (const goal of [GOAL_1, GOAL_2, GOAL_3, GOAL_4, GOAL_5]) {
        await user.click(trigger(locale));
        const listbox = await screen.findByRole('listbox');
        await user.click(
          within(listbox).getByRole('option', { name: `${goal.name} — ${goal.projectName}` }),
        );
      }

      expect(screen.getByText(L[locale].maxGoals)).toBeVisible();
      expect(screen.queryByRole('combobox', { hidden: true })).toBeNull();
      expect(screen.queryByText(L[locale].hint(5))).toBeNull();
    },
  );

  it('offers Add a goal again after a Remove at five rows (AC-2)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await addGoals(user, GOAL_1, GOAL_2, GOAL_3, GOAL_4, GOAL_5);

    await user.click(removeButton('Save money'));

    expect(screen.queryByText(L.en.maxGoals)).toBeNull();
    expect(trigger()).toBeInTheDocument();
    await user.click(trigger());
    await screen.findByRole('listbox');
    expect(optionNames()).toEqual(['Save money — Finance', 'Paint a wall — Home']);
  });

  it.each(['en', 'uk'] as const)(
    'replaces Add a goal by the "all goals are in the plan" hint when none is left in %s (AC-2)',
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
    await user.type(field('Read books'), '0.5');

    await user.click(confirmButton());

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('/api/focus/plans/2026-11-23');
    expect(init.method).toBe('POST');
    expect(sentBody()).toEqual({
      version: 0,
      goals: [
        { goalId: 'goal-2', plannedAttention: 50 },
        { goalId: 'goal-1', plannedAttention: '0.5' },
      ],
    });
  });

  it.each([
    [' 7 ', 7],
    ['050', 50],
    ['5%', '5%'],
    ['abc', 'abc'],
  ])('sends the typed text %j as %j (AC-3)', async (text, sent) => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await addGoals(user, GOAL_1);
    await user.type(field('Read books'), text);

    await user.click(confirmButton());

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(sentBody().goals).toEqual([{ goalId: 'goal-1', plannedAttention: sent }]);
  });

  it('sends a plan with no row as no goals, Confirm being enabled (AC-3, C2)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await user.click(confirmButton());
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(sentBody()).toEqual({ version: 0, goals: [] });
  });

  it('sends an untouched field as an empty string (AC-3, C2)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await addGoals(user, GOAL_1);

    await user.click(confirmButton());

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(sentBody().goals).toEqual([{ goalId: 'goal-1', plannedAttention: '' }]);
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
    [
      'a 409 with another code',
      () => fetchMock.mockResolvedValue(bff(409, { code: 'week_finalized' })),
    ],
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
      fetchMock.mockResolvedValue(bff(500, { code: 'unexpected' }));

      await user.click(confirmButton(locale));

      expect(await within(notifications(locale)).findByText(L[locale].failed)).toBeVisible();
      expect(within(notifications(locale)).getByText(L[locale].failedText)).toBeVisible();
      expect(confirmButton(locale)).not.toHaveAttribute('aria-disabled');
      expect(confirmButton(locale)).not.toHaveAttribute('aria-busy');
      expect(cancelButton(locale)).not.toHaveAttribute('aria-disabled');
      await user.click(cancelButton(locale));
      expect(onCancel).toHaveBeenCalledTimes(1);
    },
  );

  it('resends nothing by itself and never refreshes (AC-4)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const { onConfirmed, onPlanExists } = renderForm();
    await addGoals(user, GOAL_1);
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

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(toast.getToasts()).toHaveLength(0);
  });
});
