import { render, screen, within } from '@testing-library/react';
import { formatDuration, getMessages } from '@/features/i18n';
import {
  attentionGoal,
  attentionPlannedGoal,
  versionAttention,
} from '@/test/fixtures/week-attention';
import { TestProviders } from '@/test/render-with-i18n';
import { WEEK_TAB_TITLE_ID } from '../../constants';
import { ComparisonTable } from './comparison-table';

const THIRD = 100 / 3;
const TEXT = {
  en: {
    title: 'Planned vs Actual',
    planned: 'Planned (v2)',
    actual: 'Actual',
    unplanned: 'Unplanned Attention',
    notPlanned: 'Not planned',
    all: 'All recorded time went to the goals of this plan.',
    description:
      "Actual attention is each goal's share of all the time recorded this week in Contributions, compared with version 2 of the plan.",
    line: 'Planned: 60%',
    share: '33.3%',
    tiny: '<0.1%',
    zero: '0.0%',
    hundred: '100.0%',
    sixty: '60%',
  },
  uk: {
    title: 'Заплановано й фактично',
    planned: 'Заплановано (v2)',
    actual: 'Фактична',
    unplanned: 'Незапланована увага',
    notPlanned: 'Не заплановано',
    all: 'Увесь записаний час пішов на цілі цього плану.',
    description:
      'Фактична увага — це частка кожної цілі в усьому часі, записаному цього тижня у Внесках, порівняно з версією 2 плану.',
    line: 'Заплановано: 60%',
    share: '33,3%',
    tiny: '<0,1%',
    zero: '0,0%',
    hundred: '100,0%',
    sixty: '60%',
  },
} as const;
const equalShares = () =>
  versionAttention({
    version: 2,
    unplannedMinutes: 20,
    unplanned: THIRD,
    goals: [
      attentionPlannedGoal({ minutes: 20, actual: THIRD }),
      attentionPlannedGoal({
        goalId: 'goal-2',
        name: 'Ship the app',
        project: { name: 'Work', archived: false },
        minutes: 20,
        actual: THIRD,
        plannedAttention: 40,
      }),
    ],
    unplannedGoals: [attentionGoal({ minutes: 20, actual: THIRD })],
  });

function show(locale: 'en' | 'uk', version = equalShares(), trackedMinutes = 60) {
  return render(
    <TestProviders locale={locale}>
      <h2 id={WEEK_TAB_TITLE_ID}>{TEXT[locale].title}</h2>
      <ComparisonTable locale={locale} version={version} trackedMinutes={trackedMinutes} />
    </TestProviders>,
  );
}
const rowOf = (name: string | RegExp) =>
  screen.getByRole('rowheader', { name }).closest('tr') as HTMLElement;

describe('ComparisonTable rows (US-06-11-web AC-1)', () => {
  it.each(['en', 'uk'] as const)(
    'shows the table named by the h2 with its three columns and the description in %s (AC-1)',
    (locale) => {
      show(locale);

      const text = TEXT[locale];
      const table = screen.getByRole('table', { name: text.title });
      const headers = within(table).getAllByRole('columnheader');
      expect(headers.map((header) => header.textContent)).toEqual([
        getMessages(locale).focus.plan.columns.goal,
        text.planned,
        text.actual,
      ]);
      expect(screen.getByText(text.description)).toBeVisible();
    },
  );

  it.each(['en', 'uk'] as const)(
    'shows a row per Goal in the order given with link, badge, Project, Planned and Actual with time in %s (AC-1)',
    (locale) => {
      const version = equalShares();
      version.goals.reverse();
      show(locale, version);

      const text = TEXT[locale];
      const names = screen.getAllByRole('rowheader').map((header) => header.textContent);
      expect(names[0]).toContain('Ship the app');
      expect(names[1]).toContain('Read books');
      const row = rowOf(/Read books/);
      const link = within(row).getByRole('link', { name: 'Read books' });
      expect(link).toHaveAttribute('href', `/${locale}/goals/goal-1`);
      expect(within(row).getByText('Learning')).toBeVisible();
      const [planned, actual] = within(row).getAllByRole('cell');
      expect(planned).toHaveTextContent(text.sixty);
      expect(actual).toHaveTextContent(text.share);
      expect(actual).toHaveTextContent(formatDuration(locale, 20));
    },
  );

  it('shows the state badge of an archived Goal and of a Goal of an archived Project (AC-1)', () => {
    const version = equalShares();
    version.goals[0] = attentionPlannedGoal({ archived: true, minutes: 20, actual: THIRD });
    version.goals[1] = attentionPlannedGoal({
      goalId: 'goal-2',
      name: 'Ship the app',
      project: { name: 'Work', archived: true },
      plannedAttention: 40,
      minutes: 20,
      actual: THIRD,
    });
    show('en', version);

    expect(within(rowOf(/Read books/)).getByText('Archived')).toBeVisible();
    expect(within(rowOf(/Ship the app/)).getByText('Project archived')).toBeVisible();
  });

  it('shows the Planned of the Goal under its name below sm and hides the Planned cells there (AC-1, AC-7)', () => {
    show('en');

    const row = rowOf(/Read books/);
    expect(within(row).getByText('Planned: 60%')).toHaveClass('sm:hidden');
    expect(within(row).getAllByRole('cell')[0]).toHaveClass('hidden', 'sm:table-cell');
    expect(screen.getByRole('columnheader', { name: 'Planned (v2)' })).toHaveClass(
      'hidden',
      'sm:table-cell',
    );
  });
});

describe('ComparisonTable Unplanned Attention and Total (US-06-11-web AC-1, AC-7)', () => {
  it.each(['en', 'uk'] as const)(
    'ends the Goal rows with the Unplanned row: Planned "—" read as "Not planned", Actual and time in %s (AC-1)',
    (locale) => {
      show(locale);

      const text = TEXT[locale];
      const rows = screen.getAllByRole('row');
      const row = rowOf(text.unplanned);
      expect(rows[rows.length - 2]).toBe(row);
      const [planned, actual] = within(row).getAllByRole('cell');
      expect(planned).toHaveClass('hidden', 'sm:table-cell');
      expect(within(planned).getByText('—')).toHaveAttribute('aria-hidden', 'true');
      expect(within(planned).getByText(text.notPlanned)).toHaveClass('sr-only');
      expect(actual).toHaveTextContent(text.share);
      expect(actual).toHaveTextContent(formatDuration(locale, 20));
    },
  );

  it('lists each outside Goal as a link with its share and time, in the order given (AC-1, AC-7)', () => {
    const version = equalShares();
    version.unplannedMinutes = 8;
    version.unplanned = 8;
    version.unplannedGoals = [
      attentionGoal({ goalId: 'goal-8', name: 'Zebra', minutes: 5, actual: 5 }),
      attentionGoal({ goalId: 'goal-7', name: 'Alpha', minutes: 3, actual: 3 }),
    ];
    show('en', version, 100);

    const row = rowOf('Unplanned Attention');
    const zebra = within(row).getByRole('link', { name: 'Zebra' });
    expect(zebra).toHaveAttribute('href', '/en/goals/goal-8');
    expect(zebra).toHaveClass('wrap-anywhere');
    expect(within(row).getByRole('link', { name: 'Alpha' })).toHaveClass('wrap-anywhere');
    expect(row.textContent).toMatch(/Zebra.*5\.0% · 5 min.*Alpha.*3\.0% · 3 min/);
    expect(within(row).queryByText('All recorded time went to the goals of this plan.')).toBeNull();
  });

  it.each(['en', 'uk'] as const)(
    'says all recorded time went to the plan, with 0.0% and 0 min, when no Goal is outside in %s (AC-1)',
    (locale) => {
      const version = versionAttention({ version: 2 });
      show(locale, version, 100);

      const text = TEXT[locale];
      const row = rowOf(text.unplanned);
      expect(within(row).getByText(text.all)).toBeVisible();
      expect(within(row).queryByRole('link')).toBeNull();
      expect(row).toHaveTextContent(text.zero);
      expect(row).toHaveTextContent(formatDuration(locale, 0));
    },
  );

  it('wraps the Unplanned label, the Goal link and the Project line (AC-7)', () => {
    show('en');

    expect(screen.getByText('Unplanned Attention')).toHaveClass('wrap-anywhere');
    const row = rowOf(/Read books/);
    expect(within(row).getByRole('link', { name: 'Read books' })).toHaveClass('wrap-anywhere');
    expect(within(row).getByText('Learning')).toHaveClass('wrap-anywhere');
  });

  it.each(['en', 'uk'] as const)(
    'ends with a Total: the sum of the stored Planned, Actual "100.0%" with the tracked time in %s (AC-1, C1)',
    (locale) => {
      const version = equalShares();
      show(locale, version, 60);

      const text = TEXT[locale];
      const rows = screen.getAllByRole('row');
      const total = rows[rows.length - 1];
      expect(within(total).getByRole('rowheader')).toHaveTextContent(
        getMessages(locale).focus.plan.total,
      );
      const [planned, actual] = within(total).getAllByRole('cell');
      expect(planned).toHaveTextContent('100%');
      expect(planned).toHaveClass('hidden', 'sm:table-cell');
      expect(actual).toHaveTextContent(text.hundred);
      expect(actual).toHaveTextContent(formatDuration(locale, 60));
      expect(within(total).getByText(/^(Planned|Заплановано): 100%$/)).toHaveClass('sm:hidden');
      expect(
        within(total).getByRole('button', { name: /^(About rounding|Про округлення)$/ }),
      ).toBeVisible();
    },
  );

  it('sums the stored Planned of the version, not 100 (AC-1, C1)', () => {
    const version = equalShares();
    version.goals[0].plannedAttention = 30;
    version.goals[1].plannedAttention = 25;
    show('en', version);

    const rows = screen.getAllByRole('row');
    expect(within(rows[rows.length - 1]).getAllByRole('cell')[0]).toHaveTextContent('55%');
  });
});

describe('ComparisonTable shares (US-06-11-web AC-3, AC-7)', () => {
  it.each(['en', 'uk'] as const)(
    'reads three equal shares as %s each beside a Total of 100.0%, adjusting no row (AC-3)',
    (locale) => {
      show(locale);

      const text = TEXT[locale];
      for (const name of [/Read books/, /Ship the app/, text.unplanned]) {
        expect(within(rowOf(name)).getAllByRole('cell')[1]).toHaveTextContent(text.share);
      }
      const rows = screen.getAllByRole('row');
      const total = within(rows[rows.length - 1]).getAllByRole('cell')[1];
      expect(total).toHaveTextContent(text.hundred);
      expect(total).not.toHaveTextContent(text.share);
    },
  );

  it.each(['en', 'uk'] as const)(
    'reads a tiny share as <0.1% and a planned Goal with no minutes as 0.0% in %s (AC-3)',
    (locale) => {
      const version = versionAttention({
        version: 2,
        unplannedMinutes: 1,
        unplanned: 0.04,
        goals: [
          attentionPlannedGoal({ minutes: 0, actual: 0 }),
          attentionPlannedGoal({
            goalId: 'goal-2',
            name: 'Ship the app',
            minutes: 2499,
            actual: 99.96,
            plannedAttention: 40,
          }),
        ],
        unplannedGoals: [attentionGoal({ minutes: 1, actual: 0.04 })],
      });
      show(locale, version, 2500);

      const text = TEXT[locale];
      expect(within(rowOf(/Read books/)).getAllByRole('cell')[1]).toHaveTextContent(text.zero);
      expect(within(rowOf(text.unplanned)).getAllByRole('cell')[1]).toHaveTextContent(text.tiny);
      expect(rowOf(text.unplanned).textContent).toContain(text.tiny + ' · 1 ');
    },
  );

  it('keeps Planned a whole percent (AC-3)', () => {
    show('en');

    expect(within(rowOf(/Ship the app/)).getAllByRole('cell')[0]).toHaveTextContent('40%');
    expect(within(rowOf(/Ship the app/)).getAllByRole('cell')[0]).not.toHaveTextContent('40.0%');
  });

  it('shows the Actual bar from md only and the Planned line below sm on every Goal row (AC-7)', () => {
    const { container } = show('en');

    const bars = container.querySelectorAll('progress');
    expect(bars.length).toBeGreaterThan(0);
    bars.forEach((bar) => expect(bar).toHaveClass('hidden', 'md:block'));
    expect(screen.getAllByText(/^Planned: \d+%$/)).toHaveLength(3);
  });
});
