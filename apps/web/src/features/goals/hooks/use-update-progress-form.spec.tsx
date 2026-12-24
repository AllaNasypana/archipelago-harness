import { QueryClient, QueryClientProvider, type DefaultOptions } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ChangeEvent, ReactNode, RefObject } from 'react';
import { getMessages, I18nProvider } from '@/features/i18n';
import { getDashboardSaves } from '@/lib/utils/dashboard-save-store';
import { GOAL_LIST_QUERY_KEY } from '@/lib/utils/goal-list-query-key';
import { FormDialogContext, type FormDialogValue } from '@/providers/form-dialog-context';
import { QUERY_DEFAULTS } from '@/providers/query-provider';
import { fakeLeaveGuard, guardWrapper } from '@/test/fake-leave-guard';
import { flush, goOffline, goOnline, networkDown, resetOnline, writeCalls } from '@/test/offline';
import { goalProgressEventsQueryKey } from '../utils/goal-progress-events-query';
import type { UpdateProgressGoal } from '../types';
import { useUpdateProgressForm } from './use-update-progress-form';

const refresh = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh, push: vi.fn(), replace: vi.fn() }),
}));

const fetchMock = vi.fn<typeof fetch>();
const locationReplace = vi.fn();
const originalLocation = window.location;
const bff = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status });
const goal: UpdateProgressGoal = {
  id: 'g-1',
  name: 'Run a marathon',
  projectName: 'Health Plan',
  progress: 40,
  version: 3,
  canUpdate: true,
};

function deferred<T = void>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

function renderForm({
  current = goal,
  opener,
  defaultOptions,
}: { current?: UpdateProgressGoal; opener?: HTMLElement; defaultOptions?: DefaultOptions } = {}) {
  const client = new QueryClient({ defaultOptions });
  const invalidate = vi.spyOn(client, 'invalidateQueries');
  const guard = fakeLeaveGuard();
  const dialog: FormDialogValue = {
    isOpen: true,
    close: vi.fn(),
    openerRef: { current: opener ?? null } as RefObject<HTMLElement | null>,
    handleOpenChange: vi.fn(),
    rememberOpener: vi.fn(),
    forgetOpener: vi.fn(),
  };
  const withGuard = guardWrapper(guard);
  const wrapper = ({ children }: { children: ReactNode }) => (
    <I18nProvider locale="en" messages={getMessages('en')}>
      {withGuard({
        children: (
          <QueryClientProvider client={client}>
            <FormDialogContext value={dialog}>{children}</FormDialogContext>
          </QueryClientProvider>
        ),
      })}
    </I18nProvider>
  );
  const hook = renderHook(
    (props: { goal: UpdateProgressGoal }) => useUpdateProgressForm(props.goal),
    {
      wrapper,
      initialProps: { goal: current },
    },
  );
  return { ...hook, invalidate, guard, dialog };
}
type Hook = ReturnType<typeof renderForm>;

async function enter({ result }: Pick<Hook, 'result'>, field: 'progress' | 'note', value: string) {
  await act(async () => {
    await result.current
      .register(field)
      .onChange({ target: { name: field, value }, type: 'change' });
  });
}
const submit = (hook: Pick<Hook, 'result'>) =>
  act(async () => {
    await hook.result.current.onSubmit();
  });
const bodyOf = (call = 0) =>
  JSON.parse((fetchMock.mock.calls[call]?.[1] as RequestInit).body as string) as Record<
    string,
    unknown
  >;

beforeEach(() => {
  for (const mock of [fetchMock, refresh, locationReplace]) mock.mockReset();
  fetchMock.mockImplementation(async () => bff(200, { id: 'g-1' }));
  vi.stubGlobal('fetch', fetchMock);
  Object.defineProperty(window, 'location', {
    configurable: true,
    value: { pathname: '/en/goals/g-1', search: '', replace: locationReplace },
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  Object.defineProperty(window, 'location', { configurable: true, value: originalLocation });
});

describe('useUpdateProgressForm unsaved changes (US-05-02-web AC-5, C3)', () => {
  it('arms no guard while the values equal the opening ones', () => {
    const { guard } = renderForm();

    expect(guard.arm).not.toHaveBeenCalled();
  });

  it.each([
    ['a different number', '70', '', true],
    ['an invalid text', 'abc', '', true],
    ['an empty text', '', '', true],
    ['a fraction', '40.5', '', true],
    ['040 against an opening 40', '040', '', false],
    ['the opening value typed again', '40', '', false],
    ['a Note', '40', 'Long run', true],
    ['a Note of one space', '40', ' ', true],
  ])('with %s the guard is armed: %s', async (_name, text, note, armed) => {
    const hook = renderForm();

    await enter(hook, 'progress', text);
    await enter(hook, 'note', note);

    if (armed) expect(hook.guard.arm).toHaveBeenCalledWith(expect.any(Function), 'dialog');
    else expect(hook.guard.arm).not.toHaveBeenCalled();
  });

  it('disarms again when a value moved away is moved back', async () => {
    const hook = renderForm();
    await enter(hook, 'progress', '70');
    expect(hook.guard.arm).toHaveBeenCalledTimes(1);

    await enter(hook, 'progress', '40');

    expect(hook.guard.disarm).toHaveBeenCalled();
  });

  it('closes the dialog when the guard runs its discard', async () => {
    const hook = renderForm();
    await enter(hook, 'note', 'x');

    (hook.guard.arm as ReturnType<typeof vi.fn>).mock.calls[0]?.[0]();

    expect(hook.dialog.close).toHaveBeenCalled();
  });
});

describe('useUpdateProgressForm Note counter (US-05-02-web AC-2)', () => {
  it.each([
    [0, false],
    [500, false],
    [501, true],
  ])('counts %i characters and over the limit is %s', async (length, isOver) => {
    const hook = renderForm();

    await enter(hook, 'note', 'x'.repeat(length));

    expect(hook.result.current.noteLength).toBe(length);
    expect(hook.result.current.isNoteOverLimit).toBe(isOver);
  });
});

describe('useUpdateProgressForm save (US-05-02-web AC-3)', () => {
  it('sends the parsed number, a null Note and the opening version once', async () => {
    const hook = renderForm();
    await enter(hook, 'progress', '70');

    await submit(hook);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect((fetchMock.mock.calls[0] as [string])[0]).toBe('/api/goals/g-1/progress');
    expect(bodyOf()).toEqual({ progress: 70, note: null, version: 3 });
  });

  it('sends the Note trimmed with a changed value (US-05-06-web AC-5, C1)', async () => {
    const hook = renderForm();
    await enter(hook, 'progress', '070');
    await enter(hook, 'note', '  Long run \n');

    await submit(hook);

    expect(bodyOf()).toEqual({ progress: 70, note: 'Long run', version: 3 });
  });

  it('sends a blank Note as null (US-05-06-web AC-5, C1)', async () => {
    const hook = renderForm();
    await enter(hook, 'progress', '70');
    await enter(hook, 'note', '  \n ');

    await submit(hook);

    expect(bodyOf()).toEqual({ progress: 70, note: null, version: 3 });
  });

  it('keeps the opening id, progress and version when the Goal prop is re-read (R9)', async () => {
    const hook = renderForm();
    hook.rerender({ goal: { ...goal, progress: 55, version: 4 } });
    await enter(hook, 'progress', '60');

    await submit(hook);

    expect(bodyOf()).toEqual({ progress: 60, note: null, version: 3 });
    expect((fetchMock.mock.calls[0] as [string])[0]).toBe('/api/goals/g-1/progress');
  });

  it('ignores a second press while the first is pending (ADR-016 section 6)', async () => {
    const pending = deferred<Response>();
    fetchMock.mockImplementation(() => pending.promise);
    const hook = renderForm();
    await enter(hook, 'progress', '70');

    await act(async () => {
      void hook.result.current.onSubmit();
      void hook.result.current.onSubmit();
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(hook.result.current.isBusy).toBe(true);
    await act(async () => pending.resolve(bff(200, { id: 'g-1' })));
  });

  it('invalidates the history and the Goals List and re-reads the page (ADR-019)', async () => {
    const hook = renderForm();
    await enter(hook, 'progress', '70');

    await submit(hook);

    expect(hook.invalidate).toHaveBeenCalledWith({ queryKey: goalProgressEventsQueryKey('g-1') });
    expect(hook.invalidate).toHaveBeenCalledWith({ queryKey: GOAL_LIST_QUERY_KEY });
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('closes only after the invalidation settled, staying busy meanwhile (C2)', async () => {
    const hook = renderForm();
    await enter(hook, 'progress', '70');
    const settled = deferred();
    hook.invalidate.mockImplementation(() => settled.promise);

    await act(async () => {
      void hook.result.current.onSubmit();
    });
    await waitFor(() => expect(hook.invalidate).toHaveBeenCalled());

    expect(hook.dialog.close).not.toHaveBeenCalled();
    expect(hook.result.current.isBusy).toBe(true);
    await act(async () => settled.resolve());
    await waitFor(() => expect(hook.dialog.close).toHaveBeenCalledTimes(1));
    expect(hook.result.current.isBusy).toBe(true);
  });

  it('leaves the guard before closing', async () => {
    const hook = renderForm();
    await enter(hook, 'progress', '70');

    await submit(hook);

    const left = vi.mocked(hook.guard.leave).mock.invocationCallOrder;
    const closed = vi.mocked(hook.dialog.close).mock.invocationCallOrder[0] as number;
    expect(left.some((order) => order < closed)).toBe(true);
  });

  it('forgets the opener first when it is the empty-history button (C2)', async () => {
    const opener = document.createElement('button');
    opener.setAttribute('data-empty-history', '');
    const hook = renderForm({ opener });
    await enter(hook, 'progress', '70');

    await submit(hook);

    expect(hook.dialog.forgetOpener).toHaveBeenCalledTimes(1);
    expect(vi.mocked(hook.dialog.forgetOpener).mock.invocationCallOrder[0]).toBeLessThan(
      vi.mocked(hook.dialog.close).mock.invocationCallOrder[0] as number,
    );
  });

  it('keeps the opener when it is the section button', async () => {
    const hook = renderForm({ opener: document.createElement('button') });
    await enter(hook, 'progress', '70');

    await submit(hook);

    expect(hook.dialog.forgetOpener).not.toHaveBeenCalled();
    expect(hook.dialog.close).toHaveBeenCalledTimes(1);
  });
});

describe('useUpdateProgressForm failures (US-05-02-web AC-4)', () => {
  it.each([
    ['a 500', () => bff(500, { code: 'unexpected' })],
    ['a 400', () => bff(400, { code: 'validation_failed' })],
    ['a 422', () => bff(422, { code: 'progress_locked' })],
  ])('after %s flags the failure, stays open and settles the queries', async (_name, make) => {
    fetchMock.mockImplementation(async () => make());
    const hook = renderForm();
    await enter(hook, 'progress', '70');

    await submit(hook);

    expect(hook.result.current.hasSaveFailed).toBe(true);
    expect(hook.result.current.isBusy).toBe(false);
    expect(hook.dialog.close).not.toHaveBeenCalled();
    expect(hook.invalidate).toHaveBeenCalledWith({ queryKey: goalProgressEventsQueryKey('g-1') });
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('flags a network error and lets the next press send the same version again', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('network'));
    const hook = renderForm();
    await enter(hook, 'progress', '70');
    await submit(hook);
    expect(hook.result.current.hasSaveFailed).toBe(true);

    await submit(hook);

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(bodyOf(1)).toEqual(bodyOf(0));
    expect(hook.result.current.hasSaveFailed).toBe(false);
    expect(hook.dialog.close).toHaveBeenCalledTimes(1);
  });

  it('replaces the page for a session end and does nothing else', async () => {
    fetchMock.mockImplementation(async () => bff(401, { code: 'session_expired' }));
    const hook = renderForm();
    await enter(hook, 'progress', '70');

    await submit(hook);

    expect(locationReplace).toHaveBeenCalledTimes(1);
    expect(hook.result.current.hasSaveFailed).toBe(false);
    expect(hook.dialog.close).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
    expect(hook.invalidate).not.toHaveBeenCalled();
  });
});

const PROGRESS_TEXT = 'Enter a whole number from 0 to 100.';
const TOO_LONG = 'This value is too long.';
const CONTROL = 'Remove line breaks, tabs and other control characters.';
const sliderEvent = (value: string) => ({ target: { value } }) as ChangeEvent<HTMLInputElement>;

describe('useUpdateProgressForm live check of the percent (US-05-06-web AC-1, AC-2)', () => {
  it('opens with no error, as the same value and blocked', () => {
    const { result } = renderForm();

    expect(result.current.progressError).toBeUndefined();
    expect(result.current.noteError).toBeUndefined();
    expect(result.current.isSameValue).toBe(true);
    expect(result.current.isBlocked).toBe(true);
  });

  it.each(['105', '-1', '7.5', 'abc', '1e2', ' 5', ''])(
    'shows the percent error for %j from that change on and blocks',
    async (text) => {
      const hook = renderForm();

      await enter(hook, 'progress', text);

      expect(hook.result.current.progressError).toBe(PROGRESS_TEXT);
      expect(hook.result.current.isSameValue).toBe(false);
      expect(hook.result.current.isBlocked).toBe(true);
    },
  );

  it('keeps the slider at the last valid value while the text is invalid', async () => {
    const hook = renderForm();
    await enter(hook, 'progress', '70');

    await enter(hook, 'progress', 'abc');

    expect(hook.result.current.sliderValue).toBe(70);
    expect(hook.result.current.progressError).toBe(PROGRESS_TEXT);
  });

  it('clears the error for a valid text, 040 included, and for a slider move', async () => {
    const hook = renderForm();
    await enter(hook, 'progress', 'abc');

    await enter(hook, 'progress', '040');
    expect(hook.result.current.progressError).toBeUndefined();

    await enter(hook, 'progress', '105');
    expect(hook.result.current.progressError).toBe(PROGRESS_TEXT);
    act(() => hook.result.current.handleSliderChange(sliderEvent('55')));
    expect(hook.result.current.progressError).toBeUndefined();
    expect(hook.result.current.sliderValue).toBe(55);
    expect(hook.result.current.isBlocked).toBe(false);
  });

  it.each([
    ['the opening number typed again', '40', true],
    ['040 against an opening 40', '040', true],
    ['another number', '41', false],
  ])('treats %s as same value: %s', async (_name, text, isSame) => {
    const hook = renderForm();
    await enter(hook, 'progress', '70');

    await enter(hook, 'progress', text);

    expect(hook.result.current.isSameValue).toBe(isSame);
    expect(hook.result.current.isBlocked).toBe(isSame);
  });

  it('keeps the same value with a typed Note: the Note does not change the percent', async () => {
    const hook = renderForm();

    await enter(hook, 'note', 'Long run');

    expect(hook.result.current.isSameValue).toBe(true);
    expect(hook.result.current.isBlocked).toBe(true);
  });

  it('is not blocked for a different valid value', async () => {
    const hook = renderForm();

    await enter(hook, 'progress', '70');

    expect(hook.result.current.isBlocked).toBe(false);
    expect(hook.result.current.progressError).toBeUndefined();
  });
});

describe('useUpdateProgressForm live check of the Note (US-05-06-web AC-3, C2)', () => {
  it.each([
    ['500 units', 'x'.repeat(500), undefined],
    ['500 units and trailing spaces', `${'x'.repeat(500)}   `, undefined],
    ['a tab, a line break and a CR', 'a\tb\nc\r', undefined],
    ['501 units', 'x'.repeat(501), TOO_LONG],
    ['a NUL', 'a\u0000b', CONTROL],
    ['a DEL', 'a\u007f', CONTROL],
  ])('with %s the Note error is %s', async (_name, text, error) => {
    const hook = renderForm();
    await enter(hook, 'progress', '70');

    await enter(hook, 'note', text);

    expect(hook.result.current.noteError).toBe(error);
    expect(hook.result.current.isBlocked).toBe(error !== undefined);
  });

  it('clears the Note error once the Note is corrected', async () => {
    const hook = renderForm();
    await enter(hook, 'progress', '70');
    await enter(hook, 'note', 'x'.repeat(501));
    expect(hook.result.current.noteError).toBe(TOO_LONG);

    await enter(hook, 'note', 'short');

    expect(hook.result.current.noteError).toBeUndefined();
    expect(hook.result.current.isBlocked).toBe(false);
  });

  it('counts the trimmed Note', async () => {
    const hook = renderForm();

    await enter(hook, 'note', `  ${'x'.repeat(500)}  `);

    expect(hook.result.current.noteLength).toBe(500);
    expect(hook.result.current.isNoteOverLimit).toBe(false);
  });
});

describe('useUpdateProgressForm blocked submit (US-05-06-web AC-4)', () => {
  it.each([
    ['the unchanged value', async () => undefined],
    ['the unchanged value with a Note', (hook: Hook) => enter(hook, 'note', 'Long run')],
    ['an invalid percent', (hook: Hook) => enter(hook, 'progress', 'abc')],
    [
      'a Note over 500',
      async (hook: Hook) => {
        await enter(hook, 'progress', '70');
        await enter(hook, 'note', 'x'.repeat(501));
      },
    ],
    [
      'a Note with a control character',
      async (hook: Hook) => {
        await enter(hook, 'progress', '70');
        await enter(hook, 'note', 'a\u0000b');
      },
    ],
  ])('sends nothing and changes nothing for %s', async (_name, arrange) => {
    const hook = renderForm();
    await arrange(hook);

    await submit(hook);

    expect(fetchMock).not.toHaveBeenCalled();
    expect(hook.result.current.hasSaveFailed).toBe(false);
    expect(hook.result.current.isBusy).toBe(false);
    expect(hook.dialog.close).not.toHaveBeenCalled();
    expect(hook.invalidate).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
  });

  it('keeps the failure banner as it was when a blocked press follows a failed save', async () => {
    fetchMock.mockImplementation(async () => bff(500, { code: 'unexpected' }));
    const hook = renderForm();
    await enter(hook, 'progress', '70');
    await submit(hook);
    expect(hook.result.current.hasSaveFailed).toBe(true);

    await enter(hook, 'progress', '40');
    await submit(hook);

    expect(hook.result.current.hasSaveFailed).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe('useUpdateProgressForm api field errors (US-05-06-web AC-6, C4)', () => {
  const fieldErrors = (errors: Record<string, string[]>) => async () =>
    bff(400, { code: 'validation_failed', fieldErrors: errors });

  it('shows the percent error from the api, with values kept, no banner and no resend', async () => {
    fetchMock.mockImplementation(fieldErrors({ progress: ['progress_range'] }));
    const hook = renderForm();
    await enter(hook, 'progress', '70');
    await enter(hook, 'note', 'Long run');

    await submit(hook);

    expect(hook.result.current.progressError).toBe(PROGRESS_TEXT);
    expect(hook.result.current.noteError).toBeUndefined();
    expect(hook.result.current.hasSaveFailed).toBe(false);
    expect(hook.result.current.isBusy).toBe(false);
    expect(hook.result.current.isBlocked).toBe(false);
    expect(hook.result.current.sliderValue).toBe(70);
    expect(hook.dialog.close).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['max_length', TOO_LONG],
    ['control_characters', CONTROL],
    ['a code the web does not know', 'Something went wrong. Please try again.'],
  ])('shows the Note error for the api code %s', async (code, text) => {
    fetchMock.mockImplementation(fieldErrors({ note: [code, 'is_string'] }));
    const hook = renderForm();
    await enter(hook, 'progress', '70');

    await submit(hook);

    expect(hook.result.current.noteError).toBe(text);
    expect(hook.result.current.progressError).toBeUndefined();
    expect(hook.result.current.hasSaveFailed).toBe(false);
  });

  it('shows both errors and clears each one on a change of its own field only', async () => {
    fetchMock.mockImplementation(
      fieldErrors({ progress: ['progress_range'], note: ['max_length'] }),
    );
    const hook = renderForm();
    await enter(hook, 'progress', '70');
    await submit(hook);
    expect(hook.result.current.progressError).toBe(PROGRESS_TEXT);
    expect(hook.result.current.noteError).toBe(TOO_LONG);

    await enter(hook, 'note', 'shorter');
    expect(hook.result.current.noteError).toBeUndefined();
    expect(hook.result.current.progressError).toBe(PROGRESS_TEXT);

    act(() => hook.result.current.handleSliderChange(sliderEvent('55')));
    expect(hook.result.current.progressError).toBeUndefined();
  });

  it('clears the percent error when the percent text is edited', async () => {
    fetchMock.mockImplementation(fieldErrors({ progress: ['progress_range'] }));
    const hook = renderForm();
    await enter(hook, 'progress', '70');
    await submit(hook);
    expect(hook.result.current.progressError).toBe(PROGRESS_TEXT);

    await enter(hook, 'progress', '71');

    expect(hook.result.current.progressError).toBeUndefined();
  });

  it.each([
    [
      'a 400 naming another field',
      () => bff(400, { code: 'validation_failed', fieldErrors: { version: ['min'] } }),
    ],
    ['a 422 goal_progress_unchanged', () => bff(422, { code: 'goal_progress_unchanged' })],
  ])('keeps the banner for %s', async (_name, make) => {
    fetchMock.mockImplementation(async () => make());
    const hook = renderForm();
    await enter(hook, 'progress', '70');

    await submit(hook);

    expect(hook.result.current.hasSaveFailed).toBe(true);
    expect(hook.result.current.progressError).toBeUndefined();
    expect(hook.result.current.noteError).toBeUndefined();
  });
});

describe('useUpdateProgressForm Cancel and dismiss (US-05-02-web AC-5)', () => {
  it('Cancel leaves the guard, then closes with no question', async () => {
    const hook = renderForm();
    await enter(hook, 'note', 'x');

    await act(async () => {
      await hook.result.current.handleCancel();
    });

    expect(hook.guard.leave).toHaveBeenCalled();
    expect(hook.dialog.close).toHaveBeenCalledTimes(1);
    expect(hook.guard.request).not.toHaveBeenCalled();
  });

  it('Dismiss asks through the guard and closes when the guard lets it', () => {
    const hook = renderForm();

    act(() => hook.result.current.handleDismiss());

    expect(hook.guard.request).toHaveBeenCalledTimes(1);
    expect(hook.dialog.close).not.toHaveBeenCalled();
    vi.mocked(hook.guard.request).mock.calls[0]?.[0]();
    expect(hook.dialog.close).toHaveBeenCalledTimes(1);
  });
});

/**
 * A page re-read is driven the way `useStaleEdit` specs drive it: `router.refresh()` returns a
 * promise the test holds, so the transition stays pending; the fresh Goal prop is set just before
 * it settles, as Next does (the hook starts it with `startTransition(() => router.refresh())`).
 */
const hold = () => {
  const reread = deferred();
  refresh.mockImplementationOnce(() => reread.promise);
  return reread;
};
const settle = (hook: Hook, reread: { resolve: () => void }, next?: UpdateProgressGoal) =>
  act(async () => {
    if (next) hook.rerender({ goal: next });
    reread.resolve();
  });
const fresh = (over: Partial<UpdateProgressGoal> = {}): UpdateProgressGoal => ({
  ...goal,
  progress: 55,
  version: 4,
  ...over,
});
const answer = (status: number, code: string) =>
  fetchMock.mockImplementation(async () => bff(status, { code }));
/** Presses Save without awaiting the whole outcome: the re-read after it is held by the test. */
async function press(hook: Hook) {
  await act(async () => {
    void hook.result.current.onSubmit();
  });
}
const pressed = (hook: Hook) =>
  press(hook).then(() => waitFor(() => expect(refresh).toHaveBeenCalledTimes(1)));
/** The dialog stale on version 4 at 55%, a typed 70 and a Note kept. */
async function reachStale(hook: Hook, next = fresh()) {
  answer(409, 'stale_write');
  const reread = hold();
  await enter(hook, 'progress', '70');
  await enter(hook, 'note', 'Long run');
  await pressed(hook);
  await settle(hook, reread, next);
}
const popstate = () => act(async () => void window.dispatchEvent(new PopStateEvent('popstate')));

describe('useUpdateProgressForm stale answer (US-05-03-web AC-1, R3, R6)', () => {
  it('stays busy while the page is re-read, then is stale with the re-read percentage', async () => {
    answer(409, 'stale_write');
    const reread = hold();
    const hook = renderForm();
    await enter(hook, 'progress', '70');

    await pressed(hook);

    expect(hook.result.current.isBusy).toBe(true);
    expect(hook.result.current.isStale).toBe(false);
    expect(hook.result.current.hasSaveFailed).toBe(false);
    expect(hook.guard.remarkSentinel).not.toHaveBeenCalled();
    await settle(hook, reread, fresh());
    expect(hook.result.current.isStale).toBe(true);
    expect(hook.result.current.isLocked).toBe(false);
    expect(hook.result.current.latestProgress).toBe(55);
    expect(hook.result.current.isBusy).toBe(false);
    expect(hook.result.current.hasSaveFailed).toBe(false);
    expect(hook.guard.remarkSentinel).toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('keeps the typed value and the guard armed, and invalidates the history and the Goals List', async () => {
    const hook = renderForm();
    await reachStale(hook);

    expect(hook.result.current.sliderValue).toBe(70);
    expect(hook.guard.disarm).not.toHaveBeenCalled();
    expect(hook.invalidate).toHaveBeenCalledWith({ queryKey: goalProgressEventsQueryKey('g-1') });
    expect(hook.invalidate).toHaveBeenCalledWith({ queryKey: GOAL_LIST_QUERY_KEY });
    expect(hook.dialog.close).not.toHaveBeenCalled();
  });

  it('blocks Save while stale: nothing is sent, nothing is retried', async () => {
    const hook = renderForm();
    await reachStale(hook);

    expect(hook.result.current.isBlocked).toBe(true);
    await submit(hook);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('shows the stale state when the page was already re-read before the stale answer', async () => {
    fetchMock.mockImplementationOnce(async () => bff(500, { code: 'unexpected' }));
    const hook = renderForm();
    await enter(hook, 'progress', '70');
    await submit(hook);
    hook.rerender({ goal: fresh() });
    answer(409, 'stale_write');
    const reread = hold();
    await act(async () => {});

    await press(hook);
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(2));
    await settle(hook, reread);

    expect(hook.result.current.isStale).toBe(true);
    expect(hook.result.current.latestProgress).toBe(55);
    expect(bodyOf(0).version).toBe(3);
    expect(bodyOf(1).version).toBe(3);
  });
});

describe('useUpdateProgressForm unchanged re-read (US-05-03-web AC-6, R9)', () => {
  it('shows neither state when the re-read brings the version the dialog sent', async () => {
    const hook = renderForm();

    await reachStale(hook, { ...goal });

    expect(hook.result.current.isStale).toBe(false);
    expect(hook.result.current.isLocked).toBe(false);
    expect(hook.result.current.isBusy).toBe(false);
    expect(hook.result.current.isBlocked).toBe(false);
    expect(hook.result.current.sliderValue).toBe(70);
    expect(hook.guard.remarkSentinel).toHaveBeenCalled();
    expect(hook.guard.disarm).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('lets the next press send the same version again', async () => {
    const hook = renderForm();
    await reachStale(hook, { ...goal });
    fetchMock.mockImplementation(async () => bff(200, { id: 'g-1' }));

    await submit(hook);

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(bodyOf(1)).toEqual(bodyOf(0));
  });
});

describe('useUpdateProgressForm locked (US-05-03-web AC-3, R7, R8, C3)', () => {
  it.each(['goal_completed', 'goal_archived', 'project_archived'])(
    'locks at once for a 409 %s, forgets the opener, leaves the guard and still re-reads the page',
    async (code) => {
      answer(409, code);
      const hook = renderForm();
      await enter(hook, 'progress', '70');
      vi.mocked(hook.guard.leave).mockClear();
      let leftBeforeRefresh = 0;
      refresh.mockImplementationOnce(() => {
        leftBeforeRefresh = vi.mocked(hook.guard.leave).mock.calls.length;
      });

      await submit(hook);

      expect(hook.result.current.isLocked).toBe(true);
      expect(hook.result.current.isStale).toBe(false);
      expect(hook.result.current.hasSaveFailed).toBe(false);
      expect(hook.dialog.forgetOpener).toHaveBeenCalledTimes(1);
      expect(hook.guard.disarm).toHaveBeenCalled();
      await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
      expect(leftBeforeRefresh).toBeGreaterThan(0);
      expect(hook.dialog.close).not.toHaveBeenCalled();
      expect(fetchMock).toHaveBeenCalledTimes(1);
    },
  );

  it.each([
    ['the version the dialog sent', goal.version],
    ['a newer version', 4],
  ])(
    'locks when the re-read after a stale answer finds the Goal not updatable (%s)',
    async (_n, version) => {
      const hook = renderForm();

      await reachStale(hook, fresh({ version, canUpdate: false }));

      expect(hook.result.current.isLocked).toBe(true);
      expect(hook.result.current.isStale).toBe(false);
      expect(hook.dialog.forgetOpener).toHaveBeenCalledTimes(1);
      expect(hook.guard.remarkSentinel).toHaveBeenCalled();
    },
  );

  it('sends nothing more once locked', async () => {
    answer(409, 'goal_archived');
    const hook = renderForm();
    await enter(hook, 'progress', '70');
    await submit(hook);

    await submit(hook);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(hook.result.current.isBlocked).toBe(true);
  });

  it('does not arm the guard for a locked dialog with typed values', async () => {
    answer(409, 'project_archived');
    const hook = renderForm();
    await enter(hook, 'progress', '70');
    vi.mocked(hook.guard.arm).mockClear();

    await submit(hook);
    await enter(hook, 'note', 'kept');

    expect(hook.guard.arm).not.toHaveBeenCalled();
  });
});

describe('useUpdateProgressForm Reload (US-05-03-web AC-2, R4, C2)', () => {
  it('reads the page again, with only Reload pending: Cancel still closes', async () => {
    const hook = renderForm();
    await reachStale(hook);
    const reread = hold();

    act(() => hook.result.current.handleReload());

    expect(refresh).toHaveBeenCalledTimes(2);
    expect(hook.result.current.isReloading).toBe(true);
    expect(hook.result.current.isStale).toBe(true);
    expect(hook.result.current.isBusy).toBe(false);
    await submit(hook);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await act(async () => {
      await hook.result.current.handleCancel();
    });
    expect(hook.dialog.close).toHaveBeenCalledTimes(1);
    await settle(hook, reread);
  });

  it('adopts the re-read value and version, keeps the Note and blocks the same value', async () => {
    const hook = renderForm();
    await reachStale(hook);
    const reread = hold();
    act(() => hook.result.current.handleReload());

    await settle(hook, reread, fresh({ progress: 60, version: 5 }));

    expect(hook.result.current.isReloading).toBe(false);
    expect(hook.result.current.isStale).toBe(false);
    expect(hook.result.current.isLocked).toBe(false);
    expect(hook.result.current.sliderValue).toBe(60);
    expect(hook.result.current.isSameValue).toBe(true);
    expect(hook.result.current.isBlocked).toBe(true);
    expect(hook.result.current.noteLength).toBe('Long run'.length);
    expect(hook.guard.remarkSentinel).toHaveBeenCalledTimes(2);
  });

  it('sends the reloaded version with the new value and the kept Note', async () => {
    const hook = renderForm();
    await reachStale(hook);
    const reread = hold();
    act(() => hook.result.current.handleReload());
    await settle(hook, reread, fresh({ progress: 60, version: 5 }));
    fetchMock.mockImplementation(async () => bff(200, { id: 'g-1' }));
    await enter(hook, 'progress', '61');
    expect(hook.result.current.isBlocked).toBe(false);

    await submit(hook);

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(bodyOf(1)).toEqual({ progress: 61, note: 'Long run', version: 5 });
  });

  it('locks when the Reload finds the Goal not updatable', async () => {
    const hook = renderForm();
    await reachStale(hook);
    const reread = hold();
    act(() => hook.result.current.handleReload());

    await settle(hook, reread, fresh({ progress: 60, version: 5, canUpdate: false }));

    expect(hook.result.current.isLocked).toBe(true);
    expect(hook.result.current.isStale).toBe(false);
    expect(hook.result.current.isReloading).toBe(false);
    expect(hook.dialog.forgetOpener).toHaveBeenCalledTimes(1);
  });

  it('a second stale answer after a Reload is judged against the reloaded version', async () => {
    const hook = renderForm();
    await reachStale(hook);
    const reload = hold();
    act(() => hook.result.current.handleReload());
    await settle(hook, reload, fresh({ progress: 60, version: 5 }));
    await enter(hook, 'progress', '61');
    answer(409, 'stale_write');
    const reread = hold();

    await press(hook);
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(3));
    await settle(hook, reread, fresh({ progress: 80, version: 6 }));

    expect(bodyOf(1).version).toBe(5);
    expect(hook.result.current.isStale).toBe(true);
    expect(hook.result.current.latestProgress).toBe(80);
  });
});

describe('useUpdateProgressForm unsaved changes after a conflict (US-05-03-web AC-5, FR-050)', () => {
  it('after a Reload the reloaded value is the baseline: the guard is left when only that value is typed', async () => {
    answer(409, 'stale_write');
    const reread = hold();
    const hook = renderForm();
    await enter(hook, 'progress', '70');
    await pressed(hook);
    await settle(hook, reread, fresh({ progress: 60, version: 5 }));
    const reload = hold();
    vi.mocked(hook.guard.leave).mockClear();

    act(() => hook.result.current.handleReload());
    await settle(hook, reload, fresh({ progress: 60, version: 5 }));

    expect(hook.guard.leave).toHaveBeenCalled();
    expect(hook.result.current.isSameValue).toBe(true);
  });

  it('after a Reload a kept Note still counts as a change: the guard stays armed', async () => {
    const hook = renderForm();
    await reachStale(hook, fresh({ progress: 60, version: 5 }));
    const reload = hold();
    vi.mocked(hook.guard.leave).mockClear();
    vi.mocked(hook.guard.disarm).mockClear();

    act(() => hook.result.current.handleReload());
    await settle(hook, reload, fresh({ progress: 60, version: 5 }));

    expect(hook.guard.disarm).not.toHaveBeenCalled();
    expect(hook.guard.leave).not.toHaveBeenCalled();
  });

  it('a value typed away from the reloaded one counts as a change', async () => {
    answer(409, 'stale_write');
    const reread = hold();
    const hook = renderForm();
    await enter(hook, 'progress', '70');
    await pressed(hook);
    await settle(hook, reread, fresh({ progress: 60, version: 5 }));
    const reload = hold();
    act(() => hook.result.current.handleReload());
    await settle(hook, reload, fresh({ progress: 60, version: 5 }));
    vi.mocked(hook.guard.arm).mockClear();

    await enter(hook, 'progress', '61');

    expect(hook.guard.arm).toHaveBeenCalledWith(expect.any(Function), 'dialog');
  });
});

describe('useUpdateProgressForm settling re-read (US-05-03-web AC-7, F8, owner 2)', () => {
  it.each([
    ['a 500', () => bff(500, { code: 'unexpected' })],
    [
      'a 400 with field errors',
      () => bff(400, { code: 'validation_failed', fieldErrors: { note: ['max_length'] } }),
    ],
  ])(
    'after %s the page re-read marks the sentinel again and blocks nothing',
    async (_name, make) => {
      fetchMock.mockImplementation(async () => make());
      const reread = hold();
      const hook = renderForm();
      await enter(hook, 'progress', '70');

      await press(hook);
      await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));

      expect(hook.result.current.isBusy).toBe(false);
      expect(hook.guard.remarkSentinel).not.toHaveBeenCalled();
      await settle(hook, reread, fresh());
      expect(hook.guard.remarkSentinel).toHaveBeenCalledTimes(1);
      expect(hook.result.current.isStale).toBe(false);
      expect(hook.result.current.isLocked).toBe(false);
      expect(hook.result.current.isBusy).toBe(false);
      expect(hook.guard.disarm).not.toHaveBeenCalled();
    },
  );

  it('judges nothing at the end of a settling re-read, even for a Goal not updatable', async () => {
    fetchMock.mockImplementation(async () => bff(500, { code: 'unexpected' }));
    const reread = hold();
    const hook = renderForm();
    await enter(hook, 'progress', '70');
    await press(hook);
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));

    await settle(hook, reread, fresh({ canUpdate: false }));

    expect(hook.guard.remarkSentinel).toHaveBeenCalledTimes(1);
    expect(hook.result.current.isLocked).toBe(false);
    expect(hook.result.current.isStale).toBe(false);
    expect(hook.result.current.hasSaveFailed).toBe(true);
  });
});

describe('useUpdateProgressForm Back during a re-read (US-05-03-web AC-5, owner 2)', () => {
  it('starts the same re-read again after a popstate instead of judging it', async () => {
    answer(409, 'stale_write');
    const first = hold();
    const hook = renderForm();
    await enter(hook, 'progress', '70');
    await pressed(hook);
    await popstate();
    const second = hold();

    await settle(hook, first, fresh());

    expect(refresh).toHaveBeenCalledTimes(2);
    expect(hook.result.current.isStale).toBe(false);
    expect(hook.result.current.isBusy).toBe(true);
    await settle(hook, second, fresh());
    expect(hook.result.current.isStale).toBe(true);
    expect(refresh).toHaveBeenCalledTimes(2);
  });

  it('does the same for a Reload', async () => {
    const hook = renderForm();
    await reachStale(hook);
    const first = hold();
    act(() => hook.result.current.handleReload());
    await popstate();
    const second = hold();

    await settle(hook, first, fresh({ progress: 60, version: 5 }));

    expect(refresh).toHaveBeenCalledTimes(3);
    expect(hook.result.current.isReloading).toBe(true);
    await settle(hook, second, fresh({ progress: 60, version: 5 }));
    expect(hook.result.current.isReloading).toBe(false);
    expect(hook.result.current.sliderValue).toBe(60);
  });

  it('does not read again when a popstate comes with no re-read running', async () => {
    const hook = renderForm();
    await reachStale(hook);
    refresh.mockClear();

    await popstate();

    expect(refresh).not.toHaveBeenCalled();
  });
});

describe('useUpdateProgressForm save while offline (US-00-36-web AC-1, AC-2, AC-3)', () => {
  afterEach(resetOnline);

  async function failedOffline() {
    fetchMock.mockImplementation(networkDown);
    const hook = renderForm({ defaultOptions: QUERY_DEFAULTS });
    await enter(hook, 'progress', '70');
    await enter(hook, 'note', 'Long run');
    goOffline();
    act(() => {
      void hook.result.current.onSubmit();
    });
    await waitFor(() => expect(hook.result.current.hasSaveFailed).toBe(true));
    return hook;
  }

  it('fails at once without a page re-read, keeps the values and sends nothing when the connection returns (AC-1, AC-3)', async () => {
    const hook = await failedOffline();

    await act(flush);
    expect(hook.result.current.isBusy).toBe(false);
    expect(refresh).not.toHaveBeenCalled();
    expect(writeCalls(fetchMock)).toHaveLength(1);
    expect(writeCalls(fetchMock)[0]?.[1]?.method).toBe('PATCH');
    expect(hook.dialog.close).not.toHaveBeenCalled();
    expect(hook.result.current.sliderValue).toBe(70);
    expect(hook.result.current.noteLength).toBe(8);
    expect(hook.invalidate).toHaveBeenCalledWith({ queryKey: goalProgressEventsQueryKey('g-1') });
    goOnline();
    await act(flush);
    expect(writeCalls(fetchMock)).toHaveLength(1);
    expect(refresh).not.toHaveBeenCalled();
  });

  it('keeps the guard armed: Cancel leaves without a question, Dismiss asks (AC-2)', async () => {
    const hook = await failedOffline();

    expect(hook.guard.arm).toHaveBeenCalledWith(expect.any(Function), 'dialog');
    act(() => hook.result.current.handleDismiss());
    expect(hook.guard.request).toHaveBeenCalledTimes(1);
    expect(hook.dialog.close).not.toHaveBeenCalled();
    await act(async () => {
      await hook.result.current.handleCancel();
    });
    expect(hook.guard.leave).toHaveBeenCalled();
    expect(hook.dialog.close).toHaveBeenCalledTimes(1);
  });

  it('sends a second PATCH when the user saves again (AC-1, AC-3)', async () => {
    const hook = await failedOffline();

    act(() => {
      void hook.result.current.onSubmit();
    });

    await waitFor(() => expect(writeCalls(fetchMock)).toHaveLength(2));
  });
});

describe('the save signal of the Dashboard (US-07-08-web AC-1, AC-2)', () => {
  it.each([
    ['an updated progress', 1, () => bff(200, { id: 'g-1' })],
    ['a conflict', 0, () => bff(409, { code: 'stale_write' })],
    ['a refusal', 0, () => bff(409, { code: 'goal_archived' })],
    ['a failure', 0, () => bff(500, { code: 'unexpected' })],
  ])('raises it for %s %i times', async (_name, raised, answer) => {
    fetchMock.mockImplementation(async () => answer());
    const hook = renderForm();
    await enter(hook, 'progress', '70');
    const before = getDashboardSaves();

    await submit(hook);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(getDashboardSaves() - before).toBe(raised);
  });
});
