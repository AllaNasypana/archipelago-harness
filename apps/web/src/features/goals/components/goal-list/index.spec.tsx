import { createRef } from 'react';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { getMessages } from '@/features/i18n';
import { renderWithI18n } from '@/test/render-with-i18n';
import { useGoalList } from '../../hooks/use-goal-list';
import type { UseGoalList } from '../../types';
import { GoalList } from './index';

vi.mock('../../hooks/use-goal-list', () => ({ useGoalList: vi.fn() }));
vi.mock('@/hooks/use-retry-load', () => ({
  useRetryLoad: () => ({ retry: vi.fn(), isPending: false }),
}));

const list = vi.mocked(useGoalList);
const onActivate = vi.fn();
const onRetry = vi.fn();
const goal = (n: number, extra: Partial<UseGoalList['goals'][number]> = {}) => ({
  id: `g-${n}`,
  name: `Goal ${n}`,
  priority: 'P2' as const,
  status: 'active' as const,
  archived: false,
  progress: 10,
  project: { name: 'Health Plan', archived: false },
  ...extra,
});

function state(overrides: Partial<UseGoalList> = {}) {
  list.mockReturnValue({
    view: 'rows',
    goals: [goal(1), goal(2)],
    filters: { view: 'active' },
    isDimmed: false,
    loadMore: null,
    retry: { onRetry, isPending: false },
    rootRef: createRef<HTMLDivElement>(),
    ...overrides,
  });
}
const render = (locale: 'en' | 'uk' = 'en') => renderWithI18n(<GoalList locale={locale} />, locale);

beforeEach(() => {
  onActivate.mockReset();
  onRetry.mockReset();
  state();
});

describe('GoalList', () => {
  it('shows the skeleton table while loading, with no error and no empty block (AC-6, approval 2)', () => {
    state({ view: 'loading', goals: [] });

    render();

    expect(screen.getByRole('table').parentElement).toHaveAttribute('aria-busy', 'true');
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.queryByRole('heading')).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it.each(['en', 'uk'] as const)(
    'shows the rows in the given order with no control on the last page in %s (AC-1)',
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

  it('puts Load More after the table and activates it by click (AC-1, AC-2)', async () => {
    state({ loadMore: { state: 'idle', onActivate } });
    render();

    const button = screen.getByRole('button', { name: 'Load more' });
    expect(
      screen.getByRole('table').compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    await userEvent.setup().click(button);
    expect(onActivate).toHaveBeenCalledTimes(1);
  });

  it.each(['en', 'uk'] as const)(
    'shows the failed Load More line and Try again in %s (AC-4)',
    (locale) => {
      state({ loadMore: { state: 'failed', onActivate } });
      render(locale);

      expect(screen.getByRole('alert')).toHaveTextContent(
        locale === 'en' ? "Couldn't load more goals." : 'Не вдалося завантажити більше цілей.',
      );
      expect(screen.getAllByRole('link', { name: /^Goal \d$/ })).toHaveLength(2);
    },
  );

  it('renders nothing for an empty first page: the slot shows the empty block (AC-6)', () => {
    state({ view: 'none', goals: [] });

    const { container } = render();

    expect(container).toBeEmptyDOMElement();
  });

  it.each(['en', 'uk'] as const)(
    'shows the first-rows error with Try again that runs the query retry in %s (AC-6, AC-8)',
    async (locale) => {
      state({ view: 'error', goals: [] });
      render(locale);

      expect(
        screen.getByRole('heading', { name: getMessages(locale).goals.list.loadError.title }),
      ).toBeVisible();
      expect(screen.queryByRole('table')).toBeNull();
      await userEvent
        .setup()
        .click(
          screen.getByRole('button', { name: getMessages(locale).goals.details.loadError.retry }),
        );
      expect(onRetry).toHaveBeenCalledTimes(1);
    },
  );

  it('marks Try again busy while the retry is pending (AC-8)', () => {
    state({ view: 'error', goals: [], retry: { onRetry, isPending: true } });
    render();

    expect(screen.getByRole('button', { name: /Try again/ })).toHaveAttribute('aria-busy', 'true');
  });

  it('dims the stale rows with aria-busy and opacity-60, with no skeleton (AC-3)', () => {
    state({ isDimmed: true, loadMore: { state: 'blocked', onActivate } });
    render();

    const frame = screen.getByRole('table').parentElement;
    expect(frame).toHaveAttribute('aria-busy', 'true');
    expect(frame).toHaveClass('opacity-60');
    expect(screen.getAllByRole('link', { name: /^Goal \d$/ })).toHaveLength(2);
    expect(screen.getByRole('button', { name: 'Load more' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  });

  it('is not dimmed when the rows are current (AC-3)', () => {
    render();

    expect(screen.getByRole('table').parentElement).not.toHaveClass('opacity-60');
  });

  it('shows the Archived badge only for view=all and carries the filters into the Edit link (AC-1)', () => {
    state({
      filters: { view: 'all', status: 'completed' },
      goals: [goal(1, { archived: true }), goal(2)],
    });
    render();

    expect(screen.getAllByText('Archived')).toHaveLength(1);
    expect(screen.getByRole('link', { name: 'Edit Goal 2' })).toHaveAttribute(
      'href',
      '/en/goals/g-2/edit?from=list&view=all&status=completed',
    );
  });

  it('wraps the list in the element the hook focuses rows in (AC-2)', () => {
    const rootRef = createRef<HTMLDivElement>();
    state({ rootRef });
    render();

    expect(rootRef.current).toContainElement(screen.getByRole('table'));
  });
});
