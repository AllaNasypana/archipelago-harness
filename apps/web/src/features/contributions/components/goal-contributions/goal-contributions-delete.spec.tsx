import { act, screen, waitFor, within } from '@testing-library/react';
import { showErrorToast } from '@/components/ui/error-toast';
import { formatCalendarDate, formatDuration, type Locale } from '@/features/i18n';
import {
  cancelButton,
  confirmButton,
  deleteButton,
  deleteButtons,
  deleteDialog,
  inDelete,
} from '@/test/delete-contribution-harness';
import {
  bff,
  editRow,
  GOAL_PAGE_TITLE,
  goalDeleteCalls,
  latestCalls,
  renderGoalDelete,
  routeGoalDelete,
  type GoalSource,
} from '@/test/goal-delete-harness';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock('@/components/ui/error-toast', () => ({
  showErrorToast: vi.fn(),
  dismissErrorToast: vi.fn(),
}));

const fetchMock = vi.fn<typeof fetch>();
let source: GoalSource;

const TEXT = {
  en: {
    totals: 'The time totals of that day and week are recalculated.',
    progress: "The goal's progress and its history do not change.",
    undo: 'This cannot be undone.',
    total: 'Total time: 2 h 30 min · 1 contribution',
    empty: 'No contributions yet',
  },
  uk: {
    totals: 'Підсумки часу за цей день і тиждень буде перераховано.',
    progress: 'Прогрес цілі та його історія не змінюються.',
    undo: 'Цю дію неможливо скасувати.',
    total: 'Усього часу: 2 год 30 хв · 1 внесок',
    empty: 'Внесків ще немає',
  },
} as const;
const titleOf = () => screen.getByRole('heading', { name: GOAL_PAGE_TITLE, hidden: true });
const section = (locale: Locale = 'en') =>
  within(screen.getByRole('region', { name: locale === 'en' ? 'Contributions' : 'Внески' }));
const gone = () => waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

beforeEach(async () => {
  // A dialog left open by the previous test reports its close-autofocus in a timeout after cleanup.
  await new Promise((resolve) => setTimeout(resolve));
  vi.clearAllMocks();
  fetchMock.mockReset();
  source = {
    rows: [editRow(1), editRow(2, { durationMinutes: 45, date: '2026-12-02' })],
    total: { totalMinutes: 195, count: 2 },
  };
  vi.stubGlobal('fetch', fetchMock);
  window.history.replaceState({}, '', '/en/goals/g-1');
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function ready(locale: Locale = 'en', del?: Parameters<typeof routeGoalDelete>[2]) {
  routeGoalDelete(fetchMock, source, del);
  const harness = renderGoalDelete({ locale });
  await screen.findAllByRole('button', { name: locale === 'en' ? /^Delete:/ : /^Видалити:/ });
  return harness;
}
async function open(harness: Awaited<ReturnType<typeof ready>>, index = 0, locale?: Locale) {
  await harness.user.click(deleteButton(index, locale));
  return deleteDialog(locale);
}

describe('Delete from Goal Details: confirmation (US-05-18-web AC-3)', () => {
  it.each(['en', 'uk'] as const)(
    'opens the list dialog naming the entry with the three consequences in %s, focus on Cancel, the page inert (AC-3)',
    async (locale) => {
      const harness = await ready(locale);

      const dialog = await open(harness, 0, locale);

      const row = editRow(1);
      expect(dialog).toBeVisible();
      expect(dialog).toHaveAccessibleDescription(
        expect.stringContaining(formatDuration(locale, row.durationMinutes)),
      );
      expect(dialog).toHaveAccessibleDescription(
        expect.stringContaining(formatCalendarDate(locale, row.date)),
      );
      expect(dialog).toHaveAccessibleDescription(expect.stringContaining(row.goal.name));
      expect(
        within(dialog)
          .getAllByRole('listitem')
          .map((item) => item.textContent),
      ).toEqual([TEXT[locale].totals, TEXT[locale].progress, TEXT[locale].undo]);
      await waitFor(() => expect(cancelButton(locale)).toHaveFocus());
      const outside = screen.getByRole('link', { name: 'Outside link', hidden: true });
      await waitFor(() => expect(outside.closest('[aria-hidden="true"]')).not.toBeNull());
      expect(goalDeleteCalls(fetchMock)).toHaveLength(0);
    },
  );

  it('names the entry of the row it was opened on (AC-3)', async () => {
    const harness = await ready();

    await open(harness, 1);

    expect(deleteDialog()).toHaveAccessibleDescription(expect.stringContaining('45 min'));
  });

  it('closes on Cancel with no request and returns the focus to that row Delete (AC-3)', async () => {
    const harness = await ready();
    await open(harness, 1);

    await harness.user.click(cancelButton());

    await gone();
    expect(goalDeleteCalls(fetchMock)).toHaveLength(0);
    await waitFor(() => expect(deleteButton(1)).toHaveFocus());
  });
});

describe('Delete from Goal Details: confirm (US-05-18-web AC-3)', () => {
  it('sends one DELETE and stays busy until the Contributions reads came back after the 204 (AC-3)', async () => {
    const harness = await ready();
    await open(harness);
    let release!: () => void;
    source.hold = new Promise<void>((resolve) => {
      release = resolve;
    });
    source.rows = [editRow(2, { durationMinutes: 45, date: '2026-12-02' })];
    source.total = { totalMinutes: 45, count: 1 };
    const reads = latestCalls(fetchMock).length;

    await harness.user.click(confirmButton());

    await waitFor(() => expect(latestCalls(fetchMock).length).toBeGreaterThan(reads));
    expect(goalDeleteCalls(fetchMock)).toHaveLength(1);
    expect((goalDeleteCalls(fetchMock)[0] as [string])[0]).toBe('/api/contributions/c-1');
    expect(confirmButton()).toHaveAttribute('aria-busy', 'true');
    expect(cancelButton()).toHaveAttribute('aria-disabled', 'true');
    expect(deleteDialog()).toBeVisible();
    await harness.user.keyboard('{Escape}');
    await harness.user.click(confirmButton());
    expect(deleteDialog()).toBeVisible();
    expect(goalDeleteCalls(fetchMock)).toHaveLength(1);

    await act(async () => release());

    await gone();
    expect(harness.invalidate).toHaveBeenCalledWith(
      expect.objectContaining({ queryKey: ['contributions'] }),
    );
  });

  it.each(['en', 'uk'] as const)(
    'closes with the re-read total, count and newest entries and the focus on the page title in %s, no toast (AC-3)',
    async (locale) => {
      const harness = await ready(locale);
      await open(harness, 0, locale);
      source.rows = [editRow(2, { durationMinutes: 150, date: '2026-12-02' })];
      source.total = { totalMinutes: 150, count: 1 };

      await harness.user.click(confirmButton(locale));

      await gone();
      await waitFor(() => expect(deleteButtons(locale)).toHaveLength(1));
      expect(
        section(locale).getByText(
          (_, element) =>
            element?.tagName === 'P' && /Total time:|Усього часу:/.test(element.textContent),
        ),
      ).toHaveTextContent(TEXT[locale].total);
      expect(
        section(locale).getByRole('button', {
          name: new RegExp(formatCalendarDate(locale, '2026-12-02')),
        }),
      ).toBeVisible();
      await waitFor(() => expect(titleOf()).toHaveFocus());
      expect(showErrorToast).not.toHaveBeenCalled();
      expect(screen.queryByRole('alert')).toBeNull();
      expect(screen.queryByRole('status')).toBeNull();
    },
  );

  it('shows the Empty state once the re-read count is 0 (AC-3)', async () => {
    source.rows = [editRow(1)];
    source.total = { totalMinutes: 150, count: 1 };
    const harness = await ready();
    await open(harness);
    source.rows = [];
    source.total = { totalMinutes: 0, count: 0 };

    await harness.user.click(confirmButton());

    await gone();
    expect(await screen.findByText(TEXT.en.empty)).toBeVisible();
    expect(screen.queryByRole('table')).toBeNull();
    await waitFor(() => expect(titleOf()).toHaveFocus());
  });

  it('removes no row before the api answers (AC-3, AC-4)', async () => {
    const harness = await ready();
    await open(harness);
    let answer!: (response: Response) => void;
    const pending = new Promise<Response>((resolve) => {
      answer = resolve;
    });
    routeGoalDelete(fetchMock, source, { del: () => pending });

    await harness.user.click(confirmButton());

    expect(deleteButtons()).toHaveLength(2);
    expect(inDelete().getByRole('button', { name: /^Delete/ })).toHaveAttribute('aria-busy');
    await act(async () => answer(bff(204)));
    source.rows = [editRow(2)];
    await gone();
  });
});
