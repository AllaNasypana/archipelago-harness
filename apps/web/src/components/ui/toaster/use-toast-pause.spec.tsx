import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useToastPause } from './use-toast-pause';

let hidden = false;
beforeEach(() => {
  hidden = false;
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden });
});
afterEach(() => {
  Reflect.deleteProperty(document, 'hidden');
});

function Harness({ withClose = true }: { withClose?: boolean }) {
  const { isPaused, ref, handlers } = useToastPause();
  return (
    <>
      <button type="button">Outside</button>
      <div ref={ref} data-testid="region" {...handlers}>
        <button type="button">First</button>
        {withClose ? <button type="button">Second</button> : null}
      </div>
      <p>{isPaused ? 'paused' : 'running'}</p>
    </>
  );
}

const paused = () => screen.queryByText('paused') !== null;
const setHidden = (value: boolean) =>
  act(() => {
    hidden = value;
    document.dispatchEvent(new Event('visibilitychange'));
  });

describe('useToastPause (AC-2)', () => {
  it('is not paused at first', () => {
    render(<Harness />);

    expect(paused()).toBe(false);
  });

  it('pauses while the pointer is in the region and resumes when it leaves', async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.hover(screen.getByRole('button', { name: 'First' }));
    expect(paused()).toBe(true);
    await user.unhover(screen.getByRole('button', { name: 'First' }));

    expect(paused()).toBe(false);
  });

  it('pauses while focus is inside and resumes when it moves outside', async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.tab();
    await user.tab();
    expect(screen.getByRole('button', { name: 'First' })).toHaveFocus();
    expect(paused()).toBe(true);
    await user.tab({ shift: true });

    expect(screen.getByRole('button', { name: 'Outside' })).toHaveFocus();
    expect(paused()).toBe(false);
  });

  it('keeps the pause when focus moves between controls inside the region', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.tab();
    await user.tab();

    await user.tab();

    expect(screen.getByRole('button', { name: 'Second' })).toHaveFocus();
    expect(paused()).toBe(true);
  });

  it('stays paused when the pointer leaves while focus stays inside', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.hover(screen.getByRole('button', { name: 'First' }));
    await user.tab();
    await user.tab();

    await user.unhover(screen.getByRole('button', { name: 'First' }));

    expect(screen.getByRole('button', { name: 'First' })).toHaveFocus();
    expect(paused()).toBe(true);
  });

  it('stays paused when focus leaves while the pointer stays inside', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.tab();
    await user.tab();
    await user.hover(screen.getByRole('button', { name: 'First' }));

    await user.tab({ shift: true });

    expect(screen.getByRole('button', { name: 'Outside' })).toHaveFocus();
    expect(paused()).toBe(true);
  });

  it('ends the pause from focus when the focused control is removed (no blur event)', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Harness />);
    await user.tab();
    await user.tab();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Second' })).toHaveFocus();
    expect(paused()).toBe(true);

    rerender(<Harness withClose={false} />);

    await waitFor(() => expect(paused()).toBe(false));
  });

  it('pauses while the tab is hidden and resumes when it is visible again (A1)', () => {
    render(<Harness />);

    setHidden(true);
    expect(paused()).toBe(true);
    setHidden(false);

    expect(paused()).toBe(false);
  });

  it('removes its visibilitychange listener on unmount', () => {
    const remove = vi.spyOn(document, 'removeEventListener');
    const { unmount } = render(<Harness />);

    unmount();

    expect(remove).toHaveBeenCalledWith('visibilitychange', expect.any(Function));
    remove.mockRestore();
  });
});
