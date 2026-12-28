import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/toaster';
import { getMessages, I18nProvider, type Locale } from '@/features/i18n';
import { LeaveGuardProvider } from '@/providers/leave-guard-provider';
import { RegisterForm } from './index';

const replace = vi.fn();

const fetchMock = vi.fn<typeof fetch>();
type User = ReturnType<typeof userEvent.setup>;

function renderForm(locale: Locale = 'en') {
  const client = new QueryClient();
  return render(
    <I18nProvider locale={locale} messages={getMessages(locale)}>
      <LeaveGuardProvider>
        <QueryClientProvider client={client}>
          <RegisterForm />
        </QueryClientProvider>
      </LeaveGuardProvider>
      <Toaster />
    </I18nProvider>,
  );
}

const bff = (status: number, body?: unknown, headers: Record<string, string> = {}) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status, headers });

const L = {
  en: {
    fullName: /^Full name/,
    email: 'Email address',
    password: /^Password(?: \*)?$/,
    confirm: /^Confirm password(?: \*)?$/,
    submit: 'Create account',
    region: 'Notifications',
  },
  uk: {
    fullName: /^Повне ім'я/,
    email: 'Адреса електронної пошти',
    password: /^Пароль(?: \*)?$/,
    confirm: /^Підтвердіть пароль(?: \*)?$/,
    submit: 'Створити обліковий запис',
    region: 'Сповіщення',
  },
} as const;

const fullName = (locale: Locale = 'en') =>
  screen.getByRole('textbox', { name: L[locale].fullName });
const email = (locale: Locale = 'en') => screen.getByRole('textbox', { name: L[locale].email });
const password = (locale: Locale = 'en') => screen.getByLabelText(L[locale].password);
const confirm = (locale: Locale = 'en') => screen.getByLabelText(L[locale].confirm);
const consent = () => screen.getByRole('checkbox');
const checklist = (name = 'Password requirements') => screen.getByRole('list', { name });
const submitButton = (name: string | RegExp = 'Create account') =>
  screen.getByRole('button', { name });
const toastRegion = (name = 'Notifications') => screen.getByRole('region', { name });
const toastText = (text: string | RegExp, name?: string) =>
  within(toastRegion(name)).findByText(text);
const ruleState = (rule: string) => {
  const item = within(checklist())
    .getAllByRole('listitem')
    .find((li) => li.textContent?.includes(rule)) as HTMLElement;
  return within(item).queryByText('not met') ? 'not met' : 'met';
};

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

const valid = {
  fullName: 'Ada Lovelace',
  email: 'ada@example.com',
  password: 'Abcdef1!',
};

async function fillValid(user: User, locale: Locale = 'en', over: Partial<typeof valid> = {}) {
  const values = { ...valid, ...over };
  await user.type(fullName(locale), values.fullName);
  await user.type(email(locale), values.email);
  await user.type(password(locale), values.password);
  await user.type(confirm(locale), values.password);
  await user.click(consent());
}

async function fillAndSubmit(user: User, locale: Locale = 'en') {
  await fillValid(user, locale);
  await user.click(submitButton(L[locale].submit));
}

const emailTaken = () =>
  bff(409, {
    code: 'email_already_registered',
    fieldErrors: { email: ['email_already_registered'] },
  });

beforeEach(() => {
  fetchMock.mockReset();
  replace.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  vi.stubGlobal('location', { ...window.location, replace });
});
afterEach(async () => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  act(() => {
    toast.dismiss();
  });
  await waitFor(() => expect(toast.getToasts()).toHaveLength(0));
});

describe('RegisterForm content (AC-1)', () => {
  it('shows the English labels, four required inputs and hidden passwords (AC-1)', () => {
    renderForm('en');

    [fullName(), email(), password(), confirm()].forEach((input) => {
      expect(input).toBeRequired();
    });
    expect(password()).toHaveAttribute('type', 'password');
    expect(confirm()).toHaveAttribute('type', 'password');
    expect(fullName()).toHaveAttribute('autocomplete', 'name');
    expect(email()).toHaveAttribute('autocomplete', 'email');
    expect(password()).toHaveAttribute('autocomplete', 'new-password');
    expect(confirm()).toHaveAttribute('autocomplete', 'new-password');
    expect(submitButton()).toBeEnabled();
  });

  it('shows the Ukrainian labels, button and links (AC-1)', () => {
    renderForm('uk');

    expect(fullName('uk')).toBeRequired();
    expect(email('uk')).toBeRequired();
    expect(password('uk')).toHaveAttribute('type', 'password');
    expect(confirm('uk')).toHaveAttribute('type', 'password');
    expect(submitButton('Створити обліковий запис')).toBeInTheDocument();
    expect(screen.getByText('Вже маєте обліковий запис?')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Увійти' })).toHaveAttribute('href', '/uk/login');
    expect(screen.getByRole('link', { name: /Умовами використання/ })).toHaveAttribute(
      'href',
      '/uk/terms',
    );
    expect(screen.getByRole('link', { name: /Політикою конфіденційності/ })).toHaveAttribute(
      'href',
      '/uk/privacy',
    );
    expect(checklist('Вимоги до пароля')).toBeInTheDocument();
  });

  it('toggles each password field with its own Show/Hide button (AC-1)', async () => {
    const user = userEvent.setup();
    renderForm();

    const [showPassword, showConfirm] = screen.getAllByRole('button', { name: 'Show password' });
    expect(screen.getAllByRole('button', { name: 'Show password' })).toHaveLength(2);

    await user.click(showPassword as HTMLElement);
    expect(password()).toHaveAttribute('type', 'text');
    expect(confirm()).toHaveAttribute('type', 'password');

    await user.click(showConfirm as HTMLElement);
    expect(confirm()).toHaveAttribute('type', 'text');
    await user.click(screen.getAllByRole('button', { name: 'Hide password' })[0] as HTMLElement);
    expect(password()).toHaveAttribute('type', 'password');
    expect(confirm()).toHaveAttribute('type', 'text');
  });

  it('puts the fields, checklist, consent, button and Sign in link in this order (AC-1, D1)', () => {
    renderForm();

    const ordered = [
      fullName(),
      email(),
      password(),
      confirm(),
      checklist(),
      consent(),
      submitButton(),
      screen.getByRole('link', { name: 'Sign in' }),
    ];
    ordered.slice(1).forEach((element, index) => {
      const previous = ordered[index] as HTMLElement;
      expect(
        previous.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });
  });

  it('shows the five checklist rules, all not met, and an unchecked consent (AC-1, AC-2)', () => {
    renderForm();

    expect(within(checklist()).getAllByRole('listitem')).toHaveLength(5);
    expect(within(checklist()).getAllByText('not met')).toHaveLength(5);
    expect(within(checklist()).queryByText('met')).toBeNull();
    expect(consent()).not.toBeChecked();
  });

  it('links Terms and Privacy to new-tab pages with the sr text and no toggling (AC-1)', async () => {
    const user = userEvent.setup();
    renderForm();
    const stopNavigation = (event: Event) => event.preventDefault();
    document.addEventListener('click', stopNavigation);

    const terms = screen.getByRole('link', { name: /Terms of Service/ });
    const privacy = screen.getByRole('link', { name: /Privacy Policy/ });
    expect(terms).toHaveAttribute('href', '/en/terms');
    expect(privacy).toHaveAttribute('href', '/en/privacy');
    [terms, privacy].forEach((link) => {
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
      expect(within(link).getByText('(opens in a new tab)')).toHaveClass('sr-only');
    });
    await user.click(terms);
    await user.click(privacy);
    document.removeEventListener('click', stopNavigation);

    expect(consent()).not.toBeChecked();
    expect(screen.getByText('I agree to the', { exact: false })).toBeInTheDocument();
  });

  it('links Sign in to /en/login and shows no Google element (AC-1)', () => {
    renderForm();

    expect(screen.getByText('Already have an account?')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/en/login');
    expect(screen.queryByText(/google/i)).toBeNull();
    expect(screen.queryByRole('button', { name: /google/i })).toBeNull();
  });

  it('checks the box with a click on its label text (AC-1)', async () => {
    const user = userEvent.setup();
    renderForm();

    await user.click(screen.getByText('I agree to the', { exact: false }));

    expect(consent()).toBeChecked();
  });
});

describe('RegisterForm client validation (AC-2)', () => {
  it('sends nothing for an empty submit, shows errors under the failing fields and focuses Full name (AC-2)', async () => {
    const user = userEvent.setup();
    renderForm();

    await user.click(submitButton());

    expect(fetchMock).not.toHaveBeenCalled();
    expect(toast.getToasts()).toHaveLength(0);
    // Both passwords are empty, so they match: the confirmation is not a failing field here.
    expect(fullName()).toHaveAccessibleDescription(
      expect.stringContaining('This value is too short.'),
    );
    expect(email()).toHaveAccessibleDescription(
      expect.stringContaining('Enter a valid email address.'),
    );
    expect(password()).toHaveAccessibleDescription(
      expect.stringContaining('This value is too short.'),
    );
    expect(consent()).toHaveAccessibleDescription(
      expect.stringContaining('Accept the Terms of Service and Privacy Policy to continue.'),
    );
    [fullName(), email(), password(), consent()].forEach((control) => {
      expect(control).toHaveAttribute('aria-invalid', 'true');
    });
    expect(confirm()).not.toHaveAttribute('aria-invalid', 'true');
    expect(fullName()).toHaveFocus();
  });

  it('shows an error under each of the five fields when only the confirmation is empty (AC-2)', async () => {
    const user = userEvent.setup();
    renderForm();
    await user.type(password(), 'x');

    await user.click(submitButton());

    expect(fetchMock).not.toHaveBeenCalled();
    expect(confirm()).toHaveAccessibleDescription(
      expect.stringContaining('Passwords do not match.'),
    );
    [fullName(), email(), password(), confirm(), consent()].forEach((control) => {
      expect(control).toHaveAttribute('aria-invalid', 'true');
    });
  });

  it('focuses the first failing field, not always Full name (AC-2)', async () => {
    const user = userEvent.setup();
    renderForm();
    await user.type(fullName(), 'Ada Lovelace');

    await user.click(submitButton());

    expect(email()).toHaveFocus();
  });

  it('shows a short password, a mismatch and missing consent together (AC-2, C1)', async () => {
    const user = userEvent.setup();
    renderForm();
    await user.type(fullName(), valid.fullName);
    await user.type(email(), valid.email);
    await user.type(password(), 'Abc1!');
    await user.type(confirm(), 'Abc1!x');

    await user.click(submitButton());

    expect(fetchMock).not.toHaveBeenCalled();
    expect(password()).toHaveAccessibleDescription(
      expect.stringContaining('This value is too short.'),
    );
    expect(confirm()).toHaveAccessibleDescription(
      expect.stringContaining('Passwords do not match.'),
    );
    expect(consent()).toHaveAccessibleDescription(
      expect.stringContaining('Accept the Terms of Service and Privacy Policy to continue.'),
    );
    expect(fullName()).not.toHaveAttribute('aria-invalid', 'true');
    expect(email()).not.toHaveAttribute('aria-invalid', 'true');
  });

  it('removes a field error and aria-invalid at once on edit and revalidates only on submit (AC-2)', async () => {
    const user = userEvent.setup();
    renderForm();
    await user.click(submitButton());
    expect(screen.getAllByText('This value is too short.')).toHaveLength(2);

    await user.type(fullName(), 'A');

    expect(screen.getAllByText('This value is too short.')).toHaveLength(1);
    expect(fullName()).not.toHaveAttribute('aria-invalid', 'true');
    expect(email()).toHaveAttribute('aria-invalid', 'true');
    expect(password()).toHaveAttribute('aria-invalid', 'true');

    await user.tab(); // blur with a one-unit name must not revalidate
    expect(fullName()).not.toHaveAttribute('aria-invalid', 'true');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('removes the consent error when the box is checked (AC-2)', async () => {
    const user = userEvent.setup();
    renderForm();
    await user.click(submitButton());
    const text = 'Accept the Terms of Service and Privacy Policy to continue.';
    expect(screen.getByText(text)).toBeInTheDocument();

    await user.click(consent());

    expect(screen.queryByText(text)).toBeNull();
    expect(consent()).not.toHaveAttribute('aria-invalid', 'true');
  });

  it('shows the Ukrainian error texts (AC-2)', async () => {
    const user = userEvent.setup();
    renderForm('uk');

    await user.click(submitButton('Створити обліковий запис'));

    expect(screen.getAllByText('Значення закоротке.')).toHaveLength(2);
    expect(screen.getByText('Введіть дійсну адресу електронної пошти.')).toBeInTheDocument();
    expect(
      screen.getByText('Щоб продовжити, прийміть Умови використання та Політику конфіденційності.'),
    ).toBeInTheDocument();
  });
});

describe('RegisterForm password checklist (AC-2)', () => {
  const rules = [
    'characters',
    'An uppercase letter',
    'A lowercase letter',
    'A digit',
    'A special character',
  ];
  const states = () => rules.map(ruleState);

  it('marks the rules one by one while the password is typed (AC-2)', async () => {
    const user = userEvent.setup();
    renderForm();

    await user.type(password(), 'A');
    expect(states()).toEqual(['not met', 'met', 'not met', 'not met', 'not met']);
    await user.type(password(), 'bcdef');
    expect(states()).toEqual(['not met', 'met', 'met', 'not met', 'not met']);
    await user.type(password(), '1');
    expect(states()).toEqual(['not met', 'met', 'met', 'met', 'not met']);
    await user.type(password(), '!');
    expect(states()).toEqual(['met', 'met', 'met', 'met', 'met']);
    await user.type(password(), '{Backspace}');
    expect(states()).toEqual(['not met', 'met', 'met', 'met', 'not met']);
  });

  it('is described by the password and is never an error, even after a failed submit (AC-2)', async () => {
    const user = userEvent.setup();
    renderForm();
    await user.type(password(), 'abc');

    await user.click(submitButton());

    expect(password().getAttribute('aria-describedby')?.split(' ')).toContain(checklist().id);
    expect(password()).toHaveAttribute('aria-invalid', 'true');
    expect(checklist()).not.toHaveAttribute('aria-invalid');
    expect(screen.queryByRole('alert')).toBeNull();
  });
});

describe('RegisterForm duplicate email (AC-3)', () => {
  it('shows the text and a Sign in link under Email, focuses it, keeps every value, no toast (AC-3)', async () => {
    fetchMock.mockResolvedValue(emailTaken());
    const user = userEvent.setup();
    renderForm();

    await fillAndSubmit(user);

    await waitFor(() =>
      expect(email()).toHaveAccessibleDescription(
        expect.stringContaining('This email is already registered.'),
      ),
    );
    const message = document.getElementById(
      email().getAttribute('aria-describedby')?.split(' ').at(-1) as string,
    ) as HTMLElement;
    expect(message).toHaveTextContent('This email is already registered.');
    expect(within(message).getByRole('link', { name: 'Sign in' })).toHaveAttribute(
      'href',
      '/en/login',
    );
    expect(email()).toHaveAttribute('aria-invalid', 'true');
    await waitFor(() => expect(email()).toHaveFocus());
    expect(toast.getToasts()).toHaveLength(0);
    expect(fullName()).toHaveValue(valid.fullName);
    expect(email()).toHaveValue(valid.email);
    expect(password()).toHaveValue(valid.password);
    expect(confirm()).toHaveValue(valid.password);
    expect(consent()).toBeChecked();
    expect(replace).not.toHaveBeenCalled();
  });

  it('removes the error and its link when Email is edited (AC-3)', async () => {
    fetchMock.mockResolvedValue(emailTaken());
    const user = userEvent.setup();
    renderForm();
    await fillAndSubmit(user);
    await screen.findByText('This email is already registered.');
    expect(screen.getAllByRole('link', { name: 'Sign in' })).toHaveLength(2);

    await user.type(email(), 'x');

    expect(screen.queryByText('This email is already registered.')).toBeNull();
    expect(screen.getAllByRole('link', { name: 'Sign in' })).toHaveLength(1);
    expect(email()).not.toHaveAttribute('aria-invalid', 'true');
  });

  it('shows api field errors from a 400 under their fields, with no toast (AC-3)', async () => {
    fetchMock.mockResolvedValue(
      bff(400, { code: 'validation_failed', fieldErrors: { email: ['is_email'] } }),
    );
    const user = userEvent.setup();
    renderForm();

    await fillAndSubmit(user);

    await screen.findByText('Enter a valid email address.');
    await waitFor(() => expect(email()).toHaveFocus());
    expect(toast.getToasts()).toHaveLength(0);
  });
});

describe('RegisterForm submit (AC-4)', () => {
  const stubTimeZone = (timeZone: string) =>
    vi.spyOn(Intl, 'DateTimeFormat').mockImplementation(function () {
      return { resolvedOptions: () => ({ timeZone }) };
    } as unknown as typeof Intl.DateTimeFormat);

  it.each([
    ['en', 'en'],
    ['uk', 'uk'],
  ] as const)(
    'posts the trimmed fields with timeZone and locale %s to the BFF (AC-4)',
    async (locale, expectedLocale) => {
      fetchMock.mockReturnValue(new Promise(() => {}));
      stubTimeZone('Europe/Kyiv');
      const user = userEvent.setup();
      renderForm(locale);

      await fillValid(user, locale, { fullName: '  Ada Lovelace ', email: ' ada@example.com ' });
      await user.click(submitButton(L[locale].submit));

      await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
      const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
      expect(url).toBe('/api/auth/register');
      expect(init.method).toBe('POST');
      expect(new Headers(init.headers).get('content-type')).toBe('application/json');
      expect(JSON.parse(init.body as string)).toEqual({
        fullName: 'Ada Lovelace',
        email: 'ada@example.com',
        password: 'Abcdef1!',
        passwordConfirmation: 'Abcdef1!',
        acceptTerms: true,
        timeZone: 'Europe/Kyiv',
        locale: expectedLocale,
      });
    },
  );

  it.each([
    ['en', '/en/welcome', 'Create account'],
    ['uk', '/uk/welcome', 'Створити обліковий запис'],
  ] as const)(
    'replaces the URL with the %s welcome page on 204 (US-08-13-web AC-1)',
    async (locale, target, name) => {
      fetchMock.mockResolvedValue(bff(204));
      const user = userEvent.setup();
      renderForm(locale);

      await fillValid(user, locale);
      await user.click(submitButton(name));

      await waitFor(() => expect(replace).toHaveBeenCalledWith(target));
      expect(replace).toHaveBeenCalledTimes(1);
    },
  );

  it('shows "Creating account…" and stays loading after success (AC-4)', async () => {
    fetchMock.mockResolvedValue(bff(204));
    const user = userEvent.setup();
    renderForm();

    await fillAndSubmit(user);

    await waitFor(() => expect(replace).toHaveBeenCalled());
    expect(submitButton(/Creating account…/)).toBeDisabled();
  });

  it('sends one request for a second Enter and click while submitting (AC-4)', async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    const user = userEvent.setup();
    renderForm();
    await fillAndSubmit(user);

    await user.keyboard('{Enter}');
    await user.click(submitButton(/Creating account…/));

    expect(submitButton(/Creating account…/)).toBeDisabled();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe('RegisterForm session not established (AC-5)', () => {
  const answer = () => fetchMock.mockResolvedValue(bff(500, { code: 'session_not_established' }));

  it('replaces the form with the panel, focuses its text and shows no toast (AC-5)', async () => {
    answer();
    const user = userEvent.setup();
    renderForm();

    await fillAndSubmit(user);

    const text = await screen.findByText(
      "Your account was created, but we couldn't sign you in. Please sign in.",
    );
    await waitFor(() => expect(text).toHaveFocus());
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/en/login');
    expect(screen.queryByLabelText(L.en.fullName)).toBeNull();
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Create account' })).toBeNull();
    expect(screen.queryByRole('button', { name: /Creating account/ })).toBeNull();
    expect(screen.queryByRole('checkbox')).toBeNull();
    expect(toast.getToasts()).toHaveLength(0);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('shows the Ukrainian panel (AC-5)', async () => {
    answer();
    const user = userEvent.setup();
    renderForm('uk');

    await fillAndSubmit(user, 'uk');

    expect(
      await screen.findByText(
        'Ваш обліковий запис створено, але увійти не вдалося. Будь ласка, увійдіть.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Увійти' })).toHaveAttribute('href', '/uk/login');
  });
});

describe('RegisterForm rate limit (AC-6)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });
  // See sign-in-form.spec: let jsdom's rendering loop run before the real timers return.
  afterEach(async () => {
    await act(() => vi.advanceTimersByTimeAsync(50));
  });

  const tick = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
  const tooMany = 'Too many registration attempts.';

  it('shows a warning toast without a number while the button counts down (AC-6)', async () => {
    fetchMock.mockResolvedValue(bff(429, { code: 'rate_limited' }, { 'Retry-After': '3' }));
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderForm();

    await fillAndSubmit(user);

    await toastText(tooMany);
    expect(toastRegion().textContent).not.toMatch(/\d/);
    expect(screen.queryByText('Please wait a moment before trying again.')).toBeNull();
    expect(submitButton()).toBeDisabled();
    expect(submitButton()).toHaveTextContent('Create account (3s)');
    expect(fullName()).toHaveValue(valid.fullName);
    expect(password()).toHaveValue(valid.password);
    expect(fullName()).toHaveFocus();

    await tick(1000);
    expect(submitButton()).toHaveTextContent('Create account (2s)');
    await tick(1000);
    expect(submitButton()).toHaveTextContent('Create account (1s)');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('sends nothing for Enter during the wait and leaves the same toast node (AC-6)', async () => {
    fetchMock.mockResolvedValue(bff(429, { code: 'rate_limited' }, { 'Retry-After': '30' }));
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderForm();
    await fillAndSubmit(user);
    const title = await toastText(tooMany);
    const announcements = watchAnnouncements(toastRegion(), tooMany);

    await user.type(fullName(), 'x{Enter}');

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(toastRegion()).toContainElement(title);
    expect(announcements.count()).toBe(0);
    expect(toast.getToasts()).toHaveLength(1);
    announcements.stop();
  });

  it.each([
    ['no header', {}],
    ['0', { 'Retry-After': '0' }],
    ['a non-numeric value', { 'Retry-After': 'soon' }],
  ])(
    'adds the wait-a-moment line and keeps the button enabled for Retry-After %s (AC-6)',
    async (_name, headers) => {
      fetchMock.mockResolvedValue(bff(429, { code: 'rate_limited' }, headers));
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      renderForm();

      await fillAndSubmit(user);

      await toastText(tooMany);
      expect(await toastText('Please wait a moment before trying again.')).toBeInTheDocument();
      expect(submitButton('Create account')).toBeEnabled();
      expect(fullName()).toHaveFocus();
    },
  );

  it('shows the Ukrainian toast and countdown with a constant button name (AC-6)', async () => {
    fetchMock.mockResolvedValue(bff(429, { code: 'rate_limited' }, { 'Retry-After': '3' }));
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderForm('uk');

    await fillAndSubmit(user, 'uk');

    expect(await toastText('Забагато спроб реєстрації.', 'Сповіщення')).toBeInTheDocument();
    expect(toastRegion('Сповіщення').textContent).not.toMatch(/\d/);
    expect(submitButton('Створити обліковий запис')).toBeDisabled();
    expect(submitButton('Створити обліковий запис')).toHaveTextContent(
      'Створити обліковий запис (3 с)',
    );
  });
});

describe('RegisterForm other failures (AC-6)', () => {
  const unexpected = 'Something went wrong. Please try again.';

  it.each<[string, () => void]>([
    [
      '500 unexpected',
      () => fetchMock.mockImplementation(async () => bff(500, { code: 'unexpected' })),
    ],
    [
      'an unknown code',
      () => fetchMock.mockImplementation(async () => bff(500, { code: 'whatever' })),
    ],
    [
      'validation_failed without fieldErrors',
      () => fetchMock.mockImplementation(async () => bff(400, { code: 'validation_failed' })),
    ],
    [
      'a non-JSON body',
      () => fetchMock.mockImplementation(async () => new Response('<html>', { status: 502 })),
    ],
    ['a rejected fetch', () => fetchMock.mockRejectedValue(new TypeError('network'))],
  ])(
    'shows the unexpected toast after focusing Full name, keeping values: %s (AC-6)',
    async (_name, arrange) => {
      arrange();
      const user = userEvent.setup();
      renderForm();

      await fillAndSubmit(user);

      await toastText(unexpected);
      expect(fullName()).toHaveFocus();
      expect(toastRegion()).not.toContainElement(document.activeElement as HTMLElement);
      expect(email()).toHaveValue(valid.email);
      expect(password()).toHaveValue(valid.password);
      expect(confirm()).toHaveValue(valid.password);
      expect(consent()).toBeChecked();
      expect(submitButton()).toBeEnabled();
      expect(replace).not.toHaveBeenCalled();
    },
  );

  it('shows the Ukrainian unexpected toast (AC-6)', async () => {
    fetchMock.mockImplementation(async () => bff(500, { code: 'unexpected' }));
    const user = userEvent.setup();
    renderForm('uk');

    await fillAndSubmit(user, 'uk');

    expect(await toastText(getMessages('uk').errors.unexpected, 'Сповіщення')).toBeInTheDocument();
  });

  it('shows one toast at a time and a new node per failed attempt (AC-6)', async () => {
    fetchMock.mockImplementation(async () => bff(500, { code: 'unexpected' }));
    const user = userEvent.setup();
    renderForm();
    const announcements = watchAnnouncements(toastRegion(), unexpected);

    await fillAndSubmit(user);
    await toastText(unexpected);
    expect(announcements.count()).toBe(1);
    await user.click(submitButton());
    await waitFor(() => expect(announcements.count()).toBe(2));

    expect(fetchMock).toHaveBeenCalledTimes(2);
    await waitFor(() => expect(toast.getToasts()).toHaveLength(1));
    announcements.stop();
  });

  it('dismisses the toast when a new submit starts (AC-6)', async () => {
    fetchMock.mockImplementation(async () => bff(500, { code: 'unexpected' }));
    const user = userEvent.setup();
    renderForm();
    await fillAndSubmit(user);
    const title = await toastText(unexpected);
    fetchMock.mockReturnValue(new Promise(() => {}));

    await user.click(submitButton());

    await waitFor(() => expect(title).not.toBeInTheDocument());
    expect(toast.getToasts()).toHaveLength(0);
  });

  it('dismisses the toast when the form unmounts (AC-6)', async () => {
    fetchMock.mockImplementation(async () => bff(500, { code: 'unexpected' }));
    const user = userEvent.setup();
    const { unmount } = renderForm();
    await fillAndSubmit(user);
    await toastText(unexpected);

    unmount();

    await waitFor(() => expect(toast.getToasts()).toHaveLength(0));
  });

  it('keeps the toast when a field is edited (AC-6)', async () => {
    fetchMock.mockImplementation(async () => bff(500, { code: 'unexpected' }));
    const user = userEvent.setup();
    renderForm();
    await fillAndSubmit(user);
    const title = await toastText(unexpected);

    await user.type(email(), 'x');

    expect(title).toBeInTheDocument();
    expect(toast.getToasts()).toHaveLength(1);
  });
});
