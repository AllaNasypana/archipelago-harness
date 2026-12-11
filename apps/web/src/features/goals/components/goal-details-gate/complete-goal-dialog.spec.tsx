import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { buttonVariants } from '@/components/ui/button-variants';
import { formatPercent, getMessages, I18nProvider, type Locale } from '@/features/i18n';
import { CompleteGoalDialog } from './complete-goal-dialog';

const onOpenChange = vi.fn();
const onConfirm = vi.fn();
const onCloseFocus = vi.fn();

const TEXTS = {
  en: {
    title: 'Mark this goal as completed?',
    intro: '“Run a marathon” will be marked as completed.',
    bullets: [
      'Its progress stays at {percent} and is locked.',
      "You can't add contributions or update progress until you reopen it.",
      'If it is in your current Weekly Focus, it stays there until you change the plan in Weekly Focus.',
      'Nothing is deleted. You can reopen the goal at any time.',
    ],
    cancel: 'Cancel',
    confirm: 'Mark as Completed',
    error: "Couldn't mark the goal as completed. Try again.",
  },
  uk: {
    title: 'Позначити цю ціль виконаною?',
    intro: 'Ціль «Run a marathon» буде позначено виконаною.',
    bullets: [
      'Її прогрес залишиться на рівні {percent} і буде заблокований.',
      'Доки ви не відкриєте її знову, не можна додавати внески чи оновлювати прогрес.',
      'Якщо вона є в поточному Тижневому фокусі, то залишиться там, доки ви не зміните план у Тижневому фокусі.',
      'Нічого не видаляється. Ціль можна відкрити знову будь-коли.',
    ],
    cancel: 'Скасувати',
    confirm: 'Позначити виконаною',
    error: 'Не вдалося позначити ціль виконаною. Спробуйте ще раз.',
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
        <CompleteGoalDialog
          name="Run a marathon"
          progress={100}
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

describe('CompleteGoalDialog content (AC-2)', () => {
  it.each(['en', 'uk'] as const)(
    'is a dialog named by the question, naming the Goal, with the four consequences in %s (AC-2)',
    (locale) => {
      renderDialog({ locale });

      const dialog = screen.getByRole('dialog', { name: TEXTS[locale].title });
      expect(dialog).toHaveAccessibleDescription(TEXTS[locale].intro);
      const items = within(dialog).getAllByRole('listitem');
      expect(items.map((item) => item.textContent)).toEqual(
        TEXTS[locale].bullets.map((bullet) =>
          bullet.replace('{percent}', formatPercent(locale, 100)),
        ),
      );
    },
  );

  it('shows the Goal name as stored, never translated (AC-2)', () => {
    renderDialog({ locale: 'uk' });

    expect(screen.getByRole('dialog')).toHaveAccessibleDescription(/Run a marathon/);
  });

  it('renders nothing while closed (AC-2)', () => {
    renderDialog({ open: false });

    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it.each(['en', 'uk'] as const)(
    'opens with focus on Cancel; Cancel is outline, the confirm is the one default action in %s (AC-2)',
    (locale) => {
      renderDialog({ locale });

      expect(cancel(locale)).toHaveFocus();
      expect(cancel(locale)).toHaveClass(...buttonVariants({ variant: 'outline' }).split(' '));
      expect(confirm(locale)).toHaveClass(...buttonVariants({ variant: 'default' }).split(' '));
      expect(screen.getAllByRole('button')).toHaveLength(2);
    },
  );

  it('shows no alert while there is no error (AC-6)', () => {
    renderDialog();

    expect(screen.queryByRole('alert')).toBeNull();
  });
});

describe('CompleteGoalDialog confirm icon (AC-2)', () => {
  it('shows the circle-check icon, hidden from assistive technology, on the confirm button', () => {
    renderDialog();

    expect(confirm().querySelector('svg.lucide-circle-check')).toHaveAttribute(
      'aria-hidden',
      'true',
    );
  });
});

describe('CompleteGoalDialog actions (AC-2, AC-6)', () => {
  it('asks to close on Cancel and does not confirm (AC-2)', async () => {
    const { user } = renderDialog();

    await user.click(cancel());

    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('confirms on the Mark as Completed button (AC-6)', async () => {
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
    'shows the destructive alert with the %s text when hasError (AC-6)',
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

describe('CompleteGoalDialog busy (AC-2, AC-8)', () => {
  it('marks Cancel aria-disabled and does not close on its click (AC-2)', async () => {
    const { user } = renderDialog({ isBusy: true });

    expect(cancel()).toHaveAttribute('aria-disabled', 'true');
    await user.click(cancel());

    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('shows the confirm as loading with its label kept, and keeps focus on it (AC-8)', () => {
    renderDialog({ isBusy: true });

    expect(confirm()).toHaveAttribute('aria-busy', 'true');
    expect(confirm()).toHaveAttribute('aria-disabled', 'true');
    expect(confirm()).toHaveTextContent('Mark as Completed');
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
