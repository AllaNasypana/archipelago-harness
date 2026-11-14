import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { getMessages, I18nProvider, type Locale } from '@/features/i18n';
import { SignInForm } from './sign-in-form';

const replace = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace }) }));

const fetchMock = vi.fn<typeof fetch>();

function renderForm(locale: Locale = 'en') {
  const client = new QueryClient();
  return render(
    <I18nProvider locale={locale} messages={getMessages(locale)}>
      <QueryClientProvider client={client}>
        <SignInForm />
      </QueryClientProvider>
    </I18nProvider>,
  );
}

const bff = (status: number, body?: unknown, headers: Record<string, string> = {}) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status, headers });

const emailInput = (name = 'Email') => screen.getByRole('textbox', { name });
const passwordInput = (label: RegExp = /^Password/) => screen.getByLabelText(label);
const submitButton = (name: string | RegExp = 'Sign In') => screen.getByRole('button', { name });
const alertRegion = () => screen.getByRole('alert');

/** Text a screen reader announces from `element`: `aria-hidden` subtrees excluded. */
function announcedText(element: Element): string {
  if (element.getAttribute('aria-hidden') === 'true') return '';
  return [...element.childNodes]
    .map((node) =>
      node.nodeType === Node.TEXT_NODE ? (node.textContent ?? '') : announcedText(node as Element),
    )
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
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
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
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

  it('has an always-mounted empty alert region (AC-1)', () => {
    renderForm();

    expect(alertRegion()).toBeEmptyDOMElement();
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
    'replaces the URL with %s dashboard on 204 and stays loading (AC-2)',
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

describe('SignInForm invalid credentials (AC-3)', () => {
  it.each([
    ['en', 'Invalid email or password.'],
    ['uk', 'Неправильна електронна пошта або пароль.'],
  ] as const)(
    'shows the %s notice, keeps the email, clears and focuses the password (AC-3)',
    async (locale, text) => {
      fetchMock.mockResolvedValue(bff(401, { code: 'invalid_credentials' }));
      const user = userEvent.setup();
      renderForm(locale);

      await user.type(emailInput(locale === 'en' ? 'Email' : 'Електронна пошта'), 'a@b.c');
      await user.type(passwordInput(locale === 'en' ? /^Password/ : /^Пароль/), 'secret');
      await user.click(submitButton(locale === 'en' ? 'Sign In' : 'Увійти'));

      expect(await screen.findByText(text)).toBeInTheDocument();
      expect(alertRegion()).toHaveTextContent(text);
      expect(emailInput(locale === 'en' ? 'Email' : 'Електронна пошта')).toHaveValue('a@b.c');
      const password = passwordInput(locale === 'en' ? /^Password/ : /^Пароль/);
      expect(password).toHaveValue('');
      expect(password).toHaveFocus();
      expect(replace).not.toHaveBeenCalled();
    },
  );
});

describe('SignInForm rate limit (AC-4)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });

  const tick = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

  it('counts down, stays disabled, keeps the alert text constant for screen readers (AC-4, F3)', async () => {
    fetchMock.mockResolvedValue(bff(429, { code: 'rate_limited' }, { 'Retry-After': '3' }));
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderForm();

    await fillAndSubmit(user);

    const visible = await screen.findByText('Please wait 3 seconds before trying again.');
    expect(visible.closest('[aria-hidden="true"]')).not.toBeNull();
    expect(alertRegion()).toHaveTextContent('Too many sign-in attempts.');
    expect(submitButton('Sign In (3s)')).toBeDisabled();
    expect(emailInput()).toHaveValue('a@b.c');
    expect(passwordInput()).toHaveValue('');
    expect(passwordInput()).toHaveFocus();
    const announcedAt3 = announcedText(alertRegion());

    await tick(1000);
    expect(submitButton('Sign In (2s)')).toBeDisabled();
    await tick(1000);
    expect(submitButton('Sign In (1s)')).toBeDisabled();

    const announcedAt1 = announcedText(alertRegion());
    expect(announcedAt1).toBe(announcedAt3);
    expect(announcedAt1).not.toMatch(/\d/);
    expect(announcedAt1).toContain('Please wait a moment before trying again.');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('sends nothing for a submit during the wait (AC-4)', async () => {
    fetchMock.mockResolvedValue(bff(429, { code: 'rate_limited' }, { 'Retry-After': '30' }));
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderForm();
    await fillAndSubmit(user);
    await screen.findByText('Please wait 30 seconds before trying again.');

    await user.type(passwordInput(), 'again{Enter}');

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('empties the alert and enables Sign In at 0 (AC-4)', async () => {
    fetchMock.mockResolvedValue(bff(429, { code: 'rate_limited' }, { 'Retry-After': '2' }));
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderForm();
    await fillAndSubmit(user);
    await screen.findByText('Please wait 2 seconds before trying again.');

    await tick(2100);

    expect(alertRegion()).toBeEmptyDOMElement();
    expect(submitButton('Sign In')).toBeEnabled();
  });

  it('shows the visible fallback with no duplicate and an enabled button without Retry-After (AC-4)', async () => {
    fetchMock.mockResolvedValue(bff(429, { code: 'rate_limited' }));
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderForm();

    await fillAndSubmit(user);

    const fallback = await screen.findByText('Please wait a moment before trying again.');
    expect(fallback.closest('[aria-hidden="true"]')).toBeNull();
    expect(alertRegion()).toHaveTextContent('Too many sign-in attempts.');
    expect(submitButton('Sign In')).toBeEnabled();
    expect(passwordInput()).toHaveFocus();
  });

  it('shows the Ukrainian countdown (AC-4)', async () => {
    fetchMock.mockResolvedValue(bff(429, { code: 'rate_limited' }, { 'Retry-After': '3' }));
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderForm('uk');

    await user.type(emailInput('Електронна пошта'), 'a@b.c');
    await user.type(passwordInput(/^Пароль/), 'secret');
    await user.click(submitButton('Увійти'));

    expect(await screen.findByText('Зачекайте 3 с і спробуйте знову.')).toBeInTheDocument();
    expect(alertRegion()).toHaveTextContent('Забагато спроб входу.');
    expect(submitButton('Увійти (3 с)')).toBeDisabled();
  });
});

describe('SignInForm layout (AC-5)', () => {
  it('has no fixed pixel widths, a full-width button and wrapping containers (AC-5)', async () => {
    fetchMock.mockResolvedValue(bff(429, { code: 'rate_limited' }, { 'Retry-After': '30' }));
    const user = userEvent.setup();
    const { container } = renderForm();
    await fillAndSubmit(user);
    await screen.findByText(/Please wait 30 seconds/);

    container.querySelectorAll('*').forEach((element) => {
      expect(element.getAttribute('class') ?? '').not.toMatch(/(^|\s)(min-)?w-\[\d+px\]/);
    });
    expect(submitButton(/Sign In/)).toHaveClass('w-full');
    expect(alertRegion()).toHaveClass('flex-wrap');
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
    expect(screen.getAllByRole('alert')).toHaveLength(1);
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
    'shows the unexpected notice for %s, keeps the email, clears and focuses the password (AC-6c)',
    async (_name, arrange) => {
      arrange();
      const user = userEvent.setup();
      renderForm();

      await fillAndSubmit(user);

      expect(
        await screen.findByText('Something went wrong. Please try again.'),
      ).toBeInTheDocument();
      expect(alertRegion()).toHaveTextContent('Something went wrong. Please try again.');
      expect(emailInput()).toHaveValue('a@b.c');
      expect(passwordInput()).toHaveValue('');
      expect(passwordInput()).toHaveFocus();
      expect(replace).not.toHaveBeenCalled();
    },
  );
});
