import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { formatDateTime, formatPercent, getMessages, type Locale } from '@/features/i18n';
import type { PlanHistoryItem } from '@/lib/api/list-weekly-plan-versions';
import { planGoal, planHistoryItem, REVIEW_TEXT } from '@/test/fixtures/weekly-plan';
import { TestProviders } from '@/test/render-with-i18n';
import { VERSION_SNAPSHOT_ID, VERSION_SNAPSHOT_TITLE_ID, WEEK_TAB_TITLE_ID } from '../../constants';
import { PlanTable } from './plan-table';
import { VersionHistory } from './version-history';

const TEXT = {
  en: {
    heading: 'Version History',
    columns: ['Version', 'Confirmed', 'Goals', 'Total', 'Actions'],
    version: (n: number) => `Version ${n}`,
    original: 'Original',
    current: 'Current',
    goals: (n: number) => (n === 1 ? '1 goal' : `${n} goals`),
    view: (n: number) => `View version ${n}`,
    hide: (n: number) => `Hide version ${n}`,
    snapshot: (n: number) => `Version ${n} — read-only snapshot`,
    archived: 'Archived',
    notAllocated: 'Not allocated: ',
  },
  uk: {
    heading: 'Історія версій',
    columns: ['Версія', 'Підтверджено', 'Цілі', 'Усього', 'Дії'],
    version: (n: number) => `Версія ${n}`,
    original: 'Початковий',
    current: 'Поточний',
    goals: (n: number) => (n === 1 ? '1 ціль' : n === 2 ? '2 цілі' : `${n} цілей`),
    view: (n: number) => `Показати версію ${n}`,
    hide: (n: number) => `Сховати версію ${n}`,
    snapshot: (n: number) => `Версія ${n} — знімок лише для перегляду`,
    archived: 'Архівна',
    notAllocated: 'Не розподілено: ',
  },
} as const;
const flat = (text: string | null) => (text ?? '').replace(/\s+/g, ' ').trim();
const ZONE = 'Europe/Kyiv';
const V2 = planHistoryItem({
  number: 2,
  confirmedAt: '2026-11-26T22:30:00Z',
  original: false,
  current: true,
  goals: [
    planGoal({ goalId: 'g-z', name: 'Zebra', plannedAttention: 30 }),
    planGoal({ goalId: 'g-a', name: 'Apple', plannedAttention: 70, archived: true }),
  ],
});
const V1 = planHistoryItem({
  number: 1,
  confirmedAt: '2026-11-24T08:00:00Z',
  original: true,
  current: false,
  goals: [planGoal({ goalId: 'g-a', name: 'Apple', plannedAttention: 60 })],
  totalPlannedAttention: 60,
  unallocated: 40,
  needsReview: true,
});

function rowsOf(items: PlanHistoryItem[], locale: Locale, timeZone: string) {
  return items.map((item) => ({
    item,
    confirmed: formatDateTime(locale, item.confirmedAt, timeZone),
    snapshot: <PlanTable plan={item} locale={locale} labelledBy={VERSION_SNAPSHOT_TITLE_ID} />,
  }));
}

function show(items = [V2, V1], locale: Locale = 'en', timeZone = ZONE) {
  const view = render(
    <TestProviders locale={locale}>
      <h2 id={WEEK_TAB_TITLE_ID}>{TEXT[locale].heading}</h2>
      <VersionHistory rows={rowsOf(items, locale, timeZone)} />
    </TestProviders>,
  );
  const table = screen.getByRole('table', { name: TEXT[locale].heading });
  return { ...view, table, rows: within(table).getAllByRole('row') };
}

describe('VersionHistory list (US-06-10-web AC-1)', () => {
  it.each(['en', 'uk'] as const)(
    'is a table named by the card heading with its five columns in %s (AC-1)',
    (locale) => {
      const { table } = show([V2, V1], locale);

      const headers = within(table).getAllByRole('columnheader');
      expect(headers.map((header) => flat(header.textContent))).toEqual([...TEXT[locale].columns]);
    },
  );

  it.each(['en', 'uk'] as const)(
    'lists the versions in the order given, each with its number in %s (AC-1)',
    (locale) => {
      const { rows } = show([V2, V1], locale);

      expect(rows).toHaveLength(3);
      expect(within(rows[1]).getByRole('rowheader')).toHaveTextContent(TEXT[locale].version(2));
      expect(within(rows[2]).getByRole('rowheader')).toHaveTextContent(TEXT[locale].version(1));
    },
  );

  it.each(['en', 'uk'] as const)(
    'marks Original on version 1 and Current on the latest only in %s (AC-1)',
    (locale) => {
      const { rows } = show([V2, V1], locale);

      const first = within(rows[1]).getByRole('rowheader');
      const second = within(rows[2]).getByRole('rowheader');
      expect(within(first).getByText(TEXT[locale].current)).toBeVisible();
      expect(within(first).queryByText(TEXT[locale].original)).toBeNull();
      expect(within(second).getByText(TEXT[locale].original)).toBeVisible();
      expect(within(second).queryByText(TEXT[locale].current)).toBeNull();
    },
  );

  it('marks the one version of a plan Original and Current at once (AC-1)', () => {
    const { rows } = show([planHistoryItem()]);

    const header = within(rows[1]).getByRole('rowheader');
    expect(within(header).getByText('Original')).toBeVisible();
    expect(within(header).getByText('Current')).toBeVisible();
  });

  it.each(['en', 'uk'] as const)(
    'shows the confirmation time in the zone of the plan, in the cell and in the line below sm, in %s (AC-1)',
    (locale) => {
      const { rows } = show([V2, V1], locale);

      for (const [index, item] of [V2, V1].entries()) {
        const expected = flat(formatDateTime(locale, item.confirmedAt, ZONE));
        const times = Array.from(rows[index + 1].querySelectorAll('time'));
        expect(times).toHaveLength(2);
        for (const time of times) {
          expect(flat(time.textContent)).toBe(expected);
          expect(time).toHaveAttribute('dateTime', item.confirmedAt);
        }
      }
    },
  );

  it('moves the time with the zone it is given (AC-1)', () => {
    const { rows } = show([V2], 'en', 'America/New_York');

    expect(flat(rows[1].querySelector('time')?.textContent ?? '')).toBe(
      flat(formatDateTime('en', V2.confirmedAt, 'America/New_York')),
    );
  });

  it.each(['en', 'uk'] as const)(
    'shows the Goal count and the total in their cells and "N goals · X%" under the name in %s (AC-1)',
    (locale) => {
      const { rows } = show([V2, V1], locale);

      const cells = within(rows[1]).getAllByRole('cell');
      expect(flat(cells[1].textContent)).toBe('2');
      expect(flat(cells[2].textContent)).toContain(flat(formatPercent(locale, 100)));
      expect(
        within(within(rows[1]).getByRole('rowheader')).getByText(
          flat(`${TEXT[locale].goals(2)} · ${formatPercent(locale, 100)}`),
        ),
      ).toBeInTheDocument();
    },
  );

  it.each(['en', 'uk'] as const)(
    'shows Needs Review in the Total cell and the line under the name only for a needsReview version in %s (AC-1)',
    (locale) => {
      const label = getMessages(locale).focus.plan.needsReview;
      const { rows } = show([V2, V1], locale);

      expect(within(rows[1]).queryByText(label)).toBeNull();
      expect(within(rows[2]).getAllByText(label)).toHaveLength(2);
      expect(within(within(rows[2]).getByRole('rowheader')).getByText(label)).toBeVisible();
      expect(within(within(rows[2]).getAllByRole('cell')[2]).getByText(label)).toBeVisible();
    },
  );

  it('shows Needs Review for a needsReview version that is at 100% (AC-1)', () => {
    const { rows } = show([planHistoryItem({ needsReview: true })]);

    expect(within(rows[1]).getAllByText('Needs Review')).toHaveLength(2);
  });

  it('puts no button in the list but View and Hide, and no edit, restore or delete (AC-2)', () => {
    show([V2, V1]);

    expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual([
      'View version 2',
      'View version 1',
    ]);
    expect(screen.queryByRole('button', { name: /edit|restore|delete|compare/i })).toBeNull();
  });
});

describe('VersionHistory snapshot (US-06-10-web AC-2, AC-3)', () => {
  it('has a region that every button controls, hidden before any View (AC-3)', () => {
    show();

    const region = document.getElementById(VERSION_SNAPSHOT_ID) as HTMLElement;
    expect(region).toBeInTheDocument();
    expect(region).not.toBeVisible();
    for (const button of screen.getAllByRole('button')) {
      expect(button).toHaveAttribute('aria-controls', VERSION_SNAPSHOT_ID);
      expect(button).toHaveAttribute('aria-expanded', 'false');
    }
    expect(screen.queryByRole('heading', { level: 3 })).toBeNull();
  });

  it.each(['en', 'uk'] as const)(
    'opens a read-only snapshot under the list on View, its heading focused, in %s (AC-2)',
    async (locale) => {
      const user = userEvent.setup();
      show([V2, V1], locale);

      await user.click(screen.getByRole('button', { name: TEXT[locale].view(2) }));

      const heading = screen.getByRole('heading', { level: 3, name: TEXT[locale].snapshot(2) });
      await waitFor(() => expect(heading).toHaveFocus());
      expect(heading).toHaveAttribute('id', VERSION_SNAPSHOT_TITLE_ID);
      const region = document.getElementById(VERSION_SNAPSHOT_ID) as HTMLElement;
      expect(region).toBeVisible();
      expect(region).toContainElement(heading);
      expect(screen.getByRole('button', { name: TEXT[locale].hide(2) })).toHaveAttribute(
        'aria-expanded',
        'true',
      );
    },
  );

  it('shows the stored Goals in the order given as links, the state badge of an inactive Goal and the total (AC-2)', async () => {
    const user = userEvent.setup();
    show();

    await user.click(screen.getByRole('button', { name: 'View version 2' }));

    const snapshot = screen.getByRole('table', { name: 'Version 2 — read-only snapshot' });
    expect(
      within(snapshot)
        .getAllByRole('link')
        .map((link) => [link.textContent, link.getAttribute('href')]),
    ).toEqual([
      ['Zebra', '/en/goals/g-z'],
      ['Apple', '/en/goals/g-a'],
    ]);
    const rows = within(snapshot).getAllByRole('row');
    expect(within(rows[2]).getByText('Archived')).toBeVisible();
    expect(within(rows[1]).queryByText('Archived')).toBeNull();
    expect(flat(rows[1].textContent)).toContain('30%');
    expect(flat(rows[3].textContent)).toContain('100%');
    expect(flat(document.getElementById(VERSION_SNAPSHOT_ID)?.textContent ?? '')).toContain(
      flat(formatDateTime('en', V2.confirmedAt, ZONE)),
    );
  });

  it.each(['en', 'uk'] as const)(
    'shows "Not allocated" in a snapshot with an unallocated share in %s (AC-2)',
    async (locale) => {
      const user = userEvent.setup();
      show([V2, V1], locale);

      await user.click(screen.getByRole('button', { name: TEXT[locale].view(1) }));

      const snapshot = screen.getByRole('table', { name: TEXT[locale].snapshot(1) });
      expect(flat(snapshot.textContent)).toContain(
        flat(`${TEXT[locale].notAllocated}${formatPercent(locale, 40)}`),
      );
    },
  );

  it('marks the open row and shows only the list and one snapshot table (AC-2, AC-3)', async () => {
    const user = userEvent.setup();
    const { rows } = show();

    await user.click(screen.getByRole('button', { name: 'View version 1' }));

    expect(rows[2]).toHaveClass('bg-muted');
    expect(rows[1]).not.toHaveClass('bg-muted');
    expect(screen.getAllByRole('table')).toHaveLength(2);
  });

  it('closes on Hide, keeps the focus on the button and hides the region again (AC-3)', async () => {
    const user = userEvent.setup();
    show();
    await user.click(screen.getByRole('button', { name: 'View version 2' }));

    await user.click(screen.getByRole('button', { name: 'Hide version 2' }));

    const view = screen.getByRole('button', { name: 'View version 2' });
    expect(view).toHaveAttribute('aria-expanded', 'false');
    expect(view).toHaveFocus();
    expect(screen.queryByRole('heading', { level: 3 })).toBeNull();
    expect(screen.getAllByRole('table')).toHaveLength(1);
    expect(document.getElementById(VERSION_SNAPSHOT_ID)).not.toBeVisible();
  });

  it('switches to another version on its View: one snapshot, the focus on its heading (AC-3)', async () => {
    const user = userEvent.setup();
    show();
    await user.click(screen.getByRole('button', { name: 'View version 2' }));

    await user.click(screen.getByRole('button', { name: 'View version 1' }));

    const headings = screen.getAllByRole('heading', { level: 3 });
    expect(headings.map((heading) => heading.textContent)).toEqual([
      'Version 1 — read-only snapshot',
    ]);
    await waitFor(() => expect(headings[0]).toHaveFocus());
    expect(screen.getByRole('button', { name: 'View version 2' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
    expect(screen.getByRole('button', { name: 'Hide version 1' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    expect(screen.getAllByRole('table')).toHaveLength(2);
  });

  it('opens a version again after Hide (AC-3)', async () => {
    const user = userEvent.setup();
    show();
    await user.click(screen.getByRole('button', { name: 'View version 2' }));
    await user.click(screen.getByRole('button', { name: 'Hide version 2' }));

    await user.click(screen.getByRole('button', { name: 'View version 2' }));

    expect(
      screen.getByRole('heading', { level: 3, name: 'Version 2 — read-only snapshot' }),
    ).toBeVisible();
  });
});

describe('VersionHistory Needs Review reasons (US-06-20-web AC-5)', () => {
  const CURRENT = planHistoryItem({
    number: 2,
    original: false,
    current: true,
    needsReview: true,
    needsReviewReasons: ['inactive_goals'],
    goals: [
      planGoal({ goalId: 'g-a', name: 'Apple', archived: true, causesNeedsReview: true }),
      planGoal({ goalId: 'g-z', name: 'Zebra', plannedAttention: 100 }),
    ],
  });
  const EARLIER = planHistoryItem({
    number: 1,
    original: true,
    current: false,
    needsReview: true,
    totalPlannedAttention: 60,
    unallocated: 40,
    needsReviewReasons: ['unallocated'],
    goals: [planGoal({ goalId: 'g-a', name: 'Apple', archived: true })],
  });

  it('keeps the list row to its badge and shows the lines and the highlight in the open snapshot (AC-5)', async () => {
    const user = userEvent.setup();
    const { rows } = show([CURRENT, EARLIER]);
    expect(screen.queryByText(REVIEW_TEXT.en.inactive)).toBeNull();
    expect(rows[1]).not.toHaveClass('bg-warning-soft');
    expect(within(rows[1]).getAllByText('Needs Review')).toHaveLength(2);

    await user.click(screen.getByRole('button', { name: 'View version 2' }));

    expect(screen.getAllByText(REVIEW_TEXT.en.inactive)).toHaveLength(1);
    const snapshot = screen.getByRole('table', { name: 'Version 2 — read-only snapshot' });
    const [, cause, other] = within(snapshot).getAllByRole('row');
    expect(cause).toHaveClass('bg-warning-soft');
    expect(within(cause).getByRole('rowheader')).toHaveTextContent(REVIEW_TEXT.en.row);
    expect(within(cause).getByText('Archived')).toBeVisible();
    expect(other).not.toHaveClass('bg-warning-soft');
    expect(within(rows[1]).queryByText(REVIEW_TEXT.en.row)).toBeNull();
  });

  it('shows neither the inactive line nor a highlight for a version with unallocated only (AC-5)', async () => {
    const user = userEvent.setup();
    show([CURRENT, EARLIER]);

    await user.click(screen.getByRole('button', { name: 'View version 1' }));

    const snapshot = screen.getByRole('table', { name: 'Version 1 — read-only snapshot' });
    expect(screen.queryByText(REVIEW_TEXT.en.inactive)).toBeNull();
    expect(within(snapshot).getAllByRole('row')[1]).not.toHaveClass('bg-warning-soft');
    expect(snapshot).toHaveTextContent('Not allocated: 40%');
  });
});
