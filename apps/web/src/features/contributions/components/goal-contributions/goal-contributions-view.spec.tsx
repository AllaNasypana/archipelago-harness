import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithI18n, TestProviders } from '@/test/render-with-i18n';
import { useGoalContributions } from '../../hooks/use-goal-contributions';
import type { ContributionListItem, GoalContributionsState } from '../../types';
import { DeleteContributionContext } from '../delete-contribution-context';
import { EditContributionContext } from '../edit-contribution-context';
import { GoalContributionsView } from './goal-contributions-view';

vi.mock('../../hooks/use-goal-contributions', () => ({ useGoalContributions: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));

const onRetry = vi.fn();
const GOAL = '7c9e6679-7425-40de-944b-e07fc1f90ae7';
const PROJECT = '0f8fad5b-d9cb-469f-a165-70867728950e';
const TODAY = '2026-11-28';
const show = (state: GoalContributionsState) =>
  vi.mocked(useGoalContributions).mockReturnValue(state);
const rest = {
  version: 1,
  weekFinalized: false,
  goal: { id: GOAL, name: 'Run', archived: false, completed: false },
  project: { id: PROJECT, name: 'Health Plan', archived: false },
};
const entries: ContributionListItem[] = [
  { id: 'c-1', date: '2026-11-23', durationMinutes: 90, note: 'Morning run', ...rest },
  { id: 'c-2', date: '2026-11-22', durationMinutes: 40, note: null, ...rest },
];
const populated = (extra: object = {}): GoalContributionsState => ({
  view: 'populated',
  totalText: '2 h 10 min',
  countText: '3 contributions',
  entries,
  href: `/en/contributions?to=${TODAY}&projectId=${PROJECT}&goalId=${GOAL}`,
  ...extra,
});
const TEXTS = {
  en: {
    title: 'Contributions',
    total: 'Total time: 2 h 10 min · 3 contributions',
    viewAll: 'View all in Contributions',
    empty: 'No contributions yet',
    emptyText: 'Time you invest in this goal will appear here.',
    error: "Couldn't load contributions",
    errorText: 'Check your connection and try again.',
    retry: 'Try again',
    loading: 'Loading…',
  },
  uk: {
    title: 'Внески',
    total: 'Усього часу: 2 год 10 хв · 3 внески',
    viewAll: 'Переглянути всі у Внесках',
    empty: 'Внесків ще немає',
    emptyText: 'Тут зʼявиться час, який ви вкладете в цю ціль.',
    error: 'Не вдалося завантажити внески',
    errorText: 'Перевірте зʼєднання та спробуйте ще раз.',
    retry: 'Спробувати ще раз',
    loading: 'Завантаження…',
  },
} as const;
const view = (locale: 'en' | 'uk' = 'en') =>
  renderWithI18n(
    <EditContributionContext value={{ open: null }}>
      <DeleteContributionContext value={{ open: vi.fn() }}>
        <GoalContributionsView goalId={GOAL} projectId={PROJECT} today={TODAY} />
      </DeleteContributionContext>
    </EditContributionContext>,
    locale,
  );

beforeEach(() => {
  onRetry.mockReset();
  vi.mocked(useGoalContributions).mockReset();
});

describe('GoalContributionsView populated (US-04-11-web AC-1, AC-2)', () => {
  it('reads the state of its goal and today through one hook call (AC-1)', () => {
    show(populated());

    view();

    expect(useGoalContributions).toHaveBeenCalledExactlyOnceWith(GOAL, PROJECT, TODAY);
  });

  it.each(['en', 'uk'] as const)(
    'shows the %s heading, the total line and the entries (AC-1)',
    (locale) => {
      show(
        populated({
          totalText: locale === 'en' ? '2 h 10 min' : '2 год 10 хв',
          countText: locale === 'en' ? '3 contributions' : '3 внески',
          href: `/${locale}/contributions?to=${TODAY}&projectId=${PROJECT}&goalId=${GOAL}`,
        }),
      );

      view(locale);

      const section = within(screen.getByRole('region', { name: TEXTS[locale].title }));
      expect(section.getByRole('heading', { level: 2, name: TEXTS[locale].title })).toHaveAttribute(
        'id',
        'contributions-title',
      );
      const line = section.getByText(
        (_, element) =>
          element?.tagName === 'P' && /Total time:|Усього часу:/.test(element.textContent),
      );
      expect(line).toHaveTextContent(TEXTS[locale].total);
      expect(line).toHaveClass('text-sm', 'text-muted-foreground');
      expect(within(line).getByText(locale === 'en' ? '2 h 10 min' : '2 год 10 хв')).toHaveClass(
        'numeric',
        'font-medium',
        'text-foreground',
      );
      expect(section.getByRole('table', { name: TEXTS[locale].title })).toBeVisible();
      expect(section.getAllByRole('row')).toHaveLength(1 + entries.length);
    },
  );

  it('gives each editable row one Delete and the table an Actions column (US-05-18-web AC-1)', () => {
    show(populated());

    view();

    expect(screen.getAllByRole('button', { name: /^Delete:/ })).toHaveLength(entries.length);
    expect(screen.getByRole('columnheader', { name: 'Actions' })).toBeVisible();
  });

  it('gives a read-only row a badge and no Delete (US-05-18-web AC-2)', () => {
    show(populated({ entries: [{ ...entries[0]!, weekFinalized: true }, entries[1]!] }));

    view();

    expect(screen.getAllByRole('button', { name: /^Delete:/ })).toHaveLength(1);
    expect(screen.getByText('Finalized')).toBeVisible();
  });

  it.each(['en', 'uk'] as const)(
    'ends with the %s link to the list of the Goal up to today (AC-2)',
    (locale) => {
      show(
        populated({
          href: `/${locale}/contributions?to=${TODAY}&projectId=${PROJECT}&goalId=${GOAL}`,
        }),
      );

      view(locale);

      const link = screen.getByRole('link', { name: TEXTS[locale].viewAll });
      expect(link).toHaveAttribute(
        'href',
        `/${locale}/contributions?to=${TODAY}&projectId=${PROJECT}&goalId=${GOAL}`,
      );
      expect(link).toHaveClass('link');
      expect(link.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    },
  );

  it('shows the line and the link, with no table, when the entries are empty (F2)', () => {
    show(populated({ entries: [] }));

    view();

    expect(screen.getByText(/Total time:/)).toBeVisible();
    expect(screen.getByRole('link', { name: 'View all in Contributions' })).toBeVisible();
    expect(screen.queryByRole('table')).toBeNull();
  });
});

describe('GoalContributionsView empty (US-04-11-web AC-3)', () => {
  it.each(['en', 'uk'] as const)(
    'shows the %s empty block with no line, table or link (AC-3)',
    (locale) => {
      show({ view: 'empty' });

      view(locale);

      expect(screen.getByRole('region', { name: TEXTS[locale].title })).toBeVisible();
      expect(screen.getByText(TEXTS[locale].empty)).toBeVisible();
      expect(screen.getByText(TEXTS[locale].emptyText)).toBeVisible();
      expect(screen.queryByRole('table')).toBeNull();
      expect(screen.queryAllByRole('link')).toHaveLength(0);
      expect(screen.queryByText(/Total time|Усього часу/)).toBeNull();
    },
  );
});

describe('GoalContributionsView error (US-04-11-web AC-4)', () => {
  it.each(['en', 'uk'] as const)(
    'shows the %s section error, inline, with Try again (AC-4)',
    (locale) => {
      show({ view: 'error', retry: { onRetry, isPending: false } });

      view(locale);

      const section = within(screen.getByRole('region', { name: TEXTS[locale].title }));
      expect(section.getByText(TEXTS[locale].error)).toBeVisible();
      expect(section.getByText(TEXTS[locale].errorText)).toBeVisible();
      expect(section.getByRole('button', { name: TEXTS[locale].retry })).toBeEnabled();
      expect(section.queryByRole('heading', { name: TEXTS[locale].error })).toBeNull();
      expect(screen.queryByRole('table')).toBeNull();
      expect(screen.queryAllByRole('link')).toHaveLength(0);
      expect(screen.queryByText(/Total time|Усього часу|unavailable/)).toBeNull();
    },
  );

  it('calls retry once on a click of Try again, with no toast or alert (AC-4)', async () => {
    show({ view: 'error', retry: { onRetry, isPending: false } });
    view();

    await userEvent.setup().click(screen.getByRole('button', { name: 'Try again' }));

    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('shows Try again busy while the retry is pending (AC-4)', () => {
    show({ view: 'error', retry: { onRetry, isPending: true } });

    view();

    expect(screen.getByRole('button', { name: /Try again/ })).toHaveAttribute('aria-busy', 'true');
  });
});

describe('GoalContributionsView loading (US-04-11-web AC-5)', () => {
  it.each(['en', 'uk'] as const)(
    'shows the %s card with skeleton rows and a loading status (AC-5)',
    (locale) => {
      show({ view: 'loading' });

      const { container } = view(locale);

      expect(screen.getByRole('heading', { level: 2, name: TEXTS[locale].title })).toBeVisible();
      expect(screen.getByRole('status')).toHaveTextContent(TEXTS[locale].loading);
      expect(container.querySelectorAll('.data-table-skeleton-row')).toHaveLength(3);
      expect(screen.queryAllByRole('link')).toHaveLength(0);
      expect(screen.queryAllByRole('button')).toHaveLength(0);
    },
  );
});

describe('GoalContributionsView action and notice (US-04-12-web AC-1, AC-4)', () => {
  const STATES: [string, GoalContributionsState][] = [
    ['loading', { view: 'loading' }],
    ['empty', { view: 'empty' }],
    ['error', { view: 'error', retry: { onRetry, isPending: false } }],
    ['populated', populated()],
  ];
  const withSlots = (locale: 'en' | 'uk' = 'en') => (
    <TestProviders locale={locale}>
      <EditContributionContext value={{ open: null }}>
        <DeleteContributionContext value={{ open: vi.fn() }}>
          <GoalContributionsView
            goalId={GOAL}
            projectId={PROJECT}
            today={TODAY}
            action={<button type="button">Add Contribution</button>}
            notice={<p>Locked line</p>}
          />
        </DeleteContributionContext>
      </EditContributionContext>
    </TestProviders>
  );

  it.each(STATES)(
    'puts the action in the heading row in the %s state, with the section kept (AC-1)',
    (_name, state) => {
      show(state);

      render(withSlots());

      const heading = screen.getByRole('heading', { level: 2, name: 'Contributions' });
      const button = screen.getByRole('button', { name: 'Add Contribution' });
      expect(heading.parentElement).toContainElement(button);
      expect(screen.getByRole('region', { name: 'Contributions' })).toContainElement(button);
    },
  );

  it.each(STATES)(
    'puts the notice under the heading row in the %s state (AC-4)',
    (_name, state) => {
      show(state);

      render(withSlots());

      const heading = screen.getByRole('heading', { level: 2, name: 'Contributions' });
      const notice = screen.getByText('Locked line');
      expect(heading.parentElement).not.toContainElement(notice);
      expect(screen.getByRole('region', { name: 'Contributions' })).toContainElement(notice);
      expect(
        heading.compareDocumentPosition(notice) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    },
  );

  it('keeps the entries listed beside a notice (AC-4)', () => {
    show(populated());

    render(withSlots());

    expect(screen.getByText('Locked line')).toBeVisible();
    expect(screen.getAllByRole('row')).toHaveLength(1 + entries.length);
  });

  it('shows no button and no notice without them (AC-1)', () => {
    show({ view: 'empty' });

    view();

    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByText('Locked line')).toBeNull();
  });

  it('keeps the very same button node from loading to populated, so the opener stays connected (AC-1, AC-3)', () => {
    show({ view: 'loading' });
    const { rerender } = render(withSlots());
    const button = screen.getByRole('button', { name: 'Add Contribution' });

    show(populated());
    rerender(withSlots());

    expect(screen.getByRole('button', { name: 'Add Contribution' })).toBe(button);
    expect(button).toBeInTheDocument();
  });
});
