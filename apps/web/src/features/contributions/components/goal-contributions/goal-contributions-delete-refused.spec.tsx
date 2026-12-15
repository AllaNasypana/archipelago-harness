import { screen, waitFor } from '@testing-library/react';
import { showErrorToast } from '@/components/ui/error-toast';
import { formatCalendarDate, formatDuration, type Locale } from '@/features/i18n';
import {
  cancelButton,
  confirmButton,
  deleteButton,
  deleteButtons,
  deleteDialog,
  inDelete,
  queryConfirm,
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
const locationReplace = vi.fn();
const originalLocation = window.location;
let source: GoalSource;

const TEXT = {
  en: {
    lockedTitle: 'This contribution can no longer be deleted',
    lockedText: 'Its week was finalized, or its goal or project was archived.',
    completedText: 'Its goal was completed. Reopen the goal to delete this contribution.',
    staleTitle: 'This contribution was changed somewhere else',
    staleText: 'Check it before you delete it.',
    failed: "Couldn't delete the contribution. Try again.",
    sectionError: "Couldn't load contributions",
  },
  uk: {
    lockedTitle: 'Цей внесок більше не можна видалити',
    lockedText: 'Його тиждень фіналізовано або його ціль чи проєкт архівовано.',
    completedText: 'Його ціль виконано. Відкрийте ціль знову, щоб видалити цей внесок.',
    staleTitle: 'Цей внесок змінили в іншому місці',
    staleText: 'Перевірте його, перш ніж видаляти.',
    failed: 'Не вдалося видалити внесок. Спробуйте ще раз.',
    sectionError: 'Не вдалося завантажити внески',
  },
} as const;

const refused =
  (code: string, status = 409) =>
  () =>
    bff(status, { code });
const locked = (n = 1) => editRow(n, { weekFinalized: true });
const titleOf = () => screen.getByRole('heading', { name: GOAL_PAGE_TITLE, hidden: true });
const gone = () => waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
const banner = (locale: Locale = 'en') => inDelete(locale).findByRole('alert');

beforeEach(async () => {
  // A dialog left open by the previous test reports its close-autofocus in a timeout after cleanup.
  await new Promise((resolve) => setTimeout(resolve));
  vi.clearAllMocks();
  fetchMock.mockReset();
  source = { rows: [editRow(1), editRow(2)], total: { totalMinutes: 300, count: 2 } };
  vi.stubGlobal('fetch', fetchMock);
  window.history.replaceState({}, '', '/en/goals/g-1');
  Object.defineProperty(window, 'location', {
    configurable: true,
    value: {
      pathname: '/en/goals/g-1',
      search: '',
      replace: locationReplace,
      href: originalLocation.href,
    },
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  Object.defineProperty(window, 'location', { configurable: true, value: originalLocation });
});

async function ready(del?: Parameters<typeof routeGoalDelete>[2], locale: Locale = 'en') {
  routeGoalDelete(fetchMock, source, del);
  const harness = renderGoalDelete({ locale });
  await screen.findAllByRole('button', { name: locale === 'en' ? /^Delete:/ : /^Видалити:/ });
  await harness.user.click(deleteButton(0, locale));
  await waitFor(() => expect(deleteDialog(locale)).toBeVisible());
  return harness;
}

describe('Delete from Goal Details refused: locked (US-05-18-web AC-4)', () => {
  it.each(['week_finalized', 'project_archived', 'goal_archived'])(
    'on 409 %s shows the locked banner, removes confirm, focuses Cancel and re-reads, no toast (AC-4)',
    async (code) => {
      const harness = await ready({ del: refused(code) });
      const reads = latestCalls(fetchMock).length;

      await harness.user.click(confirmButton());

      const alert = await banner();
      expect(alert).toHaveTextContent(TEXT.en.lockedTitle);
      expect(alert).toHaveTextContent(TEXT.en.lockedText);
      expect(inDelete().getAllByRole('alert')).toHaveLength(1);
      expect(queryConfirm()).toBeNull();
      await waitFor(() => expect(cancelButton()).toHaveFocus());
      expect(latestCalls(fetchMock).length).toBeGreaterThan(reads);
      expect(goalDeleteCalls(fetchMock)).toHaveLength(1);
      expect(deleteButtons()).toHaveLength(2);
      expect(showErrorToast).not.toHaveBeenCalled();
    },
  );

  it.each(['en', 'uk'] as const)(
    'on 409 goal_completed shows the Completed text in %s (AC-4)',
    async (locale) => {
      const harness = await ready({ del: refused('goal_completed') }, locale);

      await harness.user.click(confirmButton(locale));

      const alert = await banner(locale);
      expect(alert).toHaveTextContent(TEXT[locale].lockedTitle);
      expect(alert).toHaveTextContent(TEXT[locale].completedText);
      expect(alert).not.toHaveTextContent(TEXT[locale].lockedText);
      expect(queryConfirm(locale)).toBeNull();
      await waitFor(() => expect(cancelButton(locale)).toHaveFocus());
    },
  );

  it('returns the focus to the row Delete on close while the row still has it (AC-4)', async () => {
    const harness = await ready({ del: refused('project_archived') });
    await harness.user.click(confirmButton());
    await banner();

    await harness.user.click(cancelButton());

    await gone();
    await waitFor(() => expect(deleteButton(0)).toHaveFocus());
  });

  it('moves the focus to the page title on close when the re-read removed the row Delete (AC-4)', async () => {
    const harness = await ready({ del: refused('week_finalized') });
    source.rows = [locked(1), editRow(2)];
    await harness.user.click(confirmButton());
    await banner();
    await waitFor(() => expect(deleteButtons()).toHaveLength(1));

    await harness.user.click(cancelButton());

    await gone();
    await waitFor(() => expect(titleOf()).toHaveFocus());
  });
});

describe('Delete from Goal Details answered 409 stale_write (US-05-18-web AC-4, C2)', () => {
  it('shows the locked state with the Completed text when the re-read row is only Completed (AC-4)', async () => {
    const harness = await ready({ del: refused('stale_write') });
    source.rows = [editRow(1, { goal: { ...editRow(1).goal, completed: true } }), editRow(2)];

    await harness.user.click(confirmButton());

    const alert = await banner();
    expect(alert).toHaveTextContent(TEXT.en.lockedTitle);
    expect(alert).toHaveTextContent(TEXT.en.completedText);
    expect(queryConfirm()).toBeNull();
    await waitFor(() => expect(cancelButton()).toHaveFocus());
  });

  it('shows the locked state with the usual text when the re-read row is finalized (AC-4)', async () => {
    const harness = await ready({ del: refused('stale_write') });
    source.rows = [locked(1), editRow(2)];

    await harness.user.click(confirmButton());

    const alert = await banner();
    expect(alert).toHaveTextContent(TEXT.en.lockedText);
    expect(queryConfirm()).toBeNull();
  });

  it.each(['en', 'uk'] as const)(
    'names the re-read entry, warns it changed elsewhere and keeps Delete in %s (AC-4)',
    async (locale) => {
      const harness = await ready({ del: refused('stale_write') }, locale);
      source.rows = [
        editRow(1, { version: 5, durationMinutes: 45, date: '2026-12-04' }),
        editRow(2),
      ];

      await harness.user.click(confirmButton(locale));

      const alert = await banner(locale);
      expect(alert).toHaveTextContent(TEXT[locale].staleTitle);
      expect(alert).toHaveTextContent(TEXT[locale].staleText);
      const description = document.getElementById(
        deleteDialog(locale).getAttribute('aria-describedby') as string,
      );
      expect(description).toHaveTextContent(formatDuration(locale, 45));
      expect(description).toHaveTextContent(formatCalendarDate(locale, '2026-12-04'));
      expect(confirmButton(locale)).toBeVisible();
      expect(showErrorToast).not.toHaveBeenCalled();
    },
  );

  it('deletes the re-read entry on the next confirm (AC-4)', async () => {
    const harness = await ready({ del: [refused('stale_write'), () => bff(204)] });
    source.rows = [editRow(1, { version: 5, durationMinutes: 45 }), editRow(2)];
    await harness.user.click(confirmButton());
    await banner();

    source.rows = [editRow(2)];
    source.total = { totalMinutes: 150, count: 1 };
    await harness.user.click(confirmButton());

    await gone();
    expect(goalDeleteCalls(fetchMock)).toHaveLength(2);
    await waitFor(() => expect(titleOf()).toHaveFocus());
  });

  it('shows the failed banner and keeps Delete when the entry is missing from the re-read five (AC-4, C2)', async () => {
    const harness = await ready({ del: refused('stale_write') });
    source.rows = [editRow(2)];

    await harness.user.click(confirmButton());

    const alert = await banner();
    expect(alert).toHaveTextContent(TEXT.en.failed);
    expect(alert).not.toHaveTextContent(TEXT.en.staleTitle);
    expect(confirmButton()).toBeVisible();
    expect(deleteDialog()).toBeVisible();
  });

  it('shows the failed banner and keeps Delete when the re-read brings the same version (AC-4)', async () => {
    const harness = await ready({ del: refused('stale_write') });

    await harness.user.click(confirmButton());

    const alert = await banner();
    expect(alert).toHaveTextContent(TEXT.en.failed);
    expect(alert).not.toHaveTextContent(TEXT.en.staleTitle);
    expect(confirmButton()).toBeVisible();
  });
});

describe('Delete from Goal Details: gone and failed (US-05-18-web AC-4, AC-5)', () => {
  it('closes like a deletion on 404 contribution_not_found, focus on the page title, no banner (AC-4)', async () => {
    const harness = await ready({ del: refused('contribution_not_found', 404) });
    source.rows = [editRow(2)];
    source.total = { totalMinutes: 150, count: 1 };

    await harness.user.click(confirmButton());

    await gone();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(showErrorToast).not.toHaveBeenCalled();
    await waitFor(() => expect(titleOf()).toHaveFocus());
  });

  it.each([
    ['a 500', () => bff(500, { code: 'unexpected' })],
    ['a 403 forbidden', refused('forbidden', 403)],
    ['an unreadable body', () => new Response('<html>', { status: 502 })],
    ['a network error', () => Promise.reject(new TypeError('network'))],
    ['a timeout', () => Promise.reject(new DOMException('slow', 'TimeoutError'))],
  ])('on %s shows the failed banner, keeps Delete and retries nothing (AC-4)', async (_n, del) => {
    const harness = await ready({ del });

    await harness.user.click(confirmButton());

    const alert = await banner();
    expect(alert).toHaveTextContent(TEXT.en.failed);
    expect(inDelete().getAllByRole('alert')).toHaveLength(1);
    expect(confirmButton()).not.toHaveAttribute('aria-busy');
    expect(deleteButtons()).toHaveLength(2);
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(goalDeleteCalls(fetchMock)).toHaveLength(1);
    expect(showErrorToast).not.toHaveBeenCalled();
  });

  it('words the failure in uk (AC-4)', async () => {
    const harness = await ready({ del: () => bff(500, { code: 'unexpected' }) }, 'uk');

    await harness.user.click(confirmButton('uk'));

    expect(await banner('uk')).toHaveTextContent(TEXT.uk.failed);
  });

  it.each(['session_invalid', 'session_expired', 'session_missing'])(
    'on a 401 %s replaces the page with the session-ended redirect, with no banner and no re-read (AC-4)',
    async (code) => {
      const harness = await ready({ del: () => bff(401, { code }) });
      const reads = latestCalls(fetchMock).length;

      await harness.user.click(confirmButton());

      await waitFor(() => expect(locationReplace).toHaveBeenCalledTimes(1));
      expect(screen.queryByRole('alert')).toBeNull();
      expect(harness.invalidate).not.toHaveBeenCalled();
      expect(latestCalls(fetchMock)).toHaveLength(reads);
      expect(showErrorToast).not.toHaveBeenCalled();
    },
  );

  it('shows the section inline Error with Try again, not the old rows, when the re-read after a delete fails (AC-5)', async () => {
    const harness = await ready();
    source.readFails = true;

    await harness.user.click(confirmButton());

    await gone();
    expect(await screen.findByText(TEXT.en.sectionError)).toBeVisible();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeEnabled();
    expect(screen.queryByRole('table')).toBeNull();
    expect(deleteButtons()).toHaveLength(0);
    expect(showErrorToast).not.toHaveBeenCalled();
  });
});
