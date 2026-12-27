import { screen, within } from '@testing-library/react';
import type { Locale } from '@/features/i18n';
import type { WeekGoalProgress } from '@/lib/api/get-week-review';
import { goalProgress } from '@/test/fixtures/week-review';
import { renderWithI18n } from '@/test/render-with-i18n';
import { GoalProgressSection } from './goal-progress-section';

const rise = goalProgress({ goalId: 'goal-3', name: 'Write a book' });
const fall = goalProgress({
  goalId: 'goal-1',
  name: 'Read books',
  start: 55,
  end: 45,
  change: -10,
});
const same = goalProgress({
  goalId: 'goal-2',
  name: 'Ship the app',
  start: 40,
  end: 40,
  change: 0,
});

const TEXT = {
  en: {
    title: 'Goal Progress',
    columns: ['Goal', 'Start', 'End', 'Change'],
    changes: ['+15 pp', '−10 pp', '0 pp'],
    start: 'Start',
    end: 'End',
    withPlan:
      'The goals of the Original and the Current Plan. Start and End are the progress recorded before the week began and before it ended, not the progress of the goal today.',
    withoutPlan:
      'The goals with time recorded or progress updated in that week. Start and End are the progress recorded before the week began and before it ended, not the progress of the goal today.',
    empty: 'No goal had time recorded or progress updated in that week.',
  },
  uk: {
    title: 'Прогрес цілей',
    columns: ['Ціль', 'Початок', 'Кінець', 'Зміна'],
    changes: ['+15 в. п.', '−10 в. п.', '0 в. п.'],
    start: 'Початок',
    end: 'Кінець',
    withPlan:
      'Цілі початкового та поточного планів. Початок і кінець — це прогрес, записаний до початку тижня і до його завершення, а не прогрес цілі сьогодні.',
    withoutPlan:
      'Цілі, на які того тижня записано час або оновлено прогрес. Початок і кінець — це прогрес, записаний до початку тижня і до його завершення, а не прогрес цілі сьогодні.',
    empty: 'Того тижня на жодну ціль не записано часу й не оновлено прогрес.',
  },
} as const;

const show = (goals: WeekGoalProgress[], locale: Locale = 'en', hasPlan = true) =>
  renderWithI18n(<GoalProgressSection locale={locale} hasPlan={hasPlan} goals={goals} />, locale);
const region = (locale: Locale = 'en') => screen.getByRole('region', { name: TEXT[locale].title });
/** The body rows of the section's table. */
const rows = () => screen.getAllByRole('row').slice(1);

describe('GoalProgressSection table (US-08-03-web AC-1)', () => {
  it.each(['en', 'uk'] as const)(
    'lists Start, End and Change per Goal in the given order in %s (AC-1)',
    (locale) => {
      show([rise, fall, same], locale);
      const text = TEXT[locale];

      const section = within(region(locale));
      expect(section.getByRole('heading', { level: 2, name: text.title })).toBeInTheDocument();
      expect(section.getByRole('table', { name: text.title })).toBeInTheDocument();
      expect(section.getByText(text.withPlan)).toBeInTheDocument();
      const headers = section.getAllByRole('columnheader');
      expect(headers.map((header) => header.textContent)).toEqual(text.columns);
      expect(rows()).toHaveLength(3);
      const values = [
        ['Write a book', '20%', '35%'],
        ['Read books', '55%', '45%'],
        ['Ship the app', '40%', '40%'],
      ];
      for (const [index, [name, start, end]] of values.entries()) {
        const row = within(rows()[index]!);
        expect(row.getByRole('rowheader')).toHaveTextContent(name!);
        expect(row.getAllByRole('cell').map((cell) => cell.textContent)).toEqual([
          start,
          end,
          text.changes[index],
        ]);
      }
    },
  );

  it('colours a rise, a fall and no change (AC-1)', () => {
    show([rise, fall, same]);

    const tones = ['text-info', 'text-warning-text', 'text-muted-foreground'];
    for (const [index, tone] of tones.entries()) {
      const cell = within(rows()[index]!).getAllByRole('cell')[2]!;
      expect(within(cell).getByText(TEXT.en.changes[index]!)).toHaveClass(tone);
    }
  });

  it('links the Goal, with its Project and only the badge Archived (AC-1)', () => {
    show([goalProgress({ archived: true, completed: true })]);

    const header = within(screen.getByRole('rowheader'));
    expect(header.getByRole('link', { name: 'Read books' })).toHaveAttribute(
      'href',
      '/en/goals/goal-1',
    );
    expect(header.getByText('Learning')).toBeInTheDocument();
    expect(header.getByText('Archived')).toBeInTheDocument();
    expect(header.queryByText('Completed')).toBeNull();
  });
});

describe('GoalProgressSection under the Goal (US-08-03-web AC-4)', () => {
  it.each(['en', 'uk'] as const)('reads both values with their names in %s (AC-4)', (locale) => {
    show([rise], locale);
    const { start, end } = TEXT[locale];

    const line = within(screen.getByRole('rowheader')).getByText(start).closest('p')!;
    const read = line.cloneNode(true) as HTMLElement;
    for (const hidden of read.querySelectorAll('[aria-hidden="true"]')) hidden.remove();
    expect(read.textContent).toMatch(new RegExp(`${start}\\s*20%\\s*${end}\\s*35%`));
    expect(line.querySelector('[aria-hidden="true"]')).not.toBeNull();
  });
});

describe('GoalProgressSection without a plan (US-08-03-web AC-3)', () => {
  it.each(['en', 'uk'] as const)('describes the Goals with activity in %s (AC-3)', (locale) => {
    show([rise], locale, false);

    const section = within(region(locale));
    expect(section.getByRole('table', { name: TEXT[locale].title })).toBeInTheDocument();
    expect(section.getByText(TEXT[locale].withoutPlan)).toBeInTheDocument();
    expect(section.queryByText(TEXT[locale].withPlan)).toBeNull();
  });

  it.each(['en', 'uk'] as const)('says in one line that no Goal had activity in %s', (locale) => {
    show([], locale, false);
    const text = TEXT[locale];

    const section = within(region(locale));
    expect(section.getByText(text.empty)).toBeInTheDocument();
    expect(section.queryByRole('table')).toBeNull();
    expect(section.queryByText(text.withPlan)).toBeNull();
    expect(section.queryByText(text.withoutPlan)).toBeNull();
  });
});
