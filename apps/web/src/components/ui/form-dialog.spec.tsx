import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ReactNode } from 'react';
import { useFormDialog } from '@/hooks/use-form-dialog';
import { useFormDialogState } from '@/hooks/use-form-dialog-state';
import { renderWithI18n } from '@/test/render-with-i18n';
import { FormDialog, FormDialogContent, FormDialogTrigger } from './form-dialog';

type HarnessProps = {
  isBusy?: boolean;
  onDismiss?: () => void;
  secondTrigger?: boolean;
  onHide?: (hide: () => void) => void;
  children?: ReactNode;
};

function Closer() {
  const { close, isOpen } = useFormDialog();
  return (
    <>
      <p data-testid="is-open">{String(isOpen)}</p>
      <button type="button" onClick={close}>
        Done
      </button>
    </>
  );
}

function Harness({ isBusy, onDismiss, secondTrigger, onHide, children }: HarnessProps) {
  const [showFirst, setShowFirst] = useState(true);
  onHide?.(() => setShowFirst(false));
  return (
    <FormDialog>
      <main>
        <h1 tabIndex={-1}>Page title</h1>
        {showFirst ? (
          <FormDialogTrigger asChild>
            <button type="button">Open one</button>
          </FormDialogTrigger>
        ) : null}
        {secondTrigger ? (
          <FormDialogTrigger asChild>
            <button type="button">Open two</button>
          </FormDialogTrigger>
        ) : null}
        <button type="button">Outside</button>
      </main>
      <FormDialogContent title="Add thing" closeLabel="Close" isBusy={isBusy} onDismiss={onDismiss}>
        <input aria-label="First field" />
        <input aria-label="Second field" />
        <Closer />
        {children}
      </FormDialogContent>
    </FormDialog>
  );
}

const setup = (props: HarnessProps = {}) => ({
  user: userEvent.setup({ pointerEventsCheck: 0 }),
  ...renderWithI18n(<Harness {...props} />),
});
const dialog = () => screen.getByRole('dialog', { name: 'Add thing' });
const first = () => within(dialog()).getByRole('textbox', { name: 'First field' });
const closeControl = () => within(dialog()).getByRole('button', { name: 'Close' });

beforeEach(async () => {
  // A dialog left open by the previous test reports its close-autofocus in a timeout after cleanup.
  await new Promise((resolve) => setTimeout(resolve));
});

describe('FormDialog open and focus (US-04-04-web AC-1, AC-7)', () => {
  it('renders no dialog until the trigger is activated, then a named modal dialog (AC-1)', async () => {
    const { user } = setup();
    expect(screen.queryByRole('dialog')).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Open one' }));

    expect(dialog()).toHaveAttribute('aria-modal', 'true');
    expect(within(dialog()).getByRole('heading', { name: 'Add thing' })).toBeVisible();
  });

  it('starts the focus on the first field, not on the close control (AC-7)', async () => {
    const { user } = setup();

    await user.click(screen.getByRole('button', { name: 'Open one' }));

    await waitFor(() => expect(first()).toHaveFocus());
  });

  it('reports its state through useFormDialog (AC-1)', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: 'Open one' }));

    expect(screen.getByTestId('is-open')).toHaveTextContent('true');
  });

  it('is full width minus 16 px margins, at most max-w-lg, and scrolls inside (AC-7, NFR-006)', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: 'Open one' }));

    expect(dialog()).toHaveClass(
      'w-[calc(100vw-2rem)]',
      'max-w-lg',
      'max-h-[calc(100dvh-2rem)]',
      'overflow-y-auto',
    );
  });
});

describe('FormDialog focus trap and inert page (pattern 12, AC-7)', () => {
  it('wraps Tab and Shift+Tab inside the dialog (AC-7)', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: 'Open one' }));
    await waitFor(() => expect(first()).toHaveFocus());

    await user.tab({ shift: true });
    expect(closeControl()).toHaveFocus();
    await user.tab({ shift: true });
    expect(within(dialog()).getByRole('button', { name: 'Done' })).toHaveFocus();
    await user.tab();
    expect(closeControl()).toHaveFocus();
  });

  it('hides the page from assistive technology while the dialog is not hidden (AC-7)', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: 'Open one' }));

    await waitFor(() =>
      expect(
        screen
          .getByRole('button', { name: 'Outside', hidden: true })
          .closest('[aria-hidden="true"]'),
      ).not.toBeNull(),
    );
    expect(dialog().closest('[aria-hidden="true"]')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Outside' })).toBeNull();
  });

  it('pulls the focus back inside when an outside control is focused (AC-7)', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: 'Open one' }));
    await waitFor(() => expect(first()).toHaveFocus());
    const outside = screen.getByRole('button', { name: 'Outside', hidden: true });

    act(() => outside.focus());

    await waitFor(() => expect(dialog()).toContainElement(document.activeElement as HTMLElement));
  });
});

describe('FormDialog closing (AC-6)', () => {
  it('closes by the close control, Escape and an outside click when no onDismiss is given (AC-6)', async () => {
    const { user } = setup();
    for (const close of [
      () => user.click(closeControl()),
      () => user.keyboard('{Escape}'),
      () => user.click(document.body),
    ]) {
      await user.click(screen.getByRole('button', { name: 'Open one' }));
      await close();
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    }
  });

  it('hands the close control, Escape and an outside click to onDismiss and stays open (AC-6)', async () => {
    const onDismiss = vi.fn();
    const { user } = setup({ onDismiss });
    await user.click(screen.getByRole('button', { name: 'Open one' }));

    await user.click(closeControl());
    await user.keyboard('{Escape}');
    await user.click(document.body);

    expect(onDismiss).toHaveBeenCalledTimes(3);
    expect(dialog()).toBeVisible();
  });

  it('closes only through close() from useFormDialog when onDismiss is given (AC-6)', async () => {
    const { user } = setup({ onDismiss: vi.fn() });
    await user.click(screen.getByRole('button', { name: 'Open one' }));

    await user.click(within(dialog()).getByRole('button', { name: 'Done' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('ignores the close control, Escape and an outside click while busy (AC-6)', async () => {
    const onDismiss = vi.fn();
    const { user } = setup({ isBusy: true, onDismiss });
    await user.click(screen.getByRole('button', { name: 'Open one' }));

    await user.click(closeControl());
    await user.keyboard('{Escape}');
    await user.click(document.body);

    expect(onDismiss).not.toHaveBeenCalled();
    expect(dialog()).toBeVisible();
  });
});

describe('FormDialog focus return (AC-7)', () => {
  it('returns the focus to the trigger that opened it (AC-7)', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: 'Open one' }));

    await user.click(within(dialog()).getByRole('button', { name: 'Done' }));

    await waitFor(() => expect(screen.getByRole('button', { name: 'Open one' })).toHaveFocus());
  });

  it('returns the focus to the one of two triggers that was used (AC-7)', async () => {
    const { user } = setup({ secondTrigger: true });
    await user.click(screen.getByRole('button', { name: 'Open two' }));

    await user.click(within(dialog()).getByRole('button', { name: 'Done' }));

    await waitFor(() => expect(screen.getByRole('button', { name: 'Open two' })).toHaveFocus());
  });

  it('returns the focus to the page title when the trigger is gone (AC-7)', async () => {
    let hide = () => {};
    const { user } = setup({ onHide: (fn) => (hide = fn) });
    await user.click(screen.getByRole('button', { name: 'Open one' }));
    act(() => hide());

    await user.click(within(dialog()).getByRole('button', { name: 'Done' }));

    await waitFor(() =>
      expect(screen.getByRole('heading', { name: 'Page title', hidden: true })).toHaveFocus(),
    );
  });
});

function Owned({ initialFocus }: { initialFocus?: string }) {
  const state = useFormDialogState();
  return (
    <>
      <p data-testid="owner-open">{String(state.isOpen)}</p>
      <h1 tabIndex={-1}>Owned page title</h1>
      <button
        type="button"
        onClick={(event) => {
          state.rememberOpener(event);
          state.handleOpenChange(true);
        }}
      >
        Open owned
      </button>
      <FormDialog state={state}>
        <FormDialogContent title="Owned thing" closeLabel="Close" initialFocus={initialFocus}>
          <input aria-label="First field" />
          <input aria-label="Second field" data-start="" />
          <Closer />
        </FormDialogContent>
      </FormDialog>
    </>
  );
}
const ownedSetup = (initialFocus?: string) => ({
  user: userEvent.setup({ pointerEventsCheck: 0 }),
  ...renderWithI18n(<Owned initialFocus={initialFocus} />),
});
const owned = () => screen.getByRole('dialog', { name: 'Owned thing' });

describe('FormDialog with an external state (US-04-07-web AC-2, AC-6)', () => {
  it('opens and closes by the state its owner made, and the owner reads it (AC-2)', async () => {
    const { user } = ownedSetup();
    expect(screen.queryByRole('dialog')).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Open owned' }));

    expect(owned()).toBeVisible();
    expect(screen.getByTestId('owner-open')).toHaveTextContent('true');
    await user.click(within(owned()).getByRole('button', { name: 'Done' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(screen.getByTestId('owner-open')).toHaveTextContent('false');
  });

  it('returns the focus to the opener the owner remembered (AC-6)', async () => {
    const { user } = ownedSetup();
    await user.click(screen.getByRole('button', { name: 'Open owned' }));

    await user.click(within(owned()).getByRole('button', { name: 'Done' }));

    await waitFor(() => expect(screen.getByRole('button', { name: 'Open owned' })).toHaveFocus());
  });
});

describe('FormDialogContent initialFocus (US-04-07-web AC-2)', () => {
  it('focuses the element the selector names instead of the first field (AC-2)', async () => {
    const { user } = ownedSetup('[data-start]');

    await user.click(screen.getByRole('button', { name: 'Open owned' }));

    await waitFor(() =>
      expect(within(owned()).getByRole('textbox', { name: 'Second field' })).toHaveFocus(),
    );
  });

  it('keeps the first field as the start when no selector is given (AC-2)', async () => {
    const { user } = ownedSetup();

    await user.click(screen.getByRole('button', { name: 'Open owned' }));

    await waitFor(() =>
      expect(within(owned()).getByRole('textbox', { name: 'First field' })).toHaveFocus(),
    );
  });
});
