import { act, screen, waitFor, within } from '@testing-library/react';
import { formatCalendarDate, formatDuration, type Locale } from '@/features/i18n';
import { bff } from '@/test/contribution-form-harness';
import {
  editDate,
  editDayTotal,
  editDialog,
  editHours,
  editMinutes,
  editNote,
  editRow,
  fixedGoal,
  fixedProject,
  inEdit,
  openEdit,
  patchBody,
  patchCalls,
  renderEdit,
  routeUpdate,
  saveButton,
  totalCalls,
} from '@/test/edit-contribution-harness';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

const fetchMock = vi.fn<typeof fetch>();

beforeEach(async () => {
  // A dialog left open by the previous test reports its close-autofocus in a timeout after cleanup.
  await new Promise((resolve) => setTimeout(resolve));
  fetchMock.mockReset();
  routeUpdate(fetchMock);
  vi.stubGlobal('fetch', fetchMock);
  window.history.replaceState({}, '', '/en/contributions');
  vi.spyOn(window.history, 'back').mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const isDisabled = (el: HTMLElement) =>
  el.matches(':disabled') || el.closest('[aria-disabled="true"]') !== null;
const day = (name: RegExp) => screen.findByRole('button', { name });

describe('Edit dialog content (US-04-07-web AC-2)', () => {
  it.each([
    ['en', 'Edit Contribution', 'Save Changes', "A contribution's goal can't be changed."],
    ['uk', 'Редагувати внесок', 'Зберегти зміни', 'Ціль внеску змінити не можна.'],
  ] as const)(
    'is a modal dialog titled %s with the %s submit and the goal hint, and no Goal control (AC-2, CON-AC-24)',
    async (locale, title, submit, hint) => {
      const harness = renderEdit({ locale });

      await openEdit(harness, 0, locale);

      expect(editDialog(locale)).toHaveAttribute('aria-modal', 'true');
      expect(within(editDialog(locale)).getByRole('heading', { name: title })).toBeVisible();
      expect(saveButton(locale)).toHaveTextContent(submit);
      expect(inEdit(locale).getByText(hint)).toBeVisible();
      expect(inEdit(locale).queryByRole('combobox')).toBeNull();
    },
  );

  it('shows the Goal name in its box and the Project in its own group, neither a Tab stop (AC-2, US-04-24-web AC-1)', async () => {
    const harness = renderEdit({
      rows: [
        editRow(1, {
          goal: { id: editRow().goal.id, name: 'Run 5k', archived: false, completed: false },
        }),
      ],
    });

    await openEdit(harness);

    expect(fixedGoal()).toHaveTextContent('Run 5k');
    expect(fixedGoal()).not.toHaveTextContent('Health Plan');
    expect(fixedGoal()).toHaveAttribute('tabindex', '-1');
    expect(fixedProject()).toHaveTextContent('Health Plan');
    expect(fixedProject()).not.toHaveAttribute('tabindex');
    expect(inEdit().queryByText(/completed/i)).toBeNull();
  });

  it('puts the Project group directly above the Goal group (US-04-24-web AC-1)', async () => {
    const harness = renderEdit();

    await openEdit(harness);

    const order = fixedProject().compareDocumentPosition(fixedGoal());
    expect(order & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it.each([
    ['en', 'Project'],
    ['uk', 'Проєкт'],
  ] as const)(
    'labels the %s Project group "%s" with a decorative icon, no hint and nothing focusable (US-04-24-web AC-3)',
    async (locale, label) => {
      const harness = renderEdit({ locale });

      await openEdit(harness, 0, locale);

      const box = fixedProject(locale);
      expect(box).toHaveAccessibleName(label);
      expect(box.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
      expect(box).not.toHaveAttribute('aria-describedby');
      expect(within(box).queryByRole('combobox')).toBeNull();
      expect(within(box).queryByRole('textbox')).toBeNull();
      expect(within(box).queryByRole('button')).toBeNull();
      expect(box).toHaveTextContent(/^Health Plan$/);
    },
  );

  it('sends exactly the Edit save keys and no Project name (US-04-24-web AC-1)', async () => {
    const harness = renderEdit();
    await openEdit(harness);
    await harness.user.clear(editNote());
    await harness.user.type(editNote(), 'Changed');

    await harness.user.click(saveButton());

    await waitFor(() => expect(patchCalls(fetchMock)).toHaveLength(1));
    expect(Object.keys(patchBody(fetchMock)).sort()).toEqual(
      ['date', 'durationMinutes', 'note', 'version'].sort(),
    );
    expect(JSON.stringify(patchBody(fetchMock))).not.toContain('Health Plan');
  });

  it('starts the focus on the Date field (AC-2, R6)', async () => {
    const harness = renderEdit();

    await openEdit(harness);

    await waitFor(() => expect(editDate()).toHaveFocus());
  });

  it('prefills Date, Hours, Minutes and Note from the stored values (AC-2, CON-AC-23)', async () => {
    const harness = renderEdit({ rows: [editRow(1, { date: '2026-12-03', note: 'Morning run' })] });

    await openEdit(harness);

    expect(editDate()).toHaveTextContent('Dec 3, 2026');
    expect(editHours()).toHaveValue('2');
    expect(editMinutes()).toHaveValue('30');
    expect(editNote()).toHaveValue('Morning run');
  });

  it.each([
    [120, '2', '00'],
    [5, '0', '05'],
    [1440, '24', '00'],
  ])(
    'splits %d stored minutes into Hours %j and Minutes %j (AC-2)',
    async (minutes, hours, rest) => {
      const harness = renderEdit({ rows: [editRow(1, { durationMinutes: minutes })] });

      await openEdit(harness);

      expect(editHours()).toHaveValue(hours);
      expect(editMinutes()).toHaveValue(rest);
    },
  );

  it('shows an empty Note for a null Note (AC-2)', async () => {
    const harness = renderEdit({ rows: [editRow(1, { note: null })] });

    await openEdit(harness);

    expect(editNote()).toHaveValue('');
  });

  it('shows the Date in Ukrainian in the uk page (AC-2, ADR-020)', async () => {
    const harness = renderEdit({ locale: 'uk' });

    await openEdit(harness, 0, 'uk');

    expect(editDate('uk')).toHaveTextContent('3 груд. 2026 р.');
  });
});

describe('Edit dialog Date and day total (US-04-07-web AC-2)', () => {
  it('limits the Date picker to the api today: today is chosen, tomorrow is dimmed (AC-2, D-04-16)', async () => {
    const harness = renderEdit();
    await openEdit(harness);

    await harness.user.click(editDate());

    expect(isDisabled(await day(/December 10, 2026/))).toBe(false);
    expect(isDisabled(await day(/December 11, 2026/))).toBe(true);
  });

  it('sets no lower limit: a stored old Date opens on its month with its days enabled (AC-2, D-04-21)', async () => {
    const harness = renderEdit({ rows: [editRow(1, { date: '2025-06-15' })] });
    await openEdit(harness);

    await harness.user.click(editDate());

    expect(isDisabled(await day(/June 1, 2025/))).toBe(false);
    expect(isDisabled(await day(/June 30, 2025/))).toBe(false);
  });

  it('reads the day total with the entry as excludeId and shows no warning for an invalid Duration (AC-1, AC-2, D-04-13)', async () => {
    routeUpdate(fetchMock, { total: () => bff(200, { totalMinutes: 0, count: 0 }) });
    const harness = renderEdit({ rows: [editRow(1, { durationMinutes: 1440 })] });
    await openEdit(harness);

    await harness.user.clear(editHours());
    await harness.user.type(editHours(), '24');
    await harness.user.type(editMinutes(), '5');

    await waitFor(() => expect(totalCalls(fetchMock).length).toBeGreaterThan(0));
    const url = new URL(String(totalCalls(fetchMock)[0]?.[0]), 'http://localhost');
    expect(url.searchParams.get('excludeId')).toBe('c-1');
    expect(editDayTotal()).toBeEmptyDOMElement();
    expect(patchCalls(fetchMock)).toHaveLength(0);
  });
});

describe('Edit dialog daily total warning (US-04-18-web AC-1 to AC-5)', () => {
  const sentence = (locale: Locale, date: string, minutes: number) =>
    locale === 'en'
      ? `With this entry, ${formatCalendarDate(locale, date)} adds up to ${formatDuration(locale, minutes)} — more than 24 hours. You can still save it.`
      : `Із цим записом за ${formatCalendarDate(locale, date)} набирається ${formatDuration(locale, minutes)} — це більше ніж 24 години. Зберегти його все одно можна.`;
  const plain = (text: string | null) => (text ?? '').replace(/\s/g, ' ');
  /** The other entries of the day (the stored one left out by `excludeId`): 23 h. */
  const OTHERS = 1380;
  const others = (minutes: number) => () => bff(200, { totalMinutes: minutes, count: 1 });

  it.each(['en', 'uk'] as const)(
    'shows the %s warning in a status above the actions as soon as the dialog opens over 24 h, with no submit (AC-1)',
    async (locale) => {
      routeUpdate(fetchMock, { total: others(OTHERS) });
      const harness = renderEdit({ locale });

      await openEdit(harness, 0, locale);

      await waitFor(() =>
        expect(plain(editDayTotal(locale).textContent)).toBe(
          plain(sentence(locale, '2026-12-03', OTHERS + 150)),
        ),
      );
      const actions = inEdit(locale).getAllByRole('button').at(-1) as HTMLElement;
      expect(
        editDayTotal(locale).compareDocumentPosition(actions) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
      expect(patchCalls(fetchMock)).toHaveLength(0);
      const url = new URL(String(totalCalls(fetchMock)[0]?.[0]), 'http://localhost');
      expect(Object.fromEntries(url.searchParams)).toEqual({
        from: '2026-12-03',
        to: '2026-12-03',
        excludeId: 'c-1',
      });
    },
  );

  it('keeps Save enabled and saves with the warning shown (AC-2)', async () => {
    routeUpdate(fetchMock, { total: others(OTHERS) });
    const harness = renderEdit();
    await openEdit(harness);
    await waitFor(() => expect(editDayTotal()).not.toBeEmptyDOMElement());

    expect(saveButton()).toBeEnabled();
    await harness.user.click(saveButton());

    await waitFor(() => expect(patchCalls(fetchMock)).toHaveLength(1));
  });

  it('removes the warning when Hours drop the day to 24 h or less and brings it back above (AC-2)', async () => {
    routeUpdate(fetchMock, { total: others(OTHERS) });
    const harness = renderEdit();
    await openEdit(harness);
    await waitFor(() => expect(editDayTotal()).not.toBeEmptyDOMElement());

    await harness.user.clear(editHours());
    await harness.user.type(editHours(), '1');
    await harness.user.clear(editMinutes());
    await waitFor(() => expect(editDayTotal()).toBeEmptyDOMElement());

    await harness.user.type(editMinutes(), '1');
    await waitFor(() =>
      expect(plain(editDayTotal().textContent)).toBe(plain(sentence('en', '2026-12-03', 1441))),
    );
  });

  it('never adds the stored Duration on top of the entered one (AC-2)', async () => {
    routeUpdate(fetchMock, { total: others(1290) });
    const harness = renderEdit({ rows: [editRow(1, { durationMinutes: 600 })] });
    await openEdit(harness);

    await harness.user.clear(editHours());
    await harness.user.type(editHours(), '2');
    await harness.user.clear(editMinutes());
    await harness.user.type(editMinutes(), '30');

    await waitFor(() => expect(totalCalls(fetchMock).length).toBeGreaterThan(0));
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve));
    });
    expect(editDayTotal()).toBeEmptyDOMElement();
  });

  it('reads the new Date with excludeId when the Date moves (AC-2)', async () => {
    routeUpdate(fetchMock, { total: others(0) });
    const harness = renderEdit();
    await openEdit(harness);
    await waitFor(() => expect(totalCalls(fetchMock).length).toBeGreaterThan(0));

    await harness.user.click(editDate());
    await harness.user.click(await day(/December 9, 2026/));

    await waitFor(() => {
      const reads = totalCalls(fetchMock).map(([input]) => new URL(String(input), 'http://x'));
      expect(reads.some((url) => url.searchParams.get('from') === '2026-12-09')).toBe(true);
      expect(reads.every((url) => url.searchParams.get('excludeId') === 'c-1')).toBe(true);
    });
  });

  it.each([
    ['a 500', () => bff(500, { code: 'unexpected' })],
    ['a 400', () => bff(400, { code: 'validation_failed' })],
    ['a malformed 200', () => bff(200, { totalMinutes: 'x' })],
    ['a 401 session_expired', () => bff(401, { code: 'session_expired' })],
    ['a network error', () => Promise.reject(new TypeError('network'))],
  ])('shows no warning for %s, does not redirect and still saves (AC-3)', async (_name, answer) => {
    routeUpdate(fetchMock, { total: answer });
    const harness = renderEdit();
    await openEdit(harness);
    await waitFor(() => expect(totalCalls(fetchMock).length).toBeGreaterThan(0));
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve));
    });

    expect(editDayTotal()).toBeEmptyDOMElement();
    expect(window.location.pathname).toBe('/en/contributions');
    await harness.user.click(saveButton());
    await waitFor(() => expect(patchCalls(fetchMock)).toHaveLength(1));
  });

  it('shows no warning while the total is still loading (AC-3)', async () => {
    routeUpdate(fetchMock, { total: () => new Promise<Response>(() => {}) });
    const harness = renderEdit();

    await openEdit(harness);

    expect(editDayTotal()).toBeEmptyDOMElement();
    expect(saveButton()).toBeEnabled();
  });

  it('shows the warning before the save-failed banner when a save fails unexpectedly (AC-5)', async () => {
    routeUpdate(fetchMock, {
      total: others(OTHERS),
      patch: () => bff(500, { code: 'unexpected' }),
    });
    const harness = renderEdit();
    await openEdit(harness);
    await waitFor(() => expect(editDayTotal()).not.toBeEmptyDOMElement());

    await harness.user.click(saveButton());

    const banner = await inEdit().findByRole('alert');
    expect(banner).toHaveTextContent("Couldn't save the contribution. Try again.");
    expect(editDayTotal()).not.toBeEmptyDOMElement();
    expect(
      editDayTotal().compareDocumentPosition(banner) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });
});

describe('Edit dialog focus and modality (US-04-07-web AC-2, AC-6, pattern 12)', () => {
  it('wraps Tab and Shift+Tab inside the dialog (AC-2)', async () => {
    const harness = renderEdit();
    await openEdit(harness);
    await waitFor(() => expect(editDate()).toHaveFocus());

    await harness.user.tab({ shift: true });
    expect(inEdit().getByRole('button', { name: 'Close' })).toHaveFocus();
    await harness.user.tab({ shift: true });
    expect(saveButton()).toHaveFocus();
    await harness.user.tab();
    expect(inEdit().getByRole('button', { name: 'Close' })).toHaveFocus();
  });

  it('hides the page from assistive technology while the dialog is not hidden (AC-2)', async () => {
    const harness = renderEdit();
    await openEdit(harness);

    await waitFor(() =>
      expect(
        screen
          .getByRole('link', { name: 'Outside link', hidden: true })
          .closest('[aria-hidden="true"]'),
      ).not.toBeNull(),
    );
    expect(editDialog().closest('[aria-hidden="true"]')).toBeNull();
    expect(screen.queryByRole('link', { name: 'Outside link' })).toBeNull();
  });

  it('pulls the focus back inside when an outside control is focused (AC-2)', async () => {
    const harness = renderEdit();
    await openEdit(harness);
    await waitFor(() => expect(editDate()).toHaveFocus());
    const outside = screen.getByRole('link', { name: 'Outside link', hidden: true });

    act(() => outside.focus());

    await waitFor(() =>
      expect(editDialog()).toContainElement(document.activeElement as HTMLElement),
    );
  });
});
