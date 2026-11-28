import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Locale } from '@/features/i18n';
import { renderWithI18n, TestProviders } from '@/test/render-with-i18n';
import { UnsavedChangesDialog } from './unsaved-changes-dialog';

const onStay = vi.fn();
const onDiscard = vi.fn();
const onCloseAutoFocus = vi.fn();

const TEXTS = {
  en: {
    title: 'Unsaved changes',
    description: 'You have changes that are not saved. If you leave this page, they will be lost.',
    stay: 'Stay on Page',
    discard: 'Discard Changes',
  },
  uk: {
    title: 'Незбережені зміни',
    description: 'Ви маєте незбережені зміни. Якщо ви залишите цю сторінку, їх буде втрачено.',
    stay: 'Залишитися на сторінці',
    discard: 'Відхилити зміни',
  },
} as const;

function renderDialog(locale: Locale = 'en', open = true) {
  return {
    user: userEvent.setup({ pointerEventsCheck: 0 }),
    ...renderWithI18n(
      <UnsavedChangesDialog
        open={open}
        onStay={onStay}
        onDiscard={onDiscard}
        onCloseAutoFocus={onCloseAutoFocus}
      />,
      locale,
    ),
  };
}

beforeEach(async () => {
  // A dialog left open by the previous test reports its close-autofocus in a timeout after cleanup.
  await new Promise((resolve) => setTimeout(resolve));
  onStay.mockReset();
  onDiscard.mockReset();
  onCloseAutoFocus.mockReset();
});

describe('UnsavedChangesDialog', () => {
  it.each(['en', 'uk'] as const)(
    'is a dialog named and described by the %s texts with two actions and no Save (AC-1)',
    (locale) => {
      renderDialog(locale);

      const dialog = screen.getByRole('dialog', { name: TEXTS[locale].title });
      expect(dialog).toHaveAccessibleDescription(TEXTS[locale].description);
      expect(
        within(dialog)
          .getAllByRole('button')
          .map((button) => button.textContent),
      ).toEqual([TEXTS[locale].stay, TEXTS[locale].discard]);
    },
  );

  it('puts Stay on Page first as outline and Discard Changes second as default (AC-1)', () => {
    renderDialog();

    const stay = screen.getByRole('button', { name: 'Stay on Page' });
    const discard = screen.getByRole('button', { name: 'Discard Changes' });
    expect(stay.compareDocumentPosition(discard) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(stay).toHaveClass('border-input', 'bg-card');
    expect(discard).toHaveClass('bg-primary');
  });

  it('focuses Stay on Page when it opens (AC-2)', async () => {
    renderDialog();

    await waitFor(() => expect(screen.getByRole('button', { name: 'Stay on Page' })).toHaveFocus());
  });

  it('renders nothing while closed (AC-1)', () => {
    renderDialog('en', false);

    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('calls onStay for Stay on Page and onDiscard for Discard Changes (AC-2)', async () => {
    const { user } = renderDialog();

    await user.click(screen.getByRole('button', { name: 'Stay on Page' }));
    expect(onStay).toHaveBeenCalledTimes(1);
    expect(onDiscard).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Discard Changes' }));
    expect(onDiscard).toHaveBeenCalledTimes(1);
  });

  it('treats Escape and a click outside as Stay, not Discard (AC-2)', async () => {
    const { user } = renderDialog();

    await user.keyboard('{Escape}');
    expect(onStay).toHaveBeenCalledTimes(1);

    await user.click(document.body);
    expect(onStay).toHaveBeenCalledTimes(2);
    expect(onDiscard).not.toHaveBeenCalled();
  });

  it('hands the close-autofocus event to its caller when it closes (AC-2)', async () => {
    const view = renderDialog();

    view.rerender(
      <TestProviders>
        <UnsavedChangesDialog
          open={false}
          onStay={onStay}
          onDiscard={onDiscard}
          onCloseAutoFocus={onCloseAutoFocus}
        />
      </TestProviders>,
    );

    await waitFor(() => expect(onCloseAutoFocus).toHaveBeenCalledTimes(1));
  });
});
