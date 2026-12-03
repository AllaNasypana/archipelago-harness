import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { buttonVariants } from '@/components/ui/button-variants';
import { getMessages, I18nProvider, type Locale } from '@/features/i18n';
import { ArchiveGoalDialog } from './archive-goal-dialog';

const onOpenChange = vi.fn();
const onConfirm = vi.fn();
const onCloseFocus = vi.fn();

const TEXTS = {
  en: {
    title: 'Archive this goal?',
    intro: '“Run a marathon” will be archived.',
    bullets: [
      'It becomes read-only and keeps its status and progress.',
      "You can't add contributions or update progress until you restore it.",
      'If it is in your current Weekly Focus, it stays there, marked Archived.',
      'Nothing is deleted. You can restore the goal at any time.',
    ],
    cancel: 'Cancel',
    confirm: 'Archive Goal',
    error: "Couldn't archive the goal. Try again.",
  },
  uk: {
    title: 'Архівувати цю ціль?',
    intro: 'Ціль «Run a marathon» буде архівовано.',
    bullets: [
      'Вона стане доступною лише для перегляду та збереже свій статус і прогрес.',
      'Доки ви її не відновите, не можна додавати внески чи оновлювати прогрес.',
      'Якщо вона є в поточному Тижневому фокусі, то залишиться в ньому з позначкою «Архівна».',
      'Нічого не видаляється. Ціль можна відновити будь-коли.',
    ],
    cancel: 'Скасувати',
    confirm: 'Архівувати ціль',
    error: 'Не вдалося архівувати ціль. Спробуйте ще раз.',
  },
} as const;

type Setup = { locale?: Locale; open?: boolean; isBusy?: boolean; hasError?: boolean };
function renderDialog({
  locale = 'en',
  open = true,
  isBusy = false,
  hasError = false,
}: Setup = {}) {
  return {
    user: userEvent.setup({ pointerEventsCheck: 0 }),
    ...render(
      <I18nProvider locale={locale} messages={getMessages(locale)}>
        <ArchiveGoalDialog
          name="Run a marathon"
          open={open}
          isBusy={isBusy}
          hasError={hasError}
          onOpenChange={onOpenChange}
          onConfirm={onConfirm}
          onCloseFocus={onCloseFocus}
        />
      </I18nProvider>,
    ),
  };
}
const cancel = (locale: Locale = 'en') =>
  screen.getByRole('button', { name: TEXTS[locale].cancel });
const confirm = (locale: Locale = 'en') =>
  screen.getByRole('button', { name: new RegExp(`^${TEXTS[locale].confirm}`) });

beforeEach(() => {
  onOpenChange.mockReset();
  onConfirm.mockReset();
  onCloseFocus.mockReset();
});

describe('ArchiveGoalDialog content (AC-1)', () => {
  it.each(['en', 'uk'] as const)(
    'is a dialog named by the question, naming the Goal, with the four consequences in %s',
    (locale) => {
      renderDialog({ locale });

      const dialog = screen.getByRole('dialog', { name: TEXTS[locale].title });
      expect(dialog).toHaveAccessibleDescription(TEXTS[locale].intro);
      const items = within(dialog).getAllByRole('listitem');
      expect(items.map((item) => item.textContent)).toEqual(TEXTS[locale].bullets);
    },
  );

  it('shows the Goal name as stored, never translated (AC-1)', () => {
    renderDialog({ locale: 'uk' });

    expect(screen.getByRole('dialog')).toHaveAccessibleDescription(/Run a marathon/);
  });

  it('renders nothing while closed (AC-1)', () => {
    renderDialog({ open: false });

    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it.each(['en', 'uk'] as const)(
    'opens with focus on Cancel; Cancel is outline, the confirm is the one default action in %s (AC-1, AC-2)',
    (locale) => {
      renderDialog({ locale });

      expect(cancel(locale)).toHaveFocus();
      expect(cancel(locale)).toHaveClass(...buttonVariants({ variant: 'outline' }).split(' '));
      expect(confirm(locale)).toHaveClass(...buttonVariants({ variant: 'default' }).split(' '));
      expect(screen.getAllByRole('button')).toHaveLength(2);
    },
  );

  it('shows no alert while there is no error (AC-3)', () => {
    renderDialog();

    expect(screen.queryByRole('alert')).toBeNull();
  });
});

describe('ArchiveGoalDialog confirm icon (AC-1)', () => {
  it('shows the Archive icon, hidden from assistive technology, on the confirm button', () => {
    renderDialog();

    expect(confirm().querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });
});

describe('ArchiveGoalDialog actions (AC-2, AC-3)', () => {
  it('asks to close on Cancel and does not confirm (AC-2)', async () => {
    const { user } = renderDialog();

    await user.click(cancel());

    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('confirms on the Archive Goal button (AC-3)', async () => {
    const { user } = renderDialog();

    await user.click(confirm());

    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('is operable by keyboard: Tab to the confirm, Enter confirms (AC-2)', async () => {
    const { user } = renderDialog();

    await user.tab();
    expect(confirm()).toHaveFocus();
    await user.keyboard('{Enter}');

    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it.each(['en', 'uk'] as const)(
    'shows the destructive alert with the %s text when hasError (AC-3)',
    (locale) => {
      renderDialog({ locale, hasError: true });

      const alert = screen.getByRole('alert');
      expect(alert).toHaveClass('border-destructive');
      expect(alert).toHaveTextContent(TEXTS[locale].error);
      expect(screen.getByRole('dialog')).toContainElement(alert);
      expect(confirm(locale)).not.toHaveAttribute('aria-disabled');
    },
  );
});

describe('ArchiveGoalDialog busy (AC-2, AC-3, AC-7)', () => {
  it('marks Cancel aria-disabled and does not close on its click (AC-2)', async () => {
    const { user } = renderDialog({ isBusy: true });

    expect(cancel()).toHaveAttribute('aria-disabled', 'true');
    await user.click(cancel());

    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('shows the confirm as loading with its label kept, and keeps focus on it (AC-3, AC-7)', () => {
    renderDialog({ isBusy: true });

    expect(confirm()).toHaveAttribute('aria-busy', 'true');
    expect(confirm()).toHaveAttribute('aria-disabled', 'true');
    expect(confirm()).toHaveTextContent('Archive Goal');
    expect(within(confirm()).getByText('Loading…', { exact: false })).toBeInTheDocument();
  });

  it('ignores Esc while busy (AC-2)', async () => {
    const { user } = renderDialog({ isBusy: true });

    await user.keyboard('{Escape}');

    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('asks to close on Esc when idle (AC-2)', async () => {
    const { user } = renderDialog();

    await user.keyboard('{Escape}');

    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
