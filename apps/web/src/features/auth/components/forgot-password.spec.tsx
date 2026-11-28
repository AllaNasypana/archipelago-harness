import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/toaster';
import { getMessages, I18nProvider, type Locale } from '@/features/i18n';
import { ForgotPassword } from './forgot-password';

const fetchMock = vi.fn<typeof fetch>();

const TEXT = {
  en: {
    heading: 'Forgot Password',
    email: 'Email',
    submit: 'Send Reset Link',
    back: 'Back to Login',
    inboxHeading: 'Check Your Inbox',
    inboxText: (email: string) =>
      `If an account exists for ${email}, we've sent a reset link. It expires in 30 minutes.`,
    resend: 'Resend',
    different: 'Use a different email',
  },
  uk: {
    heading: 'Забули пароль',
    email: 'Електронна пошта',
    submit: 'Надіслати посилання',
    back: 'Назад до входу',
    inboxHeading: 'Перевірте пошту',
    inboxText: (email: string) =>
      `Якщо для ${email} існує обліковий запис, ми надіслали посилання для скидання пароля. Воно дійсне 30 хвилин.`,
    resend: 'Надіслати ще раз',
    different: 'Використати іншу адресу',
  },
} as const;

function renderPage(locale: Locale = 'en') {
  return render(
    <I18nProvider locale={locale} messages={getMessages(locale)}>
      <QueryClientProvider client={new QueryClient()}>
        <ForgotPassword />
      </QueryClientProvider>
      <Toaster />
    </I18nProvider>,
  );
}

const bff = (status: number, body?: unknown, headers: Record<string, string> = {}) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status, headers });
const emailInput = (name: string = TEXT.en.email) => screen.getByRole('textbox', { name });
const submitButton = (name: string = TEXT.en.submit) => screen.getByRole('button', { name });
const heading = () => screen.getByRole('heading', { level: 1 });
const toastRegion = () => screen.getByRole('region', { name: 'Notifications' });
const bodyOf = (index: number) =>
  JSON.parse((fetchMock.mock.calls[index]?.[1] as RequestInit).body as string) as unknown;

type User = ReturnType<typeof userEvent.setup>;

async function reachInbox(user: User, email = 'a@b.c', locale: Locale = 'en') {
  await user.type(emailInput(TEXT[locale].email), email);
  await user.click(submitButton(TEXT[locale].submit));
  await screen.findByRole('heading', { level: 1, name: TEXT[locale].inboxHeading });
}

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(async () => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  act(() => {
    toast.dismiss();
  });
  await waitFor(() => expect(toast.getToasts()).toHaveLength(0));
});

describe('ForgotPassword form view (AC-1, AC-7)', () => {
  it.each(['en', 'uk'] as const)(
    'shows the heading, field, submit and Back to Login in %s',
    (locale) => {
      renderPage(locale);

      expect(heading()).toHaveTextContent(TEXT[locale].heading);
      expect(emailInput(TEXT[locale].email)).toHaveAttribute('type', 'text');
      expect(emailInput(TEXT[locale].email)).toHaveAttribute('inputmode', 'email');
      expect(emailInput(TEXT[locale].email)).toHaveValue('');
      expect(submitButton(TEXT[locale].submit)).toBeEnabled();
      expect(screen.getByRole('link', { name: TEXT[locale].back })).toHaveAttribute(
        'href',
        `/${locale}/login`,
      );
      expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    },
  );
});

describe('ForgotPassword Check Your Inbox (AC-1)', () => {
  it.each(['en', 'uk'] as const)(
    'shows the neutral view with the echoed email in %s and focuses the heading',
    async (locale) => {
      fetchMock.mockResolvedValue(bff(204));
      const user = userEvent.setup();
      renderPage(locale);

      await reachInbox(user, 'a@b.c', locale);

      expect(heading()).toHaveFocus();
      expect(screen.getByText(TEXT[locale].inboxText('a@b.c'))).toBeInTheDocument();
      expect(screen.getByRole('button', { name: TEXT[locale].resend })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: TEXT[locale].different })).toBeInTheDocument();
      expect(screen.getByRole('link', { name: TEXT[locale].back })).toHaveAttribute(
        'href',
        `/${locale}/login`,
      );
      expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
      expect(screen.queryByRole('textbox')).toBeNull();
    },
  );

  it('shows the same text for any email and the trimmed value (AC-1)', async () => {
    fetchMock.mockResolvedValue(bff(204));
    const user = userEvent.setup();
    renderPage();

    await reachInbox(user, '  other.person@example.org ');

    expect(screen.getByText(TEXT.en.inboxText('other.person@example.org'))).toBeInTheDocument();
    expect(bodyOf(0)).toEqual({ email: 'other.person@example.org', locale: 'en' });
  });

  it('keeps the email out of the URL and the storages, and a fresh render is empty (AC-1)', async () => {
    fetchMock.mockResolvedValue(bff(204));
    const user = userEvent.setup();
    const { unmount } = renderPage();
    const href = window.location.href;

    await reachInbox(user, 'a@b.c');

    expect(window.location.href).toBe(href);
    expect(JSON.stringify({ ...localStorage })).not.toContain('a@b.c');
    expect(JSON.stringify({ ...sessionStorage })).not.toContain('a@b.c');
    unmount();
    renderPage();
    expect(heading()).toHaveTextContent(TEXT.en.heading);
    expect(emailInput()).toHaveValue('');
  });

  it('returns to the form with the email kept and the field focused (AC-1)', async () => {
    fetchMock.mockResolvedValue(bff(204));
    const user = userEvent.setup();
    renderPage();
    await reachInbox(user, 'a@b.c');

    await user.click(screen.getByRole('button', { name: TEXT.en.different }));

    expect(heading()).toHaveTextContent(TEXT.en.heading);
    expect(emailInput()).toHaveValue('a@b.c');
    await waitFor(() => expect(emailInput()).toHaveFocus());
  });
});

describe('ForgotPassword validation (AC-2)', () => {
  it.each([
    ['empty', ''],
    ['malformed', 'nope'],
    ['non-ASCII', "ім'я@приклад.укр"],
  ])('sends nothing for a %s email and shows the error under the field', async (_name, email) => {
    const user = userEvent.setup();
    renderPage();
    if (email) await user.type(emailInput(), email);

    await user.click(submitButton());

    expect(fetchMock).not.toHaveBeenCalled();
    expect(await screen.findByText('Enter a valid email address.')).toBeInTheDocument();
    expect(emailInput()).toHaveAttribute('aria-invalid', 'true');
  });

  it('shows max_length for a 255-unit address (AC-2)', async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(emailInput());
    await user.paste(`${'a'.repeat(255 - 1 - 'example.com'.length)}@example.com`);

    await user.click(submitButton());

    expect(fetchMock).not.toHaveBeenCalled();
    expect(await screen.findByText('This value is too long.')).toBeInTheDocument();
  });

  it('clears the error as soon as the field is edited (AC-2)', async () => {
    const user = userEvent.setup();
    renderPage();
    await user.type(emailInput(), 'nope');
    await user.click(submitButton());
    await screen.findByText('Enter a valid email address.');

    await user.type(emailInput(), 'x');

    expect(screen.queryByText('Enter a valid email address.')).toBeNull();
    expect(emailInput()).not.toHaveAttribute('aria-invalid', 'true');
  });

  it('shows the text of a server validation_failed code and focuses the field (AC-2)', async () => {
    fetchMock.mockResolvedValue(
      bff(400, { code: 'validation_failed', fieldErrors: { email: ['max_length'] } }),
    );
    const user = userEvent.setup();
    renderPage();
    await user.type(emailInput(), 'a@b.c');

    await user.click(submitButton());

    expect(await screen.findByText('This value is too long.')).toBeInTheDocument();
    await waitFor(() => expect(emailInput()).toHaveFocus());
  });

  it('shows the unexpected text for an unknown server code (AC-2)', async () => {
    fetchMock.mockResolvedValue(
      bff(400, { code: 'validation_failed', fieldErrors: { email: ['brand_new_code'] } }),
    );
    const user = userEvent.setup();
    renderPage();
    await user.type(emailInput(), 'a@b.c');

    await user.click(submitButton());

    expect(await screen.findByText('Something went wrong. Please try again.')).toBeInTheDocument();
  });
});

describe('ForgotPassword submit failures (AC-3, AC-4)', () => {
  it('shows an error toast and no inline alert for a 500, keeps the email (AC-3)', async () => {
    fetchMock.mockResolvedValue(bff(500, { code: 'unexpected' }));
    const user = userEvent.setup();
    const { container } = renderPage();
    await user.type(emailInput(), 'a@b.c');

    await user.click(submitButton());

    expect(
      await within(toastRegion()).findByText('Something went wrong. Please try again.'),
    ).toBeInTheDocument();
    expect(within(container.querySelector('form') as HTMLElement).queryByRole('alert')).toBeNull();
    expect(emailInput()).toHaveValue('a@b.c');
    expect(submitButton()).toBeEnabled();
  });

  it('shows "Send Reset Link (Ns)" with a constant name while rate limited (AC-3)', async () => {
    fetchMock.mockResolvedValue(bff(429, { code: 'rate_limited' }, { 'Retry-After': '30' }));
    const user = userEvent.setup();
    renderPage();
    await user.type(emailInput(), 'a@b.c');

    await user.click(submitButton());

    expect(await within(toastRegion()).findByText('Too many reset requests.')).toBeInTheDocument();
    const waiting = await screen.findByRole('button', { name: TEXT.en.submit });
    expect(waiting).toHaveTextContent('Send Reset Link (30s)');
    expect(waiting).toBeDisabled();
    await user.click(waiting);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('shows the loading label while pending and sends once for a second click and Enter (AC-4)', async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    const user = userEvent.setup();
    renderPage();
    await user.type(emailInput(), 'a@b.c');

    await user.click(submitButton());

    const pending = await screen.findByRole('button', { name: /Sending Reset Link…/ });
    expect(pending).toHaveAttribute('aria-busy', 'true');
    await user.click(pending);
    await user.type(emailInput(), '{Enter}');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe('ForgotPassword Resend (AC-4, AC-5, AC-6)', () => {
  /** Real time until the inbox shows; then only the countdown clock is faked. */
  async function inboxWithFakeClock(email = 'a@b.c') {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] });
    fetchMock.mockResolvedValue(bff(204));
    const user = userEvent.setup();
    renderPage();
    await reachInbox(user, email);
    return user;
  }
  const advance = (ms: number) =>
    act(async () => {
      await vi.advanceTimersByTimeAsync(ms);
    });
  const resend = () => screen.getByRole('button', { name: TEXT.en.resend });

  it('starts waiting with a constant name, aria-disabled, and ignores a click (AC-5)', async () => {
    const user = await inboxWithFakeClock();

    expect(resend()).toHaveTextContent('Resend (60s)');
    expect(resend()).toHaveAttribute('aria-disabled', 'true');
    await advance(5000);
    expect(resend()).toHaveTextContent('Resend (55s)');
    expect(resend()).toHaveAccessibleName('Resend');
    await user.click(resend());

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('after 60 s posts the same email, shows no toast and restarts the countdown (AC-5)', async () => {
    const user = await inboxWithFakeClock();
    await advance(61_000);
    expect(resend()).toHaveTextContent(/^Resend$/);
    expect(resend()).not.toHaveAttribute('aria-disabled');

    await user.click(resend());

    await waitFor(() => expect(resend()).toHaveTextContent('Resend (60s)'));
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(bodyOf(1)).toEqual({ email: 'a@b.c', locale: 'en' });
    expect(resend()).toHaveAttribute('aria-disabled', 'true');
    expect(screen.queryByText('We sent a new link.')).toBeNull();
    expect(toast.getToasts()).toHaveLength(0);
  });

  it('keeps focus on the pending Resend button with the loading name (AC-4)', async () => {
    const user = await inboxWithFakeClock();
    await advance(61_000);
    fetchMock.mockReturnValue(new Promise(() => {}));

    await user.click(resend());

    const pending = await screen.findByRole('button', { name: 'Resend Loading…' });
    expect(pending).toHaveAttribute('aria-busy', 'true');
    expect(pending).toHaveAttribute('aria-disabled', 'true');
    expect(pending).toHaveFocus();
    await user.click(pending);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it.each([
    ['a 429', () => bff(429, { code: 'rate_limited' }, { 'Retry-After': '45' })],
    ['a 500', () => bff(500, { code: 'unexpected' })],
  ])('keeps Check Your Inbox after %s (AC-6)', async (_name, reply) => {
    const user = await inboxWithFakeClock();
    await advance(61_000);
    fetchMock.mockImplementation(async () => reply());

    await user.click(resend());

    await within(toastRegion()).findByRole('listitem');
    expect(heading()).toHaveTextContent(TEXT.en.inboxHeading);
    expect(screen.getByText(TEXT.en.inboxText('a@b.c'))).toBeInTheDocument();
  });
});
