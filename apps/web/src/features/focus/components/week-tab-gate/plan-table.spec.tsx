import { screen, within } from '@testing-library/react';
import { formatPercent, type Locale } from '@/features/i18n';
import { planGoal, planHistoryItem, planVersion } from '@/test/fixtures/weekly-plan';
import { renderWithI18n } from '@/test/render-with-i18n';
import { WEEK_TAB_TITLE_ID } from '../../constants';
import { PlanTable } from './plan-table';

const TITLE = { en: 'Weekly Plan', uk: 'Тижневий план' } as const;
const COLUMNS = {
  en: { goal: 'Focus Goal', planned: 'Planned Attention', total: 'Total' },
  uk: { goal: 'Фокусна ціль', planned: 'Запланована увага', total: 'Усього' },
} as const;
const NOT_ALLOCATED = { en: 'Not allocated: ', uk: 'Не розподілено: ' } as const;
const flat = (text: string) => text.replace(/\s+/g, ' ');

function show(plan = planVersion(), locale: Locale = 'en') {
  renderWithI18n(
    <>
      <h2 id={WEEK_TAB_TITLE_ID}>{TITLE[locale]}</h2>
      <PlanTable plan={plan} locale={locale} />
    </>,
    locale,
  );
  return screen.getByRole('table', { name: TITLE[locale] });
}

describe('PlanTable as a snapshot (US-06-10-web AC-2)', () => {
  it('is named by the heading id it is given and takes a version of the history (AC-2)', () => {
    renderWithI18n(
      <>
        <h3 id="snapshot-title">Version 2 — read-only snapshot</h3>
        <PlanTable
          plan={planHistoryItem({ number: 2 })}
          locale="en"
          labelledBy="snapshot-title"
          isSnapshot
        />
      </>,
    );

    const table = screen.getByRole('table', { name: 'Version 2 — read-only snapshot' });
    expect(within(table).getAllByRole('row')).toHaveLength(4);
  });

  it.each(['en', 'uk'] as const)(
    'shows "Not allocated" when unallocated is above 0, even without needsReview, in %s (AC-2)',
    (locale) => {
      renderWithI18n(
        <>
          <h2 id={WEEK_TAB_TITLE_ID}>{TITLE[locale]}</h2>
          <PlanTable
            plan={planHistoryItem({
              totalPlannedAttention: 85,
              unallocated: 15,
              needsReview: false,
            })}
            locale={locale}
            isSnapshot
          />
        </>,
        locale,
      );

      const table = screen.getByRole('table', { name: TITLE[locale] });
      const total = within(table).getAllByRole('row')[3];
      expect(total).toHaveTextContent(flat(`${NOT_ALLOCATED[locale]}${formatPercent(locale, 15)}`));
    },
  );

  it('shows no "Not allocated" when unallocated is 0, even with needsReview (AC-2)', () => {
    renderWithI18n(
      <>
        <h2 id={WEEK_TAB_TITLE_ID}>Weekly Plan</h2>
        <PlanTable
          plan={planHistoryItem({ unallocated: 0, needsReview: true })}
          locale="en"
          isSnapshot
        />
      </>,
    );

    expect(
      within(screen.getByRole('table', { name: 'Weekly Plan' })).queryByText(/Not allocated/),
    ).toBeNull();
  });
});

describe('PlanTable (US-06-03-web AC-1, AC-2, AC-3)', () => {
  it.each(['en', 'uk'] as const)(
    'is a table named by the heading with Focus Goal and Planned Attention columns only in %s (AC-1)',
    (locale) => {
      const table = show(planVersion(), locale);

      const headers = within(table).getAllByRole('columnheader');
      expect(headers).toHaveLength(2);
      expect(headers[0]).toHaveTextContent(COLUMNS[locale].goal);
      expect(headers[1]).toHaveTextContent(COLUMNS[locale].planned);
      expect(within(table).queryByText(/Expected|Очікуван/i)).toBeNull();
    },
  );

  it.each(['en', 'uk'] as const)(
    'links each Goal name to its details in %s, rows in the order given, no sort (AC-1)',
    (locale) => {
      const table = show(
        planVersion({
          goals: [
            planGoal({ goalId: 'g-z', name: 'Zebra', plannedAttention: 10 }),
            planGoal({ goalId: 'g-a', name: 'Apple', plannedAttention: 90 }),
          ],
        }),
        locale,
      );

      expect(screen.getByRole('link', { name: 'Zebra' })).toHaveAttribute(
        'href',
        `/${locale}/goals/g-z`,
      );
      expect(screen.getByRole('link', { name: 'Apple' })).toHaveAttribute(
        'href',
        `/${locale}/goals/g-a`,
      );
      const rows = within(table).getAllByRole('row');
      expect(rows[1]).toHaveTextContent('Zebra');
      expect(rows[2]).toHaveTextContent('Apple');
      expect(
        within(table)
          .getAllByRole('link')
          .map((link) => link.textContent),
      ).toEqual(['Zebra', 'Apple']);
    },
  );

  it.each(['en', 'uk'] as const)(
    'shows each Goal row with its Project name and planned attention as a percentage in %s (AC-1)',
    (locale) => {
      const table = show(planVersion(), locale);

      const rows = within(table).getAllByRole('row');
      expect(rows).toHaveLength(4);
      expect(within(rows[1]).getByRole('rowheader')).toHaveTextContent('Learning');
      expect(flat(within(rows[1]).getByRole('cell').textContent ?? '')).toBe(
        flat(formatPercent(locale, 60)),
      );
      expect(flat(within(rows[2]).getByRole('cell').textContent ?? '')).toBe(
        flat(formatPercent(locale, 40)),
      );
    },
  );

  it.each(['en', 'uk'] as const)(
    'ends with a Total row of the api total in %s (AC-1)',
    (locale) => {
      const table = show(planVersion({ totalPlannedAttention: 100 }), locale);

      const total = within(table).getAllByRole('row')[3];
      expect(within(total).getByRole('rowheader')).toHaveTextContent(COLUMNS[locale].total);
      expect(flat(within(total).getByRole('cell').textContent ?? '')).toBe(
        flat(formatPercent(locale, 100)),
      );
    },
  );

  it('shows the total the api states and compares nothing itself (AC-1, AC-2)', () => {
    const table = show(
      planVersion({
        goals: [planGoal({ plannedAttention: 30 })],
        totalPlannedAttention: 77,
        unallocated: 23,
        needsReview: false,
      }),
    );

    const total = within(table).getAllByRole('row')[2];
    expect(flat(within(total).getByRole('cell').textContent ?? '')).toBe('77%');
    expect(within(table).queryByText(/Not allocated/)).toBeNull();
  });

  it.each(['en', 'uk'] as const)(
    'shows "Not allocated" in the Total row only when needsReview, in %s (AC-2)',
    (locale) => {
      const table = show(
        planVersion({ totalPlannedAttention: 60, unallocated: 40, needsReview: true }),
        locale,
      );

      const total = within(table).getAllByRole('row')[3];
      expect(total).toHaveTextContent(flat(`${NOT_ALLOCATED[locale]}${formatPercent(locale, 40)}`));
    },
  );

  it('shows no "Not allocated" when needsReview is false even with an unallocated figure (AC-2)', () => {
    const table = show(planVersion({ unallocated: 5, needsReview: false }));

    expect(within(table).queryByText(/Not allocated/)).toBeNull();
  });

  it.each([
    ['en', { project: { name: 'Learning', archived: true } }, 'Project archived'],
    ['en', { archived: true }, 'Archived'],
    ['en', { completed: true }, 'Completed'],
    ['uk', { project: { name: 'Learning', archived: true } }, 'Проєкт в архіві'],
    ['uk', { archived: true }, 'Архівна'],
    ['uk', { completed: true }, 'Виконана'],
  ] as const)(
    'shows the %s state badge %s on the row of an inactive Goal (AC-3)',
    (locale, patch, text) => {
      const table = show(planVersion({ goals: [planGoal(patch)] }), locale);

      expect(within(within(table).getAllByRole('row')[1]).getByText(text)).toBeVisible();
    },
  );

  it('shows one badge, the first of Project archived, Archived, Completed, for several flags (AC-3)', () => {
    const table = show(
      planVersion({
        goals: [
          planGoal({
            project: { name: 'Learning', archived: true },
            archived: true,
            completed: true,
          }),
        ],
      }),
    );

    const row = within(table).getAllByRole('row')[1];
    expect(within(row).getByText('Project archived')).toBeVisible();
    expect(within(row).queryByText('Archived')).toBeNull();
    expect(within(row).queryByText('Completed')).toBeNull();
  });

  it('shows no badge on an active Goal (AC-3)', () => {
    const table = show();

    expect(within(table).queryByText(/archived|Archived|Completed/)).toBeNull();
  });

  it('keeps the planned attention and the total of an inactive Goal as given (AC-3)', () => {
    const table = show(
      planVersion({
        goals: [planGoal({ archived: true, plannedAttention: 55 })],
        totalPlannedAttention: 55,
        unallocated: 45,
        needsReview: true,
      }),
    );

    const rows = within(table).getAllByRole('row');
    expect(flat(within(rows[1]).getByRole('cell').textContent ?? '')).toBe('55%');
    expect(flat(within(rows[2]).getByRole('cell').textContent ?? '')).toBe('55%');
  });
});
