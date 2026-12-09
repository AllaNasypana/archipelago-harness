import { createRef } from 'react';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithI18n } from '@/test/render-with-i18n';
import { useContributionList } from '../hooks/use-contribution-list';
import type { ContributionListItem, UseContributionList } from '../types';
import { ContributionList } from './contribution-list';

vi.mock('../hooks/use-contribution-list', () => ({ useContributionList: vi.fn() }));

const list = vi.mocked(useContributionList);
const onActivate = vi.fn();
const onRetry = vi.fn();
const contribution = (n: number): ContributionListItem => ({
  id: `c-${n}`,
  date: '2026-11-23',
  durationMinutes: 150,
  note: null,
  goal: { id: `g-${n}`, name: `Goal ${n}` },
  project: { name: 'Health Plan' },
  weekFinalized: false,
});

function state(overrides: Partial<UseContributionList> = {}) {
  list.mockReturnValue({
    view: 'rows',
    contributions: [contribution(1), contribution(2)],
    isDimmed: false,
    loadMore: null,
    retry: { onRetry, isPending: false },
    rootRef: createRef<HTMLDivElement>(),
    ...overrides,
  });
}
const render = (locale: 'en' | 'uk' = 'en') =>
  renderWithI18n(<ContributionList locale={locale} empty={<p>The empty slot</p>} />, locale);

beforeEach(() => {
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
