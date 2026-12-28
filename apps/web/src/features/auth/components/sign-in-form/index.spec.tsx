import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/toaster';
import { getMessages, I18nProvider, type Locale } from '@/features/i18n';
import { LeaveGuardProvider } from '@/providers/leave-guard-provider';
import { SignInForm } from './index';

const replace = vi.fn();

const fetchMock = vi.fn<typeof fetch>();

function renderForm(locale: Locale = 'en') {
  const client = new QueryClient();
  return render(
    <I18nProvider locale={locale} messages={getMessages(locale)}>
      <LeaveGuardProvider>
        <QueryClientProvider client={client}>
          <SignInForm />
        </QueryClientProvider>
      </LeaveGuardProvider>
      <Toaster />
    </I18nProvider>,
  );
}

const bff = (status: number, body?: unknown, headers: Record<string, string> = {}) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status, headers });

const emailInput = (name = 'Email') => screen.getByRole('textbox', { name });
const passwordInput = (label: RegExp = /^Password/) => screen.getByLabelText(label);
const submitButton = (name: string | RegExp = 'Sign In') => screen.getByRole('button', { name });
const toastRegion = (name = 'Notifications') => screen.getByRole('region', { name });
const toastText = (text: string | RegExp, name?: string) =>
  within(toastRegion(name)).findByText(text);

/**
 * Records the element nodes added to the region whose text contains `text` (one per
 * announcement).
 */
function watchAnnouncements(region: Element, text: string) {
  const added: Element[] = [];
  const collect = (records: MutationRecord[]) =>
    records.forEach((record) =>
      record.addedNodes.forEach((node) => {
        if (node instanceof Element && node.textContent?.includes(text)) added.push(node);
      }),
    );
  const observer = new MutationObserver(collect);
  observer.observe(region, { childList: true, subtree: true });
  return {
    count: () => {
      collect(observer.takeRecords());
      return added.length;
    },
    stop: () => observer.disconnect(),
  };
}

async function fillAndSubmit(
  user: ReturnType<typeof userEvent.setup>,
  email = 'a@b.c',
  pass = 'secret',
) {
  await user.type(emailInput(), email);
  await user.type(passwordInput(), pass);
  await user.click(submitButton());
}

beforeEach(() => {
  fetchMock.mockReset();
  replace.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  vi.stubGlobal('location', { ...window.location, replace });
});
afterEach(async () => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  act(() => {
    toast.dismiss();
  });
  await waitFor(() => expect(toast.getToasts()).toHaveLength(0));
});

describe('SignInForm content (AC-1)', () => {
  it('shows the English fields, button and links (AC-1)', () => {
    renderForm('en');

    expect(emailInput()).toHaveAttribute('type', 'text');
    expect(emailInput()).toHaveAttribute('inputmode', 'email');
    expect(passwordInput()).toHaveAttribute('type', 'password');
    expect(submitButton()).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Forgot Password?' })).toHaveAttribute(
      'href',
      '/en/forgot-password',
    );
    expect(screen.getByText("Don't have an account?")).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Create one' })).toHaveAttribute(
      'href',
      '/en/register',
    );
  });

  it('shows the Ukrainian fields, button and links (AC-1)', () => {
    renderForm('uk');

    expect(emailInput('Електронна пошта')).toBeInTheDocument();
    expect(passwordInput(/^Пароль/)).toHaveAttribute('type', 'password');
    expect(submitButton('Увійти')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Забули пароль?' })).toHaveAttribute(
      'href',
      '/uk/forgot-password',
    );
    expect(screen.getByText('Немає облікового запису?')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Створити' })).toHaveAttribute('href', '/uk/register');
  });

  it('toggles the password with Show/Hide (AC-1)', async () => {
    const user = userEvent.setup();
    renderForm();

    await user.click(screen.getByRole('button', { name: 'Show password' }));
    expect(passwordInput()).toHaveAttribute('type', 'text');
    await user.click(screen.getByRole('button', { name: 'Hide password' }));
    expect(passwordInput()).toHaveAttribute('type', 'password');
  });

  it('has no Remember Me and no Google button (AC-1)', () => {
    renderForm();

    expect(screen.queryByRole('checkbox')).toBeNull();
    expect(screen.queryByText(/remember me/i)).toBeNull();
    expect(screen.queryByRole('button', { name: /google/i })).toBeNull();
  });

  it('has a polite Notifications region before any error (AC-1, AC-5)', () => {
    renderForm();

    const region = toastRegion();
    expect(region).toHaveAttribute('aria-live', 'polite');
    expect(screen.queryByRole('alert')).toBeNull();
    expect(toast.getToasts()).toHaveLength(0);
  });

  it('styles both links with the shared link utility (US-00-05-web AC-3)', () => {
    renderForm();

    ['Forgot Password?', 'Create one'].forEach((name) => {
      const link = screen.getByRole('link', { name });
      expect(link).toHaveClass('link');
      expect(link).not.toHaveClass('text-primary');
    });
  });
});

describe('SignInForm submit (AC-2)', () => {
  it('shows "Signing In…" disabled and sends one request for a second Enter and click (AC-2)', async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    const user = userEvent.setup();
    renderForm();

    await fillAndSubmit(user);
    await user.keyboard('{Enter}');
    await user.click(submitButton(/Signing In…/));

    expect(submitButton(/Signing In…/)).toBeDisabled();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('/api/auth/sign-in');
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body as string)).toEqual({ email: 'a@b.c', password: 'secret' });
  });

  it.each([
    ['en', '/en/dashboard'],
    ['uk', '/uk/dashboard'],
  ] as const)(
    'replaces the URL with %s dashboard on 204 and stays loading (US-08-13-web AC-1)',
    async (locale, target) => {
      fetchMock.mockResolvedValue(bff(204));
      const user = userEvent.setup();
      renderForm(locale);

      await user.type(emailInput(locale === 'en' ? 'Email' : 'Електронна пошта'), 'a@b.c');
      await user.type(passwordInput(locale === 'en' ? /^Password/ : /^Пароль/), 'secret');
      await user.click(submitButton(locale === 'en' ? 'Sign In' : 'Увійти'));

      await waitFor(() => expect(replace).toHaveBeenCalledWith(target));
      expect(replace).toHaveBeenCalledTimes(1);
      expect(
        screen.getByRole('button', { name: locale === 'en' ? /Signing In…/ : /Вхід…/ }),
      ).toBeDisabled();
    },
  );
});

describe('SignInForm invalid credentials (AC-4)', () => {
  it.each([
    ['en', 'Invalid email or password.'],
    ['uk', 'Неправильна електронна пошта або пароль.'],
  ] as const)(
    'shows the %s toast, keeps the email, clears and focuses the password (AC-4)',
    async (locale, text) => {
      fetchMock.mockResolvedValue(bff(401, { code: 'invalid_credentials' }));
      const user = userEvent.setup();
      renderForm(locale);

      await user.type(emailInput(locale === 'en' ? 'Email' : 'Електронна пошта'), 'a@b.c');
      await user.type(passwordInput(locale === 'en' ? /^Password/ : /^Пароль/), 'secret');
      await user.click(submitButton(locale === 'en' ? 'Sign In' : 'Увійти'));

      expect(
        await toastText(text, locale === 'en' ? 'Notifications' : 'Сповіщення'),
      ).toBeInTheDocument();
      expect(screen.queryByRole('alert')).toBeNull();
      expect(emailInput(locale === 'en' ? 'Email' : 'Електронна пошта')).toHaveValue('a@b.c');
      const password = passwordInput(locale === 'en' ? /^Password/ : /^Пароль/);
      expect(password).toHaveValue('');
      expect(password).toHaveFocus();
      expect(replace).not.toHaveBeenCalled();
    },
  );
});

describe('SignInForm rate limit (AC-6)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });
  // jsdom schedules its rendering loop (focus fix-up, animation frames) with the global
  // setInterval. Started under fake timers, that loop would be lost when the real timers return,
  // and later tests would never run an animation frame (sonner dismisses toasts in one). Let it
  // run first.
  afterEach(async () => {
    await act(() => vi.advanceTimersByTimeAsync(50));
  });

  const tick = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
  const tooMany = 'Too many sign-in attempts.';

  it('shows a warning toast without a number while the button counts down (AC-6)', async () => {
    fetchMock.mockResolvedValue(bff(429, { code: 'rate_limited' }, { 'Retry-After': '3' }));
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderForm();

    await fillAndSubmit(user);

    await toastText(tooMany);
    expect(toastRegion().textContent).not.toMatch(/\d/);
    expect(screen.queryByText('Please wait a moment before trying again.')).toBeNull();
    expect(submitButton()).toBeDisabled();
    expect(submitButton()).toHaveTextContent('Sign In (3s)');
    expect(emailInput()).toHaveValue('a@b.c');
    expect(passwordInput()).toHaveValue('');
    expect(passwordInput()).toHaveFocus();

    await tick(1000);
    expect(submitButton()).toBeDisabled();
    expect(submitButton()).toHaveTextContent('Sign In (2s)');
    await tick(1000);
    expect(submitButton()).toBeDisabled();
    expect(submitButton()).toHaveTextContent('Sign In (1s)');
    expect(toastRegion().textContent).not.toMatch(/\d/);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('sends nothing for Enter during the wait and leaves the same toast node (AC-6)', async () => {
    fetchMock.mockResolvedValue(bff(429, { code: 'rate_limited' }, { 'Retry-After': '30' }));
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderForm();
    await fillAndSubmit(user);
    const title = await toastText(tooMany);
    const announcements = watchAnnouncements(toastRegion(), tooMany);

    await user.type(passwordInput(), 'again{Enter}');

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(toastRegion()).toContainElement(title);
    expect(title).toBeInTheDocument();
    expect(announcements.count()).toBe(0);
    expect(toast.getToasts()).toHaveLength(1);
    announcements.stop();
  });

  it('enables Sign In at 0 and leaves the toast in place (AC-6)', async () => {
    fetchMock.mockResolvedValue(bff(429, { code: 'rate_limited' }, { 'Retry-After': '2' }));
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderForm();
    await fillAndSubmit(user);
    const title = await toastText(tooMany);

    await tick(2100);

    expect(submitButton('Sign In')).toBeEnabled();
    expect(title).toBeInTheDocument();
    expect(toast.getToasts()).toHaveLength(1);
  });

  it.each([
    ['no header', {}],
    ['0', { 'Retry-After': '0' }],
    ['a negative number', { 'Retry-After': '-5' }],
    ['a non-numeric value', { 'Retry-After': 'soon' }],
  ])(
    'adds the wait-a-moment description and keeps the button enabled for Retry-After %s (AC-6)',
    async (_name, headers) => {
      fetchMock.mockResolvedValue(bff(429, { code: 'rate_limited' }, headers));
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      renderForm();

      await fillAndSubmit(user);

      await toastText(tooMany);
      expect(await toastText('Please wait a moment before trying again.')).toBeInTheDocument();
      expect(submitButton('Sign In')).toBeEnabled();
      expect(passwordInput()).toHaveFocus();
    },
  );

  it('shows the Ukrainian toast and countdown with a constant button name (AC-6)', async () => {
    fetchMock.mockResolvedValue(bff(429, { code: 'rate_limited' }, { 'Retry-After': '3' }));
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderForm('uk');

    await user.type(emailInput('Електронна пошта'), 'a@b.c');
    await user.type(passwordInput(/^Пароль/), 'secret');
    await user.click(submitButton('Увійти'));

    expect(await toastText('Забагато спроб входу.', 'Сповіщення')).toBeInTheDocument();
    expect(toastRegion('Сповіщення').textContent).not.toMatch(/\d/);
    expect(submitButton('Увійти')).toBeDisabled();
    expect(submitButton('Увійти')).toHaveTextContent('Увійти (3 с)');
  });
});

describe('SignInForm toast lifecycle (AC-4, AC-5)', () => {
  // A Response body can be read once, so every call gets a fresh one.
  const wrong = () =>
    fetchMock.mockImplementation(() => Promise.resolve(bff(401, { code: 'invalid_credentials' })));
  const message = 'Invalid email or password.';

  it('announces two wrong passwords in a row twice, with one toast active (AC-5)', async () => {
    wrong();
    const user = userEvent.setup();
    renderForm();
    const announcements = watchAnnouncements(toastRegion(), message);

    await fillAndSubmit(user);
    await toastText(message);
    expect(announcements.count()).toBe(1);

    await user.type(passwordInput(), 'again');
    await user.click(submitButton());
    await waitFor(() => expect(announcements.count()).toBe(2));

    expect(fetchMock).toHaveBeenCalledTimes(2);
    await waitFor(() => expect(toast.getToasts()).toHaveLength(1));
    expect(announcements.count()).toBe(2);
    announcements.stop();
  });

  it('announces again when the second answer arrives in the same tick as the submit (AC-5)', async () => {
    wrong();
    const user = userEvent.setup();
    renderForm();
    const announcements = watchAnnouncements(toastRegion(), message);
    await fillAndSubmit(user);
    await toastText(message);

    await user.type(passwordInput(), 'again{Enter}');

    await waitFor(() => expect(announcements.count()).toBe(2));
    expect(toast.getToasts()).toHaveLength(1);
    announcements.stop();
  });

  it('shows the toast only after the password has the focus and never takes it (AC-5)', async () => {
    wrong();
    const user = userEvent.setup();
    renderForm();
    await fillAndSubmit(user);

    await toastText(message);

    expect(passwordInput()).toHaveFocus();
    expect(toastRegion()).not.toContainElement(document.activeElement as HTMLElement);
  });

  it('dismisses the toast when a new submit starts (AC-4)', async () => {
    wrong();
    const user = userEvent.setup();
    renderForm();
    await fillAndSubmit(user);
    const title = await toastText(message);
    fetchMock.mockReturnValue(new Promise(() => {}));

    await user.type(passwordInput(), 'again');
    await user.click(submitButton());

    await waitFor(() => expect(title).not.toBeInTheDocument());
    expect(toast.getToasts()).toHaveLength(0);
  });

  it('closes the toast from its Close button by keyboard (AC-4)', async () => {
    wrong();
    const user = userEvent.setup();
    renderForm();
    await fillAndSubmit(user);
    const title = await toastText(message);
    const close = within(toastRegion()).getByRole('button', { name: 'Close' });

    close.focus();
    await user.keyboard('{Enter}');

    await waitFor(() => expect(title).not.toBeInTheDocument());
  });

  it('shows field errors as text under the fields with no toast (AC-4)', async () => {
    const user = userEvent.setup();
    renderForm();

    await user.type(emailInput(), '   ');
    await user.type(passwordInput(), 'secret');
    await user.click(submitButton());

    await screen.findByText('This field is required.');
    expect(toast.getToasts()).toHaveLength(0);
    expect(within(toastRegion()).queryByText('This field is required.')).toBeNull();
  });

  it('shows no toast for api field errors (AC-4)', async () => {
    fetchMock.mockResolvedValue(
      bff(400, { code: 'validation_failed', fieldErrors: { email: ['max_length'] } }),
    );
    const user = userEvent.setup();
    renderForm();

    await fillAndSubmit(user);

    await screen.findByText('This value is too long.');
    expect(toast.getToasts()).toHaveLength(0);
  });
});

describe('SignInForm field errors clear on edit (AC-7)', () => {
  it('clears a client error and aria-invalid at once, with no revalidation on blur (AC-7)', async () => {
    const user = userEvent.setup();
    renderForm();
    await user.type(emailInput(), '   ');
    await user.type(passwordInput(), 'secret');
    await user.click(submitButton());
    await screen.findByText('This field is required.');

    await user.clear(emailInput());
    await user.type(emailInput(), 'x');

    expect(screen.queryByText('This field is required.')).toBeNull();
    expect(emailInput()).not.toHaveAttribute('aria-invalid', 'true');
    await user.clear(emailInput());
    await user.tab();
    expect(screen.queryByText('This field is required.')).toBeNull();
    expect(emailInput()).not.toHaveAttribute('aria-invalid', 'true');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('clears a server fieldErrors error when the field is edited (AC-7)', async () => {
    fetchMock.mockResolvedValue(
      bff(400, { code: 'validation_failed', fieldErrors: { email: ['max_length'] } }),
    );
    const user = userEvent.setup();
    renderForm();
    await fillAndSubmit(user);
    await screen.findByText('This value is too long.');

    await user.clear(emailInput());

    expect(screen.queryByText('This value is too long.')).toBeNull();
    expect(emailInput()).not.toHaveAttribute('aria-invalid', 'true');
  });

  it('keeps the error of the other field when one field is edited (AC-7)', async () => {
    const user = userEvent.setup();
    renderForm();
    await user.click(submitButton());
    await screen.findAllByText('This field is required.');
    expect(screen.getAllByText('This field is required.')).toHaveLength(2);

    await user.type(emailInput(), 'a');
    await user.clear(emailInput());

    expect(screen.getAllByText('This field is required.')).toHaveLength(1);
    expect(passwordInput()).toHaveAttribute('aria-invalid', 'true');
    expect(emailInput()).not.toHaveAttribute('aria-invalid', 'true');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('does not close a visible toast when a field is edited (AC-7)', async () => {
    fetchMock.mockResolvedValue(bff(401, { code: 'invalid_credentials' }));
    const user = userEvent.setup();
    renderForm();
    await fillAndSubmit(user);
    const title = await toastText('Invalid email or password.');

    await user.type(passwordInput(), 'x');
    await user.type(emailInput(), 'y');

    expect(title).toBeInTheDocument();
    expect(toast.getToasts()).toHaveLength(1);
  });
});

describe('SignInForm layout (AC-5)', () => {
  it('has no fixed pixel widths, a full-width button and wrapping containers (AC-5)', async () => {
    fetchMock.mockResolvedValue(bff(429, { code: 'rate_limited' }, { 'Retry-After': '30' }));
    const user = userEvent.setup();
    const { container } = renderForm();
    await fillAndSubmit(user);
    await toastText('Too many sign-in attempts.');

    container.querySelectorAll('*').forEach((element) => {
      expect(element.getAttribute('class') ?? '').not.toMatch(/(^|\s)(min-)?w-\[\d+px\]/);
    });
    expect(submitButton(/Sign In/)).toHaveClass('w-full');
    expect(screen.getByRole('link', { name: 'Create one' }).parentElement).toHaveClass('flex-wrap');
  });
});

describe('SignInForm validation and failures (AC-6)', () => {
  it('shows "required" under a blank email, sends nothing and keeps the values (AC-6a)', async () => {
    const user = userEvent.setup();
    renderForm();

    await user.type(emailInput(), '   ');
    await user.type(passwordInput(), 'secret');
    await user.click(submitButton());

    const error = await screen.findByText('This field is required.');
    expect(emailInput()).toHaveAccessibleDescription('This field is required.');
    expect(emailInput()).toHaveAttribute('aria-invalid', 'true');
    expect(error.getAttribute('role')).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(emailInput()).toHaveValue('   ');
    expect(passwordInput()).toHaveValue('secret');
  });

  it('shows "too long" under a 1025-character password, sends nothing and keeps the values (AC-6a)', async () => {
    const user = userEvent.setup();
    renderForm();

    await user.type(emailInput(), 'a@b.c');
    await user.click(passwordInput());
    await user.paste('a'.repeat(1025));
    await user.click(submitButton());

    await screen.findByText('This value is too long.');
    expect(passwordInput()).toHaveAccessibleDescription('This value is too long.');
    expect(fetchMock).not.toHaveBeenCalled();
    expect(emailInput()).toHaveValue('a@b.c');
    expect(passwordInput()).toHaveValue('a'.repeat(1025));
  });

  it('shows api field errors under the field, focuses it, keeps the email, clears the password (AC-6b)', async () => {
    fetchMock.mockResolvedValue(
      bff(400, { code: 'validation_failed', fieldErrors: { email: ['max_length'] } }),
    );
    const user = userEvent.setup();
    renderForm();

    await fillAndSubmit(user);

    expect(await screen.findByText('This value is too long.')).toBeInTheDocument();
    expect(emailInput()).toHaveAccessibleDescription('This value is too long.');
    expect(emailInput()).toHaveFocus();
    expect(emailInput()).toHaveValue('a@b.c');
    expect(passwordInput()).toHaveValue('');
  });

  it.each([
    ['a BFF 500', () => fetchMock.mockResolvedValue(bff(500, { code: 'unexpected' }))],
    ['a network error', () => fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))],
  ])(
    'shows the unexpected toast for %s, keeps the email, clears and focuses the password (AC-6c)',
    async (_name, arrange) => {
      arrange();
      const user = userEvent.setup();
      renderForm();

      await fillAndSubmit(user);

      expect(await toastText('Something went wrong. Please try again.')).toBeInTheDocument();
      expect(emailInput()).toHaveValue('a@b.c');
      expect(passwordInput()).toHaveValue('');
      expect(passwordInput()).toHaveFocus();
      expect(replace).not.toHaveBeenCalled();
    },
  );
});

describe('SignInForm recovery prop (AC-2)', () => {
  function renderRecovery(recovery?: { returnTo: string | undefined }) {
    const client = new QueryClient();
    return render(
      <I18nProvider locale="en" messages={getMessages('en')}>
        <LeaveGuardProvider>
          <QueryClientProvider client={client}>
            <SignInForm recovery={recovery} />
          </QueryClientProvider>
        </LeaveGuardProvider>
      </I18nProvider>,
    );
  }

  it('hides the register line, keeps Forgot Password? and focuses Email (AC-2)', async () => {
    renderRecovery({ returnTo: undefined });

    expect(screen.queryByText("Don't have an account?")).toBeNull();
    expect(screen.queryByRole('link', { name: 'Create one' })).toBeNull();
    expect(screen.getByRole('link', { name: 'Forgot Password?' })).toBeInTheDocument();
    await waitFor(() => expect(emailInput()).toHaveFocus());
  });

  it('without recovery shows the register line and does not move focus to Email (AC-2)', async () => {
    renderRecovery();

    expect(screen.getByText("Don't have an account?")).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Create one' })).toBeInTheDocument();
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(emailInput()).not.toHaveFocus();
  });
});
