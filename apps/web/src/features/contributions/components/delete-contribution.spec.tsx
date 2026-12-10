import { act, screen, waitFor, within } from '@testing-library/react';
import { buttonVariants } from '@/components/ui/button-variants';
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
let source: LiveSource;

const TEXT = {
  en: {
    totals: 'The time totals of that day and week are recalculated.',
    progress: "The goal's progress and its history do not change.",
    undo: 'This cannot be undone.',
    entry: (duration: string, date: string, goal: string) =>
      `${duration} on ${date} for “${goal}” will be deleted.`,
  },
  uk: {
    totals: 'Підсумки часу за цей день і тиждень буде перераховано.',
    progress: 'Прогрес цілі та його історія не змінюються.',
    undo: 'Цю дію неможливо скасувати.',
    entry: (duration: string, date: string, goal: string) =>
      `Буде видалено ${duration} за ${date} для цілі «${goal}».`,
  },
} as const;
const sentence = (locale: Locale, row = editRow(1)) =>
  TEXT[locale].entry(
    formatDuration(locale, row.durationMinutes),
    formatCalendarDate(locale, row.date),
    row.goal.name,
  );

beforeEach(async () => {
  // A dialog left open by the previous test reports its close-autofocus in a timeout after cleanup.
  await new Promise((resolve) => setTimeout(resolve));
  vi.clearAllMocks();
  fetchMock.mockReset();
  source = { rows: [editRow(1), editRow(2)] };
  vi.stubGlobal('fetch', fetchMock);
  window.history.replaceState({}, '', '/en/contributions');
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function ready(locale: Locale = 'en', del?: Parameters<typeof routeDelete>[2]) {
  routeDelete(fetchMock, source, del);
  const harness = renderLiveDelete({ locale, source });
  await openDelete(harness, 0, locale);
  return harness;
}
const gone = () => waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

describe('Delete dialog content (US-04-08-web AC-2)', () => {
  it.each(['en', 'uk'] as const)(
    'opens a modal named by the title with the sentence naming duration, date and Goal and the three consequences in %s (AC-2)',
    async (locale) => {
      await ready(locale);

      const dialog = deleteDialog(locale);
      expect(dialog).toBeVisible();
      expect(dialog).toHaveAccessibleDescription(sentence(locale));
      expect(
        within(dialog)
          .getAllByRole('listitem')
          .map((item) => item.textContent),
      ).toEqual([TEXT[locale].totals, TEXT[locale].progress, TEXT[locale].undo]);
      expect(screen.queryByRole('alert')).toBeNull();
      expect(deleteCalls(fetchMock)).toHaveLength(0);
    },
  );

  it('names the entry of the row it was opened on, not another row (AC-2)', async () => {
    source.rows = [editRow(1), editRow(2, { durationMinutes: 45, date: '2026-12-04' })];
    routeDelete(fetchMock, source);
    const harness = renderLiveDelete({ source });

    await openDelete(harness, 1);

    expect(deleteDialog()).toHaveAccessibleDescription(
      sentence('en', editRow(2, { durationMinutes: 45, date: '2026-12-04' })),
    );
  });

  it('starts with the focus on Cancel, ahead of the confirm in the DOM, and sends nothing (AC-2)', async () => {
    await ready();

    await waitFor(() => expect(cancelButton()).toHaveFocus());
    expect(
      cancelButton().compareDocumentPosition(confirmButton()) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(deleteCalls(fetchMock)).toHaveLength(0);
  });

  it('wraps Tab and Shift+Tab inside the dialog (AC-2, pattern 12)', async () => {
    const { user } = await ready();
    await waitFor(() => expect(cancelButton()).toHaveFocus());

    await user.tab();
    expect(confirmButton()).toHaveFocus();
    await user.tab();
    expect(cancelButton()).toHaveFocus();
    await user.tab({ shift: true });
    expect(confirmButton()).toHaveFocus();
  });

  it('hides everything outside the dialog from assistive technology and pulls the focus back (AC-2, pattern 12)', async () => {
    await ready();
    const outside = screen.getByRole('link', { name: 'Outside link', hidden: true });

    await waitFor(() => expect(outside.closest('[aria-hidden="true"]')).not.toBeNull());
    expect(pageTitle().closest('[aria-hidden="true"]')).not.toBeNull();
    expect(deleteDialog().closest('[aria-hidden="true"]')).toBeNull();

    act(() => outside.focus());
    await waitFor(() =>
      expect(deleteDialog()).toContainElement(document.activeElement as HTMLElement),
    );
  });

  it.each([
    ['Cancel', (h: Awaited<ReturnType<typeof ready>>) => h.user.click(cancelButton())],
    ['Esc', (h: Awaited<ReturnType<typeof ready>>) => h.user.keyboard('{Escape}')],
    ['a click outside', (h: Awaited<ReturnType<typeof ready>>) => h.user.click(document.body)],
  ])(
    'closes on %s, sends nothing and returns the focus to the row Delete button (AC-2)',
    async (_name, close) => {
      const harness = await ready();

      await close(harness);

      await gone();
      expect(deleteCalls(fetchMock)).toHaveLength(0);
      await waitFor(() => expect(deleteButton(0)).toHaveFocus());
    },
  );

  it('opens from the second row and returns the focus to that row (AC-2)', async () => {
    routeDelete(fetchMock, source);
    const harness = renderLiveDelete({ source });
    await openDelete(harness, 1);

    await harness.user.click(cancelButton());

    await gone();
    await waitFor(() => expect(deleteButton(1)).toHaveFocus());
  });

  it('starts every opening clean: no banner of an earlier one (AC-2)', async () => {
    const harness = await ready('en', { del: () => bff(500, { code: 'unexpected' }) });
    await harness.user.click(confirmButton());
    expect(await inDelete().findByRole('alert')).toBeVisible();
    await harness.user.click(cancelButton());
    await gone();

    await harness.user.click(deleteButton(0));

    expect(deleteDialog()).toBeVisible();
    expect(screen.queryByRole('alert')).toBeNull();
  });
});

describe('Delete confirm while it runs (US-04-08-web AC-3)', () => {
  it('is the filled destructive button with a hidden Trash2 icon, named Delete (AC-3)', async () => {
    await ready();

    const button = confirmButton();
    expect(button).toHaveClass(...buttonVariants({ variant: 'destructive' }).split(' '));
    expect(button).toHaveClass('bg-destructive', 'text-primary-foreground');
    const icon = button.querySelector('svg.lucide-trash-2');
    expect(icon).not.toBeNull();
    expect(icon).toHaveAttribute('aria-hidden', 'true');
    expect(button).not.toHaveAttribute('aria-busy');
  });

  it('shows the spinner with the label kept, disables Cancel and ignores Esc and an outside click while the request runs (AC-3)', async () => {
    const { user } = await ready('en', { del: () => new Promise<Response>(() => {}) });

    await user.click(confirmButton());

    expect(confirmButton()).toHaveAttribute('aria-busy', 'true');
    expect(confirmButton()).toHaveTextContent('Delete');
    expect(within(confirmButton()).getByText('Loading…')).toHaveClass('sr-only');
    const cancel = cancelButton();
    expect(cancel.hasAttribute('disabled') || cancel.getAttribute('aria-disabled') === 'true').toBe(
      true,
    );
    await user.click(cancel);
    await user.keyboard('{Escape}');
    await user.click(document.body);
    expect(deleteDialog()).toBeVisible();
    expect(deleteCalls(fetchMock)).toHaveLength(1);
  });

  it('sends one request for a second activation while pending (AC-3)', async () => {
    const { user } = await ready('en', { del: () => new Promise<Response>(() => {}) });

    await user.click(confirmButton());
    await user.click(confirmButton());
    await user.keyboard('{Enter}');

    expect(deleteCalls(fetchMock)).toHaveLength(1);
  });

  it('stays busy and open through the list re-read, then closes (AC-3)', async () => {
    const harness = await ready();
    source.rows = [editRow(2)];
    let release = () => {};
    source.hold = new Promise<void>((resolve) => (release = resolve));

    await harness.user.click(confirmButton());
    await waitFor(() => expect(deleteCalls(fetchMock)).toHaveLength(1));
    await waitFor(() => expect(readCalls(fetchMock).length).toBeGreaterThan(1));

    expect(deleteDialog()).toBeVisible();
    expect(confirmButton()).toHaveAttribute('aria-busy', 'true');
    await harness.user.keyboard('{Escape}');
    expect(deleteDialog()).toBeVisible();

    source.hold = undefined;
    await act(async () => release());
    await gone();
  });
});

describe('Delete answered with 204 or 404 (US-04-08-web AC-4)', () => {
  it.each([
    ['204', () => bff(204)],
    ['404 contribution_not_found', () => bff(404, { code: 'contribution_not_found' })],
  ])(
    'on %s sends one DELETE to the row id, re-reads, closes with no toast or banner, drops the row and focuses the page title (AC-4)',
    async (_name, del) => {
      const harness = await ready('en', { del });
      source.rows = [editRow(2)];
      const reads = readCalls(fetchMock).length;

      await harness.user.click(confirmButton());

      await gone();
      expect(deleteCalls(fetchMock)).toHaveLength(1);
      const [url, init] = deleteCalls(fetchMock)[0] as [string, RequestInit];
      expect(url).toBe('/api/contributions/c-1');
      expect(init.method).toBe('DELETE');
      expect(init.body ?? null).toBeNull();
      expect(harness.invalidate).toHaveBeenCalledWith(
        expect.objectContaining({ queryKey: ['contributions'] }),
      );
      expect(readCalls(fetchMock).length).toBeGreaterThan(reads);
      expect(deleteButtons()).toHaveLength(1);
      expect(screen.queryByRole('alert')).toBeNull();
      expect(showErrorToast).not.toHaveBeenCalled();
      await waitFor(() => expect(pageTitle()).toHaveFocus());
    },
  );

  it('closes after the re-read with the page title focused in uk as well (AC-4)', async () => {
    const harness = await ready('uk');
    source.rows = [editRow(2)];

    await harness.user.click(confirmButton('uk'));

    await gone();
    expect(screen.getByRole('heading', { name: 'Contributions' })).toHaveFocus();
    expect(showErrorToast).not.toHaveBeenCalled();
  });

  it('opens again on a remaining row with the first row untouched (AC-4)', async () => {
    const harness = await ready();
    source.rows = [editRow(2)];
    await harness.user.click(confirmButton());
    await gone();

    await harness.user.click(deleteButton(0));

    expect(deleteDialog()).toHaveAccessibleDescription(sentence('en', editRow(2)));
  });
});
