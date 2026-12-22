import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { Activity, type ReactNode } from 'react';
import { dismissErrorToast, showErrorToast } from '@/components/ui/error-toast';
import { getMessages, I18nProvider, type Locale } from '@/features/i18n';
import { GOAL_LIST_QUERY_KEY } from '@/lib/utils/goal-list-query-key';
import { useEditProjectForm } from './use-edit-project-form';
import { LeaveGuardProvider } from '@/providers/leave-guard-provider';
import { fakeLeaveGuard, guardWrapper } from '@/test/fake-leave-guard';

const replace = vi.fn();
const refresh = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace, refresh }) }));
vi.mock('@/components/ui/error-toast', () => ({
  showErrorToast: vi.fn(),
  dismissErrorToast: vi.fn(),
}));

const fetchMock = vi.fn<typeof fetch>();
const showMock = vi.mocked(showErrorToast);
const dismissMock = vi.mocked(dismissErrorToast);
const locationReplace = vi.fn();
const originalLocation = window.location;
const onStale = vi.fn();
const onSubmitStart = vi.fn();

const stored = {
  id: 'p-1',
  name: 'Health Plan',
  description: 'Notes' as string | null,
  priority: 'P2' as const,
  status: 'active' as const,
  version: 3,
};
const bff = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status });
const updated = () => bff(200, { id: 'p-1' });

let mode: 'visible' | 'hidden' = 'visible';
type Setup = { locale?: Locale; project?: typeof stored; returnHref?: string };

function renderForm({ locale = 'en', project = stored, returnHref }: Setup = {}) {
  const client = new QueryClient();
  const invalidate = vi.spyOn(client, 'invalidateQueries');
  const wrapper = ({ children }: { children: ReactNode }) => (
    <I18nProvider locale={locale} messages={getMessages(locale)}>
      <LeaveGuardProvider>
        <QueryClientProvider client={client}>
          <Activity mode={mode}>{children}</Activity>
        </QueryClientProvider>
      </LeaveGuardProvider>
    </I18nProvider>
  );
  const hook = renderHook(
    () =>
      useEditProjectForm({
        project,
        returnHref: returnHref ?? `/${locale}/projects/${project.id}`,
        isStale: false,
        onStale,
        onSubmitStart,
      }),
    { wrapper },
  );
  return { ...hook, invalidate };
}
type Hook = ReturnType<typeof renderForm>;

type Entry = { name?: string; priority?: string; description?: string };
async function enter({ result }: Pick<Hook, 'result'>, values: Entry) {
  await act(async () => {
    for (const [field, value] of Object.entries(values)) {
      await result.current
        .register(field as 'name')
        .onChange({ target: { name: field, value }, type: 'change' });
    }
  });
}
const submit = (hook: Pick<Hook, 'result'>) =>
  act(async () => {
    await hook.result.current.onSubmit();
  });
const bodyOf = (call = 0) =>
  JSON.parse((fetchMock.mock.calls[call]?.[1] as RequestInit).body as string);
const hideAndShow = (hook: Hook) => {
  mode = 'hidden';
  hook.rerender();
  mode = 'visible';
  hook.rerender();
};

beforeEach(() => {
  mode = 'visible';
  for (const mock of [showMock, dismissMock, fetchMock, replace, refresh, locationReplace])
    mock.mockReset();
  onStale.mockReset();
  onSubmitStart.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  Object.defineProperty(window, 'location', {
    configurable: true,
    value: { pathname: '/en/projects/p-1/edit', search: '', replace: locationReplace },
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  Object.defineProperty(window, 'location', { configurable: true, value: originalLocation });
});

describe('useEditProjectForm start state (AC-1)', () => {
  it('starts idle with no errors and the stored Description length', () => {
    const { result } = renderForm();

    expect(result.current.fieldErrors).toEqual({
      name: undefined,
      priority: undefined,
      description: undefined,
    });
    expect(result.current.descriptionLength).toBe(5);
    expect(result.current.isDescriptionOverLimit).toBe(false);
    expect(result.current.isLoading).toBe(false);
  });

  it('counts a null Description as empty (AC-1)', () => {
    const { result } = renderForm({ project: { ...stored, description: null } });

    expect(result.current.descriptionLength).toBe(0);
  });

  it('sends the stored values with the version when nothing was changed (AC-3, C6)', async () => {
    fetchMock.mockResolvedValue(updated());
    const hook = renderForm();

    await submit(hook);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/projects/p-1');
    expect((fetchMock.mock.calls[0]?.[1] as RequestInit).method).toBe('PATCH');
    expect(bodyOf()).toEqual({
      name: 'Health Plan',
      priority: 'P2',
      description: 'Notes',
      version: 3,
    });
  });

  it('sends a null stored Description as null (AC-3)', async () => {
    fetchMock.mockResolvedValue(updated());
    const hook = renderForm({ project: { ...stored, description: null } });

    await submit(hook);

    expect(bodyOf()).toMatchObject({ description: null });
  });
});

describe('useEditProjectForm validation (AC-2)', () => {
  it('shows the Create errors for each failing field and sends nothing', async () => {
    const hook = renderForm();
    await enter(hook, { name: 'A', priority: '', description: 'a'.repeat(1001) });

    await submit(hook);

    expect(hook.result.current.fieldErrors.name).toBe('This value is too short.');
    expect(hook.result.current.fieldErrors.description).toBe('This value is too long.');
    expect(hook.result.current.isDescriptionOverLimit).toBe(true);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(hook.result.current.isLoading).toBe(false);
  });

  it('shows the errors in Ukrainian (AC-2)', async () => {
    const hook = renderForm({ locale: 'uk' });
    await enter(hook, { name: 'A' });

    await submit(hook);

    expect(hook.result.current.fieldErrors.name).toBe('Значення закоротке.');
  });

  it('removes the error of an edited field and re-validates only on the next submit (AC-2)', async () => {
    const hook = renderForm();
    await enter(hook, { name: 'A' });
    await submit(hook);
    expect(hook.result.current.fieldErrors.name).toBeDefined();

    await enter(hook, { name: 'H' });

    expect(hook.result.current.fieldErrors.name).toBeUndefined();
  });

  it('focuses the first failing field (AC-2)', async () => {
    const hook = renderForm();
    const input = document.body.appendChild(document.createElement('input'));
    act(() => {
      hook.result.current.register('name').ref(input);
    });
    await enter(hook, { name: 'A' });

    await submit(hook);

    await waitFor(() => expect(input).toHaveFocus());
    input.remove();
  });

  it.each([
    ['en', 'A project with this name already exists. Archived projects count too.'],
    ['uk', 'Проєкт із такою назвою вже існує. Архівні проєкти теж враховуються.'],
  ] as const)(
    'shows the %s duplicate text on Name for a 409 project_name_taken, no toast, no navigation (AC-2)',
    async (locale, text) => {
      fetchMock.mockResolvedValue(
        bff(409, { code: 'project_name_taken', fieldErrors: { name: ['project_name_taken'] } }),
      );
      const hook = renderForm({ locale });
      await enter(hook, { name: 'Taken' });

      await submit(hook);

      expect(hook.result.current.fieldErrors.name).toBe(text);
      expect(hook.result.current.fieldErrors.priority).toBeUndefined();
      expect(showMock).not.toHaveBeenCalled();
      expect(replace).not.toHaveBeenCalled();
      expect(onStale).not.toHaveBeenCalled();
      expect(hook.result.current.isLoading).toBe(false);
    },
  );

  it('shows the field codes of a 400 validation_failed (AC-2)', async () => {
    fetchMock.mockResolvedValue(
      bff(400, { code: 'validation_failed', fieldErrors: { description: ['max_length'] } }),
    );
    const hook = renderForm();

    await submit(hook);

    expect(hook.result.current.fieldErrors.description).toBe('This value is too long.');
  });
});

describe('useEditProjectForm success (AC-3)', () => {
  it('starts one submit per call and tells the page the submit began (AC-3, AC-4)', async () => {
    fetchMock.mockResolvedValue(updated());
    const hook = renderForm();

    await submit(hook);

    expect(onSubmitStart).toHaveBeenCalledTimes(1);
  });

  it.each(['en', 'uk'] as const)(
    'replaces the URL with the %s Details page and shows no toast (AC-3)',
    async (locale) => {
      fetchMock.mockResolvedValue(updated());
      const hook = renderForm({ locale });
      await enter(hook, { name: 'Renamed' });

      await submit(hook);

      expect(replace).toHaveBeenCalledExactlyOnceWith(`/${locale}/projects/p-1`);
      expect(showMock).not.toHaveBeenCalled();
      expect(bodyOf()).toMatchObject({ name: 'Renamed', version: 3 });
    },
  );

  it.each(['/en/projects', '/en/projects?status=all', '/uk/projects?status=all'])(
    'replaces the URL with the return target %s and shows no toast (AC-3)',
    async (returnHref) => {
      fetchMock.mockResolvedValue(updated());
      const hook = renderForm({ returnHref });

      await submit(hook);

      expect(replace).toHaveBeenCalledExactlyOnceWith(returnHref);
      expect(showMock).not.toHaveBeenCalled();
    },
  );

  it('invalidates the projects queries after a save (AC-3)', async () => {
    fetchMock.mockResolvedValue(updated());
    const hook = renderForm();

    await submit(hook);

    await waitFor(() =>
      expect(hook.invalidate).toHaveBeenCalledWith(
        expect.objectContaining({ queryKey: ['projects'] }),
      ),
    );
  });

  it('stays loading after success and sends nothing on a later submit (AC-3)', async () => {
    fetchMock.mockResolvedValue(updated());
    const hook = renderForm();

    await submit(hook);
    expect(hook.result.current.isLoading).toBe(true);
    await submit(hook);

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('sends one request for two synchronous submits in one tick (AC-6)', async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    const hook = renderForm();

    await act(async () => {
      void hook.result.current.onSubmit();
      void hook.result.current.onSubmit();
      await new Promise((resolve) => setTimeout(resolve, 50));
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(hook.result.current.isLoading).toBe(true);
    expect(onSubmitStart).toHaveBeenCalledTimes(1);
  });
});

describe('useEditProjectForm changed elsewhere (AC-4)', () => {
  it('hands a 409 stale_write to onStale, shows no toast, does not navigate, refreshes itself never (AC-4)', async () => {
    fetchMock.mockResolvedValue(bff(409, { code: 'stale_write' }));
    const hook = renderForm();
    await enter(hook, { name: 'Draft' });

    await submit(hook);

    expect(onStale).toHaveBeenCalledTimes(1);
    expect(showMock).not.toHaveBeenCalled();
    expect(replace).not.toHaveBeenCalled();
    expect(hook.result.current.fieldErrors.name).toBeUndefined();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('invalidates the projects queries after a stale answer too (AC-4)', async () => {
    fetchMock.mockResolvedValue(bff(409, { code: 'stale_write' }));
    const hook = renderForm();

    await submit(hook);

    await waitFor(() =>
      expect(hook.invalidate).toHaveBeenCalledWith(
        expect.objectContaining({ queryKey: ['projects'] }),
      ),
    );
  });

  it('tells the page that each submit began, so a conflict banner clears at the next one (AC-4)', async () => {
    fetchMock.mockResolvedValue(bff(409, { code: 'stale_write' }));
    const hook = renderForm();

    await submit(hook);
    await submit(hook);

    expect(onSubmitStart).toHaveBeenCalledTimes(2);
  });
});

describe('useEditProjectForm archived meanwhile (AC-5)', () => {
  it.each([
    ['en', "This project was archived, so your changes weren't saved."],
    ['uk', 'Цей проєкт заархівували, тому зміни не збережено.'],
  ] as const)(
    'shows the %s warning toast first, then replaces the URL with Details (AC-5)',
    async (locale, title) => {
      fetchMock.mockResolvedValue(bff(409, { code: 'project_archived' }));
      const hook = renderForm({ locale });
      await enter(hook, { name: 'Draft' });

      await submit(hook);

      expect(showMock).toHaveBeenCalledExactlyOnceWith({ tone: 'warning', title });
      expect(replace).toHaveBeenCalledExactlyOnceWith(`/${locale}/projects/p-1`);
      expect(showMock.mock.invocationCallOrder[0]).toBeLessThan(
        replace.mock.invocationCallOrder[0]!,
      );
      expect(onStale).not.toHaveBeenCalled();
    },
  );

  it('replaces the URL with Details, not the list return target (AC-5)', async () => {
    fetchMock.mockResolvedValue(bff(409, { code: 'project_archived' }));
    const hook = renderForm({ returnHref: '/en/projects?status=all' });

    await submit(hook);

    expect(replace).toHaveBeenCalledExactlyOnceWith('/en/projects/p-1');
  });

  it('invalidates the projects queries (AC-5)', async () => {
    fetchMock.mockResolvedValue(bff(409, { code: 'project_archived' }));
    const hook = renderForm();

    await submit(hook);

    await waitFor(() => expect(hook.invalidate).toHaveBeenCalled());
  });
});

describe('useEditProjectForm failures (AC-6)', () => {
  it.each([
    ['a 500', () => fetchMock.mockResolvedValue(bff(500, { code: 'unexpected' }))],
    [
      'an unreadable answer',
      () => fetchMock.mockResolvedValue(new Response('<html>', { status: 502 })),
    ],
    ['a network error', () => fetchMock.mockRejectedValue(new TypeError('network'))],
    ['a timeout', () => fetchMock.mockRejectedValue(new DOMException('slow', 'TimeoutError'))],
  ])(
    'shows one destructive toast for %s, goes idle, retries nothing, does not re-read (AC-6)',
    async (_name, arrange) => {
      arrange();
      const hook = renderForm();
      await enter(hook, { name: 'Draft' });

      await submit(hook);

      expect(showMock).toHaveBeenCalledExactlyOnceWith({
        tone: 'destructive',
        title: 'Something went wrong. Please try again.',
      });
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(replace).not.toHaveBeenCalled();
      expect(refresh).not.toHaveBeenCalled();
      expect(onStale).not.toHaveBeenCalled();
      expect(hook.result.current.isLoading).toBe(false);
      expect(hook.result.current.fieldErrors.name).toBeUndefined();
    },
  );

  it('sends the entered values with the same version again after a failure (AC-6)', async () => {
    fetchMock.mockResolvedValueOnce(bff(500, { code: 'unexpected' }));
    fetchMock.mockResolvedValueOnce(updated());
    const hook = renderForm();
    await enter(hook, { name: 'Draft  name' });
    await submit(hook);

    await submit(hook);

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(bodyOf(1)).toEqual({
      name: 'Draft name',
      priority: 'P2',
      description: 'Notes',
      version: 3,
    });
  });

  it('focuses Name before the destructive toast (AC-6)', async () => {
    fetchMock.mockResolvedValue(bff(500, { code: 'unexpected' }));
    const hook = renderForm();
    const input = document.body.appendChild(document.createElement('input'));
    act(() => {
      hook.result.current.register('name').ref(input);
    });
    let focusedAtToast = false;
    showMock.mockImplementation(() => {
      focusedAtToast = document.activeElement === input;
      return 1;
    });

    await submit(hook);

    expect(focusedAtToast).toBe(true);
    input.remove();
  });

  it.each([
    ['session_expired', 'expired'],
    ['session_invalid', 'replaced'],
  ])(
    'takes the session-ended redirect for a 401 %s, no toast, no invalidation, no navigation (AC-6)',
    async (code, reason) => {
      fetchMock.mockResolvedValue(bff(401, { code }));
      const hook = renderForm();

      await submit(hook);

      expect(locationReplace).toHaveBeenCalledExactlyOnceWith(
        `/en/session-expired?reason=${reason}&returnTo=%2Fen%2Fprojects%2Fp-1%2Fedit`,
      );
      expect(showMock).not.toHaveBeenCalled();
      expect(hook.invalidate).not.toHaveBeenCalled();
      expect(replace).not.toHaveBeenCalled();
    },
  );
});

describe('useEditProjectForm hidden by Activity (AC-1)', () => {
  it('shows the stored values again after a hide, not an unsubmitted draft (AC-1)', async () => {
    fetchMock.mockResolvedValue(updated());
    const hook = renderForm();
    await enter(hook, { name: 'Draft', description: 'Draft text' });

    hideAndShow(hook);
    await submit(hook);

    expect(bodyOf()).toEqual({
      name: 'Health Plan',
      priority: 'P2',
      description: 'Notes',
      version: 3,
    });
  });

  it('shows no field error after a hide that followed a failed validation (AC-1)', async () => {
    const hook = renderForm();
    await enter(hook, { name: 'A' });
    await submit(hook);
    expect(hook.result.current.fieldErrors.name).toBeDefined();

    hideAndShow(hook);

    expect(hook.result.current.fieldErrors.name).toBeUndefined();
  });

  it('shows no server field error after a hide that followed a duplicate name (AC-1)', async () => {
    fetchMock.mockResolvedValue(
      bff(409, { code: 'project_name_taken', fieldErrors: { name: ['project_name_taken'] } }),
    );
    const hook = renderForm();
    await submit(hook);
    expect(hook.result.current.fieldErrors.name).toBeDefined();

    hideAndShow(hook);

    expect(hook.result.current.fieldErrors.name).toBeUndefined();
  });

  it.each([
    ['updated', () => bff(200, { id: 'p-1' })],
    ['archived', () => bff(409, { code: 'project_archived' })],
  ])('is unlocked and sends again after a hide that followed %s (AC-1)', async (_name, answer) => {
    fetchMock.mockImplementation(async () => answer());
    const hook = renderForm();
    await submit(hook);

    hideAndShow(hook);
    expect(hook.result.current.isLoading).toBe(false);
    await submit(hook);

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it.each([
    ['stale', () => bff(409, { code: 'stale_write' })],
    [
      'field_errors',
      () => bff(400, { code: 'validation_failed', fieldErrors: { name: ['name_too_short'] } }),
    ],
  ])('is unlocked and sends again after a hide that followed %s (AC-1)', async (_name, answer) => {
    fetchMock.mockImplementation(async () => answer());
    const hook = renderForm();
    await submit(hook);

    hideAndShow(hook);
    expect(hook.result.current.isLoading).toBe(false);
    await submit(hook);

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('drops an outcome that resolves while hidden: no toast, no navigation, but the queries are invalidated (AC-1)', async () => {
    let resolve: (response: Response) => void = () => {};
    fetchMock.mockReturnValue(new Promise<Response>((r) => (resolve = r)));
    const hook = renderForm();
    let pending: Promise<void> = Promise.resolve();
    act(() => {
      pending = hook.result.current.onSubmit() as Promise<void>;
    });
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));

    mode = 'hidden';
    hook.rerender();
    await act(async () => {
      resolve(updated());
      await pending;
    });

    expect(showMock).not.toHaveBeenCalled();
    expect(replace).not.toHaveBeenCalled();
    await waitFor(() =>
      expect(hook.invalidate).toHaveBeenCalledWith(
        expect.objectContaining({ queryKey: ['projects'] }),
      ),
    );
  });

  it('drops a stale outcome that resolves while hidden: onStale is not called (AC-1)', async () => {
    let resolve: (response: Response) => void = () => {};
    fetchMock.mockReturnValue(new Promise<Response>((r) => (resolve = r)));
    const hook = renderForm();
    let pending: Promise<void> = Promise.resolve();
    act(() => {
      pending = hook.result.current.onSubmit() as Promise<void>;
    });
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));

    mode = 'hidden';
    hook.rerender();
    await act(async () => {
      resolve(bff(409, { code: 'stale_write' }));
      await pending;
    });

    expect(onStale).not.toHaveBeenCalled();
    expect(showMock).not.toHaveBeenCalled();
  });
});

describe('useEditProjectForm leave guard wiring (US-02-08-web)', () => {
  type Props = { isStale: boolean; project: typeof stored };

  function renderSpied(initial: Partial<Props> = {}) {
    const guard = fakeLeaveGuard();
    const client = new QueryClient();
    const wrapper = ({ children }: { children: ReactNode }) => (
      <I18nProvider locale="en" messages={getMessages('en')}>
        <QueryClientProvider client={client}>
          <Activity mode={mode}>{guardWrapper(guard)({ children })}</Activity>
        </QueryClientProvider>
      </I18nProvider>
    );
    const hook = renderHook(
      ({ isStale, project }: Props) =>
        useEditProjectForm({
          project,
          returnHref: '/en/projects?status=all',
          isStale,
          onStale,
          onSubmitStart,
        }),
      { wrapper, initialProps: { isStale: false, project: stored, ...initial } },
    );
    return { ...hook, guard };
  }
  const deferred = () => {
    let release = () => {};
    const promise = new Promise<void>((resolve) => (release = resolve));
    return { promise, release };
  };
  const submitting = (hook: Pick<Hook, 'result'>) =>
    act(async () => {
      await hook.result.current.onSubmit();
    });
  const stale = () => bff(409, { code: 'stale_write' });

  it('arms nothing while the form equals the opening values, a null Description counting as empty (AC-1)', () => {
    const { guard } = renderSpied({ project: { ...stored, description: null } });

    expect(guard.arm).not.toHaveBeenCalled();
  });

  it.each([
    ['Name', { name: 'Health Plan X' }],
    ['Priority', { priority: 'P3' }],
    ['Description', { description: 'Other' }],
    ['an added trailing space', { name: 'Health Plan ' }],
  ])('arms the guard once %s differs, raw and untrimmed (AC-1)', async (_label, values) => {
    const hook = renderSpied();

    await enter(hook, values);

    expect(hook.guard.arm).toHaveBeenCalledTimes(1);
  });

  it('disarms and leaves again when the values are changed back (AC-1, AC-3)', async () => {
    const hook = renderSpied();
    await enter(hook, { name: 'Health Plan X' });
    vi.mocked(hook.guard.leave).mockClear();

    await enter(hook, { name: 'Health Plan' });

    expect(hook.guard.disarm).toHaveBeenCalled();
    expect(hook.guard.leave).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['updated', () => updated(), '/en/projects?status=all', undefined],
    ['archived', () => bff(409, { code: 'project_archived' }), '/en/projects/p-1', undefined],
  ])(
    '%s: leave() finishes before router.replace, which runs once (AC-3, AC-4)',
    async (_kind, response, target) => {
      fetchMock.mockResolvedValue(response());
      const hook = renderSpied();
      await enter(hook, { name: 'Health Plan X' });
      const leaving = deferred();
      vi.mocked(hook.guard.leave).mockReset().mockReturnValue(leaving.promise);

      const done = submitting(hook);
      try {
        await waitFor(() => expect(hook.guard.leave).toHaveBeenCalledTimes(1));
        expect(replace).not.toHaveBeenCalled();
      } finally {
        leaving.release();
        await done;
      }

      expect(replace).toHaveBeenCalledExactlyOnceWith(target);
    },
  );

  it('handleCancel prevents the click, leaves, then replaces with the return target (AC-3)', async () => {
    const hook = renderSpied();
    await enter(hook, { name: 'Health Plan X' });
    vi.mocked(hook.guard.leave).mockClear();
    const event = { preventDefault: vi.fn() };

    await act(async () => {
      await hook.result.current.handleCancel(event);
    });

    expect(event.preventDefault).toHaveBeenCalledTimes(1);
    expect(replace).toHaveBeenCalledExactlyOnceWith('/en/projects?status=all');
    expect(vi.mocked(hook.guard.leave).mock.invocationCallOrder[0]).toBeLessThan(
      replace.mock.invocationCallOrder[0] as number,
    );
  });

  it('stale_write: onStale runs only after dropSentinel resolves; leave() and disarm() are not called while isStale (AC-5)', async () => {
    fetchMock.mockResolvedValue(stale());
    const hook = renderSpied();
    await enter(hook, { name: 'Health Plan X' });
    const dropping = deferred();
    vi.mocked(hook.guard.dropSentinel).mockReturnValue(dropping.promise);
    vi.mocked(hook.guard.leave).mockClear();
    vi.mocked(hook.guard.disarm).mockClear();

    const done = submitting(hook);
    try {
      await waitFor(() => expect(hook.guard.dropSentinel).toHaveBeenCalledTimes(1));
      expect(onStale).not.toHaveBeenCalled();
    } finally {
      dropping.release();
      await done;
    }
    hook.rerender({ isStale: true, project: stored });

    expect(onStale).toHaveBeenCalledTimes(1);
    expect(hook.guard.leave).not.toHaveBeenCalled();
    expect(hook.guard.disarm).not.toHaveBeenCalled();
  });

  it('stale_write: a form hidden during the pop runs no onStale (AC-5)', async () => {
    fetchMock.mockResolvedValue(stale());
    const hook = renderSpied();
    await enter(hook, { name: 'Health Plan X' });
    const dropping = deferred();
    vi.mocked(hook.guard.dropSentinel).mockReturnValue(dropping.promise);

    let pending: Promise<void> = Promise.resolve();
    act(() => {
      pending = hook.result.current.onSubmit() as Promise<void>;
    });
    await waitFor(() => expect(hook.guard.dropSentinel).toHaveBeenCalled());
    mode = 'hidden';
    hook.rerender({ isStale: false, project: stored });
    await act(async () => {
      dropping.release();
      await pending;
    });

    expect(onStale).not.toHaveBeenCalled();
  });

  it('isStale back to false with edits arms again once; without edits it does not (AC-5)', async () => {
    fetchMock.mockResolvedValue(stale());
    const changed = renderSpied();
    await enter(changed, { name: 'Health Plan X' });
    await submitting(changed);
    changed.rerender({ isStale: true, project: stored });
    expect(changed.guard.arm).toHaveBeenCalledTimes(1);

    changed.rerender({ isStale: false, project: stored });

    expect(changed.guard.arm).toHaveBeenCalledTimes(2);

    const unchanged = renderSpied();
    await submitting(unchanged);
    unchanged.rerender({ isStale: true, project: stored });
    unchanged.rerender({ isStale: false, project: stored });

    expect(unchanged.guard.arm).not.toHaveBeenCalled();
  });
});

describe('useEditProjectForm invalidates the Goals List (US-03-16-web AC-7)', () => {
  it.each([
    ['a save', () => fetchMock.mockResolvedValue(updated())],
    ['a stale answer', () => fetchMock.mockResolvedValue(bff(409, { code: 'stale_write' }))],
    [
      'an archived answer',
      () => fetchMock.mockResolvedValue(bff(409, { code: 'project_archived' })),
    ],
  ])('after %s (AC-7)', async (_name, arrange) => {
    arrange();
    const hook = renderForm();

    await submit(hook);

    await waitFor(() =>
      expect(hook.invalidate).toHaveBeenCalledWith({ queryKey: GOAL_LIST_QUERY_KEY }),
    );
  });

  it('does not touch the Goals List on a 401 session end (AC-7)', async () => {
    fetchMock.mockResolvedValue(bff(401, { code: 'session_expired' }));
    const hook = renderForm();

    await submit(hook);
    await waitFor(() => expect(locationReplace).toHaveBeenCalledTimes(1));

    expect(hook.invalidate).not.toHaveBeenCalledWith({ queryKey: GOAL_LIST_QUERY_KEY });
  });
});

describe('useEditProjectForm with onSaved (US-06-14-web AC-4, AC-7)', () => {
  const onSaved = vi.fn();
  const ARCHIVED_HREF = '/en/dashboard';

  function renderSaved() {
    const guard = fakeLeaveGuard();
    const client = new QueryClient();
    const wrapper = ({ children }: { children: ReactNode }) => (
      <I18nProvider locale="en" messages={getMessages('en')}>
        <QueryClientProvider client={client}>
          {guardWrapper(guard)({ children })}
        </QueryClientProvider>
      </I18nProvider>
    );
    const hook = renderHook(
      () =>
        useEditProjectForm({
          project: stored,
          returnHref: '/en/projects/p-1',
          isStale: false,
          onStale,
          onSubmitStart,
          onSaved,
          archivedHref: ARCHIVED_HREF,
        }),
      { wrapper },
    );
    return { ...hook, guard };
  }

  beforeEach(() => {
    onSaved.mockReset();
  });

  it('sends nothing for an unchanged form, leaves, then calls onSaved once (AC-4)', async () => {
    const hook = renderSaved();

    await submit(hook);

    expect(fetchMock).not.toHaveBeenCalled();
    expect(onSaved).toHaveBeenCalledTimes(1);
    expect(replace).not.toHaveBeenCalled();
    expect(vi.mocked(hook.guard.leave).mock.invocationCallOrder[0]).toBeLessThan(
      onSaved.mock.invocationCallOrder[0] as number,
    );
  });

  it('sends a changed form with the version, then leaves and calls onSaved, with no replace (AC-4)', async () => {
    fetchMock.mockResolvedValue(updated());
    const hook = renderSaved();
    await enter(hook, { name: 'Health Plan X' });

    await submit(hook);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(bodyOf()).toMatchObject({ name: 'Health Plan X', version: 3 });
    expect(onSaved).toHaveBeenCalledTimes(1);
    expect(replace).not.toHaveBeenCalled();
    expect(vi.mocked(hook.guard.leave).mock.invocationCallOrder[0]).toBeLessThan(
      onSaved.mock.invocationCallOrder[0] as number,
    );
  });

  it('shows the warning toast and replaces with archivedHref, not Details, on 409 project_archived (AC-7)', async () => {
    fetchMock.mockResolvedValue(bff(409, { code: 'project_archived' }));
    const hook = renderSaved();
    await enter(hook, { name: 'Health Plan X' });

    await submit(hook);

    expect(showMock).toHaveBeenCalledExactlyOnceWith({
      tone: 'warning',
      title: "This project was archived, so your changes weren't saved.",
    });
    expect(replace).toHaveBeenCalledExactlyOnceWith(ARCHIVED_HREF);
    expect(onSaved).not.toHaveBeenCalled();
  });
});
