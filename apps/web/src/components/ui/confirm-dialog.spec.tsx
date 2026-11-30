import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ConfirmDialog } from './confirm-dialog';

const onOpenChange = vi.fn();
const onCloseAutoFocus = vi.fn();

type Setup = { open?: boolean; isBusy?: boolean };
const tree = ({ open = true, isBusy = false }: Setup = {}) => (
  <ConfirmDialog
    open={open}
    onOpenChange={onOpenChange}
    isBusy={isBusy}
    title="Archive this project?"
    description="“Health Plan” will be archived."
    onCloseAutoFocus={onCloseAutoFocus}
    actions={
      <>
        <button type="button">Cancel</button>
        <button type="button">Confirm</button>
      </>
    }
  >
    <ul>
      <li>Nothing is deleted.</li>
    </ul>
  </ConfirmDialog>
);
const renderDialog = (setup: Setup = {}) => ({
  user: userEvent.setup({ pointerEventsCheck: 0 }),
  ...render(tree(setup)),
});

beforeEach(() => {
  onOpenChange.mockReset();
  onCloseAutoFocus.mockReset();
});

describe('ConfirmDialog', () => {
  it('is a modal dialog named by its title and described by the description (AC-1, AC-7)', () => {
    renderDialog();

    const dialog = screen.getByRole('dialog', { name: 'Archive this project?' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveAccessibleDescription('“Health Plan” will be archived.');
    expect(screen.getByText('Nothing is deleted.')).toBeVisible();
  });

  it('wraps an unbroken title and description at 320 px (US-00-16 AC-3)', () => {
    renderDialog();

    expect(screen.getByRole('heading', { name: 'Archive this project?' })).toHaveClass(
      'wrap-anywhere',
    );
    expect(screen.getByText('“Health Plan” will be archived.')).toHaveClass('wrap-anywhere');
  });

  it('renders nothing while closed (AC-1)', () => {
    renderDialog({ open: false });

    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('opens with focus on the first action button and offers no close "X" (AC-1, AC-2, AC-7)', () => {
    renderDialog();

    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();
    expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual([
      'Cancel',
      'Confirm',
    ]);
  });

  it('asks to close on Esc when idle (AC-2)', async () => {
    const { user } = renderDialog();

    await user.keyboard('{Escape}');

    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
  });

  it('asks to close on a click outside when idle (AC-2)', async () => {
    const { user } = renderDialog();

    await user.click(document.body);

    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('ignores Esc while busy (AC-2, C4)', async () => {
    const { user } = renderDialog({ isBusy: true });

    await user.keyboard('{Escape}');

    expect(onOpenChange).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog')).toBeVisible();
  });

  it('ignores a click outside while busy (AC-2, C4)', async () => {
    const { user } = renderDialog({ isBusy: true });

    await user.click(document.body);

    expect(onOpenChange).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog')).toBeVisible();
  });

  it('hands the close-focus event to the caller (AC-2, C3)', async () => {
    const { rerender } = renderDialog();
    // Radix reports a close in a timeout; the one of the previous test's unmount must not count here.
    await new Promise((resolve) => setTimeout(resolve));
    onCloseAutoFocus.mockClear();

    rerender(tree({ open: false }));

    await waitFor(() => expect(onCloseAutoFocus).toHaveBeenCalledTimes(1));
  });
});
