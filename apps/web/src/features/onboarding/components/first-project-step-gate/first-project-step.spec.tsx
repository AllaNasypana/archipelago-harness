import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/toaster';
import type { Locale } from '@/features/i18n';
import { TestProviders } from '@/test/render-with-i18n';
import { WizardFrame } from '../wizard-frame';
import { FirstProjectStep } from './first-project-step';

const push = vi.fn();
const replace = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push, replace }),
  usePathname: () => '/en/onboarding/project',
}));
vi.mock('@/features/i18n/actions/set-locale-cookie', () => ({ setLocaleCookie: vi.fn() }));

const fetchMock = vi.fn<typeof fetch>();
const bff = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status });

const TEXTS = {
  en: {
    name: /^Project name/,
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
    name: /^Назва проєкту/,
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
  const client = new QueryClient();
  const view = render(
    <TestProviders locale={locale}>
      <QueryClientProvider client={client}>
        <WizardFrame>
          <FirstProjectStep />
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
  vi.unstubAllGlobals();
  act(() => {
    toast.dismiss();
  });
  await waitFor(() => expect(toast.getToasts()).toHaveLength(0));
});

describe.each(LOCALES)('FirstProjectStep in %s (US-06-13-web)', (locale) => {
  const t = TEXTS[locale];
  const nameInput = () => screen.getByRole('textbox', { name: t.name });
  const submitButton = () => screen.getByRole('button', { name: new RegExp(`^${t.submit}`) });
  const dialog = () => screen.queryByRole('dialog', { name: t.dialog });
  const findDialog = () => screen.findByRole('dialog', { name: t.dialog });

  async function fillValid(user: User) {
    await user.type(nameInput(), 'Health');
    await user.click(screen.getByRole('radio', { name: /^P1/ }));
  }

  describe('the form in the step (AC-2)', () => {
    it('focuses Project name once mounted (AC-2)', async () => {
      renderStep(locale);

      await waitFor(() => expect(nameInput()).toHaveFocus());
    });

    it('has no Cancel; Back is the first action and Continue the last (AC-2)', () => {
      const { container } = renderStep(locale);

      expect(screen.queryByRole('link', { name: t.cancel })).toBeNull();
      const actions = container.querySelector('.form-actions') as HTMLElement;
      expect(actions.firstElementChild).toBe(screen.getByRole('link', { name: t.back }));
      expect(actions.lastElementChild).toBe(submitButton());
    });
  });

  describe('creating (AC-3)', () => {
    it('shows the pending label and sends one request while pending (AC-3)', async () => {
      fetchMock.mockReturnValue(new Promise(() => {}));
      const { user } = renderStep(locale);
      await fillValid(user);

      await user.click(submitButton());
      const pending = await screen.findByRole('button', { name: new RegExp(`^${t.submitting}`) });
      await user.click(pending);

      expect(pending).toHaveAttribute('aria-busy', 'true');
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/projects');
      expect(fetchMock.mock.calls[0]?.[1]?.method).toBe('POST');
      expect(push).not.toHaveBeenCalled();
    });

    it('marks its entry, then pushes step 2 with the new id once, with no replace and no toast (US-06-14-web AC-3)', async () => {
      const replaceState = vi.spyOn(window.history, 'replaceState');
      fetchMock.mockResolvedValue(bff(201, { id: 'p-1', name: 'Health' }));
      const { user } = renderStep(locale);
      await fillValid(user);

      await user.click(submitButton());

      await waitFor(() =>
        expect(push).toHaveBeenCalledExactlyOnceWith(`/${locale}/onboarding/goal?project=p-1`),
      );
      expect(replaceState).toHaveBeenCalledExactlyOnceWith(
        { _N: true },
        '',
        `/${locale}/onboarding/project?project=p-1`,
      );
      expect(replaceState.mock.invocationCallOrder[0]).toBeLessThan(
        push.mock.invocationCallOrder[0] as number,
      );
      replaceState.mockRestore();
      expect(replace).not.toHaveBeenCalled();
      expect(toast.getToasts()).toHaveLength(0);
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('keeps the step open with every value after a failure (AC-3)', async () => {
      fetchMock.mockResolvedValue(bff(500));
      const { user } = renderStep(locale);
      await fillValid(user);

      await user.click(submitButton());

      await waitFor(() => expect(toast.getToasts()).toHaveLength(1));
      expect(nameInput()).toHaveValue('Health');
      expect(screen.getByRole('radio', { name: /^P1/ })).toBeChecked();
      expect(submitButton()).toBeEnabled();
      expect(push).not.toHaveBeenCalled();
    });
  });

  describe.each([
    ['Skip Setup', t.skip, 'dashboard'],
    ['Back', t.back, 'welcome'],
  ])('%s with the leave guard (AC-4, AC-5)', (_name, label, target) => {
    const href = `/${locale}/${target}`;
    const control = () => screen.getByRole('link', { name: label });

    it('is a plain link to its page and asks nothing for an untouched form (AC-4, AC-5)', async () => {
      const { user } = renderStep(locale);
      expect(control()).toHaveAttribute('href', href);

      await user.click(control());

      expect(dialog()).toBeNull();
      expect(push).not.toHaveBeenCalled();
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('asks first for a changed form, and Stay keeps the values and goes nowhere (AC-4, AC-5)', async () => {
      const { user } = renderStep(locale);
      await user.type(nameInput(), 'A');

      await user.click(control());
      await findDialog();
      await user.click(screen.getByRole('button', { name: t.stay }));

      await waitFor(() => expect(dialog()).toBeNull());
      expect(nameInput()).toHaveValue('A');
      expect(push).not.toHaveBeenCalled();
    });

    it('opens its page by one push after Discard, with no replace and no request (AC-4, AC-5)', async () => {
      const { user } = renderStep(locale);
      await user.type(nameInput(), 'A');

      await user.click(control());
      await findDialog();
      await user.click(screen.getByRole('button', { name: t.discard }));

      await waitFor(() => expect(push).toHaveBeenCalledExactlyOnceWith(href));
      expect(replace).not.toHaveBeenCalled();
      expect(fetchMock).not.toHaveBeenCalled();
    });
  });
});
