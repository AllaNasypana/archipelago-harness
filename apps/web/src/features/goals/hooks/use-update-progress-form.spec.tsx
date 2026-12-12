import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ChangeEvent, ReactNode, RefObject } from 'react';
import { getMessages, I18nProvider } from '@/features/i18n';
import { GOAL_LIST_QUERY_KEY } from '@/lib/utils/goal-list-query-key';
import { FormDialogContext, type FormDialogValue } from '@/providers/form-dialog-context';
import { fakeLeaveGuard, guardWrapper } from '@/test/fake-leave-guard';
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
}: { current?: UpdateProgressGoal; opener?: HTMLElement } = {}) {
  const client = new QueryClient();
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
    ['a 409', () => bff(409, { code: 'stale_write' })],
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
