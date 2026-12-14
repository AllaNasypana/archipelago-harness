import { act, screen, waitFor, within } from '@testing-library/react';
import { showErrorToast } from '@/components/ui/error-toast';
import { formatCalendarRange } from '@/features/i18n';
import { bff } from '@/test/contribution-form-harness';
import {
  editButton,
  editDate,
  editDayTotal,
  editDialog,
  editHours,
  editMinutes,
  editNote,
  editRow,
  inEdit,
  listCalls,
  openLive,
  patchBody as patchBodyOf,
  patchCalls,
  renderLiveEdit,
  routeLive,
  save,
  saveButton,
  totalCalls,
  type EditRow,
  type LiveHarness,
  type LiveSource,
} from '@/test/edit-contribution-harness';
import type { Locale } from '@/features/i18n';

const refresh = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh, push: vi.fn(), replace: vi.fn() }),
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

const TEXTS = {
  staleTitle: 'This contribution was changed somewhere else',
  staleText: 'The form now shows the latest saved values. Make your changes again and save.',
  lockedTitle: 'This contribution can no longer be changed',
  lockedText:
    'Its week was finalized, or its goal or project was archived. Your changes were not saved.',
  saveFailed: "Couldn't save the contribution. Try again.",
  weekFinalized: 'The week of this date is finalized. Choose a date in an open week.',
  deleted: 'This contribution was deleted somewhere else.',
  deletedUk: 'Цей внесок видалили в іншому місці.',
};
const FROM = formatCalendarRange('en', '2026-11-30', '2026-12-06');
const TO = formatCalendarRange('en', '2026-12-07', '2026-12-13');
const CROSS_WEEK = `This moves the contribution from the week of ${FROM} to the week of ${TO}. It can be saved while both weeks are open.`;
const REVERSED = `This moves the contribution from the week of ${TO} to the week of ${FROM}. It can be saved while both weeks are open.`;

const stale = () => bff(409, { code: 'stale_write' });
const finalized = () =>
  bff(409, { code: 'week_finalized', fieldErrors: { date: ['week_finalized'] } });
const refused = (code: string) => () => bff(409, { code });
const missing = () => bff(404, { code: 'contribution_not_found' });
const patchBody = (call = 0) => patchBodyOf(fetchMock, call);

beforeEach(async () => {
  // A dialog left open by the previous test reports its close-autofocus in a timeout after cleanup.
  await new Promise((resolve) => setTimeout(resolve));
  vi.clearAllMocks();
  fetchMock.mockReset();
  source = { rows: [editRow(1)] };
  vi.stubGlobal('fetch', fetchMock);
  window.history.replaceState({}, '', '/en/contributions');
  vi.spyOn(window.history, 'back').mockImplementation(() => {});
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

async function ready(patch: Parameters<typeof routeLive>[2] = {}, locale: Locale = 'en') {
  routeLive(fetchMock, source, patch);
  const harness = renderLiveEdit({ locale, source });
  await openLive(harness, 0, locale);
  return harness;
}
const gone = () => waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
const unsaved = () => screen.queryByRole('dialog', { name: 'Unsaved changes' });
const title = () => screen.getByRole('heading', { name: 'Contributions' });
const actions = () => editDialog().querySelector('.form-actions') as HTMLElement;
const lockedClose = () => within(actions()).getByRole('button', { name: 'Close' });
const titleClose = () =>
  inEdit()
    .getAllByRole('button', { name: 'Close' })
    .find((button) => !actions().contains(button)) as HTMLElement;
// The view always mounts two polite statuses: the day-total warning, then the cross-week line
// (US-04-18-web).
const crossWeekLine = () => inEdit().getAllByRole('status').at(-1) as HTMLElement;
const unload = () => {
  const event = new Event('beforeunload', { cancelable: true });
  window.dispatchEvent(event);
  return event.defaultPrevented;
};
async function pick(harness: LiveHarness, name: RegExp) {
  await harness.user.click(editDate());
  await harness.user.click(await screen.findByRole('button', { name }));
}
const DEC_9 = /December 9, 2026/;
const DEC_4 = /December 4, 2026/;
const DEC_3 = /December 3, 2026/;

describe('the cross-week line (US-04-13-web AC-1)', () => {
  it('names both week ranges, the stored week first, above the actions, when the chosen Date is in another week (AC-1)', async () => {
    const harness = await ready();

    await pick(harness, DEC_9);

    await waitFor(() => expect(crossWeekLine()).toHaveTextContent(CROSS_WEEK));
    expect(
      crossWeekLine().compareDocumentPosition(actions()) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(saveButton()).toBeEnabled();
    expect(locationReplace).not.toHaveBeenCalled();
  });

  it('removes the line when the Date returns to the original week, also another day of it (AC-1)', async () => {
    const harness = await ready();
    await pick(harness, DEC_9);
    await waitFor(() => expect(crossWeekLine()).toHaveTextContent(CROSS_WEEK));

    await pick(harness, DEC_4);

    await waitFor(() => expect(crossWeekLine()).toBeEmptyDOMElement());
  });

  it('never blocks Save: the save sends the chosen Date and closes (AC-1)', async () => {
    const harness = await ready();
    await pick(harness, DEC_9);
    await waitFor(() => expect(crossWeekLine()).toHaveTextContent(CROSS_WEEK));

    await save(harness);

    await gone();
    expect(patchBody()).toMatchObject({ date: '2026-12-09', version: 4 });
  });

  it.each([
    ['a read is pending', () => new Promise<Response>(() => {})],
    ['a read fails', () => bff(500, { code: 'unexpected' })],
    ['a read answers session_expired', () => bff(401, { code: 'session_expired' })],
  ])('shows no line, no alert and no redirect while %s (AC-1)', async (_name, weeks) => {
    const harness = await ready({
      weeks: (date) =>
        date === '2026-12-09'
          ? weeks()
          : bff(200, { weekStart: '2026-11-30', weekEnd: '2026-12-06' }),
    });

    await pick(harness, DEC_9);
    await waitFor(() => expect(fetchMock.mock.calls.length).toBeGreaterThan(2));

    expect(crossWeekLine()).toBeEmptyDOMElement();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(editDialog()).toBeVisible();
    expect(locationReplace).not.toHaveBeenCalled();
  });
});

describe('a 409 stale_write (US-04-13-web AC-2)', () => {
  it('stays open, re-reads once, resets the form to the saved row, warns, focuses Date and sends the new version next (AC-2)', async () => {
    const harness = await ready({ patch: [stale, () => bff(200, { id: 'c-1' })] });
    source.rows = [editRow(1, { version: 5, note: 'Changed elsewhere', durationMinutes: 45 })];
    await harness.user.clear(editNote());
    await harness.user.type(editNote(), 'Mine');
    const reads = listCalls(fetchMock).length;

    await save(harness);

    const banner = await inEdit().findByRole('alert');
    expect(banner).toHaveTextContent(TEXTS.staleTitle);
    expect(banner).toHaveTextContent(TEXTS.staleText);
    expect(editDialog()).toBeVisible();
    expect(patchCalls(fetchMock)).toHaveLength(1);
    expect(listCalls(fetchMock).length).toBeGreaterThan(reads);
    expect(editNote()).toHaveValue('Changed elsewhere');
    expect(editHours()).toHaveValue('0');
    expect(editMinutes()).toHaveValue('45');
    await waitFor(() => expect(editDate()).toHaveFocus());
    expect(unsaved()).toBeNull();
    expect(showErrorToast).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();

    await save(harness);

    await gone();
    expect(patchCalls(fetchMock)).toHaveLength(2);
    expect(patchBody(1)).toMatchObject({ version: 5, note: 'Changed elsewhere' });
  });

  it('blocks Save and every close until the re-read ends, then shows the banner (AC-2)', async () => {
    const harness = await ready({ patch: stale });
    source.rows = [editRow(1, { version: 5, note: 'Changed elsewhere' })];
    let release: () => void = () => {};
    source.hold = new Promise<void>((resolve) => (release = resolve));
    await harness.user.type(editNote(), 'x');

    await save(harness);
    await waitFor(() => expect(patchCalls(fetchMock)).toHaveLength(1));
    await waitFor(() => expect(saveButton()).toHaveAttribute('aria-busy', 'true'));
    await harness.user.keyboard('{Escape}');
    await harness.user.click(document.body);
    await harness.user.click(titleClose());
    expect(inEdit().getByRole('button', { name: 'Cancel' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );

    expect(editDialog()).toBeVisible();
    expect(unsaved()).toBeNull();
    expect(inEdit().queryByText(TEXTS.staleTitle)).toBeNull();
    await act(async () => release());
    expect(await inEdit().findByText(TEXTS.staleTitle)).toBeVisible();
    expect(patchCalls(fetchMock)).toHaveLength(1);
  });

  it('compares weeks against the reloaded Date: a row moved to another week shows no line, and the next pick compares with it (AC-1, AC-2)', async () => {
    const harness = await ready({ patch: stale });
    source.rows = [editRow(1, { version: 5, date: '2026-12-09' })];
    await save(harness);
    await inEdit().findByText(TEXTS.staleTitle);

    await waitFor(() => expect(crossWeekLine()).toBeEmptyDOMElement());
    await pick(harness, DEC_3);

    await waitFor(() => expect(crossWeekLine()).toHaveTextContent(REVERSED));
  });

  it('with the same version after the re-read: the save-failed banner, typed values kept, focus on Save and the leave guard armed again (AC-2, D-04-27)', async () => {
    const harness = await ready({ patch: stale });
    await harness.user.type(editNote(), ' x');

    await save(harness);

    const banner = await inEdit().findByRole('alert');
    expect(banner).toHaveTextContent(TEXTS.saveFailed);
    expect(inEdit().queryByText(TEXTS.staleTitle)).toBeNull();
    expect(editNote()).toHaveValue('Morning run x');
    await waitFor(() => expect(saveButton()).toHaveFocus());
    expect(showErrorToast).not.toHaveBeenCalled();
    await harness.user.keyboard('{Escape}');
    expect(await screen.findByRole('dialog', { name: 'Unsaved changes' })).toBeVisible();
  });
});

describe('a save refused because the entry is no longer editable (US-04-13-web AC-3)', () => {
  const lockedStates = [
    ['409 goal_archived', refused('goal_archived'), undefined],
    ['409 project_archived', refused('project_archived'), undefined],
    ['409 week_finalized with the re-read row finalized', finalized, { weekFinalized: true }],
  ] as const;

  async function locked(patch: () => Response, change?: Partial<EditRow>) {
    const harness = await ready({ patch });
    if (change) source.rows = [editRow(1, { version: 5, ...change })];
    await harness.user.type(editNote(), ' x');
    await save(harness);
    await inEdit().findByText(TEXTS.lockedTitle);
    return harness;
  }

  it.each(lockedStates)(
    'after a %s: one warning, disabled fields with their values, only Close, focused (AC-3)',
    async (_name, patch, change) => {
      await locked(patch, change);

      expect(inEdit().getAllByRole('alert')).toHaveLength(1);
      expect(inEdit().getByRole('alert')).toHaveTextContent(TEXTS.lockedText);
      expect(editDate()).toBeDisabled();
      expect(editHours()).toBeDisabled();
      expect(editMinutes()).toBeDisabled();
      expect(editNote()).toBeDisabled();
      expect(editNote()).toHaveValue('Morning run x');
      expect(inEdit().queryByRole('button', { name: 'Cancel' })).toBeNull();
      expect(inEdit().queryByRole('button', { name: /^Save Changes/ })).toBeNull();
      expect(within(actions()).getAllByRole('button')).toHaveLength(1);
      await waitFor(() => expect(lockedClose()).toHaveFocus());
      expect(inEdit().queryByText(TEXTS.weekFinalized)).toBeNull();
      expect(inEdit().queryByText(TEXTS.staleTitle)).toBeNull();
      expect(inEdit().queryByText(TEXTS.saveFailed)).toBeNull();
      expect(patchCalls(fetchMock)).toHaveLength(1);
    },
  );

  it('shows the reloaded values in the locked dialog when the re-read row is finalized (AC-2, AC-3)', async () => {
    const harness = await ready({ patch: stale });
    source.rows = [editRow(1, { version: 5, note: 'Changed elsewhere', weekFinalized: true })];
    await save(harness);

    expect(await inEdit().findByText(TEXTS.lockedTitle)).toBeVisible();
    expect(editNote()).toHaveValue('Changed elsewhere');
    expect(editNote()).toBeDisabled();
    await waitFor(() => expect(lockedClose()).toHaveFocus());
  });

  it('hides a visible cross-week line when it locks (AC-3, C6)', async () => {
    const harness = await ready({ patch: refused('goal_archived') });
    await pick(harness, DEC_9);
    await waitFor(() => expect(crossWeekLine()).toHaveTextContent(CROSS_WEEK));

    await save(harness);

    await inEdit().findByText(TEXTS.lockedTitle);
    expect(crossWeekLine()).toBeEmptyDOMElement();
  });

  it.each([
    ['Close', (h: LiveHarness) => h.user.click(lockedClose())],
    ['Escape', (h: LiveHarness) => h.user.keyboard('{Escape}')],
    ['an outside click', (h: LiveHarness) => h.user.click(document.body)],
    ['the title-row close control', (h: LiveHarness) => h.user.click(titleClose())],
  ])(
    'closes at once on %s with no Unsaved Changes question, even with typed changes (AC-3, C3)',
    async (_name, close) => {
      const harness = await locked(refused('goal_archived'));
      expect(unload()).toBe(false);

      await close(harness);

      expect(unsaved()).toBeNull();
      await gone();
    },
  );

  it('returns the focus to the opener when it still exists (AC-3)', async () => {
    const harness = await locked(refused('goal_archived'));

    await harness.user.click(lockedClose());

    await gone();
    await waitFor(() => expect(editButton(0)).toHaveFocus());
  });

  it('returns the focus to the page title when the opener is gone with the row (AC-3)', async () => {
    const harness = await locked(finalized, { weekFinalized: true });

    await harness.user.click(lockedClose());

    await gone();
    await waitFor(() => expect(title()).toHaveFocus());
  });

  it('keeps the focus trap: Tab stays inside, outside content is hidden and an outside focus is pulled back (AC-3, pattern 12)', async () => {
    const harness = await locked(refused('goal_archived'));

    await harness.user.tab();
    await harness.user.tab({ shift: true });
    expect(editDialog()).toContainElement(document.activeElement as HTMLElement);
    const outside = screen.getByRole('link', { name: 'Outside link', hidden: true });
    expect(outside.closest('[aria-hidden="true"]')).not.toBeNull();
    expect(editDialog().closest('[aria-hidden="true"]')).toBeNull();
    act(() => outside.focus());
    await waitFor(() =>
      expect(editDialog()).toContainElement(document.activeElement as HTMLElement),
    );
  });
});

describe('a deleted contribution (US-04-13-web AC-4)', () => {
  it.each([
    ['a 404 contribution_not_found', missing, [editRow(2)]],
    ['a stale_write whose re-read no longer has the row', stale, [editRow(2)]],
  ])(
    'after %s: closes with no question, refreshes the list, focuses the page title and toasts (AC-4)',
    async (_name, patch, rows) => {
      const harness = await ready({ patch });
      source.rows = rows;
      await harness.user.type(editNote(), ' x');
      const reads = listCalls(fetchMock).length;

      await save(harness);

      await gone();
      expect(unsaved()).toBeNull();
      expect(patchCalls(fetchMock)).toHaveLength(1);
      await waitFor(() => expect(listCalls(fetchMock).length).toBeGreaterThan(reads));
      await waitFor(() => expect(title()).toHaveFocus());
      expect(editButton(0)).not.toHaveFocus();
      expect(showErrorToast).toHaveBeenCalledTimes(1);
      expect(showErrorToast).toHaveBeenCalledWith(
        expect.objectContaining({ tone: 'destructive', title: TEXTS.deleted }),
      );
    },
  );

  it('toasts in Ukrainian for a Ukrainian page (AC-4)', async () => {
    const harness = await ready({ patch: missing }, 'uk');
    source.rows = [editRow(2)];

    await harness.user.click(screen.getByRole('button', { name: /^Зберегти зміни/ }));

    await gone();
    expect(showErrorToast).toHaveBeenCalledWith(
      expect.objectContaining({ tone: 'destructive', title: TEXTS.deletedUk }),
    );
  });
});

describe('a refused Date of a week_finalized save (US-04-13-web AC-5)', () => {
  it.each([
    ['an open row of the re-read', () => [editRow(1, { version: 5 })]],
    ['a row absent from the list the page shows (A1)', () => [editRow(2)]],
  ])(
    'shows "Week finalized" under Date, keeps values, focuses Date and keeps Save when the re-read has %s (AC-5)',
    async (_name, rows) => {
      const harness = await ready({ patch: finalized });
      source.rows = rows();
      await harness.user.type(editNote(), ' x');

      await save(harness);

      expect(await inEdit().findByText(TEXTS.weekFinalized)).toBeVisible();
      expect(editDate()).toHaveAttribute('aria-invalid', 'true');
      await waitFor(() => expect(editDate()).toHaveFocus());
      expect(editNote()).toHaveValue('Morning run x');
      expect(saveButton()).toBeEnabled();
      expect(screen.queryByRole('alert')).toBeNull();
      expect(editDialog()).toBeVisible();
      expect(showErrorToast).not.toHaveBeenCalled();
    },
  );
});

describe('the notices above the actions (US-04-13-web AC-6)', () => {
  it('orders the cross-week line, then the one banner, then the actions (AC-6)', async () => {
    const harness = await ready({ patch: stale });
    source.rows = [editRow(1, { version: 5, date: '2026-12-04' })];
    await save(harness);
    const banner = await inEdit().findByRole('alert');

    await pick(harness, DEC_9);

    await waitFor(() => expect(crossWeekLine()).toHaveTextContent(CROSS_WEEK));
    const follows = (a: Element, b: Element) =>
      Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
    expect(follows(crossWeekLine(), banner)).toBe(true);
    expect(follows(banner, actions())).toBe(true);
    expect(inEdit().getAllByRole('alert')).toHaveLength(1);
  });

  it('keeps the stale and the save-failed banners exclusive, and a new submit clears them (AC-6, D-04-28)', async () => {
    const harness = await ready({
      patch: [stale, () => bff(500, { code: 'unexpected' }), () => bff(200, { id: 'c-1' })],
    });
    source.rows = [editRow(1, { version: 5 })];
    await save(harness);
    await inEdit().findByText(TEXTS.staleTitle);

    await save(harness);

    expect(await inEdit().findByText(TEXTS.saveFailed)).toBeVisible();
    expect(inEdit().queryByText(TEXTS.staleTitle)).toBeNull();
    expect(inEdit().getAllByRole('alert')).toHaveLength(1);

    await save(harness);

    await gone();
  });
});

describe('the day-total warning after a conflict or a lock (US-04-18-web AC-4)', () => {
  const reads = () =>
    totalCalls(fetchMock).map(([input]) => new URL(String(input), 'http://localhost'));
  /** The other entries of every day: 23 h, so the stored 2 h 30 min is over 24 h. */
  const total = () => bff(200, { totalMinutes: 1380, count: 1 });

  it('shows no warning once the entry is locked, though the day is still over 24 h (AC-4)', async () => {
    const harness = await ready({ patch: refused('goal_archived'), total });
    await waitFor(() => expect(editDayTotal()).not.toBeEmptyDOMElement());
    await harness.user.type(editNote(), ' x');

    await save(harness);

    await inEdit().findByText(TEXTS.lockedTitle);
    expect(editDayTotal()).toBeEmptyDOMElement();
    expect(inEdit().queryByText(/adds up to/)).toBeNull();
  });

  it('follows the reloaded Duration after a stale_write, still reading with the entry id (AC-4)', async () => {
    const harness = await ready({ patch: stale, total });
    await waitFor(() => expect(editDayTotal()).toHaveTextContent('25 h 30 min'));
    source.rows = [editRow(1, { version: 5, durationMinutes: 45 })];
    await harness.user.type(editNote(), ' x');

    await save(harness);

    await inEdit().findByText(TEXTS.staleTitle);
    await waitFor(() => expect(editDayTotal()).toBeEmptyDOMElement());
    expect(reads().every((url) => url.searchParams.get('excludeId') === 'c-1')).toBe(true);
  });

  it('follows the reloaded Date after a stale_write: the new day is read with the same excludeId (AC-4)', async () => {
    const harness = await ready({
      patch: stale,
      total: (url) =>
        bff(200, {
          totalMinutes: url.searchParams.get('from') === '2026-12-09' ? 1400 : 0,
          count: 1,
        }),
    });
    await waitFor(() => expect(totalCalls(fetchMock).length).toBeGreaterThan(0));
    expect(editDayTotal()).toBeEmptyDOMElement();
    source.rows = [editRow(1, { version: 5, date: '2026-12-09' })];
    await harness.user.type(editNote(), ' x');

    await save(harness);

    await inEdit().findByText(TEXTS.staleTitle);
    await waitFor(() => expect(editDayTotal()).toHaveTextContent('25 h 50 min'));
    const moved = reads().filter((url) => url.searchParams.get('from') === '2026-12-09');
    expect(moved.length).toBeGreaterThan(0);
    expect(moved.every((url) => url.searchParams.get('excludeId') === 'c-1')).toBe(true);
  });
});

describe('a save refused because the Goal was completed (US-05-17-web AC-2, AC-5, D-05-16, C1)', () => {
  const COMPLETED_TEXT =
    'Its goal was completed. Reopen the goal to change this contribution. Your changes were not saved.';
  const COMPLETED_TEXT_UK =
    'Його ціль виконано. Відкрийте ціль знову, щоб змінити цей внесок. Ваші зміни не збережено.';
  const completedGoal = { goal: { ...editRow().goal, completed: true } };

  async function lockedWith(patch: () => Response, change?: Partial<EditRow>) {
    const harness = await ready({ patch });
    if (change) source.rows = [editRow(1, { version: 5, ...change })];
    await harness.user.type(editNote(), ' x');
    await save(harness);
    await inEdit().findByText(TEXTS.lockedTitle);
    return harness;
  }

  it('after a 409 goal_completed: one warning with the Completed text, disabled fields, only Close focused, no toast (AC-2)', async () => {
    await lockedWith(refused('goal_completed'));

    expect(inEdit().getAllByRole('alert')).toHaveLength(1);
    expect(inEdit().getByRole('alert')).toHaveTextContent(COMPLETED_TEXT);
    expect(inEdit().queryByText(TEXTS.lockedText)).toBeNull();
    expect(editDate()).toBeDisabled();
    expect(editHours()).toBeDisabled();
    expect(editMinutes()).toBeDisabled();
    expect(editNote()).toBeDisabled();
    expect(editNote()).toHaveValue('Morning run x');
    expect(inEdit().queryByRole('button', { name: /^Save Changes/ })).toBeNull();
    expect(within(actions()).getAllByRole('button')).toHaveLength(1);
    await waitFor(() => expect(lockedClose()).toHaveFocus());
    expect(inEdit().queryByText(TEXTS.saveFailed)).toBeNull();
    expect(showErrorToast).not.toHaveBeenCalled();
    expect(patchCalls(fetchMock)).toHaveLength(1);
  });

  it('words the refusal in uk (AC-2)', async () => {
    const harness = await ready({ patch: refused('goal_completed') }, 'uk');
    await harness.user.type(editNote('uk'), ' x');

    await save(harness, 'uk');

    expect(await inEdit('uk').findByRole('alert')).toHaveTextContent(COMPLETED_TEXT_UK);
  });

  it.each([
    ['a stale_write', stale],
    ['a week_finalized date refusal', finalized],
  ] as const)(
    'after %s whose re-read row is only Completed: the Completed text (AC-5)',
    async (_name, patch) => {
      await lockedWith(patch, completedGoal);

      expect(inEdit().getByRole('alert')).toHaveTextContent(COMPLETED_TEXT);
      expect(editNote()).toBeDisabled();
    },
  );

  it.each([
    ['a stale_write', stale],
    ['a week_finalized date refusal', finalized],
  ] as const)(
    "after %s whose re-read row is finalized and also Completed: today's text (AC-5)",
    async (_name, patch) => {
      await lockedWith(patch, { weekFinalized: true, ...completedGoal });

      expect(inEdit().getByRole('alert')).toHaveTextContent(TEXTS.lockedText);
      expect(inEdit().queryByText(COMPLETED_TEXT)).toBeNull();
    },
  );

  it("keeps today's text after a goal_archived refusal (AC-2)", async () => {
    await lockedWith(refused('goal_archived'));

    expect(inEdit().getByRole('alert')).toHaveTextContent(TEXTS.lockedText);
  });
});
