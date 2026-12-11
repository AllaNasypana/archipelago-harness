import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { GuardedLink } from '@/components/ui/guarded-link';
import { useLeaveGuard } from '@/hooks/use-leave-guard';
import { renderWithI18n } from '@/test/render-with-i18n';

const push = vi.hoisted(() => vi.fn());
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));

const onDiscard = vi.fn();
const action = vi.fn();

function Probe() {
  const guard = useLeaveGuard();
  return (
    <main>
      <h1 tabIndex={-1}>Page</h1>
      <button type="button" onClick={() => guard.arm(onDiscard)}>
        arm
      </button>
      <button type="button" onClick={() => guard.request(action)}>
        exit
      </button>
      <GuardedLink href="/en/projects">Projects</GuardedLink>
    </main>
  );
}

function renderProbe(locale: 'en' | 'uk' = 'en') {
  renderWithI18n(<Probe />, locale);
  return userEvent.setup();
}

const dialog = (name = 'Unsaved changes') => screen.queryByRole('dialog', { name });

beforeEach(() => {
  window.history.replaceState({}, '', '/en/projects/create');
  push.mockReset();
  onDiscard.mockReset();
  action.mockReset();
  vi.spyOn(window.history, 'back').mockImplementation(() => {
    setTimeout(() => {
      window.history.replaceState({}, '');
      window.dispatchEvent(new PopStateEvent('popstate'));
    }, 0);
  });
});
afterEach(() => vi.restoreAllMocks());

describe('LeaveGuardProvider', () => {
  it('runs a request at once while nothing is armed, then holds it once armed behind one dialog (AC-1)', async () => {
    const user = renderProbe();

    await user.click(screen.getByRole('button', { name: 'exit' }));
    expect(action).toHaveBeenCalledTimes(1);
    expect(dialog()).toBeNull();

    await user.click(screen.getByRole('button', { name: 'arm' }));
    await user.click(screen.getByRole('button', { name: 'exit' }));

    expect(await screen.findAllByRole('dialog')).toHaveLength(1);
    expect(dialog()).toBeInTheDocument();
    expect(action).toHaveBeenCalledTimes(1);
  });

  it('shows the dialog in Ukrainian in uk (AC-1)', async () => {
    const user = renderProbe('uk');

    await user.click(screen.getByRole('button', { name: 'arm' }));
    await user.click(screen.getByRole('button', { name: 'exit' }));

    expect(await screen.findByRole('dialog', { name: 'Незбережені зміни' })).toBeInTheDocument();
  });

  it('Stay closes the dialog, drops the action and returns focus to the control (AC-2)', async () => {
    const user = renderProbe();
    await user.click(screen.getByRole('button', { name: 'arm' }));
    await user.click(screen.getByRole('button', { name: 'exit' }));

    await user.click(await screen.findByRole('button', { name: 'Stay on Page' }));

    await waitFor(() => expect(dialog()).toBeNull());
    expect(action).not.toHaveBeenCalled();
    expect(onDiscard).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.getByRole('button', { name: 'exit' })).toHaveFocus());
  });

  it('Escape is Stay (AC-2)', async () => {
    const user = renderProbe();
    await user.click(screen.getByRole('button', { name: 'arm' }));
    await user.click(screen.getByRole('button', { name: 'exit' }));
    await screen.findByRole('dialog');

    await user.keyboard('{Escape}');

    await waitFor(() => expect(dialog()).toBeNull());
    expect(action).not.toHaveBeenCalled();
  });

  it('Discard runs onDiscard, leaves the sentinel, then the held action (AC-2)', async () => {
    const user = renderProbe();
    await user.click(screen.getByRole('button', { name: 'arm' }));
    await user.click(screen.getByRole('button', { name: 'exit' }));

    await user.click(await screen.findByRole('button', { name: 'Discard Changes' }));

    await waitFor(() => expect(action).toHaveBeenCalledTimes(1));
    expect(onDiscard).toHaveBeenCalledTimes(1);
    expect(window.history.back).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(dialog()).toBeNull());
  });

  it('holds a GuardedLink click until Discard, and Stay never pushes (AC-1)', async () => {
    const user = renderProbe();
    await user.click(screen.getByRole('button', { name: 'arm' }));

    await user.click(screen.getByRole('link', { name: 'Projects' }));
    await user.click(await screen.findByRole('button', { name: 'Stay on Page' }));
    await waitFor(() => expect(dialog()).toBeNull());
    expect(push).not.toHaveBeenCalled();

    await user.click(screen.getByRole('link', { name: 'Projects' }));
    await user.click(await screen.findByRole('button', { name: 'Discard Changes' }));

    await waitFor(() => expect(push).toHaveBeenCalledExactlyOnceWith('/en/projects'));
  });
});
