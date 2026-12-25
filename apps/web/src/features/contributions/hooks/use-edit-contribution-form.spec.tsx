// The hook is driven through the dialog it serves: its return shape is not fixed by the plan, its
// observable behaviour (requests, outcomes, focus, guard) is.
import { act, screen, waitFor } from '@testing-library/react';
import { toast } from 'sonner';
import { showErrorToast } from '@/components/ui/error-toast';
import { getDashboardSaves } from '@/lib/utils/dashboard-save-store';
import { bff, fails } from '@/test/contribution-form-harness';
import {
  editButton,
  editDate,
  editDialog,
  editHours,
  editDayTotal,
  editMinutes,
  editNote,
  editRow,
  inEdit,
  openEdit,
  patchBody as patchBodyOf,
  patchCalls,
  renderEdit,
  routeUpdate,
  save,
  saveButton,
  totalCalls,
  type EditHarness,
} from '@/test/edit-contribution-harness';

const refresh = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh, push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock('@/components/ui/error-toast', () => ({
  showErrorToast: vi.fn(),
  dismissErrorToast: vi.fn(),
}));
vi.mock('sonner', () => ({
  toast: Object.assign(vi.fn(), {
    success: vi.fn(),
    error: vi.fn(),
    message: vi.fn(),
    dismiss: vi.fn(),
  }),
}));

const fetchMock = vi.fn<typeof fetch>();
const locationReplace = vi.fn();
const originalLocation = window.location;
const TEXTS = {
  saveFailed: "Couldn't save the contribution. Try again.",
  weekFinalized: 'The week of this date is finalized. Choose a date in an open week.',
  notActive: 'The goal was not active on this date.',
  future: 'Future dates are not allowed.',
  tooLong: 'This value is too long.',
  duration: 'Enter a duration from 1 minute to 24 hours.',
  unsaved: 'You have changes that are not saved. If you close this form, they will be lost.',
};

beforeEach(async () => {
  // A dialog left open by the previous test reports its close-autofocus in a timeout after cleanup.
  await new Promise((resolve) => setTimeout(resolve));
  vi.clearAllMocks();
  fetchMock.mockReset();
  routeUpdate(fetchMock);
  refresh.mockReset();
  locationReplace.mockReset();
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

const patchBody = (call = 0) => patchBodyOf(fetchMock, call);
const patchWith = (status: number, body?: unknown) =>
  routeUpdate(fetchMock, { patch: () => bff(status, body) });
const noToast = () => {
  expect(showErrorToast).not.toHaveBeenCalled();
  expect(toast).not.toHaveBeenCalled();
  expect(toast.success).not.toHaveBeenCalled();
  expect(toast.error).not.toHaveBeenCalled();
};
const invalidated = (harness: EditHarness) =>
  harness.invalidate.mock.calls.some(
    ([filters]) =>
      JSON.stringify((filters as { queryKey?: unknown }).queryKey) === '["contributions"]',
  );
const unsaved = () => screen.queryByRole('dialog', { name: 'Unsaved changes' });
const stay = () => screen.getByRole('button', { name: 'Stay on Page' });
const discard = () => screen.getByRole('button', { name: 'Discard Changes' });
const closeControl = () => inEdit().getByRole('button', { name: 'Close' });
const cancel = () => inEdit().getByRole('button', { name: 'Cancel' });
const gone = () => waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
const unload = () => {
  const event = new Event('beforeunload', { cancelable: true });
  window.dispatchEvent(event);
  return event.defaultPrevented;
};

async function ready(row = editRow(1)) {
  const harness = renderEdit({ rows: [row] });
  await openEdit(harness);
  return harness;
}

describe('a valid save (US-04-07-web AC-3)', () => {
  it('patches exactly date, durationMinutes, note and the row version once, closes, re-reads, shows no notification and returns the focus to the row (AC-3, CON-AC-25)', async () => {
    const harness = await ready();
    await harness.user.clear(editNote());
    await harness.user.type(editNote(), ' Ran far ');

    await save(harness);

    await gone();
    expect(patchCalls(fetchMock)).toHaveLength(1);
    const [url, init] = patchCalls(fetchMock)[0] as [string, RequestInit];
    expect(url).toBe('/api/contributions/c-1');
    expect(init.method).toBe('PATCH');
    expect(patchBody()).toEqual({
      date: '2026-12-03',
      durationMinutes: 150,
      note: 'Ran far',
      version: 4,
    });
    expect(invalidated(harness)).toBe(true);
    expect(refresh).not.toHaveBeenCalled();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();
    noToast();
    expect(unsaved()).toBeNull();
    await waitFor(() => expect(editButton()).toHaveFocus());
  });

  it('sends a blank Note as null and the typed Hours and Minutes as minutes (AC-3)', async () => {
    const harness = await ready();
    await harness.user.clear(editNote());
    await harness.user.clear(editHours());
    await harness.user.type(editHours(), '1');
    await harness.user.clear(editMinutes());
    await harness.user.type(editMinutes(), '5');

    await save(harness);

    await waitFor(() => expect(patchCalls(fetchMock)).toHaveLength(1));
    expect(patchBody()).toMatchObject({ note: null, durationMinutes: 65 });
  });

  it('sends the version of the row it opened, never a goalId or a requestId (AC-3, D-04-03)', async () => {
    const harness = await ready(editRow(1, { version: 11 }));

    await save(harness);

    await waitFor(() => expect(patchCalls(fetchMock)).toHaveLength(1));
    expect(patchBody()).toMatchObject({ version: 11 });
    expect(Object.keys(patchBody()).sort()).toEqual(['date', 'durationMinutes', 'note', 'version']);
  });

  it('submits by Ctrl+Enter and sends nothing twice for a double submit while the first is pending (AC-3, AC-6)', async () => {
    let finish: (response: Response) => void = () => {};
    routeUpdate(fetchMock, { patch: () => new Promise<Response>((resolve) => (finish = resolve)) });
    const harness = await ready();

    await harness.user.click(editNote());
    await harness.user.keyboard('{Control>}{Enter}{/Control}');
    await waitFor(() => expect(patchCalls(fetchMock)).toHaveLength(1));
    await save(harness);
    await harness.user.keyboard('{Control>}{Enter}{/Control}');

    expect(patchCalls(fetchMock)).toHaveLength(1);
    await act(async () => finish(bff(200, { id: 'c-1' })));
    await gone();
  });

  it('shows Save Changes loading and ignores Escape, an outside click, the close control and Cancel while the save runs (AC-3)', async () => {
    let finish: (response: Response) => void = () => {};
    routeUpdate(fetchMock, { patch: () => new Promise<Response>((resolve) => (finish = resolve)) });
    const harness = await ready();
    await harness.user.type(editNote(), 'x');

    await save(harness);
    await waitFor(() => expect(patchCalls(fetchMock)).toHaveLength(1));
    expect(saveButton()).toHaveAttribute('aria-busy', 'true');
    await harness.user.keyboard('{Escape}');
    await harness.user.click(document.body);
    await harness.user.click(closeControl());
    await harness.user.click(cancel());

    expect(editDialog()).toBeVisible();
    expect(unsaved()).toBeNull();
    expect(patchCalls(fetchMock)).toHaveLength(1);
    await act(async () => finish(bff(200, { id: 'c-1' })));
    await gone();
  });

  it('reads the day total with the entry as excludeId and still saves a 24-hour entry that is alone in its day (AC-2, AC-3)', async () => {
    const harness = await ready(editRow(1, { durationMinutes: 1440 }));

    await save(harness);

    await gone();
    expect(patchCalls(fetchMock)).toHaveLength(1);
    expect(totalCalls(fetchMock).length).toBeGreaterThan(0);
    const url = new URL(String(totalCalls(fetchMock)[0]?.[0]), 'http://localhost');
    expect(url.searchParams.get('excludeId')).toBe('c-1');
  });
});

describe('the day-total warning of the form (US-04-18-web AC-1 to AC-4)', () => {
  const others = (minutes: number) => () => bff(200, { totalMinutes: minutes, count: 1 });
  const ENTRY_MINUTES = 150;

  async function over(row = editRow(1), totalMinutes = 1380) {
    routeUpdate(fetchMock, { total: others(totalMinutes) });
    const harness = renderEdit({ rows: [row] });
    await openEdit(harness);
    return harness;
  }

  it('gives the warning at once on opening when the prefilled values make the day over 24 h (AC-1)', async () => {
    await over();

    await waitFor(() => expect(editDayTotal()).toHaveTextContent('25 h 30 min'));
    expect(patchCalls(fetchMock)).toHaveLength(0);
    const url = new URL(String(totalCalls(fetchMock)[0]?.[0]), 'http://localhost');
    expect(Object.fromEntries(url.searchParams)).toEqual({
      from: '2026-12-03',
      to: '2026-12-03',
      excludeId: 'c-1',
    });
  });

  it('counts the entered Duration with the other entries, never the stored one: 1290 + 150 is within 24 h (AC-2)', async () => {
    const harness = await over(editRow(1, { durationMinutes: 600 }), 1290);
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

  it('removes the warning when Hours drop the day to 24 h or less, and when the Duration turns invalid (AC-2)', async () => {
    const harness = await over();
    await waitFor(() => expect(editDayTotal()).not.toBeEmptyDOMElement());

    await harness.user.clear(editHours());
    await harness.user.type(editHours(), '1');
    await harness.user.clear(editMinutes());
    await waitFor(() => expect(editDayTotal()).toBeEmptyDOMElement());

    await harness.user.type(editMinutes(), '1');
    await waitFor(() => expect(editDayTotal()).toHaveTextContent('24 h 1 min'));
    await harness.user.clear(editHours());
    await harness.user.clear(editMinutes());
    await waitFor(() => expect(editDayTotal()).toBeEmptyDOMElement());
  });

  it('reads the Date it moves to with the same excludeId (AC-2)', async () => {
    const harness = await over(editRow(1), 0);
    await waitFor(() => expect(totalCalls(fetchMock).length).toBeGreaterThan(0));

    await harness.user.click(editDate());
    await harness.user.click(await screen.findByRole('button', { name: /December 9, 2026/ }));

    await waitFor(() => {
      const reads = totalCalls(fetchMock).map(([input]) => new URL(String(input), 'http://x'));
      expect(reads.some((url) => url.searchParams.get('from') === '2026-12-09')).toBe(true);
      expect(reads.every((url) => url.searchParams.get('excludeId') === 'c-1')).toBe(true);
    });
  });

  it('saves with the warning shown and sends only the four fields (AC-2)', async () => {
    const harness = await over();
    await waitFor(() => expect(editDayTotal()).not.toBeEmptyDOMElement());

    await save(harness);

    await gone();
    expect(patchBody()).toEqual({
      date: '2026-12-03',
      durationMinutes: ENTRY_MINUTES,
      note: 'Morning run',
      version: 4,
    });
  });

  it.each([
    ['a 500', () => bff(500, { code: 'unexpected' })],
    ['a 400', () => bff(400, { code: 'validation_failed' })],
    ['a malformed 200', () => bff(200, { totalMinutes: 'x' })],
    ['a 401 session_expired', () => bff(401, { code: 'session_expired' })],
    ['a 401 session_invalid', () => bff(401, { code: 'session_invalid' })],
    ['a network error', () => Promise.reject(new TypeError('network'))],
  ])(
    'gives no warning for %s, never redirects and the save works (AC-3)',
    async (_name, answer) => {
      routeUpdate(fetchMock, { total: answer });
      const harness = renderEdit({ rows: [editRow(1)] });
      await openEdit(harness);
      await waitFor(() => expect(totalCalls(fetchMock).length).toBeGreaterThan(0));
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve));
      });

      expect(editDayTotal()).toBeEmptyDOMElement();
      await save(harness);

      await gone();
      expect(locationReplace).not.toHaveBeenCalled();
      expect(patchCalls(fetchMock)).toHaveLength(1);
    },
  );
});

describe('a refused Date (US-04-07-web AC-4)', () => {
  it.each([
    [409, 'week_finalized', TEXTS.weekFinalized],
    [422, 'goal_not_active_on_date', TEXTS.notActive],
    [422, 'date_in_future', TEXTS.future],
  ])(
    'shows the %d %s message under Date, focuses Date, keeps the values, shows no banner and re-reads (AC-4, CON-AC-20, C1)',
    async (status, code, text) => {
      patchWith(status, { code, fieldErrors: { date: [code] } });
      const harness = await ready();

      await save(harness);

      expect(await inEdit().findByText(text)).toBeVisible();
      expect(editDate()).toHaveAttribute('aria-invalid', 'true');
      await waitFor(() => expect(editDate()).toHaveFocus());
      expect(editHours()).toHaveValue('2');
      expect(editMinutes()).toHaveValue('30');
      expect(editNote()).toHaveValue('Morning run');
      expect(screen.queryByRole('alert')).toBeNull();
      noToast();
      expect(invalidated(harness)).toBe(true);
      expect(refresh).not.toHaveBeenCalled();
    },
  );

  it('removes the Date message when another Date is chosen (AC-4)', async () => {
    patchWith(409, { code: 'week_finalized', fieldErrors: { date: ['week_finalized'] } });
    const harness = await ready();
    await save(harness);
    await inEdit().findByText(TEXTS.weekFinalized);

    await harness.user.click(editDate());
    await harness.user.click(await screen.findByRole('button', { name: /December 9, 2026/ }));

    await waitFor(() => expect(inEdit().queryByText(TEXTS.weekFinalized)).toBeNull());
  });

  it('sends the next Save with the same version after a refused Date (AC-4, A1)', async () => {
    routeUpdate(fetchMock, {
      patch: [
        () => bff(409, { code: 'week_finalized', fieldErrors: { date: ['week_finalized'] } }),
        () => bff(200, { id: 'c-1' }),
      ],
    });
    const harness = await ready();
    await save(harness);
    await inEdit().findByText(TEXTS.weekFinalized);

    await save(harness);

    await gone();
    expect(patchCalls(fetchMock)).toHaveLength(2);
    expect(patchBody(1).version).toBe(patchBody(0).version);
  });
});

describe('other outcomes (US-04-07-web AC-4)', () => {
  it('shows a 400 on Duration under Duration and a 400 on Note under Note, without a banner (AC-4)', async () => {
    patchWith(400, {
      code: 'validation_failed',
      fieldErrors: { durationMinutes: ['duration_range'], note: ['max_length'] },
    });
    const harness = await ready();

    await save(harness);

    expect(await inEdit().findByText(TEXTS.duration)).toBeVisible();
    expect(inEdit().getByText(TEXTS.tooLong)).toBeVisible();
    expect(editHours()).toHaveAttribute('aria-invalid', 'true');
    expect(editNote()).toHaveAttribute('aria-invalid', 'true');
    expect(screen.queryByRole('alert')).toBeNull();
    noToast();
    expect(invalidated(harness)).toBe(true);
  });

  it.each([
    ['a 403 forbidden', () => patchWith(403, { code: 'forbidden' })],
    ['a 500', () => patchWith(500, { code: 'unexpected' })],
    ['an unknown code', () => patchWith(422, { code: 'whatever' })],
    [
      'a version error',
      () => patchWith(400, { code: 'validation_failed', fieldErrors: { version: ['min'] } }),
    ],
    [
      'a timeout',
      () => routeUpdate(fetchMock, { patch: fails(new DOMException('slow', 'TimeoutError')) }),
    ],
    ['a network error', () => routeUpdate(fetchMock, { patch: fails(new TypeError('network')) })],
  ])(
    'shows the destructive banner inside the dialog for %s, no toast, values kept, focus on Save, re-reads and sends nothing again (AC-4, D-04-27)',
    async (_name, arrange) => {
      arrange();
      const harness = await ready();

      await save(harness);

      const banner = await inEdit().findByRole('alert');
      expect(banner).toHaveTextContent(TEXTS.saveFailed);
      expect(editDialog()).toContainElement(banner);
      expect(
        banner.compareDocumentPosition(saveButton()) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
      expect(editHours()).toHaveValue('2');
      expect(editNote()).toHaveValue('Morning run');
      await waitFor(() => expect(saveButton()).toHaveFocus());
      expect(saveButton()).toBeEnabled();
      noToast();
      expect(invalidated(harness)).toBe(true);
      expect(patchCalls(fetchMock)).toHaveLength(1);
      expect(refresh).not.toHaveBeenCalled();
    },
  );

  it('sends the same version again on the next Save after a banner failure, and closes on success (AC-4, A1)', async () => {
    routeUpdate(fetchMock, {
      patch: [() => bff(500, { code: 'unexpected' }), () => bff(200, { id: 'c-1' })],
    });
    const harness = await ready(editRow(1, { version: 7 }));
    await save(harness);
    await inEdit().findByRole('alert');

    await save(harness);

    await gone();
    expect(patchCalls(fetchMock)).toHaveLength(2);
    expect(patchBody(1)).toEqual(patchBody(0));
    expect(patchBody(1).version).toBe(7);
  });

  it('clears the banner at the next submit (AC-4)', async () => {
    let finish: (response: Response) => void = () => {};
    routeUpdate(fetchMock, {
      patch: [
        () => bff(500, { code: 'unexpected' }),
        () => new Promise<Response>((resolve) => (finish = resolve)),
      ],
    });
    const harness = await ready();
    await save(harness);
    await inEdit().findByRole('alert');

    await save(harness);

    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
    await act(async () => finish(bff(200, { id: 'c-1' })));
  });

  it('sends nothing for a client-invalid Duration and focuses Hours with the Duration message (AC-4)', async () => {
    const harness = await ready();
    await harness.user.clear(editHours());
    await harness.user.clear(editMinutes());

    await save(harness);

    expect(await inEdit().findByText(TEXTS.duration)).toBeVisible();
    await waitFor(() => expect(editHours()).toHaveFocus());
    expect(patchCalls(fetchMock)).toHaveLength(0);
  });

  it('sends nothing for a Note over 500 and focuses Note with its message; editing the Note clears it (AC-4)', async () => {
    const harness = await ready();
    await harness.user.clear(editNote());
    await harness.user.click(editNote());
    await harness.user.paste('a'.repeat(501));

    await save(harness);

    expect(await inEdit().findByText(TEXTS.tooLong)).toBeVisible();
    await waitFor(() => expect(editNote()).toHaveFocus());
    expect(patchCalls(fetchMock)).toHaveLength(0);
    await harness.user.type(editNote(), 'b');
    await waitFor(() => expect(inEdit().queryByText(TEXTS.tooLong)).toBeNull());
  });
});

describe('an ended session (US-04-07-web AC-5)', () => {
  it.each(['session_expired', 'session_invalid', 'session_missing'])(
    'replaces the page after a 401 %s, disarms the guard first, shows no error and does not re-read (AC-5)',
    async (code) => {
      patchWith(401, { code });
      const harness = await ready();
      await harness.user.type(editNote(), 'x');

      await save(harness);

      await waitFor(() => expect(locationReplace).toHaveBeenCalledTimes(1));
      expect(locationReplace.mock.calls[0]?.[0]).toEqual(expect.any(String));
      expect(screen.queryByRole('alert')).toBeNull();
      noToast();
      expect(inEdit().queryByText(TEXTS.saveFailed)).toBeNull();
      expect(unload()).toBe(false);
      expect(invalidated(harness)).toBe(false);
    },
  );
});

describe('leaving the dialog (US-04-07-web AC-6)', () => {
  it('closes unchanged values by Escape, an outside click and the close control without a question and returns the focus to the row (AC-6)', async () => {
    const harness = renderEdit();
    for (const close of [
      () => harness.user.keyboard('{Escape}'),
      () => harness.user.click(document.body),
      () => harness.user.click(closeControl()),
    ]) {
      await openEdit(harness);
      await close();
      await gone();
      expect(unsaved()).toBeNull();
      await waitFor(() => expect(editButton()).toHaveFocus());
    }
  });

  it.each([
    ['Escape', (h: EditHarness) => h.user.keyboard('{Escape}')],
    ['an outside click', (h: EditHarness) => h.user.click(document.body)],
    ['the close control', (h: EditHarness) => h.user.click(closeControl())],
  ])(
    'asks Stay on Page / Discard Changes when changed values are closed by %s (AC-6)',
    async (_name, close) => {
      const harness = await ready();
      await harness.user.type(editNote(), 'x');

      await close(harness);

      const question = await screen.findByRole('dialog', { name: 'Unsaved changes' });
      expect(question).toHaveAccessibleDescription(TEXTS.unsaved);
      expect(stay()).toBeVisible();
      expect(discard()).toBeVisible();
    },
  );

  it.each([
    ['Hours', (h: EditHarness) => h.user.type(editHours(), '1')],
    [
      'Minutes',
      async (h: EditHarness) => {
        await h.user.clear(editMinutes());
        await h.user.type(editMinutes(), '5');
      },
    ],
    ['the Note', (h: EditHarness) => h.user.type(editNote(), 'x')],
    ['a space added to the Note (raw text)', (h: EditHarness) => h.user.type(editNote(), ' ')],
    [
      'the Date',
      async (h: EditHarness) => {
        await h.user.click(editDate());
        await h.user.click(await screen.findByRole('button', { name: /December 9, 2026/ }));
      },
    ],
  ])('counts %s as a change (AC-6)', async (_name, change) => {
    const harness = await ready();
    await change(harness);

    await harness.user.keyboard('{Escape}');

    expect(await screen.findByRole('dialog', { name: 'Unsaved changes' })).toBeVisible();
  });

  it('counts values typed and then restored as unchanged (AC-6)', async () => {
    const harness = await ready();
    await harness.user.type(editNote(), 'x');
    await harness.user.type(editNote(), '{Backspace}');

    await harness.user.keyboard('{Escape}');

    await gone();
    expect(unsaved()).toBeNull();
  });

  it('Stay returns the focus into the form and keeps the values; Discard closes and the next opening shows the stored values again (AC-6)', async () => {
    const harness = await ready();
    await harness.user.type(editNote(), 'x');
    await harness.user.keyboard('{Escape}');
    await screen.findByRole('dialog', { name: 'Unsaved changes' });

    await harness.user.click(stay());

    await waitFor(() => expect(unsaved()).toBeNull());
    await waitFor(() =>
      expect(editDialog()).toContainElement(document.activeElement as HTMLElement),
    );
    expect(editNote()).toHaveValue('Morning runx');
    await harness.user.keyboard('{Escape}');
    await screen.findByRole('dialog', { name: 'Unsaved changes' });
    await harness.user.click(discard());
    await gone();
    await openEdit(harness);
    expect(editNote()).toHaveValue('Morning run');
  });

  it('Cancel closes without a question even with changed values and returns the focus to the row (AC-6)', async () => {
    const harness = await ready();
    await harness.user.type(editNote(), 'x');

    await harness.user.click(cancel());

    await gone();
    expect(unsaved()).toBeNull();
    await waitFor(() => expect(editButton()).toHaveFocus());
  });

  it('asks on Back, and Discard closes the dialog and completes the Back (AC-6)', async () => {
    const harness = await ready();
    await harness.user.type(editNote(), 'x');

    act(() => {
      window.history.replaceState({}, '');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    await screen.findByRole('dialog', { name: 'Unsaved changes' });
    await harness.user.click(discard());

    await gone();
    expect(window.history.back).toHaveBeenCalled();
  });

  it('asks the browser to confirm a reload or tab close only while the values are changed (AC-6)', async () => {
    const harness = await ready();
    expect(unload()).toBe(false);

    await harness.user.type(editNote(), 'x');

    expect(unload()).toBe(true);
  });

  it('moves Enter from Hours to Minutes and from Minutes to Note instead of submitting (AC-6, FR-051)', async () => {
    const harness = await ready();

    await harness.user.click(editHours());
    await harness.user.keyboard('{Enter}');
    expect(editMinutes()).toHaveFocus();
    await harness.user.keyboard('{Enter}');
    expect(editNote()).toHaveFocus();

    expect(patchCalls(fetchMock)).toHaveLength(0);
  });

  it('returns the focus to the page title when the row action is gone after the save (AC-6)', async () => {
    let finish: (response: Response) => void = () => {};
    routeUpdate(fetchMock, { patch: () => new Promise<Response>((resolve) => (finish = resolve)) });
    const harness = await ready();
    await save(harness);
    harness.reread([]);
    await act(async () => finish(bff(200, { id: 'c-1' })));

    await gone();
    await waitFor(() =>
      expect(screen.getByRole('heading', { name: 'Contributions' })).toHaveFocus(),
    );
  });
});

describe('the save signal of the Dashboard (US-07-08-web AC-1, AC-2)', () => {
  it.each([
    ['an updated entry', 1, 200, { id: 'c-1' }],
    ['a refusal', 0, 409, { code: 'week_finalized', fieldErrors: { date: ['week_finalized'] } }],
    ['a failure', 0, 500, { code: 'unexpected' }],
    ['an entry already deleted', 0, 404, { code: 'contribution_not_found' }],
  ])('raises it for %s %i times', async (_name, raised, status, body) => {
    patchWith(status, body);
    const harness = await ready();
    const before = getDashboardSaves();

    await save(harness);

    await waitFor(() => expect(invalidated(harness)).toBe(true));
    expect(getDashboardSaves() - before).toBe(raised);
  });
});
