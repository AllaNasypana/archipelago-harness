import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { buttonVariants } from '@/styles/button-variants';
import { renderWithI18n } from '@/test/render-with-i18n';
import type { ContributionListItem, EditContributionValue } from '../../types';
import { EditContributionContext } from '../edit-contribution-context';
import { ContributionEditAction } from './index';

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
const open = vi.fn<NonNullable<EditContributionValue['open']>>();

function render(
  item: ContributionListItem,
  locale: 'en' | 'uk' = 'en',
  value: EditContributionValue = { open },
) {
  return renderWithI18n(
    <EditContributionContext value={value}>
      <ContributionEditAction row={item} locale={locale} />
    </EditContributionContext>,
    locale,
  );
}
beforeEach(() => {
  open.mockReset();
});

const NAME = {
  en: 'Edit: 2 h 30 min, Nov 23, 2026, Run',
  uk: 'Редагувати: 2 год 30 хв, 23 лист. 2026 р., Run',
} as const;

describe('ContributionEditAction (US-05-19-web AC-1)', () => {
  it.each(['en', 'uk'] as const)(
    'is a ghost icon button named with duration, date and Goal in %s, with a hidden Pencil icon and aria-haspopup (AC-1)',
    (locale) => {
      render(row(), locale);

      const button = screen.getByRole('button', { name: NAME[locale] });
      expect(button).toHaveAttribute('type', 'button');
      expect(button).toHaveAttribute('aria-haspopup', 'dialog');
      expect(button).toHaveClass(
        ...buttonVariants({ variant: 'ghost', size: 'icon' }).split(' '),
        'text-muted-foreground',
      );
      expect(button.querySelector('svg.lucide-pencil')).toHaveAttribute('aria-hidden', 'true');
      expect(button).toHaveTextContent('');
    },
  );

  it('renders nothing while the owner offers no action (AC-1)', () => {
    render(row(), 'en', { open: null });

    expect(screen.queryByRole('button')).toBeNull();
  });

  it.each([
    ['a finalized week', { weekFinalized: true }],
    ['an archived Goal', { goal: { id: 'g-1', name: 'Run', archived: true, completed: false } }],
    ['an archived Project', { project: { id: 'p-1', name: 'Health Plan', archived: true } }],
    ['a Completed Goal', { goal: { id: 'g-1', name: 'Run', archived: false, completed: true } }],
  ] as const)('renders nothing for a read-only row of %s (AC-1)', (_name, extra) => {
    render(row(extra));

    expect(screen.queryByRole('button')).toBeNull();
  });

  it('hands the row and the click event to the owner (AC-1)', async () => {
    render(row());

    await userEvent.setup().click(screen.getByRole('button', { name: NAME.en }));

    expect(open).toHaveBeenCalledTimes(1);
    expect(open.mock.calls[0]?.[0]).toMatchObject({ id: 'c-1', version: 4, durationMinutes: 150 });
    expect(open.mock.calls[0]?.[1]).toMatchObject({ type: 'click' });
  });
});
