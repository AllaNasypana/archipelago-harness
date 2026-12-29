import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { formatWeekdayLong, formatWeekdayShort } from '@/features/i18n';
import type { WeekGoalProgress } from '@/lib/api/get-week-review';
import { goalProgress, weekDays, weekGoalDays } from '@/test/fixtures/week-review';
import { TestProviders } from '@/test/render-with-i18n';
import { WeeklyAttentionSection } from './weekly-attention-section';

type Locale = 'en' | 'uk';

/** Monday: two Goals. Wednesday: two. Friday: the first only. The other days: nothing. */
const twoGoals = () => [
  weekGoalDays({ days: weekDays(60, 0, 120, 0, 45) }),
  weekGoalDays({
    goalId: 'goal-2',
    name: 'Ship the app',
    project: { name: 'Work', archived: false },
    days: weekDays(30, 0, 60),
  }),
];

/** Ten Goals on Monday, 10 minutes each; the first and the tenth are both "Read". */
const tenGoals = () =>
  Array.from({ length: 10 }, (_, index) =>
    weekGoalDays({
      goalId: `g${index + 1}`,
      name: index === 0 || index === 9 ? 'Read' : `Goal ${index + 1}`,
      project: { name: index === 0 ? 'Work' : 'Home', archived: false },
      days: weekDays(10),
    }),
  );

/** Twelve Goals on Monday, 10 minutes each; the first and the twelfth are both "Read". */
const twelveGoals = () =>
  Array.from({ length: 12 }, (_, index) =>
    weekGoalDays({
      goalId: `g${index + 1}`,
      name: index === 0 || index === 11 ? 'Read' : `Goal ${index + 1}`,
      project: { name: index === 0 ? 'Work' : 'Home', archived: false },
      days: weekDays(10),
    }),
  );

const isDayName = (locale: Locale) => (name: string) =>
  [0, 1, 2, 3, 4, 5, 6].some((index) => name.startsWith(`${weekday(index, locale)}:`));

function show(
  goals = twoGoals(),
  locale: Locale = 'en',
  progress: WeekGoalProgress[] = [],
  plannedGoalIds: string[] = [],
) {
  const user = userEvent.setup();
  render(
    <TestProviders locale={locale}>
      <WeeklyAttentionSection
        locale={locale}
        goals={goals}
        progress={progress}
        plannedGoalIds={plannedGoalIds}
      />
      <button type="button">Elsewhere</button>
    </TestProviders>,
  );
  const region = screen.getByRole('region', { name: /Weekly Attention|Увага за тиждень/ });
  const days = within(region).getAllByRole('button', { name: isDayName(locale) });
  return { user, region, days, monday: days[0]!, tuesday: days[1]! };
}

const weekday = (index: number, locale: Locale = 'en') =>
  formatWeekdayLong(locale, `2026-11-${16 + index}`);
const compact = (text: string) => text.replace(/\s/g, '');
/** The one open card as text without spaces: Radix gives the role to its hidden copy. */
const cardText = () => compact(screen.getByRole('tooltip').textContent ?? '');
const card = (...parts: string[]) => compact(parts.join(''));
const mondayCard = () =>
  card(weekday(0), 'Read books', '1 h', 'Ship the app', '30 min', 'Total', '1 h 30 min');
const opened = () => screen.findByRole('tooltip');
const closed = () => waitFor(() => expect(screen.queryByRole('tooltip')).toBeNull());
const focus = (element: HTMLElement) => act(() => element.focus());

describe('WeeklyAttentionSection days (AC-2)', () => {
  it.each([
    [
      'en',
      [
        '1 h 30 min. Read books: 1 h and Ship the app: 30 min',
        '0 min',
        '3 h. Read books: 2 h and Ship the app: 1 h',
        '0 min',
        '45 min. Read books: 45 min',
        '0 min',
        '0 min',
      ],
    ],
    [
      'uk',
      [
        '1 год 30 хв. Read books: 1 год і Ship the app: 30 хв',
        '0 хв',
        '3 год. Read books: 2 год і Ship the app: 1 год',
        '0 хв',
        '45 хв. Read books: 45 хв',
        '0 хв',
        '0 хв',
      ],
    ],
  ] as const)('has seven buttons, Monday to Sunday, named in %s (AC-2)', (locale, texts) => {
    const { days } = show(twoGoals(), locale);

    expect(days).toHaveLength(7);
    days.forEach((day, index) => {
      expect(day).toHaveAttribute('type', 'button');
      expect(day).toHaveAccessibleName(`${weekday(index, locale)}: ${texts[index]}`);
    });
  });

  it.each([
    ['Enter', '{Enter}'],
    ['Space', ' '],
  ])('opens and closes the card with %s on the focused day (AC-2)', async (_name, key) => {
    const { user, monday } = show();
    focus(monday);

    await user.keyboard(key);

    await opened();
    expect(cardText()).toBe(mondayCard());
    await user.keyboard(key);
    await closed();
    expect(monday).toHaveFocus();
  });

  it('opens nothing on focus alone (AC-2)', async () => {
    const { user, monday } = show();

    focus(monday);
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));

    expect(screen.queryByRole('tooltip')).toBeNull();
    await user.keyboard('{Enter}');
    await opened();
  });

  it('opens with a tap and closes with the next one (AC-2)', async () => {
    const { user, monday } = show();

    await user.pointer({ keys: '[TouchA]', target: monday });
    await opened();
    expect(cardText()).toBe(mondayCard());

    await user.pointer({ keys: '[TouchA]', target: monday });
    await closed();
  });

  it('closes a card that hover opened with a mouse press (AC-2)', async () => {
    const { user, monday } = show();
    await user.hover(monday);
    await opened();

    await user.click(monday);

    await closed();
  });

  it('closes with Escape a card that hover opened (AC-2)', async () => {
    const { user, monday } = show();
    await user.hover(monday);
    await opened();

    await user.keyboard('{Escape}');

    await closed();
  });

  it('closes on a press elsewhere (AC-2)', async () => {
    const { user, monday } = show();
    focus(monday);
    await user.keyboard('{Enter}');
    await opened();

    await user.click(screen.getByRole('button', { name: 'Elsewhere' }));

    await closed();
  });

  it('goes to the next day with Tab and leaves no card (AC-2)', async () => {
    const { user, monday, tuesday } = show();
    focus(monday);
    await user.keyboard('{Enter}');
    await opened();

    await user.tab();

    expect(tuesday).toHaveFocus();
    await closed();
  });

  it('shows only the day opened last, also with the pointer on another (AC-2)', async () => {
    const { user, days, monday } = show();
    await user.hover(monday);
    await opened();

    focus(days[2]!);
    await user.keyboard('{Enter}');

    await waitFor(() => expect(screen.getAllByRole('tooltip')).toHaveLength(1));
    await waitFor(() => expect(cardText().startsWith(compact(weekday(2)))).toBe(true));
  });

  it('has only the day and the total for a day without time (AC-2)', async () => {
    const { user, tuesday } = show();
    focus(tuesday);

    await user.keyboard('{Enter}');

    await opened();
    expect(cardText()).toBe(card(weekday(1), 'Total', '0 min'));
  });
});

describe('WeeklyAttentionSection series (AC-3)', () => {
  const others = [2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => `Goal ${n}`);
  const legend = () => chips().map((chip) => chip.textContent);

  it('names each Goal of the week in the legend (AC-3)', () => {
    show();

    expect(legend()).toEqual(['Read books', 'Ship the app']);
  });

  it('has eleven chips and rows for twelve Goals, Other goals last (AC-2)', async () => {
    const { user } = show(twelveGoals());

    expect(legend()).toEqual(['Read Work', ...others, 'Other goals']);
    await user.click(button('By goal'));
    expect(rowNames()).toEqual(['Read (Work)', ...others, 'Other goals']);
  });

  it('has the sum of Other goals in the card and the name of the day (AC-2)', async () => {
    const { user, monday } = show(twelveGoals());
    const rows = [
      ...['Read (Work)', ...others].map((name) => [name, '10 min']),
      ['Other goals', '20 min'],
    ];
    const list = rows.map(([name, time]) => `${name}: ${time}`);

    expect(monday).toHaveAccessibleName(
      `${weekday(0)}: 2 h. ${list.slice(0, -1).join(', ')}, and ${list.at(-1)}`,
    );
    focus(monday);
    await user.keyboard('{Enter}');

    await opened();
    expect(cardText()).toBe(card(weekday(0), ...rows.flat(), 'Total', '2 h'));
  });
});

describe('WeeklyAttentionSection a repeated name (US-08-15-web AC-4)', () => {
  it('has the Project under the chip and "Goal (Project)" elsewhere (AC-4)', async () => {
    const { user } = show([readAndShip('Home', 'a'), readAndShip('Work', 'b')]);
    const expectFullName = async () => {
      const monday = dayButtons()[0]!;
      expect(monday.getAttribute('aria-label')).toContain('Read (Home): 10 min');
      focus(monday);
      await user.keyboard('{Enter}');
      await opened();
      expect(cardText()).toContain(card('Read (Home)', '10 min'));
      await user.click(button('By goal'));
      expect(rowNames()).toContain('Read (Home)');
      await user.click(button('By day'));
    };

    expect(chips().map((chip) => chip.textContent)).toEqual(['Read Home', 'Read Work']);
    expect(button('Read Home')).not.toHaveAttribute('title');
    expect(button('Read Home')).not.toHaveAttribute('aria-label');
    await expectFullName();

    await user.click(button('Read Work'));

    await expectFullName();
  });
});

describe('WeeklyAttentionSection filter of twelve Goals (US-08-15-web AC-5)', () => {
  it('keeps the other chips, rows and names when series are switched off (AC-5)', async () => {
    const { user } = show(twelveGoals());
    const others = [3, 4, 5, 6, 7, 8, 9, 10].map((n) => `Goal ${n}`);
    const all = ['Read Work', 'Goal 2', ...others, 'Other goals'];
    const texts = () => chips().map((chip) => chip.textContent);
    const times = (names: string[]) => names.map((name) => `${name}: 10 min`);
    const dayName = () => dayButtons()[0]!.getAttribute('aria-label');
    expect(texts()).toEqual(all);

    await user.click(button('Goal 2'));

    expect(texts()).toEqual(all);
    expect(dayName()).toContain(times(['Read (Work)', ...others]).join(', '));
    expect(dayName()).toContain('Other goals: 20 min');
    expect(dayName()).not.toContain('Goal 2:');

    await user.click(button('Other goals'));

    expect(texts()).toEqual(all);
    expect(dayName()).not.toContain('Other goals');
    await user.click(button('By goal'));
    expect(rowNames()).toEqual(['Read (Work)', ...others]);
  });
});

const region = () => screen.getByRole('region', { name: /Weekly Attention|Увага за тиждень/ });
const button = (name: string) => within(region()).getByRole('button', { name });
const chips = () =>
  within(within(region()).getByRole('group', { name: 'Goals shown' })).getAllByRole('button');
const table = () => within(region()).getByRole('table', { name: 'Weekly Attention' });
const bodyRows = () => within(table()).getAllByRole('row').slice(1);
const rowNames = () => bodyRows().map((row) => within(row).getByRole('rowheader').textContent);
const visible = (cell: Element) => cell.querySelector('[aria-hidden="true"]')?.textContent;
const dayButtons = (locale: Locale = 'en') =>
  within(region()).queryAllByRole('button', { name: isDayName(locale) });
const has = (text: string) => within(region()).queryByText(text) !== null;
const pressed = () => chips().map((chip) => chip.getAttribute('aria-pressed'));
const readAndShip = (project: string, goalId: string) =>
  weekGoalDays({
    goalId,
    name: 'Read',
    project: { name: project, archived: false },
    days: weekDays(10),
  });
const threeGoals = () => [
  ...twoGoals(),
  weekGoalDays({ goalId: 'goal-3', name: 'Run', days: weekDays(15) }),
];
/** Twelve Goals on Monday: 10 minutes each, and these for the last ones. */
const withRest = (rest: number[]) =>
  [...Array.from({ length: 12 - rest.length }, () => 10), ...rest].map((minutes, index) =>
    weekGoalDays({
      goalId: `g${index + 1}`,
      name: `Goal ${index + 1}`,
      days: weekDays(minutes),
    }),
  );

describe('WeeklyAttentionSection By goal (US-08-05-web AC-1)', () => {
  const TEXT = {
    en: {
      title: 'Weekly Attention',
      byDay: 'By day',
      byGoal: 'By goal',
      goal: 'Goal',
      byDayText: 'The time recorded on each day of the week, by goal.',
      byGoalText: 'The minutes recorded on each goal on each day of the week.',
      group: 'Goals shown',
      monday: '1 h 30 min',
      empty: '0 min',
    },
    uk: {
      title: 'Увага за тиждень',
      byDay: 'За днями',
      byGoal: 'За цілями',
      goal: 'Ціль',
      byDayText: 'Час, записаний у кожен день тижня, за цілями.',
      byGoalText: 'Хвилини, записані на кожну ціль у кожен день тижня.',
      group: 'Показані цілі',
      monday: '1 год 30 хв',
      empty: '0 хв',
    },
  } as const;

  it.each(['en', 'uk'] as const)(
    'shows a table of Goals and days in %s and brings the chart back (AC-1)',
    async (locale) => {
      const text = TEXT[locale];
      const { user } = show(
        [
          weekGoalDays({ days: weekDays(90, 0, 20) }),
          weekGoalDays({ goalId: 'goal-2', name: 'Ship the app', days: weekDays(0, 30) }),
        ],
        locale,
      );
      expect(button(text.byDay)).toHaveAttribute('aria-pressed', 'true');

      await user.click(button(text.byGoal));

      expect(button(text.byGoal)).toHaveAttribute('aria-pressed', 'true');
      expect(button(text.byDay)).toHaveAttribute('aria-pressed', 'false');
      expect(has(text.byGoalText)).toBe(true);
      expect(has(text.byDayText)).toBe(false);
      expect(dayButtons(locale)).toEqual([]);
      const grid = within(region()).getByRole('table', { name: text.title });
      const columns = within(grid).getAllByRole('columnheader');
      expect(columns).toHaveLength(8);
      expect(columns[0]).toHaveAccessibleName(text.goal);
      columns.slice(1).forEach((column, index) => {
        expect(column).toHaveAccessibleName(weekday(index, locale));
        expect(visible(column)).toBe(formatWeekdayShort(locale, `2026-11-${16 + index}`));
      });
      const rows = within(grid).getAllByRole('row').slice(1);
      expect(rows.map((row) => within(row).getByRole('rowheader').textContent)).toEqual([
        'Read books',
        'Ship the app',
      ]);
      const cells = within(rows[0]!).getAllByRole('cell');
      expect(cells.map(visible)).toEqual(['90', '–', '20', '–', '–', '–', '–']);
      expect(cells[0]).toHaveAccessibleName(`${weekday(0, locale)}: ${text.monday}`);
      expect(cells[1]).toHaveAccessibleName(`${weekday(1, locale)}: ${text.empty}`);
      const roles = (selector: string) =>
        new Set([...grid.querySelectorAll(selector)].map((node) => node.getAttribute('role')));
      expect(grid).toHaveAttribute('role', 'table');
      expect(roles('thead, tbody')).toEqual(new Set(['rowgroup']));
      expect(roles('tr')).toEqual(new Set(['row']));
      expect(roles('th[scope="col"]')).toEqual(new Set(['columnheader']));
      expect(roles('th[scope="row"]')).toEqual(new Set(['rowheader']));
      expect(roles('td')).toEqual(new Set(['cell']));

      await user.click(button(text.byDay));

      expect(dayButtons(locale)).toHaveLength(7);
      expect(within(region()).queryByRole('table')).toBeNull();
    },
  );

  it('closes an open card when the view changes (AC-1)', async () => {
    const { user, monday } = show();
    await user.hover(monday);
    await opened();
    focus(button('By goal'));

    await user.keyboard('{Enter}');

    await closed();
    focus(button('By day'));
    await user.keyboard('{Enter}');
    expect(dayButtons()).toHaveLength(7);
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  it('stands a scale from 0 to the largest cell under the table (AC-1)', async () => {
    const { user } = show();

    await user.click(button('By goal'));

    expect(has('0 min')).toBe(true);
    expect(has('2 h')).toBe(true);
    expect(within(table()).queryByText('2 h')).toBeNull();
  });

  it.each([
    ['en', 'By goal', /^1,440$/],
    ['uk', 'За цілями', /^1\s440$/],
  ] as const)('writes four digits grouped in %s (AC-1)', async (locale, pill, text) => {
    const { user } = show([weekGoalDays({ days: weekDays(1440) })], locale);

    await user.click(button(pill));

    const cell = within(region()).getAllByRole('cell')[0]!;
    expect(visible(cell)).toMatch(text);
  });
});

describe('WeeklyAttentionSection filter (US-08-05-web AC-2)', () => {
  it('removes a series from the table, keeps the focus and restores it (AC-2)', async () => {
    const { user } = show();
    await user.click(button('By goal'));
    expect(pressed()).toEqual(['true', 'true']);

    await user.click(button('Read books'));

    expect(button('Read books')).toHaveAttribute('aria-pressed', 'false');
    expect(button('Read books')).toHaveFocus();
    expect(rowNames()).toEqual(['Ship the app']);
    expect([has('1 h'), has('2 h')]).toEqual([true, false]);

    await user.click(button('Read books'));

    expect(rowNames()).toEqual(['Read books', 'Ship the app']);
    expect(has('2 h')).toBe(true);
  });

  it('removes a series from the names of the days (AC-2)', async () => {
    const { user } = show();

    await user.click(button('Read books'));

    expect(dayButtons()[0]).toHaveAccessibleName('Monday: 30 min. Ship the app: 30 min');
    expect(dayButtons()[4]).toHaveAccessibleName('Friday: 0 min');
  });

  it('keeps the Project of a repeated name when the other is off (AC-2)', async () => {
    const { user } = show([readAndShip('Home', 'a'), readAndShip('Work', 'b')]);
    expect(chips().map((chip) => chip.textContent)).toEqual(['Read Home', 'Read Work']);
    await user.click(button('By goal'));

    await user.click(button('Read Home'));

    expect(rowNames()).toEqual(['Read (Work)']);
  });

  it('is carried over both views (AC-2)', async () => {
    const { user } = show(threeGoals());
    await user.click(button('Read books'));
    await user.click(button('By goal'));
    expect(rowNames()).toEqual(['Ship the app', 'Run']);
    expect(pressed()).toEqual(['false', 'true', 'true']);

    await user.click(button('Ship the app'));
    await user.click(button('By day'));

    expect(dayButtons()[0]).toHaveAccessibleName('Monday: 15 min. Run: 15 min');
    expect(pressed()).toEqual(['false', 'false', 'true']);
  });
});

describe('WeeklyAttentionSection Select all (US-08-05-web AC-3)', () => {
  it('is disabled and does nothing while every series is shown (AC-3)', async () => {
    const { user } = show();
    expect(button('Select all')).toHaveAttribute('aria-disabled', 'true');
    focus(button('Select all'));

    await user.keyboard('{Enter}');

    expect(pressed()).toEqual(['true', 'true']);
    expect(button('Select all')).toHaveFocus();
  });

  it('shows every series again, keeps the focus and is disabled (AC-3)', async () => {
    const { user } = show(threeGoals());
    await user.click(button('Read books'));
    await user.click(button('Run'));
    expect(button('Select all')).not.toHaveAttribute('aria-disabled', 'true');

    await user.click(button('Select all'));

    expect(pressed()).toEqual(['true', 'true', 'true']);
    expect(button('Select all')).toHaveFocus();
    expect(button('Select all')).toHaveAttribute('aria-disabled', 'true');
  });
});

describe('WeeklyAttentionSection Other goals (US-08-05-web AC-4)', () => {
  it.each([
    [[40], 11, '40', '40 min', 11],
    [[40, 50], 0, '90', '1 h 30 min', 10],
  ])(
    'is one row and chip for the rest of twelve Goals, of %j minutes, %d planned (AC-4)',
    async (rest, planned, sum, largest, named) => {
      const goals = withRest(rest);
      const plannedIds = goals.slice(0, planned).map((goal) => goal.goalId);
      const { user } = show(goals, 'en', [], plannedIds);
      await user.click(button('By goal'));
      expect(chips()).toHaveLength(named + 1);
      expect(chips()[named]).toHaveTextContent('Other goals');
      expect(rowNames()).toHaveLength(named + 1);
      expect(rowNames()[named]).toBe('Other goals');
      expect(visible(within(bodyRows()[named]!).getAllByRole('cell')[0]!)).toBe(sum);
      expect(has(largest)).toBe(true);

      await user.click(button('Other goals'));

      expect(rowNames()).toHaveLength(named);
      expect(rowNames()).not.toContain('Other goals');
      expect([has('10 min'), has(largest)]).toEqual([true, false]);
      await user.click(button('By day'));
      expect(dayButtons()[0]!.getAttribute('aria-label')).not.toContain('Other goals');

      await user.click(button('Other goals'));

      expect(dayButtons()[0]!.getAttribute('aria-label')).toContain(`Other goals: ${largest}`);
      await user.click(button('By goal'));
      expect(rowNames()[named]).toBe('Other goals');
    },
  );
});

describe('WeeklyAttentionSection with every series off (US-08-05-web AC-6)', () => {
  it.each([
    ['By day', 'By goal'],
    ['By goal', 'By day'],
  ])('says so in place of %s, also after %s is chosen (AC-6)', async (view, other) => {
    const { user } = show();
    await user.click(button(view));
    await user.click(button('Read books'));

    await user.click(button('Ship the app'));

    const nothing = () => {
      expect(has('No goal is selected.')).toBe(true);
      expect(dayButtons()).toEqual([]);
      expect(within(region()).queryByRole('table')).toBeNull();
      expect(has('0 min')).toBe(false);
    };
    nothing();
    expect(chips()).toHaveLength(2);

    await user.click(button(other));

    nothing();
    expect(button('Select all')).not.toHaveAttribute('aria-disabled', 'true');
    await user.click(button('Select all'));
    expect(has('No goal is selected.')).toBe(false);
    if (other === 'By goal') expect(rowNames()).toEqual(['Read books', 'Ship the app']);
    else expect(dayButtons()).toHaveLength(7);
  });
});

const progressOf = (goalId: string, name: string, start = 20, end = 35) =>
  goalProgress({ goalId, name, start, end, change: end - start });
const twoProgress = () => [
  progressOf('goal-1', 'Read books'),
  progressOf('goal-2', 'Ship the app', 55, 45),
];
const rowHeaders = () => bodyRows().map((row) => within(row).getByRole('rowheader'));

describe('WeeklyAttentionSection Goal progress (US-08-14-web AC-1, AC-2)', () => {
  const TEXT = {
    en: {
      title: 'Weekly Attention',
      pills: ['By day', 'By goal', 'Goal progress'],
      description:
        'The progress of each goal from the start to the end of that week, not its progress today. The goals are those of the Current Plan and those with time recorded or progress updated in that week.',
      byDayText: 'The time recorded on each day of the week, by goal.',
      columns: ['Goal', 'Progress', 'Change'],
      cells: ['Start 20%, End 35%', 'Start 55%, End 45%', 'Start 40%, End 40%'],
      changes: ['+15 pp', '−10 pp', '0 pp'],
      legend: ['Start', 'End'],
    },
    uk: {
      title: 'Увага за тиждень',
      pills: ['За днями', 'За цілями', 'Прогрес цілей'],
      description:
        'Прогрес кожної цілі від початку до кінця того тижня, а не її прогрес сьогодні. Це цілі поточного плану й цілі, на які того тижня записано час або оновлено прогрес.',
      byDayText: 'Час, записаний у кожен день тижня, за цілями.',
      columns: ['Ціль', 'Прогрес', 'Зміна'],
      cells: ['Початок 20%, кінець 35%', 'Початок 55%, кінець 45%', 'Початок 40%, кінець 40%'],
      changes: ['+15 в. п.', '−10 в. п.', '0 в. п.'],
      legend: ['Початок', 'Кінець'],
    },
  } as const;

  it.each(['en', 'uk'] as const)(
    'is the third view in %s: a table of Start, End and Change with a legend (AC-1, AC-2)',
    async (locale) => {
      const text = TEXT[locale];
      const { user } = show(twoGoals(), locale, [
        ...twoProgress(),
        progressOf('goal-3', 'Run', 40, 40),
      ]);
      const pills = () => text.pills.map((name) => button(name).getAttribute('aria-pressed'));

      await user.click(button(text.pills[2]));

      expect(pills()).toEqual(['false', 'false', 'true']);
      expect(has(text.description)).toBe(true);
      expect(has(text.byDayText)).toBe(false);
      expect(dayButtons(locale)).toEqual([]);
      const view = within(region()).getByRole('table', { name: text.title });
      const columns = within(view).getAllByRole('columnheader');
      expect(columns).toHaveLength(3);
      columns.forEach((column, index) => expect(column).toHaveAccessibleName(text.columns[index]!));
      const rows = within(view).getAllByRole('row').slice(1);
      expect(rows.map((row) => within(row).getByRole('rowheader').textContent)).toEqual([
        'Read books',
        'Ship the app',
        'Run',
      ]);
      rows.forEach((row, index) => {
        const [progress, change] = within(row).getAllByRole('cell');
        expect(progress).toHaveAccessibleName(text.cells[index]!);
        expect(change).toHaveTextContent(text.changes[index]!);
      });
      const roles = (selector: string) =>
        new Set([...view.querySelectorAll(selector)].map((node) => node.getAttribute('role')));
      expect(view).toHaveAttribute('role', 'table');
      expect(roles('thead, tbody')).toEqual(new Set(['rowgroup']));
      expect(roles('tr')).toEqual(new Set(['row']));
      expect(roles('th[scope="col"]')).toEqual(new Set(['columnheader']));
      expect(roles('th[scope="row"]')).toEqual(new Set(['rowheader']));
      expect(roles('td')).toEqual(new Set(['cell']));
      for (const word of text.legend) expect(has(word)).toBe(true);
    },
  );
});

describe('WeeklyAttentionSection Goal progress names (US-08-14-web AC-6)', () => {
  it('gives the Project for a name shared with a Goal without time (AC-6)', async () => {
    const work = { name: 'Work', archived: false };
    const { user } = show([weekGoalDays({ name: 'Read' })], 'en', [
      progressOf('goal-1', 'Read'),
      { ...progressOf('goal-2', 'Read'), project: work },
      progressOf('goal-3', 'Run'),
    ]);

    await user.click(button('Goal progress'));

    const [first, second, third] = rowHeaders();
    expect(within(first!).getByText('Learning')).toBeInTheDocument();
    expect(within(second!).getByText('Work')).toBeInTheDocument();
    expect(third!.textContent).toBe('Run');
  });

  it('writes a Completed and an archived Goal as plain text, without a badge (AC-6)', async () => {
    const { user } = show(twoGoals(), 'en', [
      goalProgress({ goalId: 'goal-1', completed: true }),
      goalProgress({ goalId: 'goal-2', name: 'Ship the app', archived: true }),
    ]);

    await user.click(button('Goal progress'));

    expect(rowNames()).toEqual(['Read books', 'Ship the app']);
    expect(within(table()).queryByRole('link')).toBeNull();
    expect(within(table()).queryByText(/Completed|Archived/)).toBeNull();
  });
});

describe('WeeklyAttentionSection Goal progress filter (US-08-14-web AC-3)', () => {
  const expectNoFilter = () => {
    expect(within(region()).queryByRole('group', { name: 'Goals shown' })).toBeNull();
    expect(within(region()).queryByRole('button', { name: 'Select all' })).toBeNull();
    expect(has('No goal is selected.')).toBe(false);
  };

  it.each([
    ['one Goal off', ['Read books'], ['false', 'true']],
    ['every Goal off', ['Read books', 'Ship the app'], ['false', 'false']],
  ])(
    'shows every Goal with %s, and leaves the filter for the other views (AC-3)',
    async (_name, off, states) => {
      const { user } = show(twoGoals(), 'en', twoProgress());
      for (const name of off) await user.click(button(name));

      await user.click(button('Goal progress'));

      expect(rowNames()).toEqual(['Read books', 'Ship the app']);
      expectNoFilter();
      for (const view of ['By day', 'By goal']) {
        await user.click(button(view));
        expect(pressed()).toEqual(states);
      }
    },
  );

  it('names each of more than eight Goals, with no Other goals (AC-3)', async () => {
    const names = Array.from({ length: 10 }, (_, index) => `Goal ${index + 1}`);
    const { user } = show(
      tenGoals(),
      'en',
      names.map((name, index) => progressOf(`g${index + 1}`, name)),
    );

    await user.click(button('Goal progress'));

    expect(rowNames()).toEqual(names);
    expect(has('Other goals')).toBe(false);
  });
});

describe('WeeklyAttentionSection names of the rows (US-08-15-web AC-7)', () => {
  const long = 'W'.repeat(100);
  const project = 'P'.repeat(100);
  const rows = [
    { goalId: 'a', name: 'Read', project: 'Home' },
    { goalId: 'b', name: 'Read', project },
    { goalId: 'c', name: long, project: 'Work' },
  ];
  const expectNothingAdded = (header: HTMLElement) => {
    for (const node of [header, ...header.querySelectorAll('*')]) {
      expect(node).not.toHaveAttribute('title');
    }
    expect(header).not.toHaveAttribute('aria-label');
  };

  it('keeps the full name and Project in each row header, with no title (AC-7)', async () => {
    const goals = rows.map(({ goalId, name, project }) =>
      weekGoalDays({
        goalId,
        name,
        project: { name: project, archived: false },
        days: weekDays(10),
      }),
    );
    const progress = rows.map(({ goalId, name, project }) => ({
      ...progressOf(goalId, name),
      project: { name: project, archived: false },
    }));
    const { user } = show(goals, 'en', progress);

    await user.click(button('By goal'));

    const byGoal = rowHeaders();
    expect(byGoal).toHaveLength(3);
    [`Read (Home)`, `Read (${project})`, long].forEach((name, index) => {
      expect(byGoal[index]).toHaveAccessibleName(name);
      expectNothingAdded(byGoal[index]!);
    });

    await user.click(button('Goal progress'));

    const [home, other, once] = rowHeaders();
    for (const [header, texts] of [
      [home!, ['Read', 'Home']],
      [other!, ['Read', project]],
      [once!, [long]],
    ] as const) {
      for (const text of texts) expect(header).toHaveTextContent(text);
      expectNothingAdded(header);
    }
  });
});
