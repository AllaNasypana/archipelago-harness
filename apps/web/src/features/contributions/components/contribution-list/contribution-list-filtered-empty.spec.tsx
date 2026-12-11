import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { takeFilterFocus } from '@/lib/utils/pending-filter-focus';
import { ContributionListFilteredEmpty } from './contribution-list-filtered-empty';

vi.mock('next/link', () => ({
  default: ({
    scroll,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- Link props the anchor must not receive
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
      data-scroll={String(scroll)}
      onClick={(event) => {
        onClick?.(event);
        event.preventDefault();
      }}
    >
      {children}
    </a>
  ),
}));

const CLEAR = { en: 'Clear filters', uk: 'Скинути фільтри' } as const;
const TEXT = {
  filtered: {
    en: [
      'No contributions match these filters',
      'Change or clear the filters to see more contributions.',
    ],
    uk: [
      'Немає внесків за цими фільтрами',
      'Змініть або скиньте фільтри, щоб побачити більше внесків.',
    ],
  },
  invalidRange: {
    en: ['Choose a valid date range', 'Change one of the dates, or clear the filters.'],
    uk: ['Виберіть правильний діапазон дат', 'Змініть одну з дат або скиньте фільтри.'],
  },
} as const;
const AC = { filtered: 'AC-6b', invalidRange: 'AC-4' } as const;
const CASES = (['filtered', 'invalidRange'] as const).flatMap((kind) =>
  (['en', 'uk'] as const).map((locale) => [kind, locale, AC[kind]] as const),
);

beforeEach(() => {
  takeFilterFocus('/en/contributions');
});

describe('ContributionListFilteredEmpty', () => {
  it.each(CASES)(
    'shows the %s copy in %s and Clear filters to the bare list, without scrolling (%s)',
    (kind, locale) => {
      const [title, text] = TEXT[kind][locale];
      render(<ContributionListFilteredEmpty locale={locale} kind={kind} />);

      expect(screen.getByRole('heading', { name: title })).toBeVisible();
      expect(screen.getByText(text)).toBeVisible();
      const link = screen.getByRole('link', { name: CLEAR[locale] });
      expect(link).toHaveAttribute('href', `/${locale}/contributions`);
      expect(link).toHaveAttribute('data-scroll', 'false');
    },
  );

  it.each(['filtered', 'invalidRange'] as const)(
    'marks the From focus for the cleared href on a click, %s block (AC-6a)',
    async (kind) => {
      render(<ContributionListFilteredEmpty locale="en" kind={kind} />);

      await userEvent.setup().click(screen.getByRole('link', { name: 'Clear filters' }));

      expect(takeFilterFocus('/en/contributions')).toBe('from');
    },
  );

  it('offers no Add Contribution action in the filtered block (AC-6b)', () => {
    render(<ContributionListFilteredEmpty locale="en" kind="filtered" />);

    expect(
      screen.getByRole('heading', { name: 'No contributions match these filters' }),
    ).toBeVisible();
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByText('No contributions this week')).toBeNull();
  });

  it('offers no Add Contribution action and is not the filtered block for an invalid range (AC-4)', () => {
    render(<ContributionListFilteredEmpty locale="en" kind="invalidRange" />);

    expect(screen.getByRole('heading', { name: 'Choose a valid date range' })).toBeVisible();
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByText('No contributions match these filters')).toBeNull();
  });
});
