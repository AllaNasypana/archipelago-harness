import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/toaster';
import { formatCalendarRange, type Locale } from '@/features/i18n';
import { getExpectedAttention } from '@/features/focus/requests/get-expected-attention';
import { TestProviders } from '@/test/render-with-i18n';
import { WEEKLY_FOCUS_STEP_TITLE_ID } from '../../constants';
import { WizardFrame } from '../wizard-frame';
import { WeeklyFocusStep } from './weekly-focus-step';

const push = vi.fn();
const replace = vi.fn();
const refresh = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push, replace, refresh }),
  usePathname: () => '/en/onboarding/weekly-focus',
}));
vi.mock('@/features/i18n/actions/set-locale-cookie', () => ({ setLocaleCookie: vi.fn() }));
vi.mock('@/features/focus/requests/get-expected-attention', () => ({
  getExpectedAttention: vi.fn(),
}));

const WEEK = { weekStart: '2026-11-23', weekEnd: '2026-11-29' };
const GOAL = {
  goalId: 'g-1',
  name: 'Run a marathon',
  projectName: 'Health Plan',
  projectId: 'p-1',
};
const OTHER = { goalId: 'g-2', name: 'Read books', projectName: 'Career', projectId: 'p-2' };
const fetchMock = vi.fn<typeof fetch>();
type User = ReturnType<typeof userEvent.setup>;

const bff = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status });
function pendingFetch() {
  let answer!: (response: Response) => void;
  fetchMock.mockReturnValue(new Promise<Response>((resolve) => (answer = resolve)));
  return (response: Response) => answer(response);
}
const sentBody = (call = 0) =>
  JSON.parse((fetchMock.mock.calls[call]?.[1] as RequestInit).body as string);

const TEXTS = {
  en: {
    heading: 'Set your weekly focus',
    week: 'This week:',
    planned: 'Planned Attention: Run a marathon',
    confirm: /^Confirm and Finish/,
    back: 'Back',
    skip: 'Skip Setup',
    addGoal: /^Add a goal/,
    hint: 'This is your only goal so far. You can add more goals to the plan later in Weekly Focus.',
    missing: 'Enter the planned attention of every goal.',
    upToThree: /up to 3/i,
    dialog: 'Unsaved changes',
    stay: 'Stay on Page',
    discard: 'Discard Changes',
    remove: 'Remove: Run a marathon',
    exists: 'This week already has a confirmed plan',
    existsText: "It was confirmed elsewhere, so your numbers weren't saved.",
    failed: "Couldn't save the weekly plan",
    failedText: 'Your numbers are kept. Try again.',
    inPast: 'This week is in the past and can no longer be planned.',
    refused: 'No longer active. Remove it or replace it to confirm the plan.',
    refusedStatus: '1 goal can no longer be planned. Remove or replace it to confirm the plan.',
    option: 'Run a marathon — Health Plan',
    otherOption: 'Read books — Career',
    notifications: 'Notifications',
  },
  uk: {
    heading: 'Задайте свій тижневий фокус',
    week: 'Цей тиждень:',
    planned: 'Запланована увага: Run a marathon',
    confirm: /^Підтвердити й завершити/,
    back: 'Назад',
    skip: 'Пропустити налаштування',
    addGoal: /^Додати ціль/,
    hint: 'Поки що це ваша єдина ціль. Додати інші цілі до плану можна пізніше в «Тижневому фокусі».',
    missing: 'Введіть заплановану увагу для кожної цілі.',
    upToThree: /до 3 /,
    dialog: 'Незбережені зміни',
    stay: 'Залишитися на сторінці',
    discard: 'Відхилити зміни',
    remove: 'Вилучити: Run a marathon',
    exists: 'Цей тиждень уже має підтверджений план',
    existsText: 'Його підтвердили в іншому місці, тому ваші числа не збережено.',
    failed: 'Не вдалося зберегти тижневий план',
    failedText: 'Ваші числа збережено у формі. Спробуйте ще раз.',
    inPast: 'Цей тиждень уже минув, і його більше не можна планувати.',
    refused: 'Більше не активна. Вилучіть або замініть її, щоб підтвердити план.',
    refusedStatus: '1 ціль більше не можна планувати. Вилучіть або замініть, щоб підтвердити план.',
    option: 'Run a marathon — Health Plan',
    otherOption: 'Read books — Career',
    notifications: 'Сповіщення',
  },
} as const;

let client = new QueryClient();
function Page({ locale, goals }: { locale: Locale; goals: (typeof GOAL)[] }) {
  return (
    <TestProviders locale={locale}>
      <QueryClientProvider client={client}>
        <WizardFrame>
          <h1 id={WEEKLY_FOCUS_STEP_TITLE_ID}>{TEXTS[locale].heading}</h1>
          <WeeklyFocusStep week={WEEK} eligibleGoals={goals} goal={GOAL} />
        </WizardFrame>
      </QueryClientProvider>
      <Toaster />
    </TestProviders>
  );
}
const renderStep = (locale: Locale = 'en', goals = [GOAL, OTHER]) => ({
  ...render(<Page locale={locale} goals={goals} />),
  user: userEvent.setup({ pointerEventsCheck: 0 }),
});

beforeEach(() => {
  client = new QueryClient();
  fetchMock.mockReset().mockResolvedValue(bff(201));
  vi.mocked(getExpectedAttention).mockReset().mockResolvedValue({ kind: 'failed' });
  push.mockReset();
  replace.mockReset();
  refresh.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(async () => {
  vi.unstubAllGlobals();
  act(() => {
    toast.dismiss();
  });
  await waitFor(() => expect(toast.getToasts()).toHaveLength(0));
});

describe.each(['en', 'uk'] as const)(
  'WeeklyFocusStep default state in %s (US-06-15-web AC-1)',
  (locale) => {
    const t = TEXTS[locale];
    const field = () => screen.getByRole('textbox', { name: t.planned });
    const confirm = () => screen.getByRole('button', { name: t.confirm });

    it('names the current week from the api range (AC-1)', () => {
      renderStep(locale);

      const range = formatCalendarRange(locale, WEEK.weekStart, WEEK.weekEnd);
      expect(screen.getByText(range).parentElement).toHaveTextContent(`${t.week} ${range}`);
    });

    it('shows the Goal as the one row of a table named by the step title, with an empty focused field (AC-1)', async () => {
      renderStep(locale);

      const table = screen.getByRole('table', { name: t.heading });
      expect(within(table).getAllByRole('row')).toHaveLength(2);
      expect(within(table).getByText('Run a marathon')).toBeVisible();
      expect(field()).toHaveValue('');
      await waitFor(() => expect(field()).toHaveFocus());
    });

    it('shows Confirm and Finish aria-disabled with the status line, and no Cancel, no "up to 3" (AC-1)', () => {
      renderStep(locale);

      expect(confirm()).toHaveAttribute('aria-disabled', 'true');
      expect(confirm()).toHaveAttribute('type', 'submit');
      expect(screen.getByText(t.missing)).toBeVisible();
      expect(screen.queryByRole('button', { name: /^(Cancel|Скасувати)$/ })).toBeNull();
      expect(screen.queryByText(t.upToThree)).toBeNull();
    });

    it('puts Back first with the step 2 href and Confirm last, Skip Setup in the frame (AC-1, AC-4)', () => {
      const { container } = renderStep(locale);

      const actions = container.querySelector('.form-actions') as HTMLElement;
      const back = screen.getByRole('link', { name: t.back });
      expect(actions.firstElementChild).toBe(back);
      expect(back).toHaveAttribute('href', `/${locale}/onboarding/goal?project=p-1&goal=g-1`);
      expect(actions.lastElementChild).toBe(confirm());
      expect(screen.getByRole('link', { name: t.skip })).toHaveAttribute(
        'href',
        `/${locale}/dashboard`,
      );
    });

    it('shows the only-goal hint instead of Add a goal when no other Goal is eligible (AC-1)', () => {
      renderStep(locale, [GOAL]);

      expect(screen.getByText(t.hint)).toBeVisible();
      expect(screen.queryByRole('combobox', { name: t.addGoal, hidden: true })).toBeNull();
    });

    it('offers the other eligible Goals in Add a goal, not the opening Goal, with no hint (AC-1)', async () => {
      const { user } = renderStep(locale);

      await user.click(screen.getByRole('combobox', { name: t.addGoal, hidden: true }));

      const options = within(await screen.findByRole('listbox')).getAllByRole('option');
      expect(options.map((option) => option.textContent)).toEqual([t.otherOption]);
      expect(screen.queryByText(t.hint)).toBeNull();
    });
  },
);

describe.each(['en', 'uk'] as const)(
  'WeeklyFocusStep Confirm in %s (US-06-15-web AC-2)',
  (locale) => {
    const t = TEXTS[locale];
    const field = () => screen.getByRole('textbox', { name: t.planned });
    const confirm = () => screen.getByRole('button', { name: t.confirm });
    const notifications = () => screen.getByRole('region', { name: t.notifications });

    it('posts Original v1 of the week once, shows Saving, then replaces the step with the Dashboard, no toast (AC-2)', async () => {
      const release = pendingFetch();
      const { user } = renderStep(locale);
      await user.type(field(), '40');

      await user.click(confirm());
      await waitFor(() => expect(confirm()).toHaveAttribute('aria-busy', 'true'));
      await user.click(confirm());

      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/focus/plans/2026-11-23');
      expect((fetchMock.mock.calls[0]?.[1] as RequestInit).method).toBe('POST');
      expect(sentBody()).toEqual({ version: 0, goals: [{ goalId: 'g-1', plannedAttention: 40 }] });
      expect(replace).not.toHaveBeenCalled();

      await act(async () => release(bff(201)));

      await waitFor(() => expect(replace).toHaveBeenCalledExactlyOnceWith(`/${locale}/dashboard`));
      expect(push).not.toHaveBeenCalled();
      expect(toast.getToasts()).toHaveLength(0);
    });

    it('shows the warning toast in the wizard wording and replaces with the Dashboard when the week got a plan (AC-2)', async () => {
      fetchMock.mockResolvedValue(bff(409, { code: 'stale_write' }));
      const { user } = renderStep(locale);
      await user.type(field(), '40');

      await user.click(confirm());

      expect(await within(notifications()).findByText(t.exists)).toBeVisible();
      expect(within(notifications()).getByText(t.existsText)).toBeVisible();
      await waitFor(() => expect(replace).toHaveBeenCalledExactlyOnceWith(`/${locale}/dashboard`));
      expect(push).not.toHaveBeenCalled();
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });
  },
);

describe('WeeklyFocusStep failed Confirm (US-06-15-web AC-3)', () => {
  const t = TEXTS.en;
  const field = () => screen.getByRole('textbox', { name: t.planned });
  const confirm = () => screen.getByRole('button', { name: t.confirm });
  const notifications = () => screen.getByRole('region', { name: t.notifications });

  it('marks the refused row, keeps the step and the value, re-reads nothing and moves nowhere (AC-3)', async () => {
    fetchMock.mockResolvedValue(
      bff(409, { code: 'goal_archived', fieldErrors: { 'goals.0.goalId': ['goal_archived'] } }),
    );
    const { user } = renderStep();
    await user.type(field(), '40');

    await user.click(confirm());

    expect(await screen.findByText(t.refused)).toBeVisible();
    expect(screen.getByText(t.refusedStatus)).toBeVisible();
    expect(field()).toHaveValue('40');
    await waitFor(() => expect(field()).toHaveFocus());
    expect(confirm()).toHaveAttribute('aria-disabled', 'true');
    expect(refresh).not.toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
    expect(replace).not.toHaveBeenCalled();
    expect(toast.getToasts()).toHaveLength(0);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('offers the refused Goal again once its row is removed, with no re-read (AC-3)', async () => {
    fetchMock.mockResolvedValue(
      bff(409, { code: 'goal_archived', fieldErrors: { 'goals.0.goalId': ['goal_archived'] } }),
    );
    const { user } = renderStep(undefined, [GOAL]);
    await user.type(field(), '40');
    await user.click(confirm());
    await screen.findByText(t.refused);

    await user.click(screen.getByRole('button', { name: t.remove }));
    await user.click(screen.getByRole('combobox', { name: t.addGoal, hidden: true }));

    const options = within(await screen.findByRole('listbox')).getAllByRole('option');
    expect(options.map((option) => option.textContent)).toEqual([t.option]);
    expect(refresh).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('shows the destructive toast with the week text for a refused week and stays (AC-3)', async () => {
    fetchMock.mockResolvedValue(bff(422, { code: 'week_in_past' }));
    const { user } = renderStep();
    await user.type(field(), '40');

    await user.click(confirm());

    expect(await within(notifications()).findByText(t.failed)).toBeVisible();
    expect(within(notifications()).getByText(t.inPast)).toBeVisible();
    expect(field()).toHaveValue('40');
    expect(push).not.toHaveBeenCalled();
    expect(replace).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('shows the failure toast for a 5xx, keeps the value, repeats nothing and allows a new Confirm (AC-3)', async () => {
    fetchMock.mockResolvedValue(bff(500, { code: 'unexpected' }));
    const { user } = renderStep();
    await user.type(field(), '40');

    await user.click(confirm());

    expect(await within(notifications()).findByText(t.failed)).toBeVisible();
    expect(within(notifications()).getByText(t.failedText)).toBeVisible();
    expect(field()).toHaveValue('40');
    expect(confirm()).not.toHaveAttribute('aria-busy');
    expect(confirm()).not.toHaveAttribute('aria-disabled');
    expect(push).not.toHaveBeenCalled();
    expect(replace).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('shows the failure toast, in uk too, for a network failure (AC-3)', async () => {
    fetchMock.mockRejectedValue(new Error('network'));
    const { user } = renderStep('uk');
    await user.type(screen.getByRole('textbox', { name: TEXTS.uk.planned }), '40');

    await user.click(screen.getByRole('button', { name: TEXTS.uk.confirm }));

    const region = screen.getByRole('region', { name: TEXTS.uk.notifications });
    expect(await within(region).findByText(TEXTS.uk.failed)).toBeVisible();
    expect(within(region).getByText(TEXTS.uk.failedText)).toBeVisible();
    expect(replace).not.toHaveBeenCalled();
  });
});

describe.each(['en', 'uk'] as const)(
  'WeeklyFocusStep leave guard in %s (US-06-15-web AC-4)',
  (locale) => {
    const t = TEXTS[locale];
    const field = () => screen.getByRole('textbox', { name: t.planned });
    const dialog = () => screen.queryByRole('dialog', { name: t.dialog });
    const CHANGES: [string, (user: User) => Promise<void>][] = [
      ['an entered number', async (user) => void (await user.type(field(), '40'))],
      [
        'a removed row',
        async (user) => void (await user.click(screen.getByRole('button', { name: t.remove }))),
      ],
      [
        'an added row',
        async (user) => {
          await user.click(screen.getByRole('combobox', { name: t.addGoal, hidden: true }));
          const listbox = await screen.findByRole('listbox');
          await user.click(within(listbox).getByRole('option', { name: t.otherOption }));
        },
      ],
    ];

    describe.each([
      ['Back', t.back, `/${locale}/onboarding/goal?project=p-1&goal=g-1`],
      ['Skip Setup', t.skip, `/${locale}/dashboard`],
    ])('%s', (_name, label, href) => {
      const control = () => screen.getByRole('link', { name: label });

      it('is followed at once with no question for an untouched form (AC-4)', async () => {
        const { user } = renderStep(locale);

        await user.click(control());

        expect(dialog()).toBeNull();
        expect(fetchMock).not.toHaveBeenCalled();
      });

      it('asks nothing after an entered number is emptied again (AC-4)', async () => {
        const { user } = renderStep(locale);
        await user.type(field(), '40');
        await user.clear(field());

        await user.click(control());

        expect(dialog()).toBeNull();
      });

      it.each(CHANGES)(
        'asks first after %s and sends no request (AC-4)',
        async (_change, change) => {
          const { user } = renderStep(locale);
          await change(user);

          await user.click(control());

          expect(await screen.findByRole('dialog', { name: t.dialog })).toBeVisible();
          expect(push).not.toHaveBeenCalled();
          expect(fetchMock).not.toHaveBeenCalled();
        },
      );

      it('keeps the step and its values on Stay on Page (AC-4)', async () => {
        const { user } = renderStep(locale);
        await user.type(field(), '40');

        await user.click(control());
        await screen.findByRole('dialog', { name: t.dialog });
        await user.click(screen.getByRole('button', { name: t.stay }));

        await waitFor(() => expect(dialog()).toBeNull());
        expect(field()).toHaveValue('40');
        expect(push).not.toHaveBeenCalled();
        expect(fetchMock).not.toHaveBeenCalled();
      });

      it('follows the link by one push on Discard Changes, with no request (AC-4)', async () => {
        const { user } = renderStep(locale);
        await user.type(field(), '40');

        await user.click(control());
        await screen.findByRole('dialog', { name: t.dialog });
        await user.click(screen.getByRole('button', { name: t.discard }));

        await waitFor(() => expect(push).toHaveBeenCalledExactlyOnceWith(href));
        expect(fetchMock).not.toHaveBeenCalled();
      });
    });

    it('does not navigate to the Dashboard when a Confirm of the discarded step lands after it left (AC-4)', async () => {
      const release = pendingFetch();
      const { user, unmount } = renderStep(locale);
      await user.type(field(), '40');
      await user.click(screen.getByRole('button', { name: t.confirm }));
      await waitFor(() =>
        expect(screen.getByRole('button', { name: t.confirm })).toHaveAttribute(
          'aria-busy',
          'true',
        ),
      );

      await user.click(screen.getByRole('link', { name: t.back }));
      await screen.findByRole('dialog', { name: t.dialog });
      await user.click(screen.getByRole('button', { name: t.discard }));
      await waitFor(() => expect(push).toHaveBeenCalledTimes(1));
      unmount();
      await act(async () => release(bff(201)));
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 20));
      });

      expect(replace).not.toHaveBeenCalled();
    });
  },
);
