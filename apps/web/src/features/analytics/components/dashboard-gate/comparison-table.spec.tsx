import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { formatDuration, getMessages } from '@/features/i18n';
import type { DashboardPeriod, DashboardVersion } from '@/lib/api/get-dashboard';
import { dashboardGoal, dashboardVersion, noTimeVersion } from '@/test/fixtures/dashboard-week';
import { attentionGoal } from '@/test/fixtures/week-attention';
import { TestProviders } from '@/test/render-with-i18n';
import { COMPARISON_TITLE_ID } from '../../constants';
import { ComparisonTable } from './comparison-table';

type Locale = 'en' | 'uk';
const THIRD = 100 / 3;
const TEXT = {
  en: {
    title: 'Attention Comparison',
    headers: ['Focus Goal', 'Planned', 'Actual', 'Δ'],
    deltaTitle: 'Deviation: Actual minus Planned',
    description: {
      current:
        "Actual is each goal's share of all the time recorded this week; Δ is Actual minus Planned, in percentage points.",
      previous:
        "Actual is each goal's share of all the time recorded that week; Δ is Actual minus Planned, in percentage points.",
    },
    noTime: {
      current: 'No time is recorded for this week yet, so only the plan is shown.',
      previous: 'No time is recorded for that week, so only the plan is shown.',
    },
    planned: 'Planned: 50%',
    plannedDelta: 'Planned: 50% · Δ −10.0 pp',
    delta: '−10.0 pp',
    actual: '40.0%',
    zero: '0.0%',
    minusAll: '−50.0 pp',
    tiny: '<0.1%',
    third: '33.3%',
    hundred: '100.0%',
    unplanned: 'Unplanned Attention',
    notPlanned: 'Not planned',
    notCompared: 'Not compared',
    noActual: 'No actual data',
    all: 'All recorded time went to the goals of this plan.',
    rounding: 'About rounding',
  },
  uk: {
    title: 'Порівняння уваги',
    headers: ['Фокусна ціль', 'Заплановано', 'Фактична', 'Δ'],
    deltaTitle: 'Відхилення: фактична мінус запланована',
    description: {
      current:
        'Фактична увага — це частка кожної цілі в усьому часі, записаному цього тижня; Δ — це фактична мінус запланована, у відсоткових пунктах.',
      previous:
        'Фактична увага — це частка кожної цілі в усьому часі, записаному того тижня; Δ — це фактична мінус запланована, у відсоткових пунктах.',
    },
    noTime: {
      current: 'За цей тиждень ще не записано часу, тож показано лише план.',
      previous: 'За той тиждень не записано часу, тож показано лише план.',
    },
    planned: 'Заплановано: 50%',
    plannedDelta: 'Заплановано: 50% · Δ −10,0 в. п.',
    delta: '−10,0 в. п.',
    actual: '40,0%',
    zero: '0,0%',
    minusAll: '−50,0 в. п.',
    tiny: '<0,1%',
    third: '33,3%',
    hundred: '100,0%',
    unplanned: 'Незапланована увага',
    notPlanned: 'Не заплановано',
    notCompared: 'Не порівнюється',
    noActual: 'Немає фактичних даних',
    all: 'Увесь записаний час пішов на цілі цього плану.',
    rounding: 'Про округлення',
  },
} as const;

const ship = { goalId: 'goal-2', name: 'Ship the app', project: { name: 'Work', archived: false } };
/** Version 2 of 100 tracked minutes: 40 and 40 on two Goals planned 50/50, 20 outside. */
const planned = (overrides: Partial<DashboardVersion> = {}) =>
  dashboardVersion({
    version: 2,
    focus: 80,
    focusMinutes: 80,
    unplanned: 20,
    unplannedMinutes: 20,
    goals: [
      dashboardGoal({ plannedAttention: 50, minutes: 40, actual: 40, deviation: -10 }),
      dashboardGoal({ ...ship, plannedAttention: 50, minutes: 40, actual: 40, deviation: -10 }),
    ],
    unplannedGoals: [attentionGoal({ minutes: 20, actual: 20 })],
    ...overrides,
  });
const noTime = (overrides: Partial<DashboardVersion> = {}) =>
  noTimeVersion({
    version: 2,
    goals: planned().goals.map((goal) => ({
      ...goal,
      minutes: 0,
      actual: null,
      deviation: null,
    })),
    ...overrides,
  });

type Show = { version?: DashboardVersion; tracked?: number; period?: DashboardPeriod };

function show(locale: Locale = 'en', { version = planned(), tracked = 100, period }: Show = {}) {
  return render(
    <TestProviders locale={locale}>
      <h2 id={COMPARISON_TITLE_ID}>{TEXT[locale].title}</h2>
      <ComparisonTable
        locale={locale}
        period={period ?? 'current'}
        version={version}
        trackedMinutes={tracked}
      />
    </TestProviders>,
  );
}

const rowOf = (name: string | RegExp) =>
  screen.getByRole('rowheader', { name }).closest('tr') as HTMLElement;
/** The Unplanned Attention row header also holds the outside Goals, so it matches by part. */
const outsideName = (locale: Locale) => new RegExp(TEXT[locale].unplanned);
const cellsOf = (name: string | RegExp) => within(rowOf(name)).getAllByRole('cell');
const totalRow = () => screen.getAllByRole('row').at(-1)!;
/** The line under a row's name, shown below `sm`. */
const figures = (row: HTMLElement) =>
  within(row)
    .getByRole('rowheader')
    .querySelector('.sm\\:hidden')
    ?.textContent?.replace(/\s+/g, ' ')
    .trim();
function expectDash(cell: HTMLElement, label: string) {
  expect(within(cell).getByText('—')).toHaveAttribute('aria-hidden', 'true');
  expect(cell.querySelector('.sr-only')?.textContent).toBe(label);
}

describe('ComparisonTable rows (AC-1)', () => {
  it.each(['en', 'uk'] as const)(
    'is named by the h2 with its four columns and the description of the week in %s (AC-1)',
    (locale) => {
      show(locale);

      const text = TEXT[locale];
      const table = screen.getByRole('table', { name: text.title });
      const headers = within(table).getAllByRole('columnheader');
      expect(headers.map((header) => header.textContent)).toEqual(text.headers);
      expect(within(headers[3]!).getByTitle(text.deltaTitle)).toHaveTextContent('Δ');
      expect(screen.getByText(text.description.current)).toBeVisible();
    },
  );

  it.each(['en', 'uk'] as const)('says "that week" on the Previous Week in %s (AC-1)', (locale) => {
    show(locale, { period: 'previous' });

    expect(screen.getByText(TEXT[locale].description.previous)).toBeVisible();
    expect(screen.queryByText(TEXT[locale].description.current)).toBeNull();
  });

  it.each(['en', 'uk'] as const)(
    'shows per Goal in the order given: link, Project, Planned, Actual with time and Δ in %s (AC-1)',
    (locale) => {
      const version = planned();
      version.goals.reverse();
      show(locale, { version });

      const text = TEXT[locale];
      const [first, second] = screen.getAllByRole('rowheader');
      expect(first).toHaveTextContent('Ship the app');
      expect(second).toHaveTextContent('Read books');
      const row = rowOf(/Read books/);
      const link = within(row).getByRole('link', { name: 'Read books' });
      expect(link).toHaveAttribute('href', `/${locale}/goals/goal-1`);
      expect(within(row).getByText('Learning')).toBeVisible();
      const [plannedCell, actual, delta] = cellsOf(/Read books/);
      expect(plannedCell).toHaveTextContent('50%');
      expect(actual).toHaveTextContent(text.actual);
      expect(actual).toHaveTextContent(formatDuration(locale, 40));
      expect(delta).toHaveTextContent(text.delta);
      expect(figures(row)).toBe(text.plannedDelta);
    },
  );

  it.each(['en', 'uk'] as const)(
    'shows a zero share, 0 min and Δ of minus Planned for a Goal without minutes in %s (AC-1)',
    (locale) => {
      const version = planned();
      version.goals[0] = dashboardGoal({
        plannedAttention: 50,
        minutes: 0,
        actual: 0,
        deviation: -50,
      });
      show(locale, { version });

      const [, actual, delta] = cellsOf(/Read books/);
      expect(actual).toHaveTextContent(TEXT[locale].zero);
      expect(actual).toHaveTextContent(formatDuration(locale, 0));
      expect(delta).toHaveTextContent(TEXT[locale].minusAll);
    },
  );

  it.each(['en', 'uk'] as const)(
    'reads a share under 0.05 as less than 0.1 in %s (AC-1)',
    (locale) => {
      const version = planned();
      version.goals[0] = dashboardGoal({ minutes: 1, actual: 0.03, deviation: -49.97 });
      show(locale, { version, tracked: 3000 });

      expect(cellsOf(/Read books/)[1]).toHaveTextContent(TEXT[locale].tiny);
    },
  );

  it.each([
    ['an archived Goal', { archived: true }, 'Archived'],
    ['a completed Goal', { completed: true }, 'Completed'],
    ['an archived and completed Goal', { archived: true, completed: true }, 'Archived'],
    [
      'a Goal of an archived Project',
      { project: { name: 'Learning', archived: true }, archived: true, completed: true },
      'Project archived',
    ],
  ])('keeps the row of %s with one state badge (AC-1)', (_name, patch, badge) => {
    const version = planned();
    version.goals[0] = dashboardGoal({ ...patch, plannedAttention: 50 });
    show('en', { version });

    const header = within(rowOf(/Read books/)).getByRole('rowheader');
    const shown = ['Project archived', 'Archived', 'Completed'].filter((state) =>
      within(header).queryByText(state),
    );
    expect(shown).toEqual([badge]);
  });
});

describe('ComparisonTable Unplanned Attention and Total (AC-2)', () => {
  it.each(['en', 'uk'] as const)(
    'has "—" for Planned and Δ beside the share and time of the outside Goals in %s (AC-2)',
    (locale) => {
      show(locale);

      const text = TEXT[locale];
      const rows = screen.getAllByRole('row');
      expect(rows.at(-2)).toBe(rowOf(outsideName(locale)));
      const [plannedCell, actual, delta] = cellsOf(outsideName(locale));
      expectDash(plannedCell!, text.notPlanned);
      expectDash(delta!, text.notCompared);
      expect(actual).toHaveTextContent(text.actual.replace('40', '20'));
      expect(actual).toHaveTextContent(formatDuration(locale, 20));
      expect(figures(rowOf(outsideName(locale)))).toBeUndefined();
    },
  );

  it('lists each outside Goal as a link with share and time, in the order given (AC-2)', () => {
    const version = planned({
      unplannedGoals: [
        attentionGoal({ goalId: 'goal-8', name: 'Zebra', minutes: 15, actual: 15 }),
        attentionGoal({ goalId: 'goal-7', name: 'Alpha', minutes: 5, actual: 5 }),
      ],
    });
    show('en', { version });

    const row = rowOf(outsideName('en'));
    const links = within(within(row).getByRole('rowheader')).getAllByRole('link');
    expect(links.map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
      ['Zebra', '/en/goals/goal-8'],
      ['Alpha', '/en/goals/goal-7'],
    ]);
    expect(row.textContent).toMatch(/Zebra.*15\.0% · 15 min.*Alpha.*5\.0% · 5 min/);
  });

  it.each(['en', 'uk'] as const)(
    'says all recorded time went to the plan, with a zero share, when no Goal is outside in %s (AC-2)',
    (locale) => {
      const version = planned({ unplanned: 0, unplannedMinutes: 0, unplannedGoals: [] });
      show(locale, { version, tracked: 80 });

      const row = rowOf(outsideName(locale));
      expect(within(within(row).getByRole('rowheader')).getByText(TEXT[locale].all)).toBeVisible();
      expect(within(row).queryByRole('link')).toBeNull();
      expect(row).toHaveTextContent(TEXT[locale].zero);
    },
  );

  it.each(['en', 'uk'] as const)(
    'ends with the Planned sum, the whole of Tracked Time, the rounding button and no Δ in %s (AC-2)',
    async (locale) => {
      show(locale);

      const text = TEXT[locale];
      expect(within(totalRow()).getByRole('rowheader')).toHaveTextContent(
        getMessages(locale).focus.plan.total,
      );
      const [plannedCell, actual, delta] = within(totalRow()).getAllByRole('cell');
      expect(plannedCell).toHaveTextContent('100%');
      expect(actual).toHaveTextContent(text.hundred);
      expect(actual).toHaveTextContent(formatDuration(locale, 100));
      expect(delta).toBeEmptyDOMElement();
      expect(figures(totalRow())).toBe(text.planned.replace('50', '100'));
      const button = within(totalRow()).getByRole('button', { name: text.rounding });
      await userEvent.setup().click(button);
      expect(await screen.findByRole('tooltip')).toBeInTheDocument();
    },
  );

  it.each(['en', 'uk'] as const)(
    'reads three equal shares as thirds beside a whole Total in %s (AC-2)',
    (locale) => {
      const version = planned({
        unplanned: THIRD,
        goals: [
          dashboardGoal({ plannedAttention: 50, actual: THIRD }),
          dashboardGoal({ ...ship, plannedAttention: 50, actual: THIRD }),
        ],
        unplannedGoals: [attentionGoal({ actual: THIRD })],
      });
      show(locale, { version, tracked: 60 });

      const text = TEXT[locale];
      for (const name of [/Read books/, /Ship the app/, outsideName(locale)]) {
        expect(cellsOf(name)[1]).toHaveTextContent(text.third);
      }
      expect(within(totalRow()).getAllByRole('cell')[1]).toHaveTextContent(text.hundred);
    },
  );

  it.each([
    ['below 100 marks the Total', [50, 40], false, true],
    ['of 100 with an archived Goal marks nothing', [50, 50], true, false],
  ])('a Planned sum %s (AC-2)', (_name, percents, archived, marked) => {
    const version = planned({
      goals: [
        dashboardGoal({ plannedAttention: percents[0], archived }),
        dashboardGoal({ ...ship, plannedAttention: percents[1] }),
      ],
    });
    show('en', { version });

    const badge = screen.queryByText(getMessages('en').focus.plan.needsReview);
    expect(badge !== null).toBe(marked);
    if (marked) {
      expect(within(totalRow()).getByRole('rowheader')).toContainElement(badge);
      expect(within(totalRow()).getAllByRole('cell')[0]).toHaveTextContent('90%');
    }
  });
});

describe('ComparisonTable without tracked time (AC-4)', () => {
  it.each(['en', 'uk'] as const)(
    'keeps Planned and shows "—" for Actual and Δ with the reason in %s (AC-4)',
    (locale) => {
      const { container } = show(locale, { version: noTime(), tracked: 0 });

      const text = TEXT[locale];
      const [plannedCell, actual, delta] = cellsOf(/Read books/);
      expect(plannedCell).toHaveTextContent('50%');
      expectDash(actual!, text.noActual);
      expectDash(delta!, text.noActual);
      expect(figures(rowOf(/Read books/))).toBe(text.planned);

      const outside = cellsOf(outsideName(locale));
      expectDash(outside[0]!, text.notPlanned);
      expectDash(outside[1]!, text.noActual);
      expectDash(outside[2]!, text.notCompared);
      expect(within(rowOf(outsideName(locale))).queryByRole('link')).toBeNull();
      expect(screen.queryByText(text.all)).toBeNull();

      const [sum, totalActual, totalDelta] = within(totalRow()).getAllByRole('cell');
      expect(sum).toHaveTextContent('100%');
      expectDash(totalActual!, text.noActual);
      expectDash(totalDelta!, text.noActual);
      expect(screen.queryByRole('button', { name: text.rounding })).toBeNull();

      // Only Planned values carry a percent sign.
      for (const row of screen.getAllByRole('row').slice(1)) {
        const [, ...rest] = within(row).getAllByRole('cell');
        for (const cell of rest) expect(cell.textContent).not.toContain('%');
      }
      expect(container.textContent).not.toContain(text.zero);
    },
  );

  it.each([
    ['en', 'current'],
    ['en', 'previous'],
    ['uk', 'current'],
    ['uk', 'previous'],
  ] as const)('says in %s on the %s week that only the plan is shown (AC-4)', (locale, period) => {
    show(locale, { version: noTime(), tracked: 0, period });

    expect(screen.getByText(TEXT[locale].noTime[period])).toBeVisible();
    expect(screen.queryByText(TEXT[locale].description[period])).toBeNull();
  });

  it('marks a Planned sum below 100 also without time (AC-4)', () => {
    const version = noTime();
    version.goals[0]!.plannedAttention = 40;
    show('en', { version, tracked: 0 });

    expect(within(totalRow()).getByRole('rowheader')).toHaveTextContent(
      getMessages('en').focus.plan.needsReview,
    );
  });
});
