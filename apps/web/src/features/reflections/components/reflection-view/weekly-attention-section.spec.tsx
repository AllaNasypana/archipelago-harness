import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { formatWeekdayLong } from '@/features/i18n';
import { weekDays, weekGoalDays } from '@/test/fixtures/week-review';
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

function show(goals = twoGoals(), locale: Locale = 'en') {
  const user = userEvent.setup();
  render(
    <TestProviders locale={locale}>
      <WeeklyAttentionSection locale={locale} goals={goals} />
      <button type="button">Elsewhere</button>
    </TestProviders>,
  );
  const region = screen.getByRole('region', { name: /Weekly Attention|Увага за тиждень/ });
  const days = within(region).getAllByRole('button');
  return { user, days, monday: days[0]!, tuesday: days[1]! };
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
  const eight = ['Read (Work)', ...[2, 3, 4, 5, 6, 7, 8].map((n) => `Goal ${n}`)];
  const legend = () =>
    within(screen.getByRole('list', { name: 'Goals' }))
      .getAllByRole('listitem')
      .map((item) => item.textContent);

  it('names each Goal of the week in the legend (AC-3)', () => {
    show();

    expect(legend()).toEqual(['Read books', 'Ship the app']);
  });

  it('has nine entries for ten Goals, the last one Other goals (AC-3)', () => {
    show(tenGoals());

    expect(legend()).toEqual([...eight, 'Other goals']);
  });

  it('has one row Other goals, last, with the sum, and names the Project (AC-3)', async () => {
    const { user, monday } = show(tenGoals());
    const rows = [...eight.map((name) => [name, '10 min']), ['Other goals', '20 min']];
    const list = rows.map(([name, time]) => `${name}: ${time}`);

    expect(monday).toHaveAccessibleName(
      `${weekday(0)}: 1 h 40 min. ${list.slice(0, -1).join(', ')}, and ${list.at(-1)}`,
    );
    focus(monday);
    await user.keyboard('{Enter}');

    await opened();
    expect(cardText()).toBe(card(weekday(0), ...rows.flat(), 'Total', '1 h 40 min'));
  });
});
