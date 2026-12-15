import { act, screen, waitFor, within } from '@testing-library/react';
import { showErrorToast } from '@/components/ui/error-toast';
import { formatCalendarRange, type Locale } from '@/features/i18n';
import {
  editButton,
  editButtons,
  editDate,
  editDialog,
  editHours,
  editMinutes,
  editNote,
  fixedGoal,
  fixedProject,
  inEdit,
  save,
  saveButton,
} from '@/test/edit-contribution-harness';
import {
  bff,
  editRow,
  GOAL_EDIT_PAGE_TITLE,
  renderGoalEdit,
  rowReads,
  routeGoalEdit,
  saveBody,
  saveCalls,
  sectionTotalReads,
  type EditRow,
  type GoalEditSource,
} from '@/test/goal-edit-harness';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock('@/components/ui/error-toast', () => ({
  showErrorToast: vi.fn(),
  dismissErrorToast: vi.fn(),
}));

const fetchMock = vi.fn<typeof fetch>();
let source: GoalEditSource;

const TEXT = {
  staleTitle: {
    en: 'This contribution was changed somewhere else',
    uk: 'Цей внесок змінили в іншому місці',
  },
  staleText: 'The form now shows the latest saved values. Make your changes again and save.',
  lockedTitle: 'This contribution can no longer be changed',
  lockedText:
    'Its week was finalized, or its goal or project was archived. Your changes were not saved.',
  completedText:
    'Its goal was completed. Reopen the goal to change this contribution. Your changes were not saved.',
  completedTextUk:
    'Його ціль виконано. Відкрийте ціль знову, щоб змінити цей внесок. Ваші зміни не збережено.',
  saveFailed: "Couldn't save the contribution. Try again.",
  weekFinalized: 'The week of this date is finalized. Choose a date in an open week.',
  future: 'Future dates are not allowed.',
  notActive: 'The goal was not active on this date.',
  deleted: 'This contribution was deleted somewhere else.',
  total: 'Total time: 2 h 55 min · 2 contributions',
};
const FROM = formatCalendarRange('en', '2026-11-30', '2026-12-06');
const TO = formatCalendarRange('en', '2026-12-07', '2026-12-13');
const CROSS_WEEK = `This moves the contribution from the week of ${FROM} to the week of ${TO}. It can be saved while both weeks are open.`;

const stale = () => bff(409, { code: 'stale_write' });
const refused = (code: string) => () => bff(409, { code });
const dateRefused = (status: number, code: string) => () =>
  bff(status, { code, fieldErrors: { date: [code] } });
const titleOf = () => screen.getByRole('heading', { name: GOAL_EDIT_PAGE_TITLE, hidden: true });
const gone = () => waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
const unsaved = () => screen.queryByRole('dialog', { name: 'Unsaved changes' });
const actions = () => editDialog().querySelector('.form-actions') as HTMLElement;
const lockedClose = () => within(actions()).getByRole('button', { name: 'Close' });
const titleClose = () =>
  inEdit()
    .getAllByRole('button', { name: 'Close' })
    .find((button) => !actions().contains(button)) as HTMLElement;
const crossWeekLine = () => inEdit().getAllByRole('status').at(-1) as HTMLElement;
const section = (locale: Locale = 'en') =>
  within(screen.getByRole('region', { name: locale === 'en' ? 'Contributions' : 'Внески' }));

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
  vi.spyOn(window.history, 'back').mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function ready(patch?: Parameters<typeof routeGoalEdit>[2], locale: Locale = 'en') {
  routeGoalEdit(fetchMock, source, patch);
  const harness = renderGoalEdit({ locale });
  await screen.findAllByRole('button', { name: locale === 'en' ? /^Edit:/ : /^Редагувати:/ });
  return harness;
}
async function open(harness: Awaited<ReturnType<typeof ready>>, index = 0, locale?: Locale) {
  await harness.user.click(editButton(index, locale));
  return editDialog(locale);
}
async function openAndType(harness: Awaited<ReturnType<typeof ready>>, text = ' x') {
  await open(harness);
  await harness.user.type(editNote(), text);
}
async function pick(harness: Awaited<ReturnType<typeof ready>>, name: RegExp) {
  await harness.user.click(editDate());
  await harness.user.click(await screen.findByRole('button', { name }));
}

describe('Edit from Goal Details: the dialog (US-05-19-web AC-1, AC-2)', () => {
  it.each(['en', 'uk'] as const)(
    'opens the list Edit dialog prefilled, the Goal and Project as text, focus on Date, in %s (AC-1, AC-2)',
    async (locale) => {
      const harness = await ready(undefined, locale);

      const dialog = await open(harness, 0, locale);

      expect(dialog).toBeVisible();
      expect(editHours(locale)).toHaveValue('2');
      expect(editMinutes(locale)).toHaveValue('30');
      expect(editNote(locale)).toHaveValue('Morning run');
      expect(fixedGoal(locale)).toHaveTextContent('Run');
      expect(fixedProject(locale)).toHaveTextContent('Health Plan');
      expect(within(fixedGoal(locale)).queryByRole('combobox')).toBeNull();
      await waitFor(() => expect(editDate(locale)).toHaveFocus());
      expect(saveCalls(fetchMock)).toHaveLength(0);
    },
  );

  it('opens on the row it was activated on (AC-2)', async () => {
    const harness = await ready();

    await open(harness, 1);

    expect(editHours()).toHaveValue('0');
    expect(editMinutes()).toHaveValue('45');
  });

  it('keeps Tab inside, hides the page and pulls an outside focus back (AC-2, pattern 12)', async () => {
    const harness = await ready();
    await open(harness);

    for (let step = 0; step < 12; step += 1) {
      await harness.user.tab();
      expect(editDialog()).toContainElement(document.activeElement as HTMLElement);
    }
    for (let step = 0; step < 4; step += 1) {
      await harness.user.tab({ shift: true });
      expect(editDialog()).toContainElement(document.activeElement as HTMLElement);
    }
    const outside = screen.getByRole('link', { name: 'Outside link', hidden: true });
    expect(outside.closest('[aria-hidden="true"]')).not.toBeNull();
    expect(editDialog().closest('[aria-hidden="true"]')).toBeNull();
    act(() => outside.focus());
    await waitFor(() =>
      expect(editDialog()).toContainElement(document.activeElement as HTMLElement),
    );
  });

  it.each([
    ['Escape', (h: Awaited<ReturnType<typeof ready>>) => h.user.keyboard('{Escape}')],
    ['an outside click', (h: Awaited<ReturnType<typeof ready>>) => h.user.click(document.body)],
    ['the close control', (h: Awaited<ReturnType<typeof ready>>) => h.user.click(titleClose())],
  ])(
    'asks Unsaved Changes on %s with changed values, on this page (AC-2)',
    async (_name, close) => {
      const harness = await ready();
      await openAndType(harness);

      await close(harness);

      expect(await screen.findByRole('dialog', { name: 'Unsaved changes' })).toBeVisible();
      expect(saveCalls(fetchMock)).toHaveLength(0);
    },
  );

  it('closes Cancel with changed values without a question, focus back on that row Edit (AC-2)', async () => {
    const harness = await ready();
    await open(harness, 1);
    await harness.user.type(editNote(), ' x');

    await harness.user.click(inEdit().getByRole('button', { name: 'Cancel' }));

    await gone();
    expect(unsaved()).toBeNull();
    await waitFor(() => expect(editButton(1)).toHaveFocus());
    expect(saveCalls(fetchMock)).toHaveLength(0);
  });

  it('shows the cross-week line when the Date moves to another week (AC-2)', async () => {
    const harness = await ready();
    await open(harness);

    await pick(harness, /December 9, 2026/);

    await waitFor(() => expect(crossWeekLine()).toHaveTextContent(CROSS_WEEK));
  });
});

describe('Edit from Goal Details: save (US-05-19-web AC-3)', () => {
  it('sends one PATCH with the version, closes with no toast and re-reads the total, count and rows (AC-3)', async () => {
    const harness = await ready();
    await open(harness);
    await harness.user.clear(editMinutes());
    await harness.user.type(editMinutes(), '10');
    source.rows = [editRow(1, { version: 5, durationMinutes: 130 }), source.rows[1] as EditRow];
    source.total = { totalMinutes: 175, count: 2 };
    const reads = rowReads(fetchMock).length;
    const totals = sectionTotalReads(fetchMock).length;

    await save(harness);

    await gone();
    expect(saveCalls(fetchMock)).toHaveLength(1);
    expect((saveCalls(fetchMock)[0] as [string])[0]).toBe('/api/contributions/c-1');
    expect(saveBody(fetchMock)).toMatchObject({ version: 4, durationMinutes: 130 });
    expect(rowReads(fetchMock).length).toBeGreaterThan(reads);
    expect(sectionTotalReads(fetchMock).length).toBeGreaterThan(totals);
    expect(
      section().getByText(
        (_, element) => element?.tagName === 'P' && /Total time:/.test(element.textContent),
      ),
    ).toHaveTextContent(TEXT.total);
    expect(section().getAllByText('2 h 10 min').length).toBeGreaterThan(0);
    expect(showErrorToast).not.toHaveBeenCalled();
    expect(screen.queryByRole('alert')).toBeNull();
    await waitFor(() => expect(editButton(0)).toHaveFocus());
  });

  it('moves the focus to the page title when the saved row is no longer among the five (AC-3)', async () => {
    const harness = await ready();
    await openAndType(harness);
    source.rows = [editRow(2, { durationMinutes: 45, date: '2026-12-02' })];
    source.total = { totalMinutes: 45, count: 1 };

    await save(harness);

    await gone();
    await waitFor(() => expect(editButtons()).toHaveLength(1));
    await waitFor(() => expect(titleOf()).toHaveFocus());
    expect(showErrorToast).not.toHaveBeenCalled();
  });
});

describe('Edit from Goal Details: a refused save (US-05-19-web AC-4)', () => {
  it.each([
    ['date_in_future', 422, TEXT.future],
    ['goal_not_active_on_date', 422, TEXT.notActive],
  ] as const)(
    'shows the %s message under Date, keeps the input (AC-4)',
    async (code, status, text) => {
      const harness = await ready({ patch: dateRefused(status, code) });
      await openAndType(harness);

      await save(harness);

      expect(await inEdit().findByText(text)).toBeVisible();
      expect(editDate()).toHaveAttribute('aria-invalid', 'true');
      expect(editNote()).toHaveValue('Morning run x');
      expect(saveButton()).toBeEnabled();
      expect(saveCalls(fetchMock)).toHaveLength(1);
      expect(showErrorToast).not.toHaveBeenCalled();
    },
  );

  it('shows week_finalized under Date while the re-read row is not finalized (AC-4)', async () => {
    const harness = await ready({ patch: dateRefused(409, 'week_finalized') });
    await openAndType(harness);

    await save(harness);

    expect(await inEdit().findByText(TEXT.weekFinalized)).toBeVisible();
    expect(editDate()).toHaveAttribute('aria-invalid', 'true');
    expect(editNote()).toHaveValue('Morning run x');
    expect(screen.queryByRole('alert')).toBeNull();
    expect(saveCalls(fetchMock)).toHaveLength(1);
  });

  it.each([
    ['week_finalized with the re-read row finalized', dateRefused(409, 'week_finalized'), true],
    ['project_archived', refused('project_archived'), false],
    ['goal_archived', refused('goal_archived'), false],
  ] as const)(
    'locks the dialog on %s: one warning, disabled fields, Close only (AC-4)',
    async (_name, patch, finalized) => {
      const harness = await ready({ patch });
      await openAndType(harness);
      if (finalized) source.rows = [editRow(1, { version: 5, weekFinalized: true }), editRow(2)];

      await save(harness);

      expect(await inEdit().findByText(TEXT.lockedTitle)).toBeVisible();
      expect(inEdit().getAllByRole('alert')).toHaveLength(1);
      expect(inEdit().getByRole('alert')).toHaveTextContent(TEXT.lockedText);
      expect(editNote()).toBeDisabled();
      expect(editNote()).toHaveValue('Morning run x');
      expect(within(actions()).getAllByRole('button')).toHaveLength(1);
      await waitFor(() => expect(lockedClose()).toHaveFocus());
      expect(saveCalls(fetchMock)).toHaveLength(1);
      expect(showErrorToast).not.toHaveBeenCalled();
    },
  );

  it.each(['en', 'uk'] as const)(
    'locks the dialog on goal_completed with the text naming Reopen in %s (AC-4)',
    async (locale) => {
      const harness = await ready({ patch: refused('goal_completed') }, locale);
      await open(harness, 0, locale);
      await harness.user.type(editNote(locale), ' x');

      await save(harness, locale);

      expect(await inEdit(locale).findByRole('alert')).toHaveTextContent(
        locale === 'en' ? TEXT.completedText : TEXT.completedTextUk,
      );
      expect(editNote(locale)).toBeDisabled();
    },
  );

  it('closes on 404 contribution_not_found, focuses the page title and toasts it was deleted (AC-4)', async () => {
    const harness = await ready({ patch: () => bff(404, { code: 'contribution_not_found' }) });
    await openAndType(harness);
    source.rows = [editRow(2)];
    source.total = { totalMinutes: 45, count: 1 };

    await save(harness);

    await gone();
    expect(unsaved()).toBeNull();
    await waitFor(() => expect(titleOf()).toHaveFocus());
    expect(saveCalls(fetchMock)).toHaveLength(1);
    expect(showErrorToast).toHaveBeenCalledTimes(1);
    expect(showErrorToast).toHaveBeenCalledWith(
      expect.objectContaining({ tone: 'destructive', title: TEXT.deleted }),
    );
  });

  it.each([
    ['a 500', () => bff(500, { code: 'unexpected' })],
    ['a timeout', () => Promise.reject(new Error('timeout'))],
  ])(
    'shows the save-failed banner after %s, keeps the input, retries nothing (AC-4)',
    async (_name, patch) => {
      const harness = await ready({ patch });
      await openAndType(harness);

      await save(harness);

      expect(await inEdit().findByRole('alert')).toHaveTextContent(TEXT.saveFailed);
      expect(editNote()).toHaveValue('Morning run x');
      expect(editDialog()).toBeVisible();
      await waitFor(() => expect(saveButton()).toHaveFocus());
      const reads = rowReads(fetchMock).length;
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(rowReads(fetchMock).length).toBe(reads);
      expect(saveCalls(fetchMock)).toHaveLength(1);
      expect(showErrorToast).not.toHaveBeenCalled();
    },
  );
});

describe('Edit from Goal Details: 409 stale_write with the row in the five (US-05-19-web AC-5)', () => {
  it('stays open with the re-read values and the banner, then sends the re-read version next (AC-5)', async () => {
    const harness = await ready({ patch: [stale, () => bff(200, { id: 'c-1' })] });
    await open(harness);
    source.rows = [
      editRow(1, { version: 5, note: 'Changed elsewhere', durationMinutes: 45 }),
      editRow(2),
    ];
    await harness.user.clear(editNote());
    await harness.user.type(editNote(), 'Mine');

    await save(harness);

    const banner = await inEdit().findByRole('alert');
    expect(banner).toHaveTextContent(TEXT.staleTitle.en);
    expect(banner).toHaveTextContent(TEXT.staleText);
    expect(editDialog()).toBeVisible();
    expect(editNote()).toHaveValue('Changed elsewhere');
    expect(editMinutes()).toHaveValue('45');
    expect(saveCalls(fetchMock)).toHaveLength(1);
    expect(unsaved()).toBeNull();
    expect(showErrorToast).not.toHaveBeenCalled();

    await save(harness);

    await gone();
    expect(saveCalls(fetchMock)).toHaveLength(2);
    expect(saveBody(fetchMock, 1)).toMatchObject({ version: 5, note: 'Changed elsewhere' });
  });

  it('locks with the usual text when the re-read row is finalized (AC-5)', async () => {
    const harness = await ready({ patch: stale });
    await openAndType(harness);
    source.rows = [editRow(1, { version: 5, weekFinalized: true }), editRow(2)];

    await save(harness);

    expect(await inEdit().findByText(TEXT.lockedTitle)).toBeVisible();
    expect(inEdit().getByRole('alert')).toHaveTextContent(TEXT.lockedText);
    expect(editNote()).toBeDisabled();
  });

  it('locks with the Completed text when Completed is the only reason of the re-read row (AC-5)', async () => {
    const harness = await ready({ patch: stale });
    await openAndType(harness);
    source.rows = [
      editRow(1, { version: 5, goal: { ...editRow(1).goal, completed: true } }),
      editRow(2),
    ];

    await save(harness);

    expect(await inEdit().findByRole('alert')).toHaveTextContent(TEXT.completedText);
    expect(editNote()).toBeDisabled();
  });

  it.each([
    ['the same version', () => undefined],
    [
      'a failed re-read',
      () => {
        source.readFails = true;
      },
    ],
  ])('shows the save-failed banner with the input kept after %s (AC-5)', async (_name, arrange) => {
    const harness = await ready({ patch: stale });
    await openAndType(harness);
    arrange();

    await save(harness);

    expect(await inEdit().findByRole('alert')).toHaveTextContent(TEXT.saveFailed);
    expect(inEdit().queryByText(TEXT.staleTitle.en)).toBeNull();
    expect(editNote()).toHaveValue('Morning run x');
    expect(editDialog()).toBeVisible();
    expect(saveCalls(fetchMock)).toHaveLength(1);
    expect(showErrorToast).not.toHaveBeenCalled();
  });
});

describe('Edit from Goal Details: 409 stale_write with the row left the five (US-05-19-web AC-6, C1)', () => {
  it.each(['en', 'uk'] as const)(
    'closes with no question, focuses the page title and toasts the stale title once, one PATCH, in %s (AC-6)',
    async (locale) => {
      const harness = await ready({ patch: stale }, locale);
      await open(harness, 0, locale);
      await harness.user.type(editNote(locale), ' x');
      source.rows = [editRow(2, { durationMinutes: 45, date: '2026-12-02' })];
      source.total = { totalMinutes: 45, count: 1 };

      await save(harness, locale);

      await gone();
      expect(unsaved()).toBeNull();
      await waitFor(() => expect(titleOf()).toHaveFocus());
      expect(saveCalls(fetchMock)).toHaveLength(1);
      expect(showErrorToast).toHaveBeenCalledTimes(1);
      expect(showErrorToast).toHaveBeenCalledWith({
        tone: 'destructive',
        title: TEXT.staleTitle[locale],
      });
    },
  );

  it('does not offer the deleted-elsewhere toast and keeps Edit and Delete of the other row (AC-6)', async () => {
    const harness = await ready({ patch: stale });
    await openAndType(harness);
    source.rows = [editRow(2)];
    source.total = { totalMinutes: 45, count: 1 };

    await save(harness);

    await gone();
    expect(showErrorToast).not.toHaveBeenCalledWith(
      expect.objectContaining({ title: TEXT.deleted }),
    );
    await waitFor(() => expect(editButtons()).toHaveLength(1));
  });
});
