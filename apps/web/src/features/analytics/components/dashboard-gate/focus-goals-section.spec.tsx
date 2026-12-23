import { render, screen, within } from '@testing-library/react';
import type { DashboardPeriod, DashboardVersion } from '@/lib/api/get-dashboard';
import { dashboardGoal, dashboardVersion, noTimeVersion } from '@/test/fixtures/dashboard-week';
import { TestProviders } from '@/test/render-with-i18n';
import { FocusGoalsSection } from './focus-goals-section';

type Locale = 'en' | 'uk';
const TEXT = {
  en: {
    title: 'Focus Goals (v2)',
    headers: (week: string) => ['Goal', 'Project', 'Priority', week, 'All time', 'Progress'],
    description: {
      current:
        'The goals of the compared plan version, with the time recorded on each in this week and in all weeks. Progress is set by hand on each goal and is not part of Actual attention.',
      previous:
        'The goals of the compared plan version, with the time recorded on each in that week and in all weeks. Progress is set by hand on each goal and is not part of Actual attention.',
    },
    week: { current: 'This week', previous: 'That week' },
    all: 'All time',
    long: '6 h 40 min',
    total: '20 h',
    zero: '0 min',
  },
  uk: {
    title: 'Фокусні цілі (v2)',
    headers: (week: string) => ['Ціль', 'Проєкт', 'Пріоритет', week, 'За весь час', 'Прогрес'],
    description: {
      current:
        'Цілі порівнюваної версії плану з часом, записаним на кожну за цей тиждень і за всі тижні. Прогрес задається вручну для кожної цілі й не входить до фактичної уваги.',
      previous:
        'Цілі порівнюваної версії плану з часом, записаним на кожну за той тиждень і за всі тижні. Прогрес задається вручну для кожної цілі й не входить до фактичної уваги.',
    },
    week: { current: 'Цього тижня', previous: 'Того тижня' },
    all: 'За весь час',
    long: '6 год 40 хв',
    total: '20 год',
    zero: '0 хв',
  },
} as const;

const books = dashboardGoal({ minutes: 400, allTimeMinutes: 1200 });
const app = dashboardGoal({
  goalId: 'goal-2',
  name: 'Ship the app',
  project: { name: 'Work', archived: false },
  priority: 'P2',
  progress: 45,
  minutes: 0,
  allTimeMinutes: 0,
});
const version = (goals: DashboardVersion['goals'] = [app, books]) =>
  dashboardVersion({ version: 2, goals });

type Show = { version?: DashboardVersion; period?: DashboardPeriod };

function show(locale: Locale = 'en', { version: shown = version(), period }: Show = {}) {
  return render(
    <TestProviders locale={locale}>
      <FocusGoalsSection locale={locale} period={period ?? 'current'} version={shown} />
    </TestProviders>,
  );
}

const rowOf = (name: string) =>
  screen.getByRole('rowheader', { name: new RegExp(name) }).closest('tr') as HTMLElement;
const headerOf = (name: string) => within(rowOf(name)).getByRole('rowheader');
/** Project, Priority, week time, all time and Progress of a row. */
const cellsOf = (name: string) =>
  within(rowOf(name))
    .getAllByRole('cell')
    .map((cell) => cell.textContent);

describe('FocusGoalsSection table (AC-1)', () => {
  it.each(['en', 'uk'] as const)(
    'names the section and the table with the version and has six columns in %s (AC-1)',
    (locale) => {
      show(locale);

      const text = TEXT[locale];
      const section = screen.getByRole('region', { name: text.title });
      const table = within(section).getByRole('table', { name: text.title });
      expect(
        within(table)
          .getAllByRole('columnheader')
          .map((header) => header.textContent),
      ).toEqual(text.headers(text.week.current));
      expect(within(section).getByText(text.description.current)).toBeVisible();
    },
  );

  it.each(['en', 'uk'] as const)(
    'shows per Goal in the order given: link, Project, Priority and percent in %s (AC-1)',
    (locale) => {
      const { container } = show(locale);

      const links = screen
        .getAllByRole('rowheader')
        .map((header) => within(header).getByRole('link').textContent);
      expect(links).toEqual(['Ship the app', 'Read books']);
      for (const [name, project, priority, progress] of [
        ['Ship the app', 'Work', 'P2', '45%'],
        ['Read books', 'Learning', 'P1', '20%'],
      ] as const) {
        const cells = cellsOf(name);
        expect([cells[0], cells[1], cells[4]]).toEqual([project, priority, progress]);
        expect(within(headerOf(name)).getByText(project)).toBeInTheDocument();
        expect(within(headerOf(name)).getByText(priority)).toBeInTheDocument();
      }
      // No Planned column and no share of the week.
      expect(screen.queryByRole('columnheader', { name: /Planned|Заплановано|Δ/ })).toBeNull();
      expect(container.textContent).not.toMatch(/60%|\d[.,]\d%/);
    },
  );

  it('shows progress 0 and 100 as text, without a progressbar (AC-1)', () => {
    show('en', {
      version: version([
        { ...books, progress: 0 },
        { ...app, progress: 100 },
      ]),
    });

    expect(cellsOf('Read books')[4]).toBe('0%');
    expect(cellsOf('Ship the app')[4]).toBe('100%');
    expect(screen.queryByRole('progressbar')).toBeNull();
  });

  it.each([
    ['an Active Goal', {}, []],
    ['a Completed Goal', { completed: true }, ['Completed']],
    ['an archived and Completed Goal', { archived: true, completed: true }, ['Archived']],
    [
      'a Goal of an archived Project',
      { project: { name: 'Learning', archived: true }, archived: true, completed: true },
      ['Project archived'],
    ],
  ])('keeps the row of %s with at most one state badge (AC-1)', (_name, patch, badges) => {
    show('en', { version: version([{ ...books, ...patch }]) });

    const row = within(rowOf('Read books'));
    const shown = ['Project archived', 'Archived', 'Completed'].flatMap((state) =>
      row.queryAllByText(state).map(() => state),
    );
    expect(shown).toEqual(badges);
  });
});

describe('FocusGoalsSection times (AC-2)', () => {
  const periods = (['en', 'uk'] as const).flatMap((locale) =>
    (['current', 'previous'] as const).map((period) => [locale, period] as const),
  );

  it.each(periods)(
    'in %s on the %s week gives the week and all-time durations in cells and lines (AC-2)',
    (locale, period) => {
      show(locale, { period });

      const text = TEXT[locale];
      const week = text.week[period];
      expect(screen.getAllByRole('columnheader').map((header) => header.textContent)).toEqual(
        text.headers(week),
      );
      expect(screen.getByText(text.description[period])).toBeVisible();
      expect(cellsOf('Read books').slice(2, 4)).toEqual([text.long, text.total]);
      expect(headerOf('Read books').textContent).toContain(`${week}: ${text.long}`);
      expect(headerOf('Read books').textContent).toContain(`${text.all}: ${text.total}`);
    },
  );

  it.each(['en', 'uk'] as const)('reads no time as "0 min" in %s (AC-2)', (locale) => {
    show(locale);

    const text = TEXT[locale];
    expect(cellsOf('Ship the app').slice(2, 4)).toEqual([text.zero, text.zero]);
    expect(headerOf('Ship the app').textContent).toContain(`${text.week.current}: ${text.zero}`);
    expect(headerOf('Ship the app').textContent).toContain(`${text.all}: ${text.zero}`);
  });

  it('keeps All time in a week without tracked time, with "0 min" and no "—" (AC-2)', () => {
    const shown = noTimeVersion({
      version: 2,
      goals: [
        { ...books, minutes: 0, actual: null, deviation: null },
        { ...app, actual: null, deviation: null },
      ],
    });
    const { container } = show('en', { version: shown });

    expect(cellsOf('Read books').slice(2, 4)).toEqual(['0 min', '20 h']);
    expect(cellsOf('Ship the app').slice(2, 4)).toEqual(['0 min', '0 min']);
    expect(container.textContent).not.toContain('—');
  });
});

describe('FocusGoalsSection links (AC-4)', () => {
  it.each(['en', 'uk'] as const)(
    'makes each name a link to Goal Details, the only control of its row in %s (AC-4)',
    (locale) => {
      show(locale);

      for (const [name, id] of [
        ['Read books', 'goal-1'],
        ['Ship the app', 'goal-2'],
      ] as const) {
        const row = within(rowOf(name));
        const links = row.getAllByRole('link');
        expect(links).toHaveLength(1);
        expect(links[0]).toHaveAccessibleName(name);
        expect(links[0]).toHaveAttribute('href', `/${locale}/goals/${id}`);
        expect(row.queryByRole('button')).toBeNull();
      }
    },
  );
});
