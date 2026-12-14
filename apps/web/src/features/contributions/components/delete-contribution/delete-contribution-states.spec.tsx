import { screen, waitFor } from '@testing-library/react';
import { showErrorToast } from '@/components/ui/error-toast';
import { formatCalendarDate, formatDuration } from '@/features/i18n';
import type { Locale } from '@/features/i18n';
import {
  bff,
  cancelButton,
  confirmButton,
  deleteButton,
  deleteButtons,
  deleteCalls,
  deleteDialog,
  editRow,
  inDelete,
  openDelete,
  pageTitle,
  queryConfirm,
  readCalls,
  renderLiveDelete,
  routeDelete,
  type LiveSource,
} from '@/test/delete-contribution-harness';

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
let source: LiveSource;

const TEXT = {
  en: {
    lockedTitle: 'This contribution can no longer be deleted',
    lockedText: 'Its week was finalized, or its goal or project was archived.',
    completedText: 'Its goal was completed. Reopen the goal to delete this contribution.',
    staleTitle: 'This contribution was changed somewhere else',
    staleText: 'Check it before you delete it.',
    failed: "Couldn't delete the contribution. Try again.",
  },
  uk: {
    lockedTitle: 'Цей внесок більше не можна видалити',
    lockedText: 'Його тиждень фіналізовано або його ціль чи проєкт архівовано.',
    completedText: 'Його ціль виконано. Відкрийте ціль знову, щоб видалити цей внесок.',
    staleTitle: 'Цей внесок змінили в іншому місці',
    staleText: 'Перевірте його, перш ніж видаляти.',
    failed: 'Не вдалося видалити внесок. Спробуйте ще раз.',
  },
} as const;

const refused =
  (code: string, status = 409) =>
  () =>
    bff(status, { code });
const locked = (n = 1) => editRow(n, { weekFinalized: true });

beforeEach(async () => {
  // A dialog left open by the previous test reports its close-autofocus in a timeout after cleanup.
  await new Promise((resolve) => setTimeout(resolve));
  vi.clearAllMocks();
  fetchMock.mockReset();
  source = { rows: [editRow(1), editRow(2)] };
  vi.stubGlobal('fetch', fetchMock);
  window.history.replaceState({}, '', '/en/contributions');
  Object.defineProperty(window, 'location', {
    configurable: true,
    value: {
      pathname: '/en/contributions',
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

async function ready(del?: Parameters<typeof routeDelete>[2], locale: Locale = 'en') {
  routeDelete(fetchMock, source, del);
  const harness = renderLiveDelete({ locale, source });
  await openDelete(harness, 0, locale);
  return harness;
}
const gone = () => waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
const banner = (locale: Locale = 'en') => inDelete(locale).findByRole('alert');

describe('Delete refused: can no longer be deleted (US-04-08-web AC-5)', () => {
  it.each(['week_finalized', 'project_archived', 'goal_archived'])(
    'on 409 %s keeps the dialog open with the warning, removes Delete, focuses Cancel and re-reads the list (AC-5)',
    async (code) => {
      const harness = await ready({ del: refused(code) });
      const reads = readCalls(fetchMock).length;

      await harness.user.click(confirmButton());

      const alert = await banner();
      expect(alert).toHaveTextContent(TEXT.en.lockedTitle);
      expect(alert).toHaveTextContent(TEXT.en.lockedText);
      expect(inDelete().getAllByRole('alert')).toHaveLength(1);
      expect(deleteDialog()).toBeVisible();
      expect(queryConfirm()).toBeNull();
      await waitFor(() => expect(cancelButton()).toHaveFocus());
      expect(readCalls(fetchMock).length).toBeGreaterThan(reads);
      expect(deleteCalls(fetchMock)).toHaveLength(1);
      expect(showErrorToast).not.toHaveBeenCalled();
    },
  );

  it('words the warning in uk (AC-5)', async () => {
    const harness = await ready({ del: refused('week_finalized') }, 'uk');

    await harness.user.click(confirmButton('uk'));

    const alert = await banner('uk');
    expect(alert).toHaveTextContent(TEXT.uk.lockedTitle);
    expect(alert).toHaveTextContent(TEXT.uk.lockedText);
    expect(queryConfirm('uk')).toBeNull();
  });

  it('keeps the refusal when the re-read still shows the row as deletable: the api wins (AC-5)', async () => {
    const harness = await ready({ del: refused('goal_archived') });

    await harness.user.click(confirmButton());

    expect(await banner()).toHaveTextContent(TEXT.en.lockedTitle);
    expect(queryConfirm()).toBeNull();
    expect(deleteButtons()).toHaveLength(2);
  });

  it('on close moves the focus to the page title when the re-read removed the row Delete button (AC-5)', async () => {
    const harness = await ready({ del: refused('week_finalized') });
    source.rows = [locked(1), editRow(2)];
    await harness.user.click(confirmButton());
    await banner();
    await waitFor(() => expect(deleteButtons()).toHaveLength(1));

    await harness.user.click(cancelButton());

    await gone();
    await waitFor(() => expect(pageTitle()).toHaveFocus());
  });

  it('on close returns the focus to the row Delete button while it is still there (AC-5)', async () => {
    const harness = await ready({ del: refused('project_archived') });
    await harness.user.click(confirmButton());
    await banner();

    await harness.user.click(cancelButton());

    await gone();
    await waitFor(() => expect(deleteButton(0)).toHaveFocus());
  });
});

describe('Delete refused because the Goal was completed (US-05-17-web AC-3, AC-5, D-05-16, C1)', () => {
  const completedRow = (n = 1) => editRow(n, { goal: { ...editRow(n).goal, completed: true } });

  it.each(['en', 'uk'] as const)(
    'on 409 goal_completed keeps the dialog open with one warning and the Completed text, removes Delete, focuses Cancel, re-reads, no toast in %s (AC-3)',
    async (locale) => {
      const harness = await ready({ del: refused('goal_completed') }, locale);
      const reads = readCalls(fetchMock).length;

      await harness.user.click(confirmButton(locale));

      const alert = await banner(locale);
      expect(alert).toHaveTextContent(TEXT[locale].lockedTitle);
      expect(alert).toHaveTextContent(TEXT[locale].completedText);
      expect(alert).not.toHaveTextContent(TEXT[locale].lockedText);
      expect(inDelete(locale).getAllByRole('alert')).toHaveLength(1);
      expect(deleteDialog(locale)).toBeVisible();
      expect(queryConfirm(locale)).toBeNull();
      await waitFor(() => expect(cancelButton(locale)).toHaveFocus());
      expect(readCalls(fetchMock).length).toBeGreaterThan(reads);
      expect(deleteCalls(fetchMock)).toHaveLength(1);
      expect(showErrorToast).not.toHaveBeenCalled();
    },
  );

  it('keeps the row listed after the refusal when the re-read still shows it deletable (AC-3)', async () => {
    const harness = await ready({ del: refused('goal_completed') });

    await harness.user.click(confirmButton());

    await banner();
    expect(deleteButtons()).toHaveLength(2);
  });

  it.each(['week_finalized', 'project_archived', 'goal_archived'])(
    "keeps today's text on 409 %s (AC-3)",
    async (code) => {
      const harness = await ready({ del: refused(code) });

      await harness.user.click(confirmButton());

      const alert = await banner();
      expect(alert).toHaveTextContent(TEXT.en.lockedText);
      expect(alert).not.toHaveTextContent(TEXT.en.completedText);
    },
  );

  it('on stale_write whose re-read row is only Completed shows the Completed text (AC-5)', async () => {
    const harness = await ready({ del: refused('stale_write') });
    source.rows = [completedRow(1), editRow(2)];

    await harness.user.click(confirmButton());

    const alert = await banner();
    expect(alert).toHaveTextContent(TEXT.en.lockedTitle);
    expect(alert).toHaveTextContent(TEXT.en.completedText);
    expect(queryConfirm()).toBeNull();
    await waitFor(() => expect(cancelButton()).toHaveFocus());
  });

  it("on stale_write whose re-read row is finalized and also Completed shows today's text (AC-5)", async () => {
    const harness = await ready({ del: refused('stale_write') });
    source.rows = [{ ...completedRow(1), weekFinalized: true }, editRow(2)];

    await harness.user.click(confirmButton());

    const alert = await banner();
    expect(alert).toHaveTextContent(TEXT.en.lockedText);
    expect(alert).not.toHaveTextContent(TEXT.en.completedText);
  });
});

describe('Delete answered 409 stale_write (US-04-08-web AC-6)', () => {
  it('closes like a deletion when the re-read no longer has the row: title focused, no banner, no toast (AC-6)', async () => {
    const harness = await ready({ del: refused('stale_write') });
    source.rows = [editRow(2)];

    await harness.user.click(confirmButton());

    await gone();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(showErrorToast).not.toHaveBeenCalled();
    expect(deleteButtons()).toHaveLength(1);
    await waitFor(() => expect(pageTitle()).toHaveFocus());
  });

  it('shows the locked state when the re-read has the row no longer deletable (AC-6)', async () => {
    const harness = await ready({ del: refused('stale_write') });
    source.rows = [locked(1), editRow(2)];

    await harness.user.click(confirmButton());

    expect(await banner()).toHaveTextContent(TEXT.en.lockedTitle);
    expect(queryConfirm()).toBeNull();
    await waitFor(() => expect(cancelButton()).toHaveFocus());
  });

  it.each(['en', 'uk'] as const)(
    'names the entry as re-read, warns it changed elsewhere and keeps Delete in %s (AC-6)',
    async (locale) => {
      const harness = await ready({ del: refused('stale_write') }, locale);
      const fresh = editRow(1, { version: 5, durationMinutes: 45, date: '2026-12-04' });
      source.rows = [fresh, editRow(2)];

      await harness.user.click(confirmButton(locale));

      const alert = await banner(locale);
      expect(alert).toHaveTextContent(TEXT[locale].staleTitle);
      expect(alert).toHaveTextContent(TEXT[locale].staleText);
      const description = deleteDialog(locale).getAttribute('aria-describedby') as string;
      expect(document.getElementById(description)).toHaveTextContent(formatDuration(locale, 45));
      expect(document.getElementById(description)).toHaveTextContent(
        formatCalendarDate(locale, '2026-12-04'),
      );
      expect(confirmButton(locale)).toBeVisible();
      await waitFor(() => expect(confirmButton(locale)).toHaveFocus());
      expect(showErrorToast).not.toHaveBeenCalled();
    },
  );

  it('deletes the re-read entry on the next confirm (AC-6)', async () => {
    const harness = await ready({ del: [refused('stale_write'), () => bff(204)] });
    source.rows = [editRow(1, { version: 5, durationMinutes: 45 }), editRow(2)];
    await harness.user.click(confirmButton());
    await banner();

    source.rows = [editRow(2)];
    await harness.user.click(confirmButton());

    await gone();
    expect(deleteCalls(fetchMock)).toHaveLength(2);
    expect((deleteCalls(fetchMock)[1] as [string])[0]).toBe('/api/contributions/c-1');
    await waitFor(() => expect(pageTitle()).toHaveFocus());
  });

  it('shows the failed banner and keeps Delete when the re-read brings the same version (AC-6)', async () => {
    const harness = await ready({ del: refused('stale_write') });

    await harness.user.click(confirmButton());

    const alert = await banner();
    expect(alert).toHaveTextContent(TEXT.en.failed);
    expect(alert).not.toHaveTextContent(TEXT.en.staleTitle);
    expect(confirmButton()).toBeVisible();
    expect(deleteDialog()).toBeVisible();
  });
});

describe('Delete failed in any other way (US-04-08-web AC-7)', () => {
  it.each([
    ['a 500', () => bff(500, { code: 'unexpected' })],
    ['a 403 forbidden', refused('forbidden', 403)],
    ['an unknown code', refused('whatever', 418)],
    ['an unreadable body', () => new Response('<html>', { status: 502 })],
    ['a network error', () => Promise.reject(new TypeError('network'))],
    ['a timeout', () => Promise.reject(new DOMException('slow', 'TimeoutError'))],
  ])(
    'on %s keeps the dialog open with the destructive banner and Delete focused, re-reads and retries nothing (AC-7)',
    async (_name, del) => {
      const harness = await ready({ del });
      const reads = readCalls(fetchMock).length;

      await harness.user.click(confirmButton());

      const alert = await banner();
      expect(alert).toHaveTextContent(TEXT.en.failed);
      expect(inDelete().getAllByRole('alert')).toHaveLength(1);
      expect(deleteDialog()).toBeVisible();
      expect(confirmButton()).not.toHaveAttribute('aria-busy');
      await waitFor(() => expect(confirmButton()).toHaveFocus());
      expect(readCalls(fetchMock).length).toBeGreaterThan(reads);
      expect(harness.invalidate).toHaveBeenCalledWith(
        expect.objectContaining({ queryKey: ['contributions'] }),
      );
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(deleteCalls(fetchMock)).toHaveLength(1);
      expect(showErrorToast).not.toHaveBeenCalled();
    },
  );

  it('words the failure in uk (AC-7)', async () => {
    const harness = await ready({ del: () => bff(500, { code: 'unexpected' }) }, 'uk');

    await harness.user.click(confirmButton('uk'));

    expect(await banner('uk')).toHaveTextContent(TEXT.uk.failed);
  });

  it('repeats the same request on demand and closes when the repeat succeeds (AC-7)', async () => {
    const harness = await ready({ del: [() => bff(500, { code: 'unexpected' }), () => bff(204)] });
    await harness.user.click(confirmButton());
    await banner();
    source.rows = [editRow(2)];

    await harness.user.click(confirmButton());

    await gone();
    expect(deleteCalls(fetchMock)).toHaveLength(2);
    expect(deleteCalls(fetchMock).map(([url]) => url)).toEqual([
      '/api/contributions/c-1',
      '/api/contributions/c-1',
    ]);
  });

  it('clears the banner when the next confirm starts (AC-7)', async () => {
    const harness = await ready({
      del: [() => bff(500, { code: 'unexpected' }), () => new Promise<Response>(() => {})],
    });
    await harness.user.click(confirmButton());
    await banner();

    await harness.user.click(confirmButton());

    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
    expect(confirmButton()).toHaveAttribute('aria-busy', 'true');
  });

  it.each(['session_invalid', 'session_expired', 'session_missing'])(
    'on a 401 %s replaces the page with the session-ended redirect, with no banner, no re-read and no toast (AC-7)',
    async (code) => {
      const harness = await ready({ del: () => bff(401, { code }) });
      const reads = readCalls(fetchMock).length;

      await harness.user.click(confirmButton());

      await waitFor(() => expect(locationReplace).toHaveBeenCalledTimes(1));
      expect(screen.queryByRole('alert')).toBeNull();
      expect(harness.invalidate).not.toHaveBeenCalled();
      expect(readCalls(fetchMock)).toHaveLength(reads);
      expect(showErrorToast).not.toHaveBeenCalled();
    },
  );
});
