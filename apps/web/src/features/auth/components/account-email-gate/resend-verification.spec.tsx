import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/toaster';
import { getMessages, I18nProvider, type Locale } from '@/features/i18n';
import { ResendVerification } from './resend-verification';
import { LeaveGuardProvider } from '@/providers/leave-guard-provider';

const original = window.location;
const replace = vi.fn();
const refresh = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh }) }));

const fetchMock = vi.fn<typeof fetch>();
const EMAIL = 'olena@example.com';
const TEXT = {
  en: {
    label: 'Resend verification email',
    waiting: (seconds: number) => `Resend verification email (${seconds}s)`,
    hint: 'You can resend in 60 seconds.',
    sent: `A new verification link is on its way to ${EMAIL}.`,
    wait: 'Please wait before requesting another email.',
    unexpected: 'Something went wrong. Please try again.',
  },
  uk: {
    label: 'Надіслати лист для підтвердження ще раз',
    waiting: (seconds: number) => `Надіслати лист для підтвердження ще раз (${seconds} с)`,
    hint: 'Надіслати повторно можна через 60 секунд.',
    sent: `Нове посилання для підтвердження вже надсилається на ${EMAIL}.`,
    wait: 'Зачекайте, перш ніж запитувати ще один лист.',
    unexpected: getMessages('uk').errors.unexpected,
  },
} as const;

function renderResend(locale: Locale = 'en') {
  const client = new QueryClient();
  return render(
    <I18nProvider locale={locale} messages={getMessages(locale)}>
      <LeaveGuardProvider>
        <QueryClientProvider client={client}>
          <ResendVerification email={EMAIL} />
        </QueryClientProvider>
        <Toaster />
      </LeaveGuardProvider>
    </I18nProvider>,
  );
}

const button = (name: string = TEXT.en.label) => screen.getByRole('button', { name });
const statusLine = () => screen.getByRole('status');
const toastRegion = (locale: Locale = 'en') =>
  screen.getByRole('region', { name: getMessages(locale).toast.region });
const toastText = (text: string | RegExp, locale: Locale = 'en') =>
  within(toastRegion(locale)).findByText(text);
const bff = (status: number, body?: unknown, headers: Record<string, string> = {}) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status, headers });
const lastCall = () => fetchMock.mock.calls.at(-1) as [string, RequestInit];

beforeEach(() => {
  fetchMock.mockReset();
  replace.mockReset();
  refresh.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  Object.defineProperty(window, 'location', {
    configurable: true,
    value: { pathname: '/en/account', search: '', replace },
  });
});
afterEach(async () => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  Object.defineProperty(window, 'location', { configurable: true, value: original });
  act(() => {
    toast.dismiss();
  });
  await waitFor(() => expect(toast.getToasts()).toHaveLength(0));
});

describe('ResendVerification idle (AC-2)', () => {
  it.each(['en', 'uk'] as const)(
    'shows an enabled button, the hint linked by aria-describedby and an empty status in %s',
    (locale) => {
      renderResend(locale);

      const resend = button(TEXT[locale].label);
      expect(resend).toHaveAttribute('type', 'button');
      expect(resend).not.toHaveAttribute('aria-disabled');
      expect(resend).not.toHaveAttribute('aria-busy');
      expect(resend).not.toHaveAttribute('aria-label');
      const hint = screen.getByText(TEXT[locale].hint);
      expect(resend.getAttribute('aria-describedby')).toBe(hint.id);
      expect(hint.id).not.toBe('');
      expect(statusLine()).toBeEmptyDOMElement();
    },
  );
});

describe('ResendVerification request (AC-2, AC-6)', () => {
  it.each(['en', 'uk'] as const)(
    'posts the %s locale to the same-origin BFF route',
    async (locale) => {
      fetchMock.mockImplementation(async () => bff(204));
      const user = userEvent.setup();
      renderResend(locale);

      await user.click(button(TEXT[locale].label));

      await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
      const [url, init] = lastCall();
      expect(url).toBe('/api/account/verification-email');
      expect(init.method).toBe('POST');
      expect(JSON.parse(init.body as string)).toEqual({ locale });
      expect(new Headers(init.headers).get('content-type')).toBe('application/json');
      expect(init).not.toHaveProperty('mode');
    },
  );
});

describe('ResendVerification pending (AC-2)', () => {
  const LOADING = { en: 'Loading…', uk: 'Завантаження…' } as const;

  it.each(['en', 'uk'] as const)(
    'is aria-disabled and busy, never natively disabled, shows a spinner and keeps label and focus in %s',
    async (locale) => {
      fetchMock.mockReturnValue(new Promise(() => {}));
      const user = userEvent.setup();
      renderResend(locale);
      const resend = button(TEXT[locale].label); // captured: the pending name adds "Loading…"

      await user.click(resend);

      await waitFor(() => expect(resend).toHaveAttribute('aria-busy', 'true'));
      expect(resend).toHaveAttribute('aria-disabled', 'true');
      expect(resend).not.toHaveAttribute('disabled');
      expect(resend).toHaveTextContent(TEXT[locale].label);
      expect(resend).toHaveFocus();
      expect(resend.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
      expect(within(resend).getByText(LOADING[locale])).toHaveClass('sr-only');
    },
  );

  it.each(['en', 'uk'] as const)(
    'reads "Loading…" as part of the accessible name and sets no aria-label while pending in %s',
    async (locale) => {
      fetchMock.mockReturnValue(new Promise(() => {}));
      const user = userEvent.setup();
      renderResend(locale);
      const resend = button(TEXT[locale].label);

      await user.click(resend);

      await waitFor(() => expect(resend).toHaveAttribute('aria-busy', 'true'));
      expect(resend).not.toHaveAttribute('aria-label');
      expect(resend).toHaveAccessibleName(
        new RegExp(`^${TEXT[locale].label}\\s?${LOADING[locale]}$`),
      );
      expect(screen.getByRole('button', { name: new RegExp(LOADING[locale]) })).toBe(resend);
    },
  );

  it('keeps the disabled look and swallows the pointer through the class list (a11y 10a)', () => {
    renderResend();

    expect(button()).toHaveClass('aria-disabled:opacity-60', 'aria-disabled:pointer-events-none');
  });

  it('sends one request for a second click and for Enter while pending', async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    const user = userEvent.setup();
    renderResend();
    const resend = button(); // captured: the pending name adds "Loading…"

    await user.click(resend);
    await user.click(resend);
    await user.keyboard('{Enter}');

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe('ResendVerification countdown (AC-3)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });
  // jsdom's rendering loop must run under fake timers before the real ones return (sign-in spec).
  afterEach(async () => {
    await act(() => vi.advanceTimersByTimeAsync(50));
  });

  const tick = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
  const setup = () => userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

  it.each(['en', 'uk'] as const)(
    'after a 204 shows the sent line and a 60 second countdown with a constant accessible name in %s',
    async (locale) => {
      fetchMock.mockImplementation(async () => bff(204));
      const user = setup();
      renderResend(locale);

      await user.click(button(TEXT[locale].label));

      await waitFor(() => expect(statusLine()).toHaveTextContent(TEXT[locale].sent));
      const waiting = button(TEXT[locale].label); // aria-label stays the constant name
      expect(waiting).toHaveAttribute('aria-label', TEXT[locale].label);
      expect(waiting).toHaveAttribute('aria-disabled', 'true');
      expect(waiting).toHaveTextContent(TEXT[locale].waiting(60));
      expect(waiting).toHaveFocus();
      await tick(1000);
      expect(button(TEXT[locale].label)).toHaveTextContent(TEXT[locale].waiting(59));
    },
  );

  it('sends nothing for a press while waiting (AC-3)', async () => {
    fetchMock.mockImplementation(async () => bff(204));
    const user = setup();
    renderResend();
    await user.click(button());
    await waitFor(() => expect(statusLine()).toHaveTextContent(TEXT.en.sent));

    await user.click(button());
    await user.keyboard('{Enter}');
    await tick(5000);
    await user.click(button());

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('enables the button again after 60 s, clears the sent line and keeps focus (AC-3)', async () => {
    fetchMock.mockImplementation(async () => bff(204));
    const user = setup();
    renderResend();
    await user.click(button());
    await waitFor(() => expect(statusLine()).toHaveTextContent(TEXT.en.sent));

    await tick(60_000);

    const resend = button();
    expect(resend).not.toHaveAttribute('aria-disabled');
    expect(resend).not.toHaveAttribute('aria-label');
    expect(resend).toHaveTextContent(TEXT.en.label);
    expect(resend).not.toHaveTextContent('(');
    expect(statusLine()).toBeEmptyDOMElement();
    expect(resend).toHaveFocus();
    await user.click(resend);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
  });

  it.each(['en', 'uk'] as const)(
    'counts down from Retry-After after a 429 with a number-free warning toast and no sent line in %s',
    async (locale) => {
      fetchMock.mockImplementation(async () =>
        bff(429, { code: 'rate_limited' }, { 'Retry-After': '5' }),
      );
      const user = setup();
      renderResend(locale);

      await user.click(button(TEXT[locale].label));

      await toastText(TEXT[locale].wait, locale);
      expect(toastRegion(locale).textContent).not.toMatch(/\d/);
      expect(button(TEXT[locale].label)).toHaveTextContent(TEXT[locale].waiting(5));
      expect(button(TEXT[locale].label)).toHaveAttribute('aria-disabled', 'true');
      expect(statusLine()).toBeEmptyDOMElement();
      await tick(4000);
      expect(button(TEXT[locale].label)).toHaveTextContent(TEXT[locale].waiting(1));
      await tick(1000);
      expect(button(TEXT[locale].label)).not.toHaveAttribute('aria-disabled');
    },
  );

  it.each([
    ['is missing', undefined],
    ['is empty', ''],
    ['is zero', '0'],
    ['is a decimal', '1.5'],
    ['is not a number', 'soon'],
  ])(
    'shows the wait-unknown toast and keeps the button enabled when Retry-After %s (AC-3)',
    async (_name, value) => {
      fetchMock.mockResolvedValue(
        bff(429, { code: 'rate_limited' }, value === undefined ? {} : { 'Retry-After': value }),
      );
      const user = setup();
      renderResend();

      await user.click(button());

      await toastText(TEXT.en.wait);
      expect(
        within(toastRegion()).getByText('Please wait a moment before trying again.'),
      ).toBeVisible();
      expect(button()).not.toHaveAttribute('aria-disabled');
      expect(button()).toHaveTextContent(TEXT.en.label);
      expect(statusLine()).toBeEmptyDOMElement();
    },
  );
});

describe('ResendVerification unexpected failures (AC-2)', () => {
  it.each([
    [
      'a 500 unexpected',
      () => fetchMock.mockImplementation(async () => bff(500, { code: 'unexpected' })),
    ],
    ['a network error', () => fetchMock.mockRejectedValue(new TypeError('network'))],
    [
      'an unreadable body',
      () => fetchMock.mockResolvedValue(new Response('<html>', { status: 500 })),
    ],
    [
      'another code',
      () => fetchMock.mockImplementation(async () => bff(401, { code: 'invalid_credentials' })),
    ],
  ])(
    'shows the destructive toast and the button is usable at once after %s',
    async (_name, arrange) => {
      arrange();
      const user = userEvent.setup();
      renderResend();

      await user.click(button());

      await toastText(TEXT.en.unexpected);
      await waitFor(() => expect(button()).not.toHaveAttribute('aria-busy'));
      expect(button()).not.toHaveAttribute('aria-disabled');
      expect(statusLine()).toBeEmptyDOMElement();
      expect(replace).not.toHaveBeenCalled();
    },
  );

  it('sends again on the next press and replaces the toast instead of stacking (AC-2)', async () => {
    fetchMock.mockImplementation(async () => bff(500, { code: 'unexpected' }));
    const user = userEvent.setup();
    renderResend();

    await user.click(button());
    await toastText(TEXT.en.unexpected);
    await waitFor(() => expect(button()).not.toHaveAttribute('aria-busy'));
    await user.click(button());

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(button()).not.toHaveAttribute('aria-busy'));
    await waitFor(() => expect(toast.getToasts()).toHaveLength(1));
  });
});

describe('ResendVerification ended session (AC-6)', () => {
  it.each([
    ['session_expired', '/en/session-expired?reason=expired&returnTo=%2Fen%2Faccount'],
    ['session_invalid', '/en/session-expired?reason=replaced&returnTo=%2Fen%2Faccount'],
    ['session_missing', '/en/login'],
  ])('replaces the page for a 401 %s without a toast', async (code, target) => {
    fetchMock.mockImplementation(async () => bff(401, { code }));
    const user = userEvent.setup();
    renderResend();

    await user.click(button());

    await waitFor(() => expect(replace).toHaveBeenCalledExactlyOnceWith(target));
    expect(toast.getToasts()).toHaveLength(0);
  });

  it('treats a 401 with a non-session code as unexpected (AC-2)', async () => {
    fetchMock.mockImplementation(async () => bff(401, { code: 'unexpected' }));
    const user = userEvent.setup();
    renderResend();

    await user.click(button());

    await toastText(TEXT.en.unexpected);
    expect(replace).not.toHaveBeenCalled();
  });
});

describe('ResendVerification already verified (AC-2)', () => {
  it('refreshes the page data and shows the info toast without a redirect', async () => {
    fetchMock.mockImplementation(async () => bff(409, { code: 'email_already_verified' }));
    const user = userEvent.setup();
    renderResend();

    await user.click(button());

    await toastText('Your email is already verified.');
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(replace).not.toHaveBeenCalled();
    expect(statusLine()).toBeEmptyDOMElement();
  });
});
