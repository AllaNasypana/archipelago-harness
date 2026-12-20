import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { dismissErrorToast, showErrorToast } from '@/components/ui/error-toast';
import { getMessages, I18nProvider, type Locale } from '@/features/i18n';
import { useCreateProjectForm } from './use-create-project-form';
import { fakeLeaveGuard, guardWrapper } from '@/test/fake-leave-guard';
import type { LeaveGuard } from '@/providers/leave-guard-context';

const replace = vi.fn();
const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace, push }) }));
vi.mock('@/components/ui/error-toast', () => ({
  showErrorToast: vi.fn(),
  dismissErrorToast: vi.fn(),
}));

const fetchMock = vi.fn<typeof fetch>();
const showMock = vi.mocked(showErrorToast);
const dismissMock = vi.mocked(dismissErrorToast);
const locationReplace = vi.fn();
const originalLocation = window.location;

const bff = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status });
const created = () => bff(201, { id: 'p-1', name: 'Health Plan' });

type Setup = {
  locale?: Locale;
  onCreated?: (project: { id: string; name: string }) => void;
  guard?: LeaveGuard;
};

function renderForm({ locale = 'en', onCreated, guard = fakeLeaveGuard() }: Setup = {}) {
  const Guard = guardWrapper(guard);
  const client = new QueryClient();
  const invalidate = vi.spyOn(client, 'invalidateQueries');
  const wrapper = ({ children }: { children: ReactNode }) => (
    <I18nProvider locale={locale} messages={getMessages(locale)}>
      <Guard>
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      </Guard>
    </I18nProvider>
  );
  const hook = renderHook(() => useCreateProjectForm(onCreated), { wrapper });
  return { ...hook, invalidate, guard };
}
type Hook = ReturnType<typeof renderForm>;

type Entry = { name?: string; priority?: string; description?: string };
async function enter({ result }: Hook, values: Entry) {
  await act(async () => {
    for (const [field, value] of Object.entries(values)) {
      await result.current
        .register(field as 'name')
        .onChange({ target: { name: field, value }, type: 'change' });
    }
  });
}
const valid: Entry = { name: 'Health  Plan', priority: 'P1', description: ' Notes ' };
const submit = (hook: Hook) =>
  act(async () => {
    await hook.result.current.onSubmit();
  });
const sentBody = () => JSON.parse((fetchMock.mock.calls[0]?.[1] as RequestInit).body as string);

beforeEach(() => {
  showMock.mockReset();
  dismissMock.mockReset();
  fetchMock.mockReset();
  replace.mockReset();
  push.mockReset();
  locationReplace.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  Object.defineProperty(window, 'location', {
    configurable: true,
    value: {
      pathname: '/en/projects/create',
      search: '',
      replace: locationReplace,
      href: originalLocation.href,
    },
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  Object.defineProperty(window, 'location', { configurable: true, value: originalLocation });
});

describe('useCreateProjectForm opt-in focus (US-06-13-web AC-2)', () => {
  function Probe({ isNameFocusedOnOpen }: { isNameFocusedOnOpen?: boolean }) {
    const { register } = useCreateProjectForm(undefined, isNameFocusedOnOpen);
    return <input aria-label="name" {...register('name')} />;
  }

  function renderProbe(isNameFocusedOnOpen?: boolean) {
    const Guard = guardWrapper(fakeLeaveGuard());
    return render(
      <I18nProvider locale="en" messages={getMessages('en')}>
        <Guard>
          <QueryClientProvider client={new QueryClient()}>
            <Probe isNameFocusedOnOpen={isNameFocusedOnOpen} />
          </QueryClientProvider>
        </Guard>
      </I18nProvider>,
    );
  }

  it('focuses nothing on mount without the flag (AC-2)', () => {
    const { getByLabelText } = renderProbe();

    expect(getByLabelText('name')).not.toHaveFocus();
  });

  it('focuses Name on mount with the flag (AC-2)', async () => {
    const { getByLabelText } = renderProbe(true);

    await waitFor(() => expect(getByLabelText('name')).toHaveFocus());
  });
});

describe('useCreateProjectForm start state and counter (AC-1)', () => {
  it('starts with no errors, a zero counter and idle (AC-1)', () => {
    const { result } = renderForm();

    expect(result.current.fieldErrors).toEqual({
      name: undefined,
      priority: undefined,
      description: undefined,
    });
    expect(result.current.descriptionLength).toBe(0);
    expect(result.current.isDescriptionOverLimit).toBe(false);
    expect(result.current.isLoading).toBe(false);
  });

  it('counts the trimmed length of the Description as it is typed (AC-1)', async () => {
    const hook = renderForm();

    await enter(hook, { description: '  ab  ' });

    expect(hook.result.current.descriptionLength).toBe(2);
  });
});

describe('useCreateProjectForm validation (AC-2)', () => {
  it('shows an error for every failing field, sends nothing and sets no loading (AC-2)', async () => {
    const hook = renderForm();
    await enter(hook, { name: 'A', description: 'a'.repeat(1001) });

    await submit(hook);

    expect(hook.result.current.fieldErrors).toEqual({
      name: 'This value is too short.',
      priority: 'Choose a priority.',
      description: 'This value is too long.',
    });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(hook.result.current.isLoading).toBe(false);
  });

  it('shows the same errors in Ukrainian (AC-2)', async () => {
    const hook = renderForm({ locale: 'uk' });

    await submit(hook);

    expect(hook.result.current.fieldErrors.name).toBe('Значення закоротке.');
    expect(hook.result.current.fieldErrors.priority).toBe('Оберіть пріоритет.');
  });

  it('reports a control character in the Name (AC-2)', async () => {
    const hook = renderForm();
    await enter(hook, { name: 'Al\u0000', priority: 'P2' });

    await submit(hook);

    expect(hook.result.current.fieldErrors.name).toBe(
      'Remove line breaks, tabs and other control characters.',
    );
  });

  it('flags the Description over the limit only when it has failed (AC-2)', async () => {
    const hook = renderForm();
    await enter(hook, { ...valid, description: 'a'.repeat(1001) });
    expect(hook.result.current.isDescriptionOverLimit).toBe(false);

    await submit(hook);

    expect(hook.result.current.descriptionLength).toBe(1001);
    expect(hook.result.current.isDescriptionOverLimit).toBe(true);
  });

  it('focuses the first failing field (AC-2)', async () => {
    const hook = renderForm();
    const input = document.body.appendChild(document.createElement('input'));
    act(() => {
      hook.result.current.register('name').ref(input);
    });

    await submit(hook);

    await waitFor(() => expect(input).toHaveFocus());
    input.remove();
  });

  it('removes the error of an edited field and keeps the others until the next submit (AC-2)', async () => {
    const hook = renderForm();
    await submit(hook);
    expect(hook.result.current.fieldErrors.name).toBeDefined();
    expect(hook.result.current.fieldErrors.priority).toBeDefined();

    await enter(hook, { name: 'Health' });

    expect(hook.result.current.fieldErrors.name).toBeUndefined();
    expect(hook.result.current.fieldErrors.priority).toBeDefined();
  });

  it('does not re-validate while typing, only on submit (AC-2)', async () => {
    const hook = renderForm();
    await submit(hook);
    await enter(hook, { name: 'Health' });
    await enter(hook, { name: 'H' });

    expect(hook.result.current.fieldErrors.name).toBeUndefined();

    await submit(hook);

    expect(hook.result.current.fieldErrors.name).toBe('This value is too short.');
  });
});

describe('useCreateProjectForm success (AC-3)', () => {
  it('sends only name, description and priority, normalized and trimmed (AC-3, AC-6)', async () => {
    fetchMock.mockResolvedValue(created());
    const hook = renderForm();
    await enter(hook, valid);

    await submit(hook);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/projects');
    expect(sentBody()).toEqual({ name: 'Health Plan', priority: 'P1', description: 'Notes' });
  });

  it('sends a blank Description as null (AC-3)', async () => {
    fetchMock.mockResolvedValue(created());
    const hook = renderForm();
    await enter(hook, { ...valid, description: '   ' });

    await submit(hook);

    expect(sentBody()).toMatchObject({ description: null });
  });

  it('hands the created Project to onCreated and does not navigate (AC-3)', async () => {
    fetchMock.mockResolvedValue(created());
    const onCreated = vi.fn();
    const hook = renderForm({ onCreated });
    await enter(hook, valid);

    await submit(hook);

    expect(onCreated).toHaveBeenCalledExactlyOnceWith({ id: 'p-1', name: 'Health Plan' });
    expect(replace).not.toHaveBeenCalled();
  });

  it.each(['en', 'uk'] as const)(
    'without onCreated replaces the URL with the %s Project page (AC-3)',
    async (locale) => {
      fetchMock.mockResolvedValue(created());
      const hook = renderForm({ locale });
      await enter(hook, valid);

      await submit(hook);

      expect(replace).toHaveBeenCalledExactlyOnceWith(`/${locale}/projects/p-1`);
    },
  );

  it('invalidates the projects queries after a create (AC-3)', async () => {
    fetchMock.mockResolvedValue(created());
    const hook = renderForm();
    await enter(hook, valid);

    await submit(hook);

    await waitFor(() =>
      expect(hook.invalidate).toHaveBeenCalledWith(
        expect.objectContaining({ queryKey: ['projects'] }),
      ),
    );
  });

  it('stays loading after success and sends nothing on a later submit (AC-3)', async () => {
    fetchMock.mockResolvedValue(created());
    const hook = renderForm();
    await enter(hook, valid);

    await submit(hook);
    expect(hook.result.current.isLoading).toBe(true);
    await submit(hook);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(hook.result.current.isLoading).toBe(true);
  });

  it('sends one request for two synchronous submits in one tick (AC-3)', async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    const hook = renderForm();
    await enter(hook, valid);

    await act(async () => {
      void hook.result.current.onSubmit();
      void hook.result.current.onSubmit();
      await new Promise((resolve) => setTimeout(resolve, 50));
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(hook.result.current.isLoading).toBe(true);
  });
});

describe('useCreateProjectForm duplicate name (AC-4)', () => {
  const taken = () =>
    bff(409, { code: 'project_name_taken', fieldErrors: { name: ['project_name_taken'] } });

  it.each([
    ['en', 'A project with this name already exists. Archived projects count too.'],
    ['uk', 'Проєкт із такою назвою вже існує. Архівні проєкти теж враховуються.'],
  ] as const)(
    'shows the %s duplicate text on Name, keeps values, no toast (AC-4)',
    async (locale, text) => {
      fetchMock.mockResolvedValue(taken());
      const onCreated = vi.fn();
      const hook = renderForm({ locale, onCreated });
      await enter(hook, valid);

      await submit(hook);

      expect(hook.result.current.fieldErrors.name).toBe(text);
      expect(hook.result.current.fieldErrors.priority).toBeUndefined();
      expect(showMock).not.toHaveBeenCalled();
      expect(onCreated).not.toHaveBeenCalled();
      expect(replace).not.toHaveBeenCalled();
      expect(hook.result.current.isLoading).toBe(false);
    },
  );

  it('focuses the Name field (AC-4)', async () => {
    fetchMock.mockResolvedValue(taken());
    const hook = renderForm();
    const input = document.body.appendChild(document.createElement('input'));
    act(() => {
      hook.result.current.register('name').ref(input);
    });
    await enter(hook, valid);

    await submit(hook);

    await waitFor(() => expect(input).toHaveFocus());
    input.remove();
  });

  it('sends a name that only differs by case without comparing it in the browser (AC-4)', async () => {
    fetchMock.mockResolvedValue(taken());
    const hook = renderForm();
    await enter(hook, { ...valid, name: 'Health' });
    await submit(hook);

    await enter(hook, { name: 'HEALTH' });
    await submit(hook);

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(JSON.parse((fetchMock.mock.calls[1]?.[1] as RequestInit).body as string).name).toBe(
      'HEALTH',
    );
  });

  it('invalidates the projects queries after a duplicate answer too (AC-4, AC-5)', async () => {
    fetchMock.mockResolvedValue(taken());
    const hook = renderForm();
    await enter(hook, valid);

    await submit(hook);

    await waitFor(() => expect(hook.invalidate).toHaveBeenCalled());
  });
});

describe('useCreateProjectForm failures (AC-5)', () => {
  it.each([
    ['a 500', () => fetchMock.mockResolvedValue(bff(500, { code: 'unexpected' }))],
    [
      'an unreadable answer',
      () => fetchMock.mockResolvedValue(new Response('<html>', { status: 502 })),
    ],
    ['a network error', () => fetchMock.mockRejectedValue(new TypeError('network'))],
    ['a timeout', () => fetchMock.mockRejectedValue(new DOMException('slow', 'TimeoutError'))],
  ])(
    'shows one destructive toast for %s, keeps values, goes idle, retries nothing (AC-5)',
    async (_name, arrange) => {
      arrange();
      const onCreated = vi.fn();
      const hook = renderForm({ onCreated });
      await enter(hook, valid);

      await submit(hook);

      expect(showMock).toHaveBeenCalledExactlyOnceWith({
        tone: 'destructive',
        title: 'Something went wrong. Please try again.',
      });
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(onCreated).not.toHaveBeenCalled();
      expect(replace).not.toHaveBeenCalled();
      expect(hook.result.current.isLoading).toBe(false);
      expect(hook.result.current.fieldErrors.name).toBeUndefined();
      await waitFor(() =>
        expect(hook.invalidate).toHaveBeenCalledWith(
          expect.objectContaining({ queryKey: ['projects'] }),
        ),
      );
    },
  );

  it('sends the entered values again unchanged after a failure (AC-5)', async () => {
    fetchMock.mockResolvedValueOnce(bff(500, { code: 'unexpected' }));
    fetchMock.mockResolvedValueOnce(created());
    const hook = renderForm();
    await enter(hook, valid);
    await submit(hook);

    await submit(hook);

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(JSON.parse((fetchMock.mock.calls[1]?.[1] as RequestInit).body as string)).toEqual({
      name: 'Health Plan',
      priority: 'P1',
      description: 'Notes',
    });
  });

  it.each([
    ['session_expired', 'expired'],
    ['session_invalid', 'replaced'],
  ])(
    'takes the session-ended redirect for a 401 %s, no toast, no invalidation (AC-5)',
    async (code, reason) => {
      fetchMock.mockResolvedValue(bff(401, { code }));
      const hook = renderForm();
      await enter(hook, valid);

      await submit(hook);

      expect(locationReplace).toHaveBeenCalledExactlyOnceWith(
        `/en/session-expired?reason=${reason}&returnTo=%2Fen%2Fprojects%2Fcreate`,
      );
      expect(showMock).not.toHaveBeenCalled();
      expect(hook.invalidate).not.toHaveBeenCalled();
      expect(replace).not.toHaveBeenCalled();
    },
  );
});

describe('useCreateProjectForm leave guard (AC-1, AC-5, AC-6, AC-7)', () => {
  const armCalls = (hook: Hook) => vi.mocked(hook.guard.arm).mock.calls.length;

  it('arms when a value differs from the opening one, raw and untrimmed (A3)', async () => {
    const hook = renderForm();
    expect(armCalls(hook)).toBe(0);

    await enter(hook, { name: '  ' });

    await waitFor(() => expect(armCalls(hook)).toBe(1));
  });

  it('leaves once when the values are changed back, and arms again for a new change (AC-7)', async () => {
    const hook = renderForm();
    await enter(hook, { name: 'A' });
    await waitFor(() => expect(armCalls(hook)).toBe(1));
    vi.mocked(hook.guard.leave).mockClear();

    await enter(hook, { name: '' });

    await waitFor(() => expect(hook.guard.leave).toHaveBeenCalledTimes(1));
    await enter(hook, { name: 'B' });
    await waitFor(() => expect(armCalls(hook)).toBe(2));
  });

  it('leaves before the Project page opens after a create (AC-5, AC-6)', async () => {
    fetchMock.mockResolvedValue(created());
    const hook = renderForm();
    await enter(hook, valid);
    await waitFor(() => expect(armCalls(hook)).toBe(1));
    vi.mocked(hook.guard.leave).mockClear();

    await submit(hook);

    expect(replace).toHaveBeenCalledWith('/en/projects/p-1');
    expect(hook.guard.leave).toHaveBeenCalledTimes(1);
    expect(vi.mocked(hook.guard.leave).mock.invocationCallOrder[0]).toBeLessThan(
      replace.mock.invocationCallOrder[0] as number,
    );
    expect(hook.guard.request).not.toHaveBeenCalled();
  });

  it('leaves before onCreated runs (AC-5, AC-6)', async () => {
    fetchMock.mockResolvedValue(created());
    const onCreated = vi.fn();
    const hook = renderForm({ onCreated });
    await enter(hook, valid);
    await waitFor(() => expect(armCalls(hook)).toBe(1));
    vi.mocked(hook.guard.leave).mockClear();

    await submit(hook);

    expect(onCreated).toHaveBeenCalledTimes(1);
    expect(hook.guard.leave).toHaveBeenCalledTimes(1);
    expect(vi.mocked(hook.guard.leave).mock.invocationCallOrder[0]).toBeLessThan(
      onCreated.mock.invocationCallOrder[0] as number,
    );
  });

  it.each([
    ['en', '/en/projects'],
    ['uk', '/uk/projects'],
  ] as const)(
    'Cancel in %s leaves the sentinel, then goes to the list (AC-5, AC-6)',
    async (locale, path) => {
      const hook = renderForm({ locale });
      await enter(hook, { name: 'A' });
      await waitFor(() => expect(armCalls(hook)).toBe(1));
      vi.mocked(hook.guard.leave).mockClear();
      const event = { preventDefault: vi.fn() };

      await act(async () => {
        await hook.result.current.handleCancel(event);
      });

      expect(event.preventDefault).toHaveBeenCalledTimes(1);
      expect(hook.guard.leave).toHaveBeenCalledTimes(1);
      expect(push).toHaveBeenCalledExactlyOnceWith(path);
      expect(vi.mocked(hook.guard.leave).mock.invocationCallOrder[0]).toBeLessThan(
        push.mock.invocationCallOrder[0] as number,
      );
    },
  );

  it('does not touch the guard while a submit is in flight (A5)', async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    const hook = renderForm();
    await enter(hook, valid);
    await waitFor(() => expect(armCalls(hook)).toBe(1));
    vi.mocked(hook.guard.leave).mockClear();

    act(() => {
      void hook.result.current.onSubmit();
    });
    await waitFor(() => expect(hook.result.current.isLoading).toBe(true));

    expect(hook.guard.leave).not.toHaveBeenCalled();
    expect(hook.guard.disarm).not.toHaveBeenCalled();
    expect(armCalls(hook)).toBe(1);
  });
});
