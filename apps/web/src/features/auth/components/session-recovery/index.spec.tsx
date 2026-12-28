import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Suspense } from 'react';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/toaster';
import { getMessages, I18nProvider, type Locale } from '@/features/i18n';
import { SessionRecovery } from './index';
import { LeaveGuardProvider } from '@/providers/leave-guard-provider';

const replace = vi.fn();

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
        <LeaveGuardProvider>
          <QueryClientProvider client={client}>
            <Suspense fallback={null}>
              <SessionRecovery query={Promise.resolve(query)} />
            </Suspense>
          </QueryClientProvider>
          <Toaster />
        </LeaveGuardProvider>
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

const GOOGLE_BUTTON = { en: 'Continue with Google', uk: 'Продовжити з Google' };
const googleButton = (locale: Locale = 'en') =>
  screen.getByRole('button', { name: GOOGLE_BUTTON[locale] });

describe('SessionRecovery initial state (AC-2)', () => {
  // US-01-11-web AC-1: Google is now the first control; it has no consent line and no link.
  it.each([['en'], ['uk']] as const)(
    'offers the Google button, then only the Log in with Email button in %s, no link, no consent line (AC-2, US-01-11-web AC-1)',
    async (locale) => {
      await renderRecovery({}, locale);

      const email = await openButton(locale);
      expect(googleButton(locale)).toBeInTheDocument();
      expect(screen.getAllByRole('button')).toHaveLength(2);
      expect(screen.queryAllByRole('link')).toHaveLength(0);
      expect(screen.queryByText(/By continuing with Google|Продовжуючи з Google/)).toBeNull();
      expect(
        googleButton(locale).compareDocumentPosition(email) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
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

    // Tab order: Google button, then Log in with Email (US-01-11-web AC-1).
    await user.tab();
    await user.tab();
    expect(screen.getByRole('button', { name: OPEN_BUTTON.en })).toHaveFocus();
    await user.keyboard('{Enter}');

    expect(screen.queryByRole('button', { name: OPEN_BUTTON.en })).toBeNull();
    await waitFor(() => expect(emailInput()).toHaveFocus());
  });
});

/** Per group: the Google group takes its own copy of `location` after changing the URL. */
const stubLocation = () => vi.stubGlobal('location', { ...window.location, replace });

describe('SessionRecovery destination (AC-3, AC-4)', () => {
  beforeEach(stubLocation);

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
  beforeEach(stubLocation);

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

describe('SessionRecovery Continue with Google (US-01-11-web AC-1, AC-2, AC-4, AC-5)', () => {
  const assign = vi.fn();
  const startUrl = () => new URL(String(assign.mock.calls[0]?.[0]), 'http://internal.invalid');

  beforeEach(() => {
    assign.mockReset();
    window.history.replaceState(null, '', '/en/session-expired');
    vi.stubGlobal('location', { ...window.location, assign });
  });

  it('starts the flow from Session Expired with its reason and returnTo, and disables Log in with Email (AC-2)', async () => {
    const user = userEvent.setup();
    await renderRecovery({ reason: 'replaced', returnTo: '/en/goals?x=1' });

    await user.click(googleButton());

    expect(assign).toHaveBeenCalledTimes(1);
    expect(startUrl().pathname).toBe('/api/auth/google/start');
    expect(Object.fromEntries(startUrl().searchParams)).toMatchObject({
      from: 'session-expired',
      locale: 'en',
      reason: 'replaced',
      returnTo: '/en/goals?x=1',
    });
    expect(await screen.findByRole('button', { name: OPEN_BUTTON.en })).toBeDisabled();
    expect(screen.getByRole('button', { name: /Signing in with Google…/ })).toBeDisabled();
  });

  it('disables the opened sign-in form while redirecting and keeps its typed values (AC-2)', async () => {
    const user = userEvent.setup();
    await renderRecovery();
    await user.click(await openButton());
    await user.type(emailInput(), 'a@b.c');

    await user.click(googleButton());

    expect(screen.getByRole('button', { name: 'Sign In' })).toBeDisabled();
    expect(emailInput()).toHaveValue('a@b.c');
  });

  it('shows the failed alert above the Google button, keeps the reason text and closes the email path (AC-4)', async () => {
    await renderRecovery({ reason: 'replaced', 'google-error': 'failed' });

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent("Couldn't sign in with Google. Try again or use your email.");
    expect(
      alert.compareDocumentPosition(googleButton()) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(screen.getByText(REPLACED.en)).toBeInTheDocument();
    expect(await openButton()).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Email' })).toBeNull();
  });

  it('shows the rate-limited alert without a number (AC-5)', async () => {
    await renderRecovery({ 'google-error': 'rate-limited' });

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Too many sign-in attempts.');
    expect(alert).toHaveTextContent('Please wait a moment before trying again.');
    expect(alert.textContent).not.toMatch(/\d/);
  });

  it('dismisses the alert with focus on the Google button and keeps the URL parameters (AC-4)', async () => {
    const user = userEvent.setup();
    window.history.replaceState(
      null,
      '',
      '/en/session-expired?reason=replaced&returnTo=%2Fen%2Fgoals&google-error=failed',
    );
    await renderRecovery({ reason: 'replaced', returnTo: '/en/goals', 'google-error': 'failed' });

    await user.click(within(screen.getByRole('alert')).getByRole('button', { name: 'Close' }));

    expect(screen.queryByRole('alert')).toBeNull();
    expect(googleButton()).toHaveFocus();
    // `location` is stubbed with a snapshot in beforeEach; `document.URL` reads the live URL.
    expect(Object.fromEntries(new URL(document.URL).searchParams)).toEqual({
      reason: 'replaced',
      returnTo: '/en/goals',
    });
  });
});
