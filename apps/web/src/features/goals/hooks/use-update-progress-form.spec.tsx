import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode, RefObject } from 'react';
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

  it('sends the Note as typed and the unchanged value as well (C1, C4)', async () => {
    const hook = renderForm();
    await enter(hook, 'note', '  Long run \n');

    await submit(hook);

    expect(bodyOf()).toEqual({ progress: 40, note: '  Long run \n', version: 3 });
  });

  it('sends invalid text as typed, for the BFF to refuse (C1)', async () => {
    const hook = renderForm();
    await enter(hook, 'progress', 'abc');

    await submit(hook);

    expect(bodyOf()).toEqual({ progress: 'abc', note: null, version: 3 });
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

    await submit(hook);

    expect(hook.invalidate).toHaveBeenCalledWith({ queryKey: goalProgressEventsQueryKey('g-1') });
    expect(hook.invalidate).toHaveBeenCalledWith({ queryKey: GOAL_LIST_QUERY_KEY });
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('closes only after the invalidation settled, staying busy meanwhile (C2)', async () => {
    const hook = renderForm();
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

    await submit(hook);

    const left = vi.mocked(hook.guard.leave).mock.invocationCallOrder;
    const closed = vi.mocked(hook.dialog.close).mock.invocationCallOrder[0] as number;
    expect(left.some((order) => order < closed)).toBe(true);
  });

  it('forgets the opener first when it is the empty-history button (C2)', async () => {
    const opener = document.createElement('button');
    opener.setAttribute('data-empty-history', '');
    const hook = renderForm({ opener });

    await submit(hook);

    expect(hook.dialog.forgetOpener).toHaveBeenCalledTimes(1);
    expect(vi.mocked(hook.dialog.forgetOpener).mock.invocationCallOrder[0]).toBeLessThan(
      vi.mocked(hook.dialog.close).mock.invocationCallOrder[0] as number,
    );
  });

  it('keeps the opener when it is the section button', async () => {
    const hook = renderForm({ opener: document.createElement('button') });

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

    await submit(hook);

    expect(locationReplace).toHaveBeenCalledTimes(1);
    expect(hook.result.current.hasSaveFailed).toBe(false);
    expect(hook.dialog.close).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
    expect(hook.invalidate).not.toHaveBeenCalled();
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
