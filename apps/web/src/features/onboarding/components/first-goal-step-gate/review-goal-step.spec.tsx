import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/toaster';
import type { Locale } from '@/features/i18n';
import type { Goal } from '@/lib/api/get-goal';
import { TestProviders } from '@/test/render-with-i18n';
import { WizardFrame } from '../wizard-frame';
import { ReviewGoalStep } from './review-goal-step';

const push = vi.fn();
const replace = vi.fn();
const refresh = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push, replace, refresh }),
  usePathname: () => '/en/onboarding/goal',
}));
vi.mock('@/features/i18n/actions/set-locale-cookie', () => ({ setLocaleCookie: vi.fn() }));

const TODAY = '2026-06-10';
const fetchMock = vi.fn<typeof fetch>();
const bff = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status });
const stored: Goal = {
  id: 'g-1',
  name: 'Run a marathon',
  description: 'Notes',
  priority: 'P2',
  status: 'active',
  archived: false,
  progress: 40,
  deadline: null,
  version: 3,
  project: { id: 'p-1', name: 'Health Plan', archived: false },
};
const reloaded: Goal = { ...stored, name: 'Renamed Elsewhere', priority: 'P1', version: 4 };

/** What Next does on `router.refresh()`: new props for the same component. */
const refreshBridge: { apply: (goal: Goal) => void } = { apply: () => {} };

function Page({ locale }: { locale: Locale }) {
  const [goal, setGoal] = useState(stored);
  useEffect(() => {
    refreshBridge.apply = setGoal;
  }, []);
  return (
    <TestProviders locale={locale}>
      <QueryClientProvider client={client}>
        <WizardFrame>
          <ReviewGoalStep goal={goal} today={TODAY} />
        </WizardFrame>
      </QueryClientProvider>
      <Toaster />
    </TestProviders>
  );
}
let client = new QueryClient();
const renderStep = (locale: Locale) => ({
  ...render(<Page locale={locale} />),
  user: userEvent.setup(),
});

const TEXTS = {
  en: {
    name: /^Goal name/,
    submit: 'Save and Continue',
    submitting: 'Saving…',
    back: 'Back',
    skip: 'Skip Setup',
    dialog: 'Unsaved changes',
    stay: 'Stay on Page',
    discard: 'Discard Changes',
    cancel: 'Cancel',
    progress: 'Progress',
    banner: 'This goal was changed somewhere else',
    goalArchived: "This goal was archived, so your changes weren't saved.",
    projectArchived: "This goal's project was archived, so your changes weren't saved.",
  },
  uk: {
    name: /^Назва цілі/,
    submit: 'Зберегти й продовжити',
    submitting: 'Збереження…',
    back: 'Назад',
    skip: 'Пропустити налаштування',
    dialog: 'Незбережені зміни',
    stay: 'Залишитися на сторінці',
    discard: 'Відхилити зміни',
    cancel: 'Скасувати',
    progress: 'Прогрес',
    banner: 'Цю ціль змінили в іншому місці',
    goalArchived: 'Цю ціль заархівували, тому зміни не збережено.',
    projectArchived: 'Проєкт цієї цілі заархівували, тому зміни не збережено.',
  },
} as const;
const bodyOf = (call = 0) =>
  JSON.parse((fetchMock.mock.calls[call]?.[1] as RequestInit).body as string);

beforeEach(() => {
  client = new QueryClient();
  fetchMock.mockReset();
  push.mockReset();
  replace.mockReset();
  refresh.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(async () => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  act(() => {
    toast.dismiss();
  });
  await waitFor(() => expect(toast.getToasts()).toHaveLength(0));
});

describe.each(['en', 'uk'] as const)('ReviewGoalStep in %s (US-06-15-web)', (locale) => {
  const t = TEXTS[locale];
  const nameInput = () => screen.getByRole('textbox', { name: t.name });
  const submitButton = () => screen.getByRole('button', { name: new RegExp(`^${t.submit}`) });
  const dialog = () => screen.queryByRole('dialog', { name: t.dialog });
  const entryHref = `/${locale}/onboarding/goal?project=p-1&goal=g-1`;
  const step3Href = `/${locale}/onboarding/weekly-focus?project=p-1&goal=g-1`;
  const step1Href = `/${locale}/onboarding/project?project=p-1&goal=g-1`;

  async function rename(user: ReturnType<typeof userEvent.setup>, name = 'Run a marathon X') {
    await user.clear(nameInput());
    await user.type(nameInput(), name);
  }

  describe('the reopened step (AC-5)', () => {
    it('shows the saved Goal, the Project as text and no Progress, Back first and Save and Continue last (AC-5)', () => {
      const { container } = renderStep(locale);

      expect(nameInput()).toHaveValue('Run a marathon');
      expect(screen.getByRole('radio', { name: /^P2/ })).toBeChecked();
      expect(screen.getByText('Health Plan')).toBeInTheDocument();
      expect(screen.queryByRole('combobox')).toBeNull();
      expect(screen.queryByText(t.progress)).toBeNull();
      expect(screen.queryByRole('link', { name: t.cancel })).toBeNull();
      const actions = container.querySelector('.form-actions') as HTMLElement;
      const back = screen.getByRole('link', { name: t.back });
      expect(actions.firstElementChild).toBe(back);
      expect(back).toHaveAttribute('href', step1Href);
      expect(actions.lastElementChild).toBe(submitButton());
    });

    it('sends nothing for an untouched form: marks the entry, then pushes step 3 (AC-5)', async () => {
      const replaceState = vi.spyOn(window.history, 'replaceState');
      const { user } = renderStep(locale);

      await user.click(submitButton());

      await waitFor(() => expect(push).toHaveBeenCalledExactlyOnceWith(step3Href));
      expect(fetchMock).not.toHaveBeenCalled();
      expect(replaceState).toHaveBeenCalledExactlyOnceWith({ _N: true }, '', entryHref);
      expect(replaceState.mock.invocationCallOrder[0]).toBeLessThan(
        push.mock.invocationCallOrder[0] as number,
      );
      expect(replace).not.toHaveBeenCalled();
      expect(toast.getToasts()).toHaveLength(0);
    });

    it('sends one PATCH with the read version while pending, then marks and pushes step 3, no toast (AC-5)', async () => {
      const replaceState = vi.spyOn(window.history, 'replaceState');
      let release: (response: Response) => void = () => {};
      fetchMock.mockReturnValue(new Promise((resolve) => (release = resolve)));
      const { user } = renderStep(locale);
      await rename(user);

      await user.click(submitButton());
      const pending = await screen.findByRole('button', { name: new RegExp(`^${t.submitting}`) });
      await user.click(pending);

      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/goals/g-1');
      expect((fetchMock.mock.calls[0]?.[1] as RequestInit).method).toBe('PATCH');
      expect(bodyOf()).toMatchObject({ name: 'Run a marathon X', version: 3 });
      expect(push).not.toHaveBeenCalled();

      await act(async () => release(bff(200, { id: 'g-1' })));

      await waitFor(() => expect(push).toHaveBeenCalledExactlyOnceWith(step3Href));
      expect(replaceState).toHaveBeenCalledExactlyOnceWith({ _N: true }, '', entryHref);
      expect(replace).not.toHaveBeenCalled();
      expect(toast.getToasts()).toHaveLength(0);
    });
  });

  describe('changed elsewhere (AC-6)', () => {
    it('shows the warning Banner, re-reads once, shows the new values and sends no push (AC-6)', async () => {
      fetchMock.mockResolvedValueOnce(bff(409, { code: 'stale_write' }));
      refresh.mockImplementation(() => refreshBridge.apply(reloaded));
      const { user } = renderStep(locale);
      await rename(user);

      await user.click(submitButton());

      const alert = await screen.findByRole('alert');
      expect(within(alert).getByRole('heading', { level: 2, name: t.banner })).toBeVisible();
      expect(refresh).toHaveBeenCalledTimes(1);
      await waitFor(() => expect(nameInput()).toHaveValue('Renamed Elsewhere'));
      expect(push).not.toHaveBeenCalled();
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('sends the new version with the next save, which then moves on (AC-6)', async () => {
      fetchMock.mockResolvedValueOnce(bff(409, { code: 'stale_write' }));
      refresh.mockImplementation(() => refreshBridge.apply(reloaded));
      const { user } = renderStep(locale);
      await rename(user);
      await user.click(submitButton());
      await waitFor(() => expect(nameInput()).toHaveValue('Renamed Elsewhere'));
      fetchMock.mockResolvedValueOnce(bff(200, { id: 'g-1' }));

      await rename(user, 'Again');
      await user.click(submitButton());

      await waitFor(() => expect(push).toHaveBeenCalledExactlyOnceWith(step3Href));
      expect(bodyOf(1)).toMatchObject({ name: 'Again', version: 4 });
    });
  });

  describe('archived meanwhile (AC-6)', () => {
    it.each([
      ['goal_archived', t.goalArchived],
      ['project_archived', t.projectArchived],
    ])(
      'shows the warning toast for %s and replaces with the Dashboard, with no push (AC-6)',
      async (code, text) => {
        fetchMock.mockResolvedValue(bff(409, { code }));
        const { user } = renderStep(locale);
        await rename(user);

        await user.click(submitButton());

        expect(await screen.findByText(text)).toBeVisible();
        await waitFor(() =>
          expect(replace).toHaveBeenCalledExactlyOnceWith(`/${locale}/dashboard`),
        );
        expect(push).not.toHaveBeenCalled();
      },
    );
  });

  describe.each([
    ['Skip Setup', t.skip, `/${locale}/dashboard`],
    ['Back', t.back, step1Href],
  ])('%s with the leave guard (AC-5)', (_name, label, href) => {
    const control = () => screen.getByRole('link', { name: label });

    it('is a plain link and asks nothing for an untouched form (AC-5)', async () => {
      const { user } = renderStep(locale);
      expect(control()).toHaveAttribute('href', href);

      await user.click(control());

      expect(dialog()).toBeNull();
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('asks first for a changed form, and Stay keeps the values and goes nowhere (AC-5)', async () => {
      const { user } = renderStep(locale);
      await rename(user);

      await user.click(control());
      await screen.findByRole('dialog', { name: t.dialog });
      await user.click(screen.getByRole('button', { name: t.stay }));

      await waitFor(() => expect(dialog()).toBeNull());
      expect(nameInput()).toHaveValue('Run a marathon X');
      expect(push).not.toHaveBeenCalled();
    });

    it('opens its page by one push after Discard, with no request (AC-5)', async () => {
      const { user } = renderStep(locale);
      await rename(user);

      await user.click(control());
      await screen.findByRole('dialog', { name: t.dialog });
      await user.click(screen.getByRole('button', { name: t.discard }));

      await waitFor(() => expect(push).toHaveBeenCalledExactlyOnceWith(href));
      expect(fetchMock).not.toHaveBeenCalled();
    });
  });
});
