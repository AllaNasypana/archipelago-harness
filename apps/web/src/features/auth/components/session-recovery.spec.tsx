import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Suspense } from 'react';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/toaster';
import { getMessages, I18nProvider, type Locale } from '@/features/i18n';
import { SessionRecovery } from './session-recovery';

const replace = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace }) }));

const fetchMock = vi.fn<typeof fetch>();

const EXPIRED = {
  en: 'Your session has ended due to inactivity or the 30-day limit. Please sign in again to continue.',
  uk: 'Вашу сесію завершено через неактивність або досягнення 30-денного ліміту. Увійдіть знову, щоб продовжити.',
};
const REPLACED = {
  en: 'Your session is no longer valid because you signed in on another device.',
  uk: 'Ваша сесія більше не дійсна, бо ви увійшли на іншому пристрої.',
};
const OPEN_BUTTON = { en: 'Log in with Email', uk: 'Увійти через електронну пошту' };

type Query = Record<string, string | string[] | undefined>;

// `use(promise)` resumes only inside an awaited act scope (React 19).
async function renderRecovery(query: Query = {}, locale: Locale = 'en') {
  const client = new QueryClient();
  await act(async () => {
    render(
      <I18nProvider locale={locale} messages={getMessages(locale)}>
        <QueryClientProvider client={client}>
          <Suspense fallback={null}>
            <SessionRecovery query={Promise.resolve(query)} />
          </Suspense>
        </QueryClientProvider>
        <Toaster />
      </I18nProvider>,
    );
  });
}

const openButton = (locale: Locale = 'en') =>
  screen.findByRole('button', { name: OPEN_BUTTON[locale] });
const emailInput = () => screen.getByRole('textbox', { name: 'Email' });
const passwordInput = () => screen.getByLabelText(/^Password/);

async function openAndFill(user: ReturnType<typeof userEvent.setup>) {
  await user.click(await openButton());
  await user.type(emailInput(), 'a@b.c');
  await user.type(passwordInput(), 'secret');
}

beforeEach(() => {
  fetchMock.mockReset();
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

describe('SessionRecovery reason text (AC-1)', () => {
  it.each([
    ['en', { reason: 'expired' }, EXPIRED.en],
    ['en', { reason: 'replaced' }, REPLACED.en],
    ['en', {}, EXPIRED.en],
    ['en', { reason: 'other' }, EXPIRED.en],
    ['en', { reason: ['replaced', 'replaced'] }, EXPIRED.en],
    ['uk', { reason: 'expired' }, EXPIRED.uk],
    ['uk', { reason: 'replaced' }, REPLACED.uk],
    ['uk', {}, EXPIRED.uk],
    ['uk', { reason: 'other' }, EXPIRED.uk],
  ] satisfies [Locale, Query, string][])(
    'shows the right paragraph in %s for %j (AC-1)',
    async (locale, query, expected) => {
      await renderRecovery(query, locale);

      expect(await screen.findByText(expected)).toBeInTheDocument();
    },
  );
});

describe('SessionRecovery initial state (AC-2)', () => {
  it.each([['en'], ['uk']] as const)(
    'offers only the Log in with Email button in %s, no link, no Google (AC-2)',
    async (locale) => {
      await renderRecovery({}, locale);

      expect(await openButton(locale)).toBeInTheDocument();
      expect(screen.getAllByRole('button')).toHaveLength(1);
      expect(screen.queryAllByRole('link')).toHaveLength(0);
      expect(screen.queryByText(/google/i)).toBeNull();
    },
  );

  it('reveals the form on click and focuses Email (AC-2)', async () => {
    const user = userEvent.setup();
    await renderRecovery();

    await user.click(await openButton());

    expect(screen.queryByRole('button', { name: OPEN_BUTTON.en })).toBeNull();
    expect(emailInput()).toBeInTheDocument();
    expect(passwordInput()).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sign In' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Forgot Password?' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Create one' })).toBeNull();
    expect(screen.queryByText("Don't have an account?")).toBeNull();
    await waitFor(() => expect(emailInput()).toHaveFocus());
  });

  it('reveals the form with the Enter key and focuses Email (AC-2)', async () => {
    const user = userEvent.setup();
    await renderRecovery();
    await openButton();

    await user.tab();
    await user.keyboard('{Enter}');

    expect(screen.queryByRole('button', { name: OPEN_BUTTON.en })).toBeNull();
    await waitFor(() => expect(emailInput()).toHaveFocus());
  });
});

describe('SessionRecovery destination (AC-3, AC-4)', () => {
  it('goes to returnTo with the current locale after sign-in (AC-3)', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
    const user = userEvent.setup();
    await renderRecovery({ returnTo: '/uk/goals?x=1' });

    await openAndFill(user);
    await user.click(screen.getByRole('button', { name: 'Sign In' }));

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/en/goals?x=1'));
  });

  it('goes to the Dashboard for an external returnTo (AC-4)', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
    const user = userEvent.setup();
    await renderRecovery({ returnTo: '//evil.example' });

    await openAndFill(user);
    await user.click(screen.getByRole('button', { name: 'Sign In' }));

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/en/dashboard'));
  });
});

describe('SessionRecovery submit lock (AC-5)', () => {
  it('shows "Signing In…" disabled and sends one request for a second Enter and click (AC-5)', async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    const user = userEvent.setup();
    await renderRecovery();
    await openAndFill(user);

    await user.keyboard('{Enter}');
    await user.keyboard('{Enter}');
    const button = await screen.findByRole('button', { name: /Signing In…/ });
    await user.click(button);

    expect(button).toBeDisabled();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('stays loading after a 204 (AC-5)', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
    const user = userEvent.setup();
    await renderRecovery();
    await openAndFill(user);

    await user.keyboard('{Enter}');

    await waitFor(() => expect(replace).toHaveBeenCalled());
    expect(screen.getByRole('button', { name: /Signing In…/ })).toBeDisabled();
  });
});
