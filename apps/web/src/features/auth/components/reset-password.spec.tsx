import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Suspense } from 'react';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/toaster';
import { getMessages, I18nProvider, type Locale } from '@/features/i18n';
import { ResetPassword } from './reset-password';

const replace = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace }) }));

const fetchMock = vi.fn<typeof fetch>();
const TOKEN = 'tok-SECRET_123';
const PASSWORD = 'Abcdef1!';

type Query = Record<string, string | string[] | undefined>;
type User = ReturnType<typeof userEvent.setup>;

const L = {
  en: {
    heading: 'Reset Password',
    newPassword: /^New password(?: \*)?$/,
    confirm: /^Confirm new password(?: \*)?$/,
    submit: 'Update Password',
    submitting: /Updating…/,
    checklist: 'Password requirements',
    show: 'Show password',
    expired: 'Reset Link Expired',
    invalid: 'Invalid Reset Link',
    requestNewLink: 'Request New Link',
    backToLogin: 'Back to Login',
  },
  uk: {
    heading: 'Скидання пароля',
    newPassword: /^Новий пароль(?: \*)?$/,
    confirm: /^Підтвердіть новий пароль(?: \*)?$/,
    submit: 'Оновити пароль',
    submitting: /Оновлення…/,
    checklist: 'Вимоги до пароля',
    show: 'Показати пароль',
    expired: 'Термін дії посилання минув',
    invalid: 'Недійсне посилання для скидання',
    requestNewLink: 'Запросити нове посилання',
    backToLogin: 'Назад до входу',
  },
} as const;

// `use(promise)` resumes only inside an awaited act scope (React 19).
async function renderReset(query: Query = { token: TOKEN }, locale: Locale = 'en') {
  const client = new QueryClient();
  await act(async () => {
    render(
      <I18nProvider locale={locale} messages={getMessages(locale)}>
        <QueryClientProvider client={client}>
          <Suspense fallback={null}>
            <ResetPassword query={Promise.resolve(query)} />
          </Suspense>
        </QueryClientProvider>
        <Toaster />
      </I18nProvider>,
    );
  });
  return userEvent.setup();
}

const bff = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status });

const newPassword = (locale: Locale = 'en') => screen.getByLabelText(L[locale].newPassword);
const confirm = (locale: Locale = 'en') => screen.getByLabelText(L[locale].confirm);
const submitButton = (locale: Locale = 'en') =>
  screen.getByRole('button', { name: L[locale].submit });
const checklist = (locale: Locale = 'en') =>
  screen.getByRole('list', { name: L[locale].checklist });
const heading = (name: string) => screen.findByRole('heading', { level: 1, name });
const describedBy = (control: HTMLElement) => control.getAttribute('aria-describedby') ?? '';

async function fill(user: User, over: { password?: string; confirmation?: string } = {}) {
  const password = over.password ?? PASSWORD;
  await user.type(newPassword(), password);
  await user.type(confirm(), over.confirmation ?? password);
}

let replaceState: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  fetchMock.mockReset();
  replace.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  replaceState = vi.spyOn(window.history, 'replaceState');
});
afterEach(async () => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  act(() => {
    toast.dismiss();
  });
  await waitFor(() => expect(toast.getToasts()).toHaveLength(0));
});

describe('ResetPassword form content (AC-1)', () => {
  it('shows the heading, two required hidden password fields and the checklist, all rules unmet', async () => {
    await renderReset();

    expect(await heading('Reset Password')).toBeInTheDocument();
    for (const input of [newPassword(), confirm()]) {
      expect(input).toBeRequired();
      expect(input).toHaveAttribute('type', 'password');
      expect(input).toHaveAttribute('autocomplete', 'new-password');
    }
    expect(screen.getAllByRole('button', { name: 'Show password' })).toHaveLength(2);
    expect(within(checklist()).getAllByRole('listitem')).toHaveLength(5);
    expect(within(checklist()).getAllByText('not met')).toHaveLength(5);
    expect(submitButton()).toBeEnabled();
    expect(replaceState).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('describes New password by the checklist and puts the controls in tab order (AC-1)', async () => {
    await renderReset();

    expect(describedBy(newPassword()).split(' ')).toContain(checklist().id);
    const ordered = [newPassword(), confirm(), checklist(), submitButton()];
    ordered.slice(1).forEach((element, index) => {
      expect(
        (ordered[index] as HTMLElement).compareDocumentPosition(element) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });
  });

  it('shows Back to Login under the form (AC-1)', async () => {
    await renderReset();

    expect(await screen.findByRole('link', { name: 'Back to Login' })).toHaveAttribute(
      'href',
      '/en/login',
    );
  });

  it('toggles each password field with its own Show/Hide button (AC-1)', async () => {
    const user = await renderReset();

    const [showNew] = await screen.findAllByRole('button', { name: 'Show password' });
    await user.click(showNew as HTMLElement);

    expect(newPassword()).toHaveAttribute('type', 'text');
    expect(confirm()).toHaveAttribute('type', 'password');
  });

  it('turns checklist rows met as the user types (AC-1)', async () => {
    const user = await renderReset();
    await screen.findByRole('heading', { level: 1 });

    await user.type(newPassword(), PASSWORD);

    expect(within(checklist()).getAllByText('met')).toHaveLength(5);
    expect(within(checklist()).queryByText('not met')).toBeNull();
  });

  it('shows the Ukrainian strings (AC-1)', async () => {
    await renderReset({ token: TOKEN }, 'uk');

    expect(await heading('Скидання пароля')).toBeInTheDocument();
    expect(newPassword('uk')).toBeRequired();
    expect(confirm('uk')).toHaveAttribute('type', 'password');
    expect(checklist('uk')).toBeInTheDocument();
    expect(submitButton('uk')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Показати пароль' })).toHaveLength(2);
    expect(screen.getByRole('link', { name: 'Назад до входу' })).toHaveAttribute(
      'href',
      '/uk/login',
    );
  });
});

describe('ResetPassword client validation (AC-1)', () => {
  it('sends nothing for an empty submit, shows the error under New password and focuses it', async () => {
    const user = await renderReset();
    await screen.findByRole('heading', { level: 1 });

    await user.click(submitButton());

    expect(fetchMock).not.toHaveBeenCalled();
    expect(toast.getToasts()).toHaveLength(0);
    expect(newPassword()).toHaveAccessibleDescription(
      expect.stringContaining('This value is too short.'),
    );
    expect(newPassword()).toHaveAttribute('aria-invalid', 'true');
    // Both passwords are empty, so they match: the confirmation is not a failing field here.
    expect(confirm()).not.toHaveAttribute('aria-invalid', 'true');
    expect(newPassword()).toHaveFocus();
  });

  it('shows Passwords do not match under Confirm and sends nothing (AC-1)', async () => {
    const user = await renderReset();
    await screen.findByRole('heading', { level: 1 });
    await fill(user, { confirmation: 'Abcdef1?' });

    await user.click(submitButton());

    expect(fetchMock).not.toHaveBeenCalled();
    expect(confirm()).toHaveAccessibleDescription(
      expect.stringContaining('Passwords do not match.'),
    );
    expect(confirm()).toHaveFocus();
  });

  it('clears only the edited field error and its aria-invalid (AC-1)', async () => {
    const user = await renderReset();
    await screen.findByRole('heading', { level: 1 });
    await fill(user, { password: 'abc', confirmation: 'abd' });
    await user.click(submitButton());
    expect(newPassword()).toHaveAttribute('aria-invalid', 'true');
    expect(confirm()).toHaveAttribute('aria-invalid', 'true');

    await user.type(newPassword(), 'x');

    expect(newPassword()).not.toHaveAttribute('aria-invalid', 'true');
    expect(newPassword()).not.toHaveAccessibleDescription(
      expect.stringContaining('This value is too short.'),
    );
    expect(confirm()).toHaveAttribute('aria-invalid', 'true');
    expect(confirm()).toHaveAccessibleDescription(
      expect.stringContaining('Passwords do not match.'),
    );
  });

  it('shows the server field errors under both fields, focuses New password, and clears one on edit (AC-1)', async () => {
    fetchMock.mockResolvedValue(
      bff(400, {
        code: 'validation_failed',
        fieldErrors: { password: ['password_policy'], passwordConfirmation: ['matches_password'] },
      }),
    );
    const user = await renderReset();
    await screen.findByRole('heading', { level: 1 });
    await fill(user);

    await user.click(submitButton());

    await waitFor(() => expect(newPassword()).toHaveFocus());
    expect(newPassword()).toHaveAccessibleDescription(
      expect.stringContaining('The password does not meet every requirement in the list.'),
    );
    expect(confirm()).toHaveAccessibleDescription(
      expect.stringContaining('Passwords do not match.'),
    );
    expect(toast.getToasts()).toHaveLength(0);

    await user.type(confirm(), 'x');

    expect(confirm()).not.toHaveAttribute('aria-invalid', 'true');
    expect(newPassword()).toHaveAttribute('aria-invalid', 'true');
  });
});

describe('ResetPassword link failures (AC-3)', () => {
  it.each([
    ['password_reset_link_expired', 'Reset Link Expired', 'The link is only valid for 30 minutes.'],
    [
      'password_reset_link_invalid',
      'Invalid Reset Link',
      'This link is invalid or has already been used.',
    ],
  ])(
    'replaces the form after a 422 %s and focuses the heading (AC-3)',
    async (code, title, text) => {
      fetchMock.mockResolvedValue(bff(422, { code }));
      const user = await renderReset();
      await screen.findByRole('heading', { level: 1 });
      await fill(user);

      await user.click(submitButton());

      const view = await heading(title);
      await waitFor(() => expect(view).toHaveFocus());
      expect(screen.getByText(text, { exact: false })).toBeInTheDocument();
      expect(screen.queryByLabelText(L.en.newPassword)).toBeNull();
      expect(screen.queryByRole('button', { name: 'Update Password' })).toBeNull();
      expect(replaceState).toHaveBeenCalledWith(null, '', '/en/reset-password');
      expect(screen.getByRole('link', { name: 'Request New Link' })).toHaveAttribute(
        'href',
        '/en/forgot-password',
      );
      expect(screen.getByRole('link', { name: 'Back to Login' })).toHaveAttribute(
        'href',
        '/en/login',
      );
      expect(toast.getToasts()).toHaveLength(0);
      expect(document.querySelectorAll('svg:not([aria-hidden="true"])')).toHaveLength(0);
      expect(replace).not.toHaveBeenCalled();
    },
  );

  it('shows the Ukrainian expired view with its two actions (AC-3)', async () => {
    fetchMock.mockResolvedValue(bff(422, { code: 'password_reset_link_expired' }));
    const user = await renderReset({ token: TOKEN }, 'uk');
    await screen.findByRole('heading', { level: 1 });
    await user.type(newPassword('uk'), PASSWORD);
    await user.type(confirm('uk'), PASSWORD);

    await user.click(submitButton('uk'));

    expect(await heading('Термін дії посилання минув')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Запросити нове посилання' })).toHaveAttribute(
      'href',
      '/uk/forgot-password',
    );
    expect(screen.getByRole('link', { name: 'Назад до входу' })).toHaveAttribute(
      'href',
      '/uk/login',
    );
    expect(replaceState).toHaveBeenCalledWith(null, '', '/uk/reset-password');
  });

  it.each([
    ['no token', {}],
    ['an empty token', { token: '' }],
    ['a repeated token', { token: ['a', 'b'] }],
  ] satisfies [string, Query][])(
    'shows the invalid view at once for %s, sends nothing and does not move focus (AC-3)',
    async (_name, query) => {
      await renderReset(query);

      expect(await heading('Invalid Reset Link')).toBeInTheDocument();
      expect(fetchMock).not.toHaveBeenCalled();
      expect(replaceState).toHaveBeenCalledWith(null, '', '/en/reset-password');
      expect(document.body).toHaveFocus();
      expect(screen.queryByLabelText(L.en.newPassword)).toBeNull();
      expect(screen.getByRole('link', { name: 'Request New Link' })).toHaveAttribute(
        'href',
        '/en/forgot-password',
      );
      expect(screen.getByRole('link', { name: 'Back to Login' })).toHaveAttribute(
        'href',
        '/en/login',
      );
      expect(document.querySelectorAll('svg:not([aria-hidden="true"])')).toHaveLength(0);
    },
  );
});

describe('ResetPassword loading and errors (AC-4)', () => {
  it('shows Updating… with the fields visible while the request is pending and sends one request', async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    const user = await renderReset();
    await screen.findByRole('heading', { level: 1 });
    await fill(user);

    await user.click(submitButton());
    const button = await screen.findByRole('button', { name: L.en.submitting });
    await user.click(button);
    await user.keyboard('{Enter}');

    expect(button).toBeDisabled();
    expect(newPassword()).toBeVisible();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['a 500', () => fetchMock.mockResolvedValue(bff(500, { code: 'unexpected' }))],
    ['an unknown code', () => fetchMock.mockResolvedValue(bff(500, { code: 'something_else' }))],
    ['a non-JSON body', () => fetchMock.mockResolvedValue(new Response('<html>', { status: 502 }))],
    ['a network error', () => fetchMock.mockRejectedValue(new TypeError('network'))],
  ])(
    'toasts the error, keeps the values, focuses New password and allows a retry after %s',
    async (_name, arrange) => {
      arrange();
      const user = await renderReset();
      await screen.findByRole('heading', { level: 1 });
      await fill(user);

      await user.click(submitButton());

      const region = await screen.findByRole('region', { name: 'Notifications' });
      expect(
        await within(region).findByText('Something went wrong. Please try again.'),
      ).toBeInTheDocument();
      expect(newPassword()).toHaveFocus();
      expect(newPassword()).toHaveValue(PASSWORD);
      expect(confirm()).toHaveValue(PASSWORD);
      expect(submitButton()).toBeEnabled();
      expect(replace).not.toHaveBeenCalled();
      expect(replaceState).not.toHaveBeenCalled();

      await user.click(submitButton());

      await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    },
  );
});
