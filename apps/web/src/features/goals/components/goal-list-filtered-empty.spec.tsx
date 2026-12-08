import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { takeGoalFilterFocus } from '../utils/pending-goal-filter-focus';
import { GoalListFilteredEmpty } from './goal-list-filtered-empty';

const TEXT = {
  en: {
    archived: ['No archived goals', 'Goals you archive appear here.'],
    filtered: ['No goals match these filters', 'Change or clear the filters to see more goals.'],
    clear: 'Clear filters',
  },
  uk: {
    archived: ['Архівних цілей немає', 'Тут зʼявляються цілі, які ви архівуєте.'],
    filtered: [
      'Немає цілей за цими фільтрами',
      'Змініть або скиньте фільтри, щоб побачити більше цілей.',
    ],
    clear: 'Скинути фільтри',
  },
} as const;

// A plain anchor: a click in jsdom must not start a real navigation.
vi.mock('next/link', () => ({
  default: ({
    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- Link props the anchor must not receive
    scroll,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- same
    prefetch,
    onClick,
    children,
    ...rest
  }: {
    scroll?: boolean;
    prefetch?: boolean;
    onClick?: (event: React.MouseEvent<HTMLAnchorElement>) => void;
    children: React.ReactNode;
  }) => (
    <a
      {...rest}
      onClick={(event) => {
        onClick?.(event);
        event.preventDefault();
      }}
    >
      {children}
    </a>
  ),
}));

beforeEach(() => {
  takeGoalFilterFocus('/en/goals');
});

describe('GoalListFilteredEmpty', () => {
  it.each(['en', 'uk'] as const)(
    'shows the archived copy and Clear filters in %s (AC-5)',
    (locale) => {
      render(
        <GoalListFilteredEmpty locale={locale} kind="archived" clearHref={`/${locale}/goals`} />,
      );

      expect(screen.getByText(TEXT[locale].archived[0])).toBeVisible();
      expect(screen.getByText(TEXT[locale].archived[1])).toBeVisible();
      expect(screen.getByRole('link', { name: TEXT[locale].clear })).toHaveAttribute(
        'href',
        `/${locale}/goals`,
      );
    },
  );

  it.each(['en', 'uk'] as const)(
    'shows the filtered copy and Clear filters in %s (AC-5)',
    (locale) => {
      render(
        <GoalListFilteredEmpty locale={locale} kind="filtered" clearHref={`/${locale}/goals`} />,
      );

      expect(screen.getByText(TEXT[locale].filtered[0])).toBeVisible();
      expect(screen.getByText(TEXT[locale].filtered[1])).toBeVisible();
      expect(screen.getByRole('link', { name: TEXT[locale].clear })).toBeVisible();
    },
  );

  it.each(['archived', 'filtered'] as const)(
    'shows no Clear filters without clearHref for %s (AC-5)',
    (kind) => {
      render(<GoalListFilteredEmpty locale="en" kind={kind} clearHref={null} />);

      expect(screen.queryByRole('link')).not.toBeInTheDocument();
      expect(screen.getByRole('heading')).toBeVisible();
    },
  );

  it('does not offer Create Goal or the "No goals yet" copy (AC-5)', () => {
    render(<GoalListFilteredEmpty locale="en" kind="filtered" clearHref="/en/goals" />);

    expect(screen.queryByText('No goals yet')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Create Goal' })).not.toBeInTheDocument();
  });
});

describe('GoalListFilteredEmpty Clear filters focus (US-00-24-web)', () => {
  it.each(['archived', 'filtered'] as const)(
    'marks the Status focus for clearHref on a plain click, %s block (AC-1)',
    async (kind) => {
      render(<GoalListFilteredEmpty locale="en" kind={kind} clearHref="/en/goals" />);

      await userEvent.setup().click(screen.getByRole('link', { name: 'Clear filters' }));

      expect(takeGoalFilterFocus('/en/goals')).toBe('status');
    },
  );

  it('marks nothing on a modified click (AC-1)', async () => {
    const user = userEvent.setup();
    render(<GoalListFilteredEmpty locale="en" kind="filtered" clearHref="/en/goals" />);

    await user.keyboard('{Control>}');
    await user.click(screen.getByRole('link', { name: 'Clear filters' }));
    await user.keyboard('{/Control}');

    expect(takeGoalFilterFocus('/en/goals')).toBeNull();
  });
});
