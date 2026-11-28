import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/toaster';
import { getMessages, I18nProvider, type Locale } from '@/features/i18n';
import { LogOutButton } from './log-out-button';
import { LeaveGuardProvider } from '@/providers/leave-guard-provider';

const original = window.location;
const replace = vi.fn();
const fetchMock = vi.fn<typeof fetch>();
const UNEXPECTED = 'Something went wrong. Please try again.';

function renderButton(locale: Locale = 'en') {
  const client = new QueryClient();
  return render(
    <I18nProvider locale={locale} messages={getMessages(locale)}>
      <LeaveGuardProvider>
        <QueryClientProvider client={client}>
          <LogOutButton />
        </QueryClientProvider>
        <Toaster />
      </LeaveGuardProvider>
    </I18nProvider>,
  );
}

const button = (name = 'Log out') => screen.getByRole('button', { name });
const toastRegion = () => screen.getByRole('region', { name: 'Notifications' });
const reply = (status: number, body?: unknown) =>
  fetchMock.mockResolvedValue(
    new Response(body === undefined ? null : JSON.stringify(body), { status }),
  );

beforeEach(() => {
  fetchMock.mockReset();
  replace.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  Object.defineProperty(window, 'location', {
    configurable: true,
    value: { pathname: '/en/dashboard', search: '', replace },
  });
});
afterEach(async () => {
  vi.unstubAllGlobals();
  Object.defineProperty(window, 'location', { configurable: true, value: original });
  act(() => {
    toast.dismiss();
  });
  await waitFor(() => expect(toast.getToasts()).toHaveLength(0));
});

describe('LogOutButton content (AC-1)', () => {
  it.each([
    ['en', 'Log out'],
    ['uk', 'Вийти'],
  ] as const)('has the accessible name %s → %s and a hidden icon', (locale, name) => {
    renderButton(locale);

    const logOut = button(name);
    expect(logOut).toHaveAttribute('type', 'button');
    expect(logOut.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('is destructive text with an underline on hover, a focus ring and no hover background (AC-1)', () => {
    renderButton();

    const logOut = button();
    expect(logOut).toHaveClass('text-destructive', 'hover:underline', 'focus-ring');
    expect(Array.from(logOut.classList).filter((name) => name.startsWith('hover:bg-'))).toEqual([]);
  });

  it.each([
    ['Enter', '{Enter}'],
    ['Space', ' '],
  ])('is activated by %s with one request (AC-1)', async (_name, key) => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    const user = userEvent.setup();
    renderButton();

    button().focus();
    await user.keyboard(key);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/auth/sign-out');
  });
});

describe('LogOutButton pending (AC-5)', () => {
  it('is aria-disabled and busy, never natively disabled, keeps its label and focus', async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    const user = userEvent.setup();
    renderButton();

    await user.click(button());

    const logOut = button('Log out');
    await waitFor(() => expect(logOut).toHaveAttribute('aria-disabled', 'true'));
    await waitFor(() => expect(logOut).toHaveAttribute('aria-busy', 'true'));
    expect(logOut).not.toHaveAttribute('disabled');
    expect(logOut).toHaveTextContent('Log out');
    expect(logOut).toHaveFocus();
  });

  it('sends one request for a second click and for Enter while pending', async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    const user = userEvent.setup();
    renderButton();

    await user.click(button());
    await user.click(button());
    await user.keyboard('{Enter}');

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('stays aria-disabled after a 204 and navigates to Login', async () => {
    reply(204);
    const user = userEvent.setup();
    renderButton();

    await user.click(button());

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/en/login?signed-out=1'));
    await waitFor(() => expect(button()).toHaveAttribute('aria-disabled', 'true'));
  });

  it.each([
    ['a rejected fetch', () => fetchMock.mockRejectedValue(new TypeError('fetch failed'))],
    ['403 origin_not_allowed', () => reply(403, { code: 'origin_not_allowed' })],
    ['400', () => reply(400, { code: 'validation_failed' })],
    ['401', () => reply(401, { code: 'session_invalid' })],
    ['200 (not 204)', () => reply(200, {})],
  ])(
    'after %s shows one unexpected toast, does not navigate and releases the button',
    async (_name, arrange) => {
      arrange();
      const user = userEvent.setup();
      renderButton();

      await user.click(button());

      expect(await within(toastRegion()).findByText(UNEXPECTED)).toBeInTheDocument();
      const logOut = button();
      await waitFor(() => expect(logOut).not.toHaveAttribute('aria-disabled'));
      expect(logOut).not.toHaveAttribute('aria-busy');
      expect(logOut).toHaveFocus();
      expect(replace).not.toHaveBeenCalled();
    },
  );

  it('keeps exactly one toast after a second failure', async () => {
    reply(403, { code: 'origin_not_allowed' });
    const user = userEvent.setup();
    renderButton();
    await user.click(button());
    await within(toastRegion()).findByText(UNEXPECTED);
    await waitFor(() => expect(button()).not.toHaveAttribute('aria-disabled'));

    await user.click(button());

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(toast.getToasts()).toHaveLength(1));
    // sonner keeps a dismissed toast's <li> until its exit animation ends; wait for its removal.
    await waitFor(() => expect(within(toastRegion()).getAllByText(UNEXPECTED)).toHaveLength(1));
  });

  it('dismisses its toast on unmount', async () => {
    reply(403, { code: 'origin_not_allowed' });
    const user = userEvent.setup();
    const { unmount } = renderButton();
    await user.click(button());
    await within(toastRegion()).findByText(UNEXPECTED);

    unmount();

    await waitFor(() => expect(toast.getToasts()).toHaveLength(0));
  });
});
