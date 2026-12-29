import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { getMessages, I18nProvider, type Locale } from '@/features/i18n';
import { GOOGLE_BUTTON_ID } from '../../constants';
import { browserTimeZone } from '../../utils/browser-time-zone';
import { LeaveGuardProvider } from '@/providers/leave-guard-provider';
import { GoogleSignIn } from './index';
import { RegisterForm } from '../register-form';
import { SignInForm } from '../sign-in-form';

const assign = vi.fn();
const TEXT = {
  en: {
    button: 'Continue with Google',
    redirecting: /Signing in with Google…/,
    or: 'or',
    consent: /By continuing with Google, you agree to the/,
  },
  uk: {
    button: 'Продовжити з Google',
    redirecting: /Вхід через Google…/,
    or: 'або',
    consent: /Продовжуючи з Google, ви погоджуєтеся з/,
  },
} as const;

function renderGoogle(ui: ReactNode, locale: Locale = 'en') {
  return render(
    <I18nProvider locale={locale} messages={getMessages(locale)}>
      <LeaveGuardProvider>
        <QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>
      </LeaveGuardProvider>
    </I18nProvider>,
  );
}

const googleButton = (locale: Locale = 'en') =>
  screen.getByRole('button', { name: TEXT[locale].button });
const divider = (locale: Locale = 'en') => screen.getByText(TEXT[locale].or);
const consentLine = (locale: Locale = 'en') => screen.getByText(TEXT[locale].consent);
const emailInput = (locale: Locale = 'en') =>
  screen.getByRole('textbox', { name: getMessages(locale).auth.signIn.email });
const submitButton = () => screen.getByRole('button', { name: 'Sign In' });
const startPath = (call = 0) =>
  new URL(String(assign.mock.calls[call]?.[0]), 'http://internal.invalid');

const isBefore = (first: Element, second: Element) =>
  Boolean(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING);

beforeEach(() => {
  assign.mockReset();
  vi.stubGlobal('location', { ...window.location, assign });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('GoogleSignIn layout (AC-1)', () => {
  it.each(['en', 'uk'] as const)(
    'shows the button, the divider and then the email path in %s (AC-1)',
    (locale) => {
      renderGoogle(
        <GoogleSignIn from="login">
          <SignInForm />
        </GoogleSignIn>,
        locale,
      );

      expect(isBefore(googleButton(locale), divider(locale))).toBe(true);
      expect(isBefore(divider(locale), emailInput(locale))).toBe(true);
      expect(screen.queryByText(TEXT[locale].consent)).toBeNull();
    },
  );

  it.each(['en', 'uk'] as const)(
    'shows the consent line between the button and the divider on Registration in %s, keeping the form checkbox (AC-1)',
    (locale) => {
      renderGoogle(
        <GoogleSignIn from="register">
          <RegisterForm />
        </GoogleSignIn>,
        locale,
      );

      expect(isBefore(googleButton(locale), consentLine(locale))).toBe(true);
      expect(isBefore(consentLine(locale), divider(locale))).toBe(true);
      // The full name field is the form's first control, so the divider precedes the whole form.
      const fullName = screen.getByRole('textbox', {
        name: new RegExp(`^${getMessages(locale).auth.register.fullName}`),
      });
      expect(isBefore(divider(locale), fullName)).toBe(true);
      expect(screen.getByRole('checkbox')).toBeInTheDocument();
    },
  );

  it.each(['en', 'uk'] as const)(
    'links the consent line to Terms and Privacy in a new tab in %s (AC-1)',
    (locale) => {
      const { register } = getMessages(locale).auth;
      renderGoogle(
        <GoogleSignIn from="register">
          <RegisterForm />
        </GoogleSignIn>,
        locale,
      );

      const line = within(consentLine(locale));
      const terms = line.getByRole('link', { name: new RegExp(`^${register.consentTerms}`) });
      const privacy = line.getByRole('link', { name: new RegExp(`^${register.consentPrivacy}`) });
      expect(terms).toHaveAttribute('href', `/${locale}/terms`);
      expect(privacy).toHaveAttribute('href', `/${locale}/privacy`);
      for (const link of [terms, privacy]) {
        expect(link).toHaveAttribute('target', '_blank');
        expect(link).toHaveAccessibleName(
          new RegExp(register.opensInNewTab.replace(/[()]/g, '\\$&')),
        );
      }
      expect(consentLine(locale)).toHaveTextContent(register.consentBetween);
    },
  );

  it('shows no consent line on Session Expired (AC-1)', () => {
    renderGoogle(
      <GoogleSignIn from="session-expired" reason="replaced">
        <button type="button">Log in with Email</button>
      </GoogleSignIn>,
    );

    expect(googleButton()).toBeInTheDocument();
    expect(screen.queryByText(TEXT.en.consent)).toBeNull();
    expect(
      isBefore(googleButton(), screen.getByRole('button', { name: 'Log in with Email' })),
    ).toBe(true);
  });

  it('shows the Google "G" as a decorative image (AC-1)', () => {
    const { container } = renderGoogle(
      <GoogleSignIn from="login">
        <SignInForm />
      </GoogleSignIn>,
    );

    const logo = container.querySelector('img');
    expect(logo).not.toBeNull();
    expect(logo).toHaveAttribute('alt', '');
    expect(logo?.getAttribute('src')).toContain('google-g.svg');
    expect(googleButton()).toContainElement(logo as HTMLElement);
    expect(googleButton()).toHaveAttribute('id', GOOGLE_BUTTON_ID);
    expect(googleButton()).toHaveAttribute('type', 'button');
  });

  it('hides the divider lines from assistive technology and names the divider by its text (AC-1)', () => {
    renderGoogle(
      <GoogleSignIn from="login">
        <SignInForm />
      </GoogleSignIn>,
    );

    const box = divider().closest('.w-full') as HTMLElement;
    expect(box).not.toBeNull();
    expect(box.querySelectorAll('[aria-hidden="true"]')).toHaveLength(2);
  });

  // jsdom cannot measure layout, so the 360 px no-scroll rule (NFR-006) is asserted through the
  // classes that prevent overflow; a manual 360 px check is listed in plan "Checks" (F9).
  it('keeps the button, the consent line and the divider full width, and the fieldset shrinkable (AC-1, NFR-006)', () => {
    const { container } = renderGoogle(
      <GoogleSignIn from="register">
        <RegisterForm />
      </GoogleSignIn>,
    );

    expect(googleButton()).toHaveClass('w-full');
    expect(consentLine()).toHaveClass('w-full');
    expect(divider().closest('.w-full')).not.toBeNull();
    expect(container.querySelector('fieldset')).toHaveClass('min-w-0');
  });
});

describe('GoogleSignIn redirecting (AC-2)', () => {
  it.each(['en', 'uk'] as const)(
    'shows the loading label, a busy disabled button and starts one full-page navigation in %s (AC-2)',
    async (locale) => {
      const user = userEvent.setup();
      renderGoogle(
        <GoogleSignIn from="login">
          <SignInForm />
        </GoogleSignIn>,
        locale,
      );

      await user.click(googleButton(locale));

      const busy = screen.getByRole('button', { name: TEXT[locale].redirecting });
      expect(busy).toBeDisabled();
      expect(busy).toHaveAttribute('aria-busy', 'true');
      expect(within(busy).getByText(getMessages(locale).common.loading)).toBeInTheDocument();
      expect(assign).toHaveBeenCalledTimes(1);
      const url = startPath();
      expect(url.pathname).toBe('/api/auth/google/start');
      expect(Object.fromEntries(url.searchParams)).toMatchObject({ from: 'login', locale });
      expect(url.searchParams.get('timeZone')).toBe(browserTimeZone() ?? null);
    },
  );

  it('disables the email path but keeps the typed values (AC-2)', async () => {
    const user = userEvent.setup();
    renderGoogle(
      <GoogleSignIn from="login">
        <SignInForm />
      </GoogleSignIn>,
    );
    await user.type(emailInput(), 'a@b.c');

    await user.click(googleButton());

    expect(submitButton()).toBeDisabled();
    expect(emailInput()).toHaveValue('a@b.c');
  });

  it('sends one navigation for a double click (AC-2)', async () => {
    const user = userEvent.setup();
    renderGoogle(
      <GoogleSignIn from="login">
        <SignInForm />
      </GoogleSignIn>,
    );

    await user.dblClick(googleButton());

    expect(assign).toHaveBeenCalledTimes(1);
  });

  it.each([['{Enter}'], [' ']])('starts the flow with the %j key (AC-2)', async (key) => {
    const user = userEvent.setup();
    renderGoogle(
      <GoogleSignIn from="login">
        <SignInForm />
      </GoogleSignIn>,
    );

    await user.tab();
    expect(googleButton()).toHaveFocus();
    await user.keyboard(key);

    expect(assign).toHaveBeenCalledTimes(1);
  });

  it('carries the origin, reason and returnTo of Session Expired in the start path (AC-2)', async () => {
    const user = userEvent.setup();
    renderGoogle(
      <GoogleSignIn from="session-expired" reason="replaced" returnTo="/en/goals?x=1">
        <button type="button">Log in with Email</button>
      </GoogleSignIn>,
    );

    await user.click(googleButton());

    expect(Object.fromEntries(startPath().searchParams)).toMatchObject({
      from: 'session-expired',
      reason: 'replaced',
      returnTo: '/en/goals?x=1',
    });
    expect(screen.getByRole('button', { name: 'Log in with Email' })).toBeDisabled();
  });

  it('enables the button and the email path again when the page is restored from the bfcache (AC-2)', async () => {
    const user = userEvent.setup();
    renderGoogle(
      <GoogleSignIn from="login">
        <SignInForm />
      </GoogleSignIn>,
    );
    await user.click(googleButton());

    act(() => {
      window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true }));
    });

    expect(googleButton()).toBeEnabled();
    expect(submitButton()).toBeEnabled();
  });

  it('puts only display data in the start path, never a secret (AC-6)', async () => {
    const user = userEvent.setup();
    renderGoogle(
      <GoogleSignIn from="session-expired" reason="expired" returnTo="/en/goals">
        <SignInForm />
      </GoogleSignIn>,
    );

    await user.click(googleButton());

    const keys = [...startPath().searchParams.keys()];
    expect(
      keys.every((key) => ['from', 'locale', 'timeZone', 'reason', 'returnTo'].includes(key)),
    ).toBe(true);
    expect(window.localStorage).toHaveLength(0);
    expect(window.sessionStorage).toHaveLength(0);
  });
});
