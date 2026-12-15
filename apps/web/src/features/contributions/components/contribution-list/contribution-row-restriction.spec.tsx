import { screen } from '@testing-library/react';
import { renderWithI18n } from '@/test/render-with-i18n';
import type { ContributionListItem, ContributionRestriction } from '../../types';
import { ContributionRowRestriction } from './contribution-row-restriction';
import { RestoreContributionContext } from '../restore-contribution-context';

const row = (
  goalArchived: boolean,
  projectArchived: boolean,
  weekFinalized = false,
  goalCompleted = false,
): ContributionListItem => ({
  id: 'c-1',
  date: '2026-11-23',
  durationMinutes: 150,
  note: null,
  goal: { id: 'g-1', name: 'Run', archived: goalArchived, completed: goalCompleted },
  project: { id: 'p-1', name: 'Health Plan', archived: projectArchived },
  version: 4,
  weekFinalized,
});

function render(
  restriction: NonNullable<ContributionRestriction>,
  item: ContributionListItem,
  locale: 'en' | 'uk' = 'en',
) {
  return renderWithI18n(
    <RestoreContributionContext value={{ restore: vi.fn(), pending: null }}>
      <ContributionRowRestriction row={item} restriction={restriction} locale={locale} />
    </RestoreContributionContext>,
    locale,
  );
}

describe('ContributionRowRestriction (US-04-14-web AC-1, AC-2, AC-6)', () => {
  it.each([
    ['goal-archived', row(true, false), 'Goal archived', 'Restore Goal “Run”'],
    ['project-archived', row(false, true), 'Project archived', 'Restore Project “Health Plan”'],
    [
      'both-archived',
      row(true, true),
      'Goal and project archived',
      'Restore Project “Health Plan”',
    ],
  ] as const)(
    'shows the %s badge and the one Restore button of its target, in .data-table-tags (AC-1, AC-2)',
    (restriction, item, badge, name) => {
      const { container } = render(restriction, item);

      const tags = container.querySelector('.data-table-tags');
      const text = screen.getByText(badge);
      expect(text).toHaveClass('badge', 'badge-neutral', 'whitespace-nowrap');
      expect(text.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
      expect(tags).toContainElement(text);
      expect(screen.getAllByRole('button')).toHaveLength(1);
      expect(tags).toContainElement(screen.getByRole('button', { name }));
    },
  );

  it('shows the Finalized badge only, with no button, for a finalized row (AC-6)', () => {
    render('finalized', row(true, true, true));

    expect(screen.getByText('Finalized')).toHaveClass('badge', 'badge-neutral');
    expect(screen.queryByText(/archived/)).toBeNull();
    expect(screen.queryAllByRole('button')).toHaveLength(0);
  });

  it.each([
    ['goal-archived', row(true, false), 'Ціль в архіві', 'Відновити ціль «Run»'],
    ['project-archived', row(false, true), 'Проєкт в архіві', 'Відновити проєкт «Health Plan»'],
    ['both-archived', row(true, true), 'Ціль і проєкт в архіві', 'Відновити проєкт «Health Plan»'],
  ] as const)('words the %s row in uk (AC-1, AC-2, NFR-005)', (restriction, item, badge, name) => {
    render(restriction, item, 'uk');

    expect(screen.getByText(badge)).toBeVisible();
    expect(screen.getByRole('button', { name })).toBeVisible();
  });

  it('words the Finalized badge in uk (AC-6)', () => {
    render('finalized', row(false, false, true), 'uk');

    expect(screen.getByText('Фіналізовано')).toBeVisible();
  });

  it.each([
    ['en', 'Completed'],
    ['uk', 'Виконана'],
  ] as const)(
    'shows the %s Completed badge only, in .data-table-tags, with no button (US-05-17-web AC-1)',
    (locale, badge) => {
      const { container } = render('goal-completed', row(false, false, false, true), locale);

      const text = screen.getByText(badge);
      expect(text).toHaveClass('badge', 'badge-info');
      expect(container.querySelector('.data-table-tags')).toContainElement(text);
      expect(screen.queryAllByRole('button')).toHaveLength(0);
    },
  );

  it('shows one badge for an archived Completed row, with its Restore button (US-05-17-web AC-4)', () => {
    render('goal-archived', row(true, false, false, true));

    expect(screen.getByText('Goal archived')).toBeVisible();
    expect(screen.queryByText('Completed')).toBeNull();
    expect(screen.getAllByRole('button')).toHaveLength(1);
  });

  it('shows the Finalized badge only for a finalized Completed row (US-05-17-web AC-4)', () => {
    render('finalized', row(false, false, true, true));

    expect(screen.getByText('Finalized')).toBeVisible();
    expect(screen.queryByText('Completed')).toBeNull();
    expect(screen.queryAllByRole('button')).toHaveLength(0);
  });
});
