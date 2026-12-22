import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/toaster';
import type { Locale } from '@/features/i18n';
import type { Project } from '@/lib/api/get-project';
import { TestProviders } from '@/test/render-with-i18n';
import { WizardFrame } from '../wizard-frame';
import { ReviewProjectStep } from './review-project-step';

const push = vi.fn();
const replace = vi.fn();
const refresh = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push, replace, refresh }),
  usePathname: () => '/en/onboarding/project',
}));
vi.mock('@/features/i18n/actions/set-locale-cookie', () => ({ setLocaleCookie: vi.fn() }));

const fetchMock = vi.fn<typeof fetch>();
const bff = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status });
const stored: Project = {
  id: 'p-1',
  name: 'Health Plan',
  description: 'Notes',
  priority: 'P2',
  status: 'active',
  version: 3,
};
const reloaded: Project = { ...stored, name: 'Renamed Elsewhere', priority: 'P1', version: 4 };

/** What Next does on `router.refresh()`: new props for the same component. */
const refreshBridge: { apply: (project: Project) => void } = { apply: () => {} };

function Page({ locale, goalId }: { locale: Locale; goalId?: string }) {
  const [project, setProject] = useState(stored);
  useEffect(() => {
    refreshBridge.apply = setProject;
  }, []);
  return (
    <TestProviders locale={locale}>
      <QueryClientProvider client={client}>
        <WizardFrame>
          <ReviewProjectStep project={project} goalId={goalId} />
        </WizardFrame>
      </QueryClientProvider>
      <Toaster />
    </TestProviders>
  );
}
let client = new QueryClient();
const renderStep = (locale: Locale, goalId?: string) => ({
  ...render(<Page locale={locale} goalId={goalId} />),
  user: userEvent.setup(),
});

const TEXTS = {
  en: {
    name: /^Project name/,
    submit: 'Save and Continue',
    submitting: 'Saving…',
    back: 'Back',
    skip: 'Skip Setup',
    dialog: 'Unsaved changes',
    stay: 'Stay on Page',
    discard: 'Discard Changes',
    cancel: 'Cancel',
    banner: 'This project was changed somewhere else',
    archived: "This project was archived, so your changes weren't saved.",
  },
  uk: {
    name: /^Назва проєкту/,
    submit: 'Зберегти й продовжити',
    submitting: 'Збереження…',
    back: 'Назад',
    skip: 'Пропустити налаштування',
    dialog: 'Незбережені зміни',
    stay: 'Залишитися на сторінці',
    discard: 'Відхилити зміни',
    cancel: 'Скасувати',
    banner: 'Цей проєкт змінили в іншому місці',
    archived: 'Цей проєкт заархівували, тому зміни не збережено.',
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

describe.each(['en', 'uk'] as const)('ReviewProjectStep in %s (US-06-14-web)', (locale) => {
  const t = TEXTS[locale];
  const nameInput = () => screen.getByRole('textbox', { name: t.name });
  const submitButton = () => screen.getByRole('button', { name: new RegExp(`^${t.submit}`) });
  const dialog = () => screen.queryByRole('dialog', { name: t.dialog });
  const entryHref = `/${locale}/onboarding/project?project=p-1`;
  const step2Href = `/${locale}/onboarding/goal?project=p-1`;

  async function rename(user: ReturnType<typeof userEvent.setup>, name = 'Health Plan X') {
    await user.clear(nameInput());
    await user.type(nameInput(), name);
  }

  describe('the reopened step (AC-4, AC-5)', () => {
    it('shows the saved values, Back first with the Welcome href and Save and Continue last (AC-4, AC-5)', () => {
      const { container } = renderStep(locale);

      expect(nameInput()).toHaveValue('Health Plan');
      expect(screen.getByRole('radio', { name: /^P2/ })).toBeChecked();
      expect(screen.queryByRole('link', { name: t.cancel })).toBeNull();
      const actions = container.querySelector('.form-actions') as HTMLElement;
      const back = screen.getByRole('link', { name: t.back });
      expect(actions.firstElementChild).toBe(back);
      expect(back).toHaveAttribute('href', `/${locale}/welcome?project=p-1`);
      expect(actions.lastElementChild).toBe(submitButton());
      expect(submitButton().querySelector('.lucide-check')).toBeNull();
    });

    it('sends nothing for an untouched form: marks the entry, then pushes step 2 (AC-4)', async () => {
      const replaceState = vi.spyOn(window.history, 'replaceState');
      const { user } = renderStep(locale);

      await user.click(submitButton());

      await waitFor(() => expect(push).toHaveBeenCalledExactlyOnceWith(step2Href));
      expect(fetchMock).not.toHaveBeenCalled();
      expect(replaceState).toHaveBeenCalledExactlyOnceWith({ _N: true }, '', entryHref);
      expect(replaceState.mock.invocationCallOrder[0]).toBeLessThan(
        push.mock.invocationCallOrder[0] as number,
      );
      expect(toast.getToasts()).toHaveLength(0);
    });

    it('sends one PATCH with the read version while pending, then marks and pushes, no toast (AC-4)', async () => {
      const replaceState = vi.spyOn(window.history, 'replaceState');
      let release: (response: Response) => void = () => {};
      fetchMock.mockReturnValue(new Promise((resolve) => (release = resolve)));
      const { user } = renderStep(locale);
      await rename(user);

      await user.click(submitButton());
      const pending = await screen.findByRole('button', { name: new RegExp(`^${t.submitting}`) });
      await user.click(pending);

      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/projects/p-1');
      expect((fetchMock.mock.calls[0]?.[1] as RequestInit).method).toBe('PATCH');
      expect(bodyOf()).toMatchObject({ name: 'Health Plan X', version: 3 });
      expect(push).not.toHaveBeenCalled();

      await act(async () => release(bff(200, { id: 'p-1' })));

      await waitFor(() => expect(push).toHaveBeenCalledExactlyOnceWith(step2Href));
      expect(replaceState).toHaveBeenCalledExactlyOnceWith({ _N: true }, '', entryHref);
      expect(replace).not.toHaveBeenCalled();
      expect(toast.getToasts()).toHaveLength(0);
    });
  });

  describe('changed elsewhere (AC-4)', () => {
    it('shows the warning Banner, re-reads once, shows the new values and sends no push (AC-4)', async () => {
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

    it('sends the new version with the next save, which then moves on (AC-4)', async () => {
      fetchMock.mockResolvedValueOnce(bff(409, { code: 'stale_write' }));
      refresh.mockImplementation(() => refreshBridge.apply(reloaded));
      const { user } = renderStep(locale);
      await rename(user);
      await user.click(submitButton());
      await waitFor(() => expect(nameInput()).toHaveValue('Renamed Elsewhere'));
      fetchMock.mockResolvedValueOnce(bff(200, { id: 'p-1' }));

      await rename(user, 'Again');
      await user.click(submitButton());

      await waitFor(() => expect(push).toHaveBeenCalledExactlyOnceWith(step2Href));
      expect(bodyOf(1)).toMatchObject({ name: 'Again', version: 4 });
    });
  });

  describe('archived meanwhile (AC-7)', () => {
    it('shows the warning toast and replaces with the Dashboard, with no push (AC-7)', async () => {
      fetchMock.mockResolvedValue(bff(409, { code: 'project_archived' }));
      const { user } = renderStep(locale);
      await rename(user);

      await user.click(submitButton());

      expect(await screen.findByText(t.archived)).toBeVisible();
      await waitFor(() => expect(replace).toHaveBeenCalledExactlyOnceWith(`/${locale}/dashboard`));
      expect(push).not.toHaveBeenCalled();
    });
  });

  describe.each([
    ['Skip Setup', t.skip, `/${locale}/dashboard`],
    ['Back', t.back, `/${locale}/welcome?project=p-1`],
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
      await rename(user);

      await user.click(control());
      await screen.findByRole('dialog', { name: t.dialog });
      await user.click(screen.getByRole('button', { name: t.stay }));

      await waitFor(() => expect(dialog()).toBeNull());
      expect(nameInput()).toHaveValue('Health Plan X');
      expect(push).not.toHaveBeenCalled();
    });

    it('opens its page by one push after Discard, with no request (AC-6)', async () => {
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

describe.each(['en', 'uk'] as const)(
  'ReviewProjectStep carrying the Goal in %s (US-06-15-web AC-7)',
  (locale) => {
    const t = TEXTS[locale];
    const submit = () => screen.getByRole('button', { name: new RegExp(`^${t.submit}`) });
    const entryHref = `/${locale}/onboarding/project?project=p-1&goal=g-1`;

    it('links Back to Welcome with the project and the goal (AC-7)', () => {
      renderStep(locale, 'g-1');

      expect(screen.getByRole('link', { name: t.back })).toHaveAttribute(
        'href',
        `/${locale}/welcome?project=p-1&goal=g-1`,
      );
    });

    it('marks the entry with the goal and pushes step 2 in edit mode on an untouched save (AC-7)', async () => {
      const replaceState = vi.spyOn(window.history, 'replaceState');
      const { user } = renderStep(locale, 'g-1');

      await user.click(submit());

      await waitFor(() =>
        expect(push).toHaveBeenCalledExactlyOnceWith(
          `/${locale}/onboarding/goal?project=p-1&goal=g-1`,
        ),
      );
      expect(replaceState).toHaveBeenCalledExactlyOnceWith({ _N: true }, '', entryHref);
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('marks and pushes the same after a PATCH (AC-7)', async () => {
      const replaceState = vi.spyOn(window.history, 'replaceState');
      fetchMock.mockResolvedValue(bff(200, { id: 'p-1' }));
      const { user } = renderStep(locale, 'g-1');
      await user.clear(screen.getByRole('textbox', { name: t.name }));
      await user.type(screen.getByRole('textbox', { name: t.name }), 'Health Plan X');

      await user.click(submit());

      await waitFor(() =>
        expect(push).toHaveBeenCalledExactlyOnceWith(
          `/${locale}/onboarding/goal?project=p-1&goal=g-1`,
        ),
      );
      expect(replaceState).toHaveBeenCalledExactlyOnceWith({ _N: true }, '', entryHref);
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });
  },
);
