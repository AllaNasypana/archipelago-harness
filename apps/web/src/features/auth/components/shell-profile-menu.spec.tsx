import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/toaster';
import { getMessages, I18nProvider } from '@/features/i18n';
import { useLeaveGuard } from '@/hooks/use-leave-guard';
import { fakeLeaveGuard, guardWrapper } from '@/test/fake-leave-guard';
import { TestProviders } from '@/test/render-with-i18n';
import { postSignOut } from '../requests/post-sign-out';
import { ShellProfileMenu } from './shell-profile-menu';

vi.mock('next/navigation', () => ({
  usePathname: () => '/en/dashboard',
  useRouter: () => ({ push: vi.fn() }),
}));
vi.mock('@/features/i18n/actions/set-locale-cookie', () => ({ setLocaleCookie: vi.fn() }));
vi.mock('../requests/post-sign-out', () => ({ postSignOut: vi.fn() }));

const original = window.location;
const replace = vi.fn();
const signOut = vi.mocked(postSignOut);
const UNEXPECTED = 'Something went wrong. Please try again.';

function ArmButton() {
  const guard = useLeaveGuard();
  return (
    <button type="button" onClick={() => guard.arm(() => {})}>
      arm
    </button>
  );
}

function renderMenu(fullName: string | null = 'Ada Lovelace') {
  const view = render(
    <TestProviders>
      <QueryClientProvider client={new QueryClient()}>
        <ArmButton />
        <ShellProfileMenu fullName={fullName} />
      </QueryClientProvider>
      <Toaster />
    </TestProviders>,
  );
  return { user: userEvent.setup({ pointerEventsCheck: 0 }), unmount: view.unmount };
}

const profileButton = (name = 'Ada Lovelace') => screen.getByRole('button', { name });
const toastRegion = () => screen.getByRole('region', { name: 'Notifications' });

async function chooseLogOut(user: ReturnType<typeof userEvent.setup>) {
  await user.click(profileButton());
  await user.click(await screen.findByRole('menuitem', { name: 'Log out' }));
}

beforeEach(() => {
  signOut.mockReset();
  replace.mockReset();
  Object.defineProperty(window, 'location', {
    configurable: true,
    value: { pathname: '/en/dashboard', search: '', replace },
  });
});
afterEach(async () => {
  Object.defineProperty(window, 'location', { configurable: true, value: original });
  act(() => {
    toast.dismiss();
  });
  await waitFor(() => expect(toast.getToasts()).toHaveLength(0));
});

describe('ShellProfileMenu content (AC-2)', () => {
  it('renders the profile menu button named by the Full Name', () => {
    renderMenu();

    expect(profileButton()).toHaveAttribute('aria-haspopup', 'menu');
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('is named Profile when the name is unknown', () => {
    renderMenu(null);

    expect(profileButton('Profile')).toBeInTheDocument();
  });
});

describe('ShellProfileMenu Log out (AC-4)', () => {
  it('logs out at once when nothing is armed: one request, then Login', async () => {
    signOut.mockResolvedValue('signed-out');
    const { user } = renderMenu();

    await chooseLogOut(user);

    await waitFor(() => expect(signOut).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/en/login?signed-out=1'));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('asks with the menu closed and the focus on its button, and sends no request', async () => {
    const seen: { menuOpen: boolean; focusIsButton: boolean }[] = [];
    const guard = fakeLeaveGuard({
      request: vi.fn(() => {
        seen.push({
          menuOpen: screen.queryByRole('menu') !== null,
          focusIsButton: document.activeElement === profileButton(),
        });
      }),
    });
    const Guard = guardWrapper(guard);
    render(
      <I18nProvider locale="en" messages={getMessages('en')}>
        <Guard>
          <QueryClientProvider client={new QueryClient()}>
            <ShellProfileMenu fullName="Ada Lovelace" />
          </QueryClientProvider>
        </Guard>
      </I18nProvider>,
    );

    await chooseLogOut(userEvent.setup({ pointerEventsCheck: 0 }));

    await waitFor(() => expect(guard.request).toHaveBeenCalledTimes(1));
    expect(seen).toEqual([{ menuOpen: false, focusIsButton: true }]);
    expect(signOut).not.toHaveBeenCalled();
  });

  it('opens Unsaved changes when armed; Stay on Page returns the focus to the button', async () => {
    const { user } = renderMenu();
    await user.click(screen.getByRole('button', { name: 'arm' }));

    await chooseLogOut(user);

    expect(await screen.findByRole('dialog', { name: 'Unsaved changes' })).toBeInTheDocument();
    expect(screen.queryByRole('menu')).toBeNull();
    expect(signOut).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Stay on Page' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(profileButton()).toHaveFocus());
    expect(signOut).not.toHaveBeenCalled();
  });

  it('sends the request once on Discard Changes', async () => {
    signOut.mockResolvedValue('signed-out');
    const { user } = renderMenu();
    await user.click(screen.getByRole('button', { name: 'arm' }));
    await chooseLogOut(user);
    await screen.findByRole('dialog', { name: 'Unsaved changes' });

    await user.click(screen.getByRole('button', { name: 'Discard Changes' }));

    await waitFor(() => expect(signOut).toHaveBeenCalledTimes(1));
  });
});

describe('ShellProfileMenu pending and failure (AC-4, C5)', () => {
  it('shows nothing new while pending and sends one request when Log out is chosen again', async () => {
    signOut.mockReturnValue(new Promise(() => {}));
    const { user } = renderMenu();
    await chooseLogOut(user);
    await waitFor(() => expect(signOut).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(profileButton()).toHaveFocus());

    await user.click(profileButton());
    const again = await screen.findByRole('menuitem', { name: 'Log out' });
    expect(again).not.toHaveAttribute('aria-disabled');
    expect(again).not.toHaveAttribute('aria-busy');
    expect(within(screen.getByRole('menu')).queryByRole('status')).toBeNull();
    await user.click(again);

    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
    expect(signOut).toHaveBeenCalledTimes(1);
  });

  it('shows the unexpected toast after a failure, then sends again on the next choice', async () => {
    signOut.mockResolvedValue('failed');
    const { user } = renderMenu();

    await chooseLogOut(user);

    expect(await within(toastRegion()).findByText(UNEXPECTED)).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
    await waitFor(() => expect(profileButton()).toHaveFocus());

    await chooseLogOut(user);

    await waitFor(() => expect(signOut).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(toast.getToasts()).toHaveLength(1));
  });

  it('dismisses its toast when it unmounts', async () => {
    signOut.mockResolvedValue('failed');
    const { user, unmount } = renderMenu();
    await chooseLogOut(user);
    await within(toastRegion()).findByText(UNEXPECTED);

    unmount();

    await waitFor(() => expect(toast.getToasts()).toHaveLength(0));
  });
});
