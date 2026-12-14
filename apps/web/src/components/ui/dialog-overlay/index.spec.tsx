import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { getRereadSnapshot } from '@/lib/utils/page-reread-store';
import { TestProviders } from '@/test/render-with-i18n';

const isHeld = () => getRereadSnapshot().isHeld;

const confirm = (open: boolean) => (
  <ConfirmDialog
    open={open}
    onOpenChange={vi.fn()}
    isBusy={false}
    title="Archive this project?"
    description="It will be archived."
    onCloseAutoFocus={vi.fn()}
    actions={<button type="button">Confirm</button>}
  />
);
const sheet = (open: boolean) => (
  <TestProviders>
    <Sheet open={open}>
      <SheetContent>
        <SheetTitle>Menu</SheetTitle>
      </SheetContent>
    </Sheet>
  </TestProviders>
);

describe('DialogOverlay holds the page re-read while a modal is open (AC-2)', () => {
  it('holds while a ConfirmDialog is open and releases when it closes (AC-2)', async () => {
    const view = render(confirm(true));
    expect(isHeld()).toBe(true);

    view.rerender(confirm(false));

    await waitFor(() => expect(isHeld()).toBe(false));
  });

  it('does not hold while a ConfirmDialog is closed (AC-2)', () => {
    render(confirm(false));

    expect(isHeld()).toBe(false);
  });

  it('holds while the navigation Sheet is open and releases when it closes (AC-2)', async () => {
    const view = render(sheet(true));
    expect(isHeld()).toBe(true);

    view.rerender(sheet(false));

    await waitFor(() => expect(isHeld()).toBe(false));
  });

  it('does not hold while a DropdownMenu is open (AC-2)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(
      <TestProviders>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button type="button">Actions</Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem onChoose={vi.fn()}>Open</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </TestProviders>,
    );

    await user.click(screen.getByRole('button', { name: 'Actions' }));

    expect(await screen.findByRole('menuitem', { name: 'Open' })).toBeVisible();
    expect(isHeld()).toBe(false);
  });
});
