import { createRef } from 'react';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { takeFilterFocus } from '@/lib/utils/pending-filter-focus';
import { renderWithI18n } from '@/test/render-with-i18n';
import { useContributionList } from '../../hooks/use-contribution-list';
import type { ContributionListItem, UseContributionList } from '../../types';
import { ContributionList } from './index';
import { DeleteContributionContext } from '../delete-contribution-context';
import { EditContributionContext } from '../edit-contribution-context';

vi.mock('../../hooks/use-contribution-list', () => ({ useContributionList: vi.fn() }));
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

const list = vi.mocked(useContributionList);
const onActivate = vi.fn();
const onRetry = vi.fn();
const contribution = (n: number): ContributionListItem => ({
  id: `c-${n}`,
  date: '2026-11-23',
  durationMinutes: 150,
  note: null,
  goal: { id: `g-${n}`, name: `Goal ${n}`, archived: false, completed: false },
  project: { id: 'p-1', name: 'Health Plan', archived: false },
  version: 1,
  weekFinalized: false,
});

function state(overrides: Partial<UseContributionList> = {}) {
  list.mockReturnValue({
    view: 'rows',
    contributions: [contribution(1), contribution(2)],
    isDimmed: false,
    totalCount: null,
    loadMore: null,
    retry: { onRetry, isPending: false },
    rootRef: createRef<HTMLDivElement>(),
    filters: {},
    hasFilters: false,
    isRangeInvalid: false,
    ...overrides,
  });
}
const render = (locale: 'en' | 'uk' = 'en') =>
  renderWithI18n(
    <EditContributionContext value={{ open: null }}>
      <DeleteContributionContext value={{ open: vi.fn() }}>
        <ContributionList locale={locale} empty={<p>The empty slot</p>} />
      </DeleteContributionContext>
    </EditContributionContext>,
    locale,
  );

beforeEach(() => {
  takeFilterFocus('/en/contributions');
  takeFilterFocus('/uk/contributions');
  onActivate.mockReset();
  onRetry.mockReset();
  state();
});

describe('ContributionList', () => {
  it('shows the busy skeleton table while loading, with no error, empty block or control (AC-3)', () => {
    state({ view: 'loading', contributions: [] });

    render();

    expect(screen.getByRole('table').parentElement).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByRole('status')).toHaveTextContent('Loading…');
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.queryByRole('heading')).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it.each(['en', 'uk'] as const)(
    'shows the rows in the given order with no control on the last page in %s (AC-1, AC-2)',
    (locale) => {
      render(locale);

      const rows = screen.getAllByRole('row').slice(1);
      expect(
        rows.map((row) => within(row).getByRole('link', { name: /^Goal \d$/ }).textContent),
      ).toEqual(['Goal 1', 'Goal 2']);
      expect(screen.getByRole('link', { name: 'Goal 1' })).toHaveAttribute(
        'href',
        `/${locale}/goals/g-1`,
      );
      expect(screen.queryByRole('button', { name: /Load more|Завантажити ще/ })).toBeNull();
    },
  );

  it('puts Load more after the table, activates it by click, and shows no page numbers (AC-2)', async () => {
    state({ loadMore: { state: 'idle', onActivate } });
    render();

    const button = screen.getByRole('button', { name: 'Load more' });
    expect(
      screen.getByRole('table').compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    await userEvent.setup().click(button);
    expect(onActivate).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('navigation')).toBeNull();
  });

  it('keeps the label and marks the control pending while a page loads (AC-2)', () => {
    state({ loadMore: { state: 'pending', onActivate } });
    render();

    const button = screen.getByRole('button', { name: /Load more/ });
    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(button).toHaveAttribute('aria-disabled', 'true');
  });

  it.each([
    ['en', "Couldn't load more contributions.", 'Try again'],
    ['uk', 'Не вдалося завантажити більше внесків.', 'Спробувати ще раз'],
  ] as const)(
    'keeps the rows, shows the %s failure line and Try again that repeats the load (AC-2)',
    async (locale, line, retry) => {
      state({ loadMore: { state: 'failed', onActivate } });
      render(locale);

      expect(screen.getByRole('alert')).toHaveTextContent(line);
      expect(screen.getAllByRole('link', { name: /^Goal \d$/ })).toHaveLength(2);
      await userEvent.setup().click(screen.getByRole('button', { name: retry }));
      expect(onActivate).toHaveBeenCalledTimes(1);
    },
  );

  it.each(['en', 'uk'] as const)(
    'shows the %s first-read error with Try again that retries and no table (AC-3)',
    async (locale) => {
      state({ view: 'error', contributions: [] });
      render(locale);

      expect(
        screen.getByRole('heading', {
          name: locale === 'en' ? "Couldn't load contributions" : 'Не вдалося завантажити внески',
        }),
      ).toBeVisible();
      expect(screen.queryByRole('table')).toBeNull();
      await userEvent.setup().click(
        screen.getByRole('button', {
          name: locale === 'en' ? 'Try again' : 'Спробувати ще раз',
        }),
      );
      expect(onRetry).toHaveBeenCalledTimes(1);
    },
  );

  it('marks Try again busy while the first-read retry is pending (AC-3)', () => {
    state({ view: 'error', contributions: [], retry: { onRetry, isPending: true } });
    render();

    expect(screen.getByRole('button', { name: /Try again/ })).toHaveAttribute('aria-busy', 'true');
  });

  it.each(['en', 'uk'] as const)(
    'shows the empty slot it is given on view none, with no table and not its own empty block in %s (US-04-04-web AC-1)',
    (locale) => {
      state({ view: 'none', contributions: [] });
      render(locale);

      expect(screen.getByText('The empty slot')).toBeVisible();
      expect(screen.queryByRole('table')).toBeNull();
      expect(screen.queryByRole('heading', { name: 'No contributions this week' })).toBeNull();
      expect(screen.queryByRole('heading', { name: 'Цього тижня внесків немає' })).toBeNull();
    },
  );

  it('wraps the table and the control in the element the hook focuses rows in (AC-2)', () => {
    const rootRef = createRef<HTMLDivElement>();
    state({ rootRef, loadMore: { state: 'idle', onActivate } });
    render();

    expect(rootRef.current).toContainElement(screen.getByRole('table'));
    expect(rootRef.current).toContainElement(screen.getByRole('button', { name: 'Load more' }));
  });

  it('is not dimmed and shows no archive or filter control (AC-1, C1)', () => {
    render();

    expect(screen.getByRole('table').parentElement).not.toHaveClass('opacity-60');
    expect(screen.queryByRole('combobox')).toBeNull();
  });
});

describe('ContributionList filtered states (US-04-09-web AC-1, AC-4, AC-6)', () => {
  it('marks the table busy while the rows of the old filters are shown (AC-1)', () => {
    state({ isDimmed: true });
    render();

    expect(screen.getByRole('table').parentElement).toHaveAttribute('aria-busy', 'true');
    expect(screen.getAllByRole('link', { name: /^Goal \d$/ })).toHaveLength(2);
  });

  it.each([
    ['en', 'No contributions match these filters', 'Clear filters'],
    ['uk', 'Немає внесків за цими фільтрами', 'Скинути фільтри'],
  ] as const)(
    'shows the %s filtered block with Clear filters, not the empty slot, for none with a filter (AC-6b)',
    (locale, title, clear) => {
      state({ view: 'none', contributions: [], hasFilters: true, filters: { to: '2026-12-01' } });
      render(locale);

      expect(screen.getByRole('heading', { name: title })).toBeVisible();
      expect(screen.getByRole('link', { name: clear })).toHaveAttribute(
        'href',
        `/${locale}/contributions`,
      );
      expect(screen.queryByText('The empty slot')).toBeNull();
      expect(screen.queryByRole('table')).toBeNull();
    },
  );

  it('keeps the built empty slot for none with no filter (AC-6b)', () => {
    state({ view: 'none', contributions: [], hasFilters: false });
    render();

    expect(screen.getByText('The empty slot')).toBeVisible();
    expect(
      screen.queryByRole('heading', { name: 'No contributions match these filters' }),
    ).toBeNull();
  });

  it('activating Clear in the filtered block marks the From focus for the bare list (AC-6a)', async () => {
    state({ view: 'none', contributions: [], hasFilters: true });
    render();

    await userEvent.setup().click(screen.getByRole('link', { name: 'Clear filters' }));

    expect(takeFilterFocus('/en/contributions')).toBe('from');
  });

  it.each(['en', 'uk'] as const)(
    'shows the %s invalid-range block with Clear filters and no rows for a reversed URL (AC-4)',
    (locale) => {
      state({
        isRangeInvalid: true,
        hasFilters: true,
        filters: { from: '2026-12-09', to: '2026-12-01' },
      });
      render(locale);

      expect(
        screen.getByRole('heading', {
          name: locale === 'en' ? 'Choose a valid date range' : 'Виберіть правильний діапазон дат',
        }),
      ).toBeVisible();
      expect(
        screen.getByRole('link', { name: locale === 'en' ? 'Clear filters' : 'Скинути фільтри' }),
      ).toHaveAttribute('href', `/${locale}/contributions`);
      expect(screen.queryByRole('table')).toBeNull();
      expect(screen.queryByRole('heading', { name: /No contributions match/ })).toBeNull();
    },
  );

  it.each(['loading', 'error', 'none', 'rows'] as const)(
    'shows the invalid-range block before the %s view (AC-4)',
    (view) => {
      state({ view, isRangeInvalid: true, hasFilters: true, contributions: [] });
      render();

      expect(screen.getByRole('heading', { name: 'Choose a valid date range' })).toBeVisible();
      expect(screen.queryByRole('status')).toBeNull();
      expect(screen.queryByRole('heading', { name: "Couldn't load contributions" })).toBeNull();
    },
  );

  it('activating Clear in the invalid-range block marks the From focus (AC-4, AC-6a)', async () => {
    state({ isRangeInvalid: true, hasFilters: true });
    render();

    await userEvent.setup().click(screen.getByRole('link', { name: 'Clear filters' }));

    expect(takeFilterFocus('/en/contributions')).toBe('from');
  });
});
