import { screen, within } from '@testing-library/react';
import { formatPercent, type Locale } from '@/features/i18n';
import { planGoal, planHistoryItem, planVersion, REVIEW_TEXT } from '@/test/fixtures/weekly-plan';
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
        <PlanTable plan={planHistoryItem({ number: 2 })} locale="en" labelledBy="snapshot-title" />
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
        <PlanTable plan={planHistoryItem({ unallocated: 0, needsReview: true })} locale="en" />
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
    expect(total).toHaveTextContent('Not allocated: 23%');
  });

  it.each(['en', 'uk'] as const)(
    'shows "Not allocated" in the Total row when unallocated is above 0, in %s (AC-2, AC-4)',
    (locale) => {
      const table = show(
        planVersion({ totalPlannedAttention: 60, unallocated: 40, needsReview: true }),
        locale,
      );

      const total = within(table).getAllByRole('row')[3];
      expect(total).toHaveTextContent(flat(`${NOT_ALLOCATED[locale]}${formatPercent(locale, 40)}`));
    },
  );

  it('shows "Not allocated" for an unallocated figure even when needsReview is false (AC-4)', () => {
    const table = show(planVersion({ unallocated: 5, needsReview: false }));

    expect(within(table).getByText('Not allocated: 5%')).toBeVisible();
  });

  it('shows no "Not allocated" when unallocated is 0, even with needsReview (AC-4)', () => {
    const table = show(planVersion({ unallocated: 0, needsReview: true }));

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

const CAUSE = planGoal({
  goalId: 'g-cause',
  name: 'Old goal',
  archived: true,
  causesNeedsReview: true,
});
const OTHER = planGoal({ goalId: 'g-ok', name: 'Fresh goal', plannedAttention: 100 });

describe('PlanTable Needs Review reasons (US-06-20-web AC-1, AC-2, AC-3)', () => {
  it.each(['en', 'uk'] as const)(
    'shows one inactive line, no unallocated line and no "Not allocated" for inactive_goals at 100% in %s (AC-1)',
    (locale) => {
      const table = show(
        planVersion({
          goals: [CAUSE, OTHER],
          totalPlannedAttention: 100,
          unallocated: 0,
          needsReview: true,
          needsReviewReasons: ['inactive_goals'],
        }),
        locale,
      );

      expect(screen.getAllByText(REVIEW_TEXT[locale].inactive)).toHaveLength(1);
      expect(
        screen.queryByText(REVIEW_TEXT[locale].unallocated(formatPercent(locale, 0))),
      ).toBeNull();
      expect(
        screen.queryByText(/of your attention is not allocated|уваги не розподілено/),
      ).toBeNull();
      expect(within(table).queryByText(/Not allocated|Не розподілено/)).toBeNull();
    },
  );

  it.each(['en', 'uk'] as const)(
    'highlights the row of a causing Goal, names it in its row header and keeps its state badge in %s (AC-1)',
    (locale) => {
      const table = show(
        planVersion({
          goals: [CAUSE, OTHER],
          needsReview: true,
          needsReviewReasons: ['inactive_goals'],
        }),
        locale,
      );

      const [, cause, other] = within(table).getAllByRole('row');
      expect(cause).toHaveClass('bg-warning-soft');
      expect(within(cause).getByRole('rowheader')).toHaveTextContent(REVIEW_TEXT[locale].row);
      expect(within(cause).getByText(locale === 'en' ? 'Archived' : 'Архівна')).toBeVisible();
      expect(other).not.toHaveClass('bg-warning-soft');
      expect(within(other).getByRole('rowheader')).not.toHaveTextContent(REVIEW_TEXT[locale].row);
    },
  );

  it.each(['en', 'uk'] as const)(
    'shows the unallocated line first, then the inactive line, and keeps "Not allocated" in %s (AC-2)',
    (locale) => {
      const table = show(
        planVersion({
          goals: [CAUSE, planGoal({ plannedAttention: 45 })],
          totalPlannedAttention: 60,
          unallocated: 40,
          needsReview: true,
          needsReviewReasons: ['unallocated', 'inactive_goals'],
        }),
        locale,
      );

      const first = screen.getByText(
        flat(REVIEW_TEXT[locale].unallocated(formatPercent(locale, 40))),
      );
      const second = screen.getByText(REVIEW_TEXT[locale].inactive);
      expect(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(within(table).getAllByRole('row')[3]).toHaveTextContent(
        flat(`${NOT_ALLOCATED[locale]}${formatPercent(locale, 40)}`),
      );
    },
  );

  it('gives the icon of each reason line the shared box and the warning tone (US-06-28-web AC-1, AC-3)', () => {
    show(
      planVersion({
        goals: [CAUSE, planGoal({ plannedAttention: 45 })],
        totalPlannedAttention: 60,
        unallocated: 40,
        needsReview: true,
        needsReviewReasons: ['unallocated', 'inactive_goals'],
      }),
    );

    const lines = [
      REVIEW_TEXT.en.unallocated(formatPercent('en', 40)),
      REVIEW_TEXT.en.inactive,
    ].map((text) => screen.getByText(flat(text)));
    for (const line of lines) {
      const icon = line.querySelector('svg');
      expect(icon).toHaveAttribute('aria-hidden', 'true');
      expect(icon).toHaveClass('line-icon', 'text-warning');
    }
  });

  it.each(['en', 'uk'] as const)(
    'shows no line under the table for unallocated alone, only the Total figure, in %s (AC-2)',
    (locale) => {
      const table = show(
        planVersion({
          totalPlannedAttention: 60,
          unallocated: 40,
          needsReview: true,
          needsReviewReasons: ['unallocated'],
        }),
        locale,
      );

      expect(screen.queryByText(REVIEW_TEXT[locale].inactive)).toBeNull();
      expect(
        screen.queryByText(flat(REVIEW_TEXT[locale].unallocated(formatPercent(locale, 40)))),
      ).toBeNull();
      expect(within(table).getAllByRole('row')[3]).toHaveTextContent(
        flat(`${NOT_ALLOCATED[locale]}${formatPercent(locale, 40)}`),
      );
    },
  );

  it.each(['en', 'uk'] as const)(
    'shows only the Completed badge for a Goal completed in its week: no highlight, icon or line in %s (AC-3)',
    (locale) => {
      const table = show(
        planVersion({ goals: [planGoal({ completed: true, causesNeedsReview: false })] }),
        locale,
      );

      const row = within(table).getAllByRole('row')[1];
      expect(within(row).getByText(locale === 'en' ? 'Completed' : 'Виконана')).toBeVisible();
      expect(row).not.toHaveClass('bg-warning-soft');
      expect(row.querySelector('.lucide-triangle-alert')).toBeNull();
      expect(row).not.toHaveTextContent(REVIEW_TEXT[locale].row);
      expect(screen.queryByText(REVIEW_TEXT[locale].inactive)).toBeNull();
    },
  );

  it('shows no line for an inactive Goal the api does not mark (AC-4)', () => {
    const table = show(
      planVersion({ goals: [planGoal({ archived: true, causesNeedsReview: false })] }),
    );

    expect(screen.queryByText(REVIEW_TEXT.en.inactive)).toBeNull();
    expect(within(table).getAllByRole('row')[1]).not.toHaveClass('bg-warning-soft');
  });
});
