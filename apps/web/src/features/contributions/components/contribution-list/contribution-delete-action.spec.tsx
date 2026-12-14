import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { buttonVariants } from '@/styles/button-variants';
import { renderWithI18n } from '@/test/render-with-i18n';
import type { ContributionListItem, DeleteContributionValue } from '../../types';
import { ContributionDeleteAction } from './contribution-delete-action';
import { DeleteContributionContext } from '../delete-contribution-context';

const row = (extra: Partial<ContributionListItem> = {}): ContributionListItem => ({
  id: 'c-1',
  date: '2026-11-23',
  durationMinutes: 150,
  note: 'Morning run',
  goal: { id: 'g-1', name: 'Run', archived: false, completed: false },
  project: { id: 'p-1', name: 'Health Plan', archived: false },
  version: 4,
  weekFinalized: false,
  ...extra,
});
const open = vi.fn<DeleteContributionValue['open']>();

function render(item: ContributionListItem, locale: 'en' | 'uk' = 'en') {
  return renderWithI18n(
    <DeleteContributionContext value={{ open }}>
      <ContributionDeleteAction row={item} locale={locale} />
    </DeleteContributionContext>,
    locale,
  );
}
beforeEach(() => {
  open.mockReset();
});

const NAME = {
  en: 'Delete: 2 h 30 min, Nov 23, 2026, Run',
  uk: 'Видалити: 2 год 30 хв, 23 лист. 2026 р., Run',
} as const;

describe('ContributionDeleteAction (US-04-08-web AC-1)', () => {
  it.each(['en', 'uk'] as const)(
    'is a ghost icon button named with duration, date and Goal in %s, with a hidden Trash2 icon and aria-haspopup (AC-1)',
    (locale) => {
      render(row(), locale);

      const button = screen.getByRole('button', { name: NAME[locale] });
      expect(button).toHaveAttribute('type', 'button');
      expect(button).toHaveAttribute('aria-haspopup', 'dialog');
      expect(button).toHaveClass(
        ...buttonVariants({ variant: 'ghost', size: 'icon' }).split(' '),
        'text-muted-foreground',
      );
      expect(button.querySelector('svg.lucide-trash-2')).toHaveAttribute('aria-hidden', 'true');
      expect(button).toHaveTextContent('');
    },
  );

  it('renders nothing for a Completed Goal row and shows again once it is reopened (US-05-17-web AC-1, D-05-16)', () => {
    const completed = render(
      row({ goal: { id: 'g-1', name: 'Run', archived: false, completed: true } }),
    );
    expect(completed.container).toBeEmptyDOMElement();
    completed.unmount();

    render(row({ goal: { id: 'g-1', name: 'Run', archived: false, completed: false } }));

    expect(screen.getByRole('button', { name: NAME.en })).toBeVisible();
  });

  it.each([
    ['a finalized week', { weekFinalized: true }],
    ['an archived Goal', { goal: { id: 'g-1', name: 'Run', archived: true, completed: false } }],
    ['an archived Project', { project: { id: 'p-1', name: 'Health Plan', archived: true } }],
  ])('renders nothing for the row of %s (AC-1, CON-AC-18, CON-AC-26)', (_name, extra) => {
    const { container } = render(row(extra));

    expect(container).toBeEmptyDOMElement();
  });

  it('hands the row and the clicked button to the owner (AC-1, AC-2)', async () => {
    const user = userEvent.setup();
    let clicked: HTMLElement | null = null;
    open.mockImplementation((_row, event) => {
      clicked = event.currentTarget;
    });
    render(row());

    await user.click(screen.getByRole('button', { name: NAME.en }));

    expect(open).toHaveBeenCalledTimes(1);
    expect(open.mock.calls[0]?.[0]).toMatchObject({ id: 'c-1', version: 4, durationMinutes: 150 });
    expect(clicked).toBe(screen.getByRole('button', { name: NAME.en }));
  });

  it('puts a user-authored Goal name into the name as it is, untranslated (AC-1, BR-032)', () => {
    render(
      row({ goal: { id: 'g-1', name: 'Delete: 1 h', archived: false, completed: false } }),
      'uk',
    );

    expect(
      screen.getByRole('button', {
        name: 'Видалити: 2 год 30 хв, 23 лист. 2026 р., Delete: 1 h',
      }),
    ).toBeVisible();
  });
});
