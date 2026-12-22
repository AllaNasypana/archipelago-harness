import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/toaster';
import type { Locale } from '@/features/i18n';
import { TestProviders } from '@/test/render-with-i18n';
import { WizardFrame } from '../wizard-frame';
import { FirstGoalStep } from './first-goal-step';

const push = vi.fn();
const replace = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push, replace }),
  usePathname: () => '/en/onboarding/goal',
}));
vi.mock('@/features/i18n/actions/set-locale-cookie', () => ({ setLocaleCookie: vi.fn() }));

const fetchMock = vi.fn<typeof fetch>();
const bff = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status });
/** The Create Goal schema takes a UUID as the Project id. */
const P1 = '0f6c1c0e-2d57-4c0e-9f7a-3b0f1f2a4c11';
const PROJECTS = [
  { id: P1, name: 'Health Plan' },
  { id: 'p-2', name: 'Career' },
];
const TODAY = '2026-06-10';

const TEXTS = {
  en: {
    name: /^Goal name/,
    project: 'Project',
    submit: 'Continue',
    submitting: 'Creating…',
    back: 'Back',
    skip: 'Skip Setup',
    dialog: 'Unsaved changes',
    stay: 'Stay on Page',
    discard: 'Discard Changes',
    cancel: 'Cancel',
  },
  uk: {
    name: /^Назва цілі/,
    project: 'Проєкт',
    submit: 'Продовжити',
    submitting: 'Створення…',
    back: 'Назад',
    skip: 'Пропустити налаштування',
    dialog: 'Незбережені зміни',
    stay: 'Залишитися на сторінці',
    discard: 'Відхилити зміни',
    cancel: 'Скасувати',
  },
} as const;
const LOCALES = ['en', 'uk'] as const;

function renderStep(locale: Locale) {
  const view = render(
    <TestProviders locale={locale}>
      <QueryClientProvider client={new QueryClient()}>
        <WizardFrame>
          <FirstGoalStep projects={PROJECTS} today={TODAY} projectId={P1} />
        </WizardFrame>
      </QueryClientProvider>
      <Toaster />
    </TestProviders>,
  );
  return { ...view, user: userEvent.setup() };
}
type User = ReturnType<typeof userEvent.setup>;

beforeEach(() => {
  fetchMock.mockReset();
  push.mockReset();
  replace.mockReset();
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

describe.each(LOCALES)('FirstGoalStep in %s (US-06-14-web)', (locale) => {
  const t = TEXTS[locale];
  const nameInput = () => screen.getByRole('textbox', { name: t.name });
  const submitButton = () => screen.getByRole('button', { name: new RegExp(`^${t.submit}`) });
  const dialog = () => screen.queryByRole('dialog', { name: t.dialog });
  const findDialog = () => screen.findByRole('dialog', { name: t.dialog });

  async function fillValid(user: User) {
    await user.type(nameInput(), 'Run fast');
    await user.click(screen.getByRole('radio', { name: /^P1/ }));
  }

  describe('the form in the step (AC-1)', () => {
    it('shows the Project as text, with no Project select (AC-1)', () => {
      renderStep(locale);

      expect(screen.getByRole('group', { name: t.project })).toHaveTextContent('Health Plan');
      expect(screen.queryByRole('combobox', { hidden: true })).toBeNull();
    });

    it('focuses Goal name once mounted (AC-1)', async () => {
      renderStep(locale);

      await waitFor(() => expect(nameInput()).toHaveFocus());
    });

    it('has no Cancel; Back is first with the step 1 href and Continue is last (AC-1)', () => {
      const { container } = renderStep(locale);

      expect(screen.queryByRole('link', { name: t.cancel })).toBeNull();
      const actions = container.querySelector('.form-actions') as HTMLElement;
      const back = screen.getByRole('link', { name: t.back });
      expect(actions.firstElementChild).toBe(back);
      expect(back).toHaveAttribute('href', `/${locale}/onboarding/project?project=${P1}`);
      expect(actions.lastElementChild).toBe(submitButton());
    });
  });

  describe('creating (AC-2)', () => {
    it('sends one POST with the locked Project and shows the pending label (AC-2)', async () => {
      fetchMock.mockReturnValue(new Promise(() => {}));
      const { user } = renderStep(locale);
      await fillValid(user);

      await user.click(submitButton());
      const pending = await screen.findByRole('button', { name: new RegExp(`^${t.submitting}`) });
      await user.click(pending);

      expect(pending).toHaveAttribute('aria-busy', 'true');
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/goals');
      expect(fetchMock.mock.calls[0]?.[1]?.method).toBe('POST');
      const body = JSON.parse(fetchMock.mock.calls[0]?.[1]?.body as string);
      expect(body).toMatchObject({ name: 'Run fast', projectId: P1 });
      expect(push).not.toHaveBeenCalled();
    });

    it('pushes step 3 with both ids once, with no replace and no toast (AC-2)', async () => {
      fetchMock.mockResolvedValue(bff(201, { id: 'g-1', projectId: P1, name: 'Run fast' }));
      const { user } = renderStep(locale);
      await fillValid(user);

      await user.click(submitButton());

      await waitFor(() =>
        expect(push).toHaveBeenCalledExactlyOnceWith(
          `/${locale}/onboarding/weekly-focus?project=${P1}&goal=g-1`,
        ),
      );
      expect(replace).not.toHaveBeenCalled();
      expect(toast.getToasts()).toHaveLength(0);
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });
  });

  describe.each([
    ['Skip Setup', t.skip, `/${locale}/dashboard`],
    ['Back', t.back, `/${locale}/onboarding/project?project=${P1}`],
  ])('%s with the leave guard (AC-6)', (_name, label, href) => {
    const control = () => screen.getByRole('link', { name: label });

    it('is a plain link and asks nothing for an untouched form (AC-6)', async () => {
      const { user } = renderStep(locale);
      expect(control()).toHaveAttribute('href', href);

      await user.click(control());

      expect(dialog()).toBeNull();
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('asks first for a changed form, and Stay keeps the values and goes nowhere (AC-6)', async () => {
      const { user } = renderStep(locale);
      await user.type(nameInput(), 'A');

      await user.click(control());
      await findDialog();
      await user.click(screen.getByRole('button', { name: t.stay }));

      await waitFor(() => expect(dialog()).toBeNull());
      expect(nameInput()).toHaveValue('A');
      expect(push).not.toHaveBeenCalled();
    });

    it('opens its page by one push after Discard, with no request (AC-6)', async () => {
      const { user } = renderStep(locale);
      await user.type(nameInput(), 'A');

      await user.click(control());
      await findDialog();
      await user.click(screen.getByRole('button', { name: t.discard }));

      await waitFor(() => expect(push).toHaveBeenCalledExactlyOnceWith(href));
      expect(fetchMock).not.toHaveBeenCalled();
    });
  });
});
