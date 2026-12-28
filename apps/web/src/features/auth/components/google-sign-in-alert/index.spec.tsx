import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Suspense } from 'react';
import { getMessages, I18nProvider, type Locale } from '@/features/i18n';
import { GOOGLE_BUTTON_ID } from '../../constants';
import { LeaveGuardProvider } from '@/providers/leave-guard-provider';
import { GoogleSignInAlert } from './index';
import { SignInForm } from '../sign-in-form';

type Query = Record<string, string | string[] | undefined>;

const TEXT = {
  en: {
    failed: "Couldn't sign in with Google. Try again or use your email.",
    close: 'Close',
    email: 'Email',
  },
  uk: {
    failed:
      'Не вдалося увійти через Google. Спробуйте ще раз або скористайтеся електронною поштою.',
    close: 'Закрити',
    email: 'Електронна пошта',
  },
} as const;

// `use(promise)` resumes only inside an awaited act scope (React 19). The alert reads the real
// `location`, so every test sets the URL it would have been redirected to.
async function renderAlert(query: Query, locale: Locale = 'en', url = '/en/login') {
  window.history.replaceState(null, '', url);
  await act(async () => {
    render(
      <I18nProvider locale={locale} messages={getMessages(locale)}>
        <LeaveGuardProvider>
          <QueryClientProvider client={new QueryClient()}>
            <Suspense fallback={null}>
              <GoogleSignInAlert query={Promise.resolve(query)} />
            </Suspense>
            <button type="button" id={GOOGLE_BUTTON_ID}>
              Stand-in Google button
            </button>
            <SignInForm />
          </QueryClientProvider>
        </LeaveGuardProvider>
      </I18nProvider>,
    );
  });
}

const alert = () => screen.queryByRole('alert');
const closeButton = (locale: Locale = 'en') =>
  within(screen.getByRole('alert')).getByRole('button', { name: TEXT[locale].close });
const params = () => Object.fromEntries(new URLSearchParams(window.location.search));

beforeEach(() => {
  window.history.replaceState(null, '', '/');
});

describe('GoogleSignInAlert failed (AC-4)', () => {
  it.each(['en', 'uk'] as const)('announces the destructive text in %s (AC-4)', async (locale) => {
    await renderAlert({ 'google-error': 'failed' }, locale, `/${locale}/login?google-error=failed`);

    expect(screen.getByRole('alert')).toHaveTextContent(TEXT[locale].failed);
    expect(closeButton(locale)).toBeInTheDocument();
  });

  it('renders above the Google button (AC-4)', async () => {
    await renderAlert({ 'google-error': 'failed' }, 'en', '/en/login?google-error=failed');

    const button = document.getElementById(GOOGLE_BUTTON_ID) as HTMLElement;
    expect(
      Boolean(
        screen.getByRole('alert').compareDocumentPosition(button) &
        Node.DOCUMENT_POSITION_FOLLOWING,
      ),
    ).toBe(true);
  });

  it.each([
    ['no google-error', {}],
    ['an unknown value', { 'google-error': 'other' }],
    ['an array', { 'google-error': ['failed', 'failed'] }],
    ['an empty value', { 'google-error': '' }],
  ])('renders nothing for %s (AC-4)', async (_name, query) => {
    await renderAlert(query);

    expect(alert()).toBeNull();
  });
});

describe('GoogleSignInAlert rate-limited (AC-5)', () => {
  it.each([
    ['en', 'Too many sign-in attempts.', 'Please wait a moment before trying again.'],
    [
      'uk',
      getMessages('uk').auth.signIn.rateLimitedTitle,
      getMessages('uk').auth.signIn.rateLimitedWaitUnknown,
    ],
  ] as const)(
    'shows the warning title and the wait-unknown text, with no number, in %s (AC-5)',
    async (locale, title, description) => {
      await renderAlert(
        { 'google-error': 'rate-limited' },
        locale,
        `/${locale}/login?google-error=rate-limited`,
      );

      const box = screen.getByRole('alert');
      expect(within(box).getByText(title)).toBeInTheDocument();
      expect(within(box).getByText(description)).toBeInTheDocument();
      expect(box.textContent).not.toMatch(/\d/);
      expect(closeButton(locale)).toBeInTheDocument();
    },
  );
});

describe('GoogleSignInAlert dismiss and URL (AC-4, AC-5)', () => {
  it('closes with a click and moves focus to the Google button (AC-4)', async () => {
    const user = userEvent.setup();
    await renderAlert({ 'google-error': 'failed' }, 'en', '/en/login?google-error=failed');

    await user.click(closeButton());

    expect(alert()).toBeNull();
    expect(document.getElementById(GOOGLE_BUTTON_ID)).toHaveFocus();
  });

  it('closes with the keyboard (AC-4)', async () => {
    const user = userEvent.setup();
    await renderAlert(
      { 'google-error': 'rate-limited' },
      'en',
      '/en/login?google-error=rate-limited',
    );

    closeButton().focus();
    await user.keyboard('{Enter}');

    expect(alert()).toBeNull();
    expect(document.getElementById(GOOGLE_BUTTON_ID)).toHaveFocus();
  });

  it('removes only google-error from the URL and keeps reason and returnTo (AC-4)', async () => {
    await renderAlert(
      { reason: 'replaced', returnTo: '/en/goals?x=1', 'google-error': 'failed' },
      'en',
      '/en/session-expired?reason=replaced&returnTo=%2Fen%2Fgoals%3Fx%3D1&google-error=failed',
    );

    expect(params()).toEqual({ reason: 'replaced', returnTo: '/en/goals?x=1' });
    expect(window.location.pathname).toBe('/en/session-expired');
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });

  it('leaves an empty query when google-error was the only parameter (AC-5)', async () => {
    await renderAlert(
      { 'google-error': 'rate-limited' },
      'en',
      '/en/register?google-error=rate-limited',
    );

    expect(window.location.search).toBe('');
    expect(window.location.pathname).toBe('/en/register');
  });

  it('leaves the URL alone when there is no alert (AC-4)', async () => {
    await renderAlert({ reason: 'replaced' }, 'en', '/en/session-expired?reason=replaced');

    expect(window.location.search).toBe('?reason=replaced');
  });

  it('never changes the email form: typed values stay when the alert is dismissed (AC-4)', async () => {
    const user = userEvent.setup();
    await renderAlert({ 'google-error': 'failed' }, 'en', '/en/login?google-error=failed');
    const email = screen.getByRole('textbox', { name: TEXT.en.email });
    await user.type(email, 'a@b.c');

    await user.click(closeButton());

    expect(email).toHaveValue('a@b.c');
    expect(email).toBeEnabled();
  });

  it('writes nothing to localStorage or sessionStorage (AC-4, AC-6)', async () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem');

    await renderAlert({ 'google-error': 'failed' }, 'en', '/en/login?google-error=failed');

    expect(setItem).not.toHaveBeenCalled();
    setItem.mockRestore();
  });
});
