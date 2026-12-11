import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { dismissErrorToast, showErrorToast } from '@/components/ui/error-toast';
import { getMessages, I18nProvider, type Locale } from '@/features/i18n';
import { fakeLeaveGuard, guardWrapper } from '@/test/fake-leave-guard';
import type { LeaveGuard } from '@/providers/leave-guard-context';
import { GOAL_LIST_QUERY_KEY } from '@/lib/utils/goal-list-query-key';
import { useCreateGoalForm } from './use-create-goal-form';

const replace = vi.fn();
const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace, push }) }));
vi.mock('@/components/ui/error-toast', () => ({
  showErrorToast: vi.fn(),
  dismissErrorToast: vi.fn(),
}));

const PROJECT_ID = '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f';
const OTHER_ID = '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e60';
const PROJECTS = [
  { id: PROJECT_ID, name: 'Health Plan' },
  { id: OTHER_ID, name: 'Career' },
];
const UNEXPECTED = 'Something went wrong. Please try again.';
const fetchMock = vi.fn<typeof fetch>();
const showMock = vi.mocked(showErrorToast);
const dismissMock = vi.mocked(dismissErrorToast);
const locationReplace = vi.fn();
const originalLocation = window.location;

const bff = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status });
const created = () => bff(201, { id: 'g-1', projectId: PROJECT_ID, name: 'Health Plan' });

type Setup = {
  locale?: Locale;
  projects?: typeof PROJECTS;
  initialProjectId?: string;
  returnHref?: string;
  onCreated?: (goal: { id: string; projectId: string; name: string }) => void;
  guard?: LeaveGuard;
};

function renderForm({
  locale = 'en',
  projects = PROJECTS,
  initialProjectId,
  returnHref,
  onCreated,
  guard = fakeLeaveGuard(),
}: Setup = {}) {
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
  const hook = renderHook(
    () => useCreateGoalForm({ projects, initialProjectId, returnHref, onCreated }),
    { wrapper },
  );
  return { ...hook, invalidate, guard };
}
type Hook = ReturnType<typeof renderForm>;

type Entry = {
  name?: string;
  projectId?: string;
  priority?: string;
  description?: string;
  deadline?: string;
};
type Field = keyof Entry;
async function enter({ result }: Hook, values: Entry) {
  await act(async () => {
    for (const [field, value] of Object.entries(values)) {
      await result.current
        .register(field as Field)
        .onChange({ target: { name: field, value }, type: 'change' });
    }
  });
}
const valid: Entry = {
  name: 'Health  Plan',
  projectId: PROJECT_ID,
  priority: 'P1',
  description: ' Notes ',
  deadline: '2026-06-15',
};
const submit = (hook: Hook) =>
  act(async () => {
    await hook.result.current.onSubmit();
  });
const sentBody = (call = 0) =>
  JSON.parse((fetchMock.mock.calls[call]?.[1] as RequestInit).body as string);

/** Registers a real element for a field, as the form's controls do (the Deadline is a button). */
function attach(hook: Hook, field: Field) {
  const element = document.body.appendChild(
    document.createElement(
      field === 'projectId' ? 'select' : field === 'deadline' ? 'button' : 'input',
    ),
  );
  act(() => {
    hook.result.current.register(field).ref(element);
  });
  return element;
}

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
      pathname: '/en/goals/create',
      search: '',
      replace: locationReplace,
      href: originalLocation.href,
    },
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  document.body.replaceChildren();
  Object.defineProperty(window, 'location', { configurable: true, value: originalLocation });
});

describe('useCreateGoalForm start state (AC-1)', () => {
  it('starts with no errors, a zero counter and idle (AC-1)', () => {
    const { result } = renderForm();

    expect(result.current.fieldErrors).toEqual({
      name: undefined,
      projectId: undefined,
      priority: undefined,
      description: undefined,
      deadline: undefined,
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

describe('useCreateGoalForm validation (AC-2)', () => {
  it('shows Name, Project and Priority errors for an empty submit, sends nothing (AC-2)', async () => {
    const hook = renderForm();

    await submit(hook);

    expect(hook.result.current.fieldErrors).toEqual({
      name: 'This value is too short.',
      projectId: 'Choose a project.',
      priority: 'Choose a priority.',
      description: undefined,
      deadline: undefined,
    });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(hook.result.current.isLoading).toBe(false);
  });

  it('shows the same errors in Ukrainian (AC-2)', async () => {
    const hook = renderForm({ locale: 'uk' });

    await submit(hook);

    expect(hook.result.current.fieldErrors).toMatchObject({
      name: 'Значення закоротке.',
      projectId: 'Оберіть проєкт.',
      priority: 'Оберіть пріоритет.',
    });
  });

  it.each([
    ['a blank name', '   ', 'This value is too short.'],
    ['a one-character name', 'A', 'This value is too short.'],
    ['a 101-unit name', 'a'.repeat(101), 'This value is too long.'],
    ['a name with NUL', 'Al\u0000', 'Remove line breaks, tabs and other control characters.'],
  ])('reports %s under Name (AC-2)', async (_name, name, text) => {
    const hook = renderForm();
    await enter(hook, { ...valid, name });

    await submit(hook);

    expect(hook.result.current.fieldErrors.name).toBe(text);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('reports a Description over 1000 units and flags the counter only after it failed (AC-2)', async () => {
    const hook = renderForm();
    await enter(hook, { ...valid, description: 'a'.repeat(1001) });
    expect(hook.result.current.isDescriptionOverLimit).toBe(false);

    await submit(hook);

    expect(hook.result.current.fieldErrors.description).toBe('This value is too long.');
    expect(hook.result.current.descriptionLength).toBe(1001);
    expect(hook.result.current.isDescriptionOverLimit).toBe(true);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('reports an impossible Deadline from the schema as calendar_date and sends nothing (AC-2, AC-6)', async () => {
    const hook = renderForm();
    await enter(hook, { ...valid, deadline: '2026-02-30' });

    await submit(hook);

    expect(hook.result.current.fieldErrors.deadline).toBe('Choose a valid date.');
    expect(hook.result.current.fieldErrors.name).toBeUndefined();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('shows the Deadline text in Ukrainian (AC-2, AC-6)', async () => {
    const hook = renderForm({ locale: 'uk' });
    await enter(hook, { ...valid, deadline: '2026-02-30' });

    await submit(hook);

    expect(hook.result.current.fieldErrors.deadline).toBe('Оберіть коректну дату.');
  });

  it('reports the Deadline beside the other failing fields of the same submit (AC-2)', async () => {
    const hook = renderForm();
    await enter(hook, { name: 'A', deadline: '2026-02-30' });

    await submit(hook);

    expect(hook.result.current.fieldErrors).toMatchObject({
      name: 'This value is too short.',
      projectId: 'Choose a project.',
      priority: 'Choose a priority.',
      deadline: 'Choose a valid date.',
    });
  });

  it('reads an empty Deadline as no Deadline, with no element registered (AC-2, AC-6)', async () => {
    fetchMock.mockResolvedValue(created());
    const hook = renderForm();
    await enter(hook, { ...valid, deadline: '' });

    await submit(hook);

    expect(sentBody()).toMatchObject({ deadline: null });
  });

  it('handleDeadlineChange clears the Deadline error, then hands the value on (AC-6)', async () => {
    const hook = renderForm();
    await enter(hook, { ...valid, deadline: '2026-02-30' });
    await submit(hook);
    expect(hook.result.current.fieldErrors.deadline).toBeDefined();
    const fieldOnChange = vi.fn();

    act(() => hook.result.current.handleDeadlineChange('2026-06-15', fieldOnChange));

    expect(fieldOnChange).toHaveBeenCalledExactlyOnceWith('2026-06-15');
    expect(hook.result.current.fieldErrors.deadline).toBeUndefined();
  });

  it('focuses the first failing field in tab order, not the last (AC-2)', async () => {
    const hook = renderForm();
    const name = attach(hook, 'name');
    const project = attach(hook, 'projectId');
    const deadline = attach(hook, 'deadline');
    await enter(hook, { name: 'Health', priority: 'P1', deadline: '2026-02-30' });
    await submit(hook);

    await waitFor(() => expect(project).toHaveFocus());
    expect(name).not.toHaveFocus();
    expect(deadline).not.toHaveFocus();
  });

  it('focuses the Deadline when only it fails (AC-2)', async () => {
    const hook = renderForm();
    attach(hook, 'name');
    attach(hook, 'projectId');
    const deadline = attach(hook, 'deadline');
    await enter(hook, { ...valid, deadline: '2026-02-30' });

    await submit(hook);

    await waitFor(() => expect(deadline).toHaveFocus());
  });

  it('removes the error of an edited field and keeps the others until the next submit (AC-2)', async () => {
    const hook = renderForm();
    await submit(hook);

    await enter(hook, { name: 'Health' });

    expect(hook.result.current.fieldErrors.name).toBeUndefined();
    expect(hook.result.current.fieldErrors.projectId).toBeDefined();
    expect(hook.result.current.fieldErrors.priority).toBeDefined();
  });

  it('removes the Deadline error as soon as the Deadline is edited (AC-2)', async () => {
    const hook = renderForm();
    await enter(hook, { ...valid, deadline: '2026-02-30' });
    await submit(hook);
    expect(hook.result.current.fieldErrors.deadline).toBeDefined();

    await enter(hook, { deadline: '2026-06-15' });

    expect(hook.result.current.fieldErrors.deadline).toBeUndefined();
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

describe('useCreateGoalForm success (AC-3)', () => {
  it('sends the five keys, normalized and trimmed, to the same-origin route (AC-3, AC-7)', async () => {
    fetchMock.mockResolvedValue(created());
    const hook = renderForm();
    await enter(hook, valid);

    await submit(hook);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/goals');
    expect(sentBody()).toEqual({
      name: 'Health Plan',
      projectId: PROJECT_ID,
      priority: 'P1',
      description: 'Notes',
      deadline: '2026-06-15',
    });
  });

  it('sends a blank Description and an empty Deadline as null (AC-3)', async () => {
    fetchMock.mockResolvedValue(created());
    const hook = renderForm();
    await enter(hook, { ...valid, description: '   ', deadline: '' });

    await submit(hook);

    expect(sentBody()).toMatchObject({ description: null, deadline: null });
  });

  it('hands the created Goal to onCreated and does not navigate (AC-3, D-01-09)', async () => {
    fetchMock.mockResolvedValue(created());
    const onCreated = vi.fn();
    const hook = renderForm({ onCreated });
    await enter(hook, valid);

    await submit(hook);

    expect(onCreated).toHaveBeenCalledExactlyOnceWith({
      id: 'g-1',
      projectId: PROJECT_ID,
      name: 'Health Plan',
    });
    expect(replace).not.toHaveBeenCalled();
  });

  it.each(['en', 'uk'] as const)(
    'without onCreated replaces the URL with the %s Goal page and shows no toast (AC-3)',
    async (locale) => {
      fetchMock.mockResolvedValue(created());
      const hook = renderForm({ locale });
      await enter(hook, valid);

      await submit(hook);

      expect(replace).toHaveBeenCalledExactlyOnceWith(`/${locale}/goals/g-1`);
      expect(showMock).not.toHaveBeenCalled();
    },
  );

  it('invalidates the Goals List queries so the list shows the new Goal (AC-7)', async () => {
    fetchMock.mockResolvedValue(created());
    const hook = renderForm();
    await enter(hook, valid);

    await submit(hook);

    expect(hook.invalidate).toHaveBeenCalledWith({ queryKey: GOAL_LIST_QUERY_KEY });
  });

  it('also invalidates the Projects queries so the Projects List shows the new count (US-03-17-web AC-6)', async () => {
    fetchMock.mockResolvedValue(created());
    const hook = renderForm();
    await enter(hook, valid);

    await submit(hook);

    expect(hook.invalidate).toHaveBeenCalledWith({ queryKey: ['projects'] });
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

  it('sends one request for two synchronous submits in one tick (AC-4)', async () => {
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

describe('useCreateGoalForm duplicate name (AC-3)', () => {
  const taken = () =>
    bff(409, { code: 'goal_name_taken', fieldErrors: { name: ['goal_name_taken'] } });

  it.each([
    ['en', 'A goal with this name already exists in this project. Archived goals count too.'],
    ['uk', 'Ціль із такою назвою вже існує в цьому проєкті. Архівні цілі теж враховуються.'],
  ] as const)(
    'shows the %s duplicate text on Name, no toast, nothing navigates (AC-3)',
    async (locale, text) => {
      fetchMock.mockResolvedValue(taken());
      const onCreated = vi.fn();
      const hook = renderForm({ locale, onCreated });
      await enter(hook, valid);

      await submit(hook);

      expect(hook.result.current.fieldErrors.name).toBe(text);
      expect(hook.result.current.fieldErrors.projectId).toBeUndefined();
      expect(showMock).not.toHaveBeenCalled();
      expect(onCreated).not.toHaveBeenCalled();
      expect(replace).not.toHaveBeenCalled();
      expect(hook.result.current.isLoading).toBe(false);
    },
  );

  it('focuses the Name field (AC-3)', async () => {
    fetchMock.mockResolvedValue(taken());
    const hook = renderForm();
    const name = attach(hook, 'name');
    attach(hook, 'projectId');
    await enter(hook, valid);

    await submit(hook);

    await waitFor(() => expect(name).toHaveFocus());
  });

  it('sends a name that only differs by case without comparing it in the browser (AC-3)', async () => {
    fetchMock.mockResolvedValue(taken());
    const hook = renderForm();
    await enter(hook, { ...valid, name: 'Health' });
    await submit(hook);

    await enter(hook, { name: 'HEALTH' });
    await submit(hook);

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(sentBody(1).name).toBe('HEALTH');
  });
});

describe('useCreateGoalForm failures (AC-3)', () => {
  it.each([
    [
      'a 400 without usable fieldErrors',
      () => fetchMock.mockResolvedValue(bff(400, { code: 'validation_failed' })),
    ],
    ['a 403', () => fetchMock.mockResolvedValue(bff(403, { code: 'forbidden' }))],
    ['a 404', () => fetchMock.mockResolvedValue(bff(404, { code: 'project_not_found' }))],
    ['a 500', () => fetchMock.mockResolvedValue(bff(500, { code: 'unexpected' }))],
    [
      'an unreadable answer',
      () => fetchMock.mockResolvedValue(new Response('<html>', { status: 502 })),
    ],
    ['a network error', () => fetchMock.mockRejectedValue(new TypeError('network'))],
    ['a timeout', () => fetchMock.mockRejectedValue(new DOMException('slow', 'TimeoutError'))],
  ])(
    'focuses Name, then shows one destructive toast for %s, keeps values, goes idle, retries nothing (AC-3)',
    async (_name, arrange) => {
      arrange();
      const onCreated = vi.fn();
      const hook = renderForm({ onCreated });
      const name = attach(hook, 'name');
      await enter(hook, valid);
      showMock.mockImplementation(() => {
        expect(name).toHaveFocus();
        return 'toast';
      });

      await submit(hook);

      expect(showMock).toHaveBeenCalledExactlyOnceWith({ tone: 'destructive', title: UNEXPECTED });
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(onCreated).not.toHaveBeenCalled();
      expect(replace).not.toHaveBeenCalled();
      expect(hook.result.current.isLoading).toBe(false);
      expect(hook.result.current.fieldErrors.name).toBeUndefined();
    },
  );

  it('sends the entered values again unchanged after a failure (AC-3)', async () => {
    fetchMock.mockResolvedValueOnce(bff(500, { code: 'unexpected' }));
    fetchMock.mockResolvedValueOnce(created());
    const hook = renderForm();
    await enter(hook, valid);
    await submit(hook);

    await submit(hook);

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(sentBody(1)).toEqual(sentBody(0));
  });

  it.each([
    ['session_expired', 'expired'],
    ['session_invalid', 'replaced'],
  ])('takes the session-ended redirect for a 401 %s, no toast (AC-3)', async (code, reason) => {
    fetchMock.mockResolvedValue(bff(401, { code }));
    const hook = renderForm();
    await enter(hook, valid);

    await submit(hook);

    expect(locationReplace).toHaveBeenCalledExactlyOnceWith(
      `/en/session-expired?reason=${reason}&returnTo=%2Fen%2Fgoals%2Fcreate`,
    );
    expect(showMock).not.toHaveBeenCalled();
    expect(replace).not.toHaveBeenCalled();
  });
});

describe('useCreateGoalForm Goals List invalidation (US-03-16-web AC-7)', () => {
  it('does not touch the Goals List on a 401 session end (AC-7)', async () => {
    fetchMock.mockResolvedValue(bff(401, { code: 'session_expired' }));
    const hook = renderForm();
    await enter(hook, valid);

    await submit(hook);

    expect(locationReplace).toHaveBeenCalledTimes(1);
    expect(hook.invalidate).not.toHaveBeenCalledWith({ queryKey: GOAL_LIST_QUERY_KEY });
    expect(hook.invalidate).not.toHaveBeenCalledWith({ queryKey: ['projects'] });
  });
});

describe('useCreateGoalForm locked Project (AC-1, AC-2, AC-6, D-03-36)', () => {
  it('locks the Project of initialProjectId and no other (AC-1)', () => {
    expect(renderForm({ initialProjectId: OTHER_ID }).result.current.lockedProject).toEqual({
      id: OTHER_ID,
      name: 'Career',
    });
    expect(renderForm().result.current.lockedProject).toBeUndefined();
  });

  it('sends the locked Project id although no projectId control is registered (AC-2)', async () => {
    fetchMock.mockResolvedValue(created());
    const hook = renderForm({ initialProjectId: PROJECT_ID });
    expect(hook.result.current.lockedProject).toEqual({ id: PROJECT_ID, name: 'Health Plan' });
    await enter(hook, { name: 'Health', priority: 'P1' });

    await submit(hook);

    expect(sentBody()).toEqual({
      name: 'Health',
      projectId: PROJECT_ID,
      priority: 'P1',
      description: null,
      deadline: null,
    });
  });

  it('does not arm for the lock alone, arms for another changed field and leaves when it is changed back (AC-2, FR-050)', async () => {
    const hook = renderForm({ initialProjectId: PROJECT_ID });
    expect(hook.result.current.lockedProject).toBeDefined();
    await enter(hook, { description: '', deadline: '' });
    expect(vi.mocked(hook.guard.arm)).not.toHaveBeenCalled();

    await enter(hook, { name: 'A' });
    await waitFor(() => expect(vi.mocked(hook.guard.arm)).toHaveBeenCalledTimes(1));
    vi.mocked(hook.guard.leave).mockClear();
    await enter(hook, { name: '' });

    await waitFor(() => expect(hook.guard.leave).toHaveBeenCalledTimes(1));
  });

  it.each([
    ['en', `/en/projects/${PROJECT_ID}`, `/en/projects/${PROJECT_ID}`],
    ['uk', `/uk/projects/${PROJECT_ID}`, `/uk/projects/${PROJECT_ID}`],
  ] as const)(
    'Cancel in %s with return %s leaves the sentinel, then goes to %s (AC-1, AC-6)',
    async (locale, returnHref, target) => {
      const hook = renderForm({ locale, returnHref, initialProjectId: PROJECT_ID });
      const event = { preventDefault: vi.fn() };
      vi.mocked(hook.guard.leave).mockClear(); // the unarmed guard leaves once on mount

      expect(hook.result.current.cancelHref).toBe(target);
      await act(async () => {
        await hook.result.current.handleCancel(event);
      });

      expect(hook.guard.leave).toHaveBeenCalledTimes(1);
      expect(push).toHaveBeenCalledExactlyOnceWith(target);
      expect(vi.mocked(hook.guard.leave).mock.invocationCallOrder[0]).toBeLessThan(
        push.mock.invocationCallOrder[0] as number,
      );
    },
  );

  it('opens the created Goal, not the Project, after a create from a Project (AC-6)', async () => {
    fetchMock.mockResolvedValue(created());
    const hook = renderForm({
      initialProjectId: PROJECT_ID,
      returnHref: `/en/projects/${PROJECT_ID}`,
    });
    await enter(hook, { name: 'Health', priority: 'P1' });

    await submit(hook);

    expect(replace).toHaveBeenCalledExactlyOnceWith('/en/goals/g-1');
  });
});

describe('useCreateGoalForm Project archived meanwhile (AC-4)', () => {
  const archived = () => fetchMock.mockResolvedValue(bff(409, { code: 'project_archived' }));

  it.each([
    ['en', 'This project was archived. Choose another project.'],
    ['uk', 'Цей проєкт заархівували. Оберіть інший проєкт.'],
  ] as const)(
    'puts the %s text under Project, focuses it, shows no toast and keeps the other values (AC-4)',
    async (locale, text) => {
      archived();
      const hook = renderForm({ locale });
      const name = attach(hook, 'name');
      const projectSelect = attach(hook, 'projectId');
      await enter(hook, valid);

      await submit(hook);

      expect(hook.result.current.fieldErrors.projectId).toBe(text);
      await waitFor(() => expect(projectSelect).toHaveFocus());
      expect(name).not.toHaveFocus();
      expect(showMock).not.toHaveBeenCalled();
      expect(hook.result.current.fieldErrors.name).toBeUndefined();
      expect(hook.result.current.isLoading).toBe(false);
      expect(replace).not.toHaveBeenCalled();
    },
  );

  it('stops offering the refused Project and keeps the others, without a re-read (AC-4, C2)', async () => {
    archived();
    const hook = renderForm();
    await enter(hook, valid);

    await submit(hook);

    expect(hook.result.current.offeredProjects).toEqual([{ id: OTHER_ID, name: 'Career' }]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('clears the Project, so the next submit asks for one and sends nothing (AC-4)', async () => {
    archived();
    const hook = renderForm();
    await enter(hook, valid);
    await submit(hook);

    await submit(hook);

    expect(hook.result.current.fieldErrors.projectId).toBe('Choose a project.');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('sends the kept values with the newly chosen Project (AC-4)', async () => {
    fetchMock.mockResolvedValueOnce(bff(409, { code: 'project_archived' }));
    fetchMock.mockResolvedValueOnce(created());
    const hook = renderForm();
    await enter(hook, valid);
    await submit(hook);
    expect(hook.result.current.fieldErrors.projectId).toBeDefined();

    await enter(hook, { projectId: OTHER_ID });
    expect(hook.result.current.fieldErrors.projectId).toBeUndefined();
    await submit(hook);

    expect(sentBody(1)).toEqual({ ...sentBody(0), projectId: OTHER_ID });
    expect(sentBody(0)).toMatchObject({
      name: 'Health Plan',
      priority: 'P1',
      description: 'Notes',
      deadline: '2026-06-15',
    });
    expect(replace).toHaveBeenCalledExactlyOnceWith('/en/goals/g-1');
  });

  it('unlocks a locked Project: no lock, the others offered in order, the error, no toast, values kept (AC-4, D-03-38)', async () => {
    archived();
    const hook = renderForm({ initialProjectId: PROJECT_ID });
    expect(hook.result.current.lockedProject).toBeDefined();
    await enter(hook, { name: 'Health', priority: 'P1', description: 'Notes' });

    await submit(hook);

    expect(hook.result.current.lockedProject).toBeUndefined();
    expect(hook.result.current.offeredProjects).toEqual([{ id: OTHER_ID, name: 'Career' }]);
    expect(hook.result.current.fieldErrors.projectId).toBe(
      'This project was archived. Choose another project.',
    );
    expect(hook.result.current.fieldErrors.name).toBeUndefined();
    expect(showMock).not.toHaveBeenCalled();
    expect(replace).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('keeps the origin return target after the unlock (AC-4)', async () => {
    archived();
    const returnHref = `/en/projects/${PROJECT_ID}`;
    const hook = renderForm({ initialProjectId: PROJECT_ID, returnHref });
    await enter(hook, { name: 'Health', priority: 'P1' });

    await submit(hook);

    expect(hook.result.current.lockedProject).toBeUndefined();
    expect(hook.result.current.cancelHref).toBe(returnHref);
  });

  it('after the unlock asks for a Project locally, then creates the Goal in the chosen one (AC-4)', async () => {
    fetchMock.mockResolvedValueOnce(bff(409, { code: 'project_archived' }));
    fetchMock.mockResolvedValueOnce(created());
    const hook = renderForm({ initialProjectId: PROJECT_ID });
    await enter(hook, { name: 'Health', priority: 'P1' });
    await submit(hook);

    await submit(hook);
    expect(hook.result.current.fieldErrors.projectId).toBe('Choose a project.');
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await enter(hook, { projectId: OTHER_ID });
    await submit(hook);

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(sentBody(1)).toEqual({ ...sentBody(0), projectId: OTHER_ID });
    expect(replace).toHaveBeenCalledExactlyOnceWith('/en/goals/g-1');
  });

  it('keeps the form and an empty list when no Project is left, with the error (AC-4)', async () => {
    archived();
    const hook = renderForm({ projects: [{ id: PROJECT_ID, name: 'Health Plan' }] });
    await enter(hook, valid);

    await submit(hook);

    expect(hook.result.current.offeredProjects).toEqual([]);
    expect(hook.result.current.fieldErrors.projectId).toBe(
      'This project was archived. Choose another project.',
    );
    expect(showMock).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe('useCreateGoalForm locked Project, none left (AC-4)', () => {
  it('keeps the form with an empty list and the error when the locked Project was the only one (AC-4, D-03-38)', async () => {
    fetchMock.mockResolvedValue(bff(409, { code: 'project_archived' }));
    const hook = renderForm({
      projects: [{ id: PROJECT_ID, name: 'Health Plan' }],
      initialProjectId: PROJECT_ID,
    });
    await enter(hook, { name: 'Health', priority: 'P1' });

    await submit(hook);

    expect(hook.result.current.lockedProject).toBeUndefined();
    expect(hook.result.current.offeredProjects).toEqual([]);
    expect(hook.result.current.fieldErrors.projectId).toBe(
      'This project was archived. Choose another project.',
    );
    expect(showMock).not.toHaveBeenCalled();
  });
});

describe('useCreateGoalForm leave guard (AC-4)', () => {
  const armCalls = (hook: Hook) => vi.mocked(hook.guard.arm).mock.calls.length;

  it('does not arm for the empty opening values (AC-4)', async () => {
    const hook = renderForm();

    await enter(hook, { description: '', deadline: '' });

    expect(armCalls(hook)).toBe(0);
  });

  it.each([
    ['Name', { name: '  ' }],
    ['Project', { projectId: PROJECT_ID }],
    ['Priority', { priority: 'P2' }],
    ['Description', { description: ' ' }],
    ['Deadline', { deadline: '2026-06-15' }],
  ] as const)(
    'arms when %s differs from the opening value, raw and untrimmed (AC-4, R13)',
    async (_field, entry) => {
      const hook = renderForm();

      await enter(hook, entry);

      await waitFor(() => expect(armCalls(hook)).toBe(1));
    },
  );

  it('leaves once when the values are changed back, and arms again for a new change (AC-4)', async () => {
    const hook = renderForm();
    await enter(hook, { name: 'A' });
    await waitFor(() => expect(armCalls(hook)).toBe(1));
    vi.mocked(hook.guard.leave).mockClear();

    await enter(hook, { name: '' });

    await waitFor(() => expect(hook.guard.leave).toHaveBeenCalledTimes(1));
    await enter(hook, { name: 'B' });
    await waitFor(() => expect(armCalls(hook)).toBe(2));
  });

  it('leaves before the Goal page opens after a create (AC-4)', async () => {
    fetchMock.mockResolvedValue(created());
    const hook = renderForm();
    await enter(hook, valid);
    await waitFor(() => expect(armCalls(hook)).toBe(1));
    vi.mocked(hook.guard.leave).mockClear();

    await submit(hook);

    expect(replace).toHaveBeenCalledWith('/en/goals/g-1');
    expect(hook.guard.leave).toHaveBeenCalledTimes(1);
    expect(vi.mocked(hook.guard.leave).mock.invocationCallOrder[0]).toBeLessThan(
      replace.mock.invocationCallOrder[0] as number,
    );
    expect(hook.guard.request).not.toHaveBeenCalled();
  });

  it('leaves before onCreated runs (AC-4, AC-5)', async () => {
    fetchMock.mockResolvedValue(created());
    const onCreated = vi.fn();
    const hook = renderForm({ onCreated });
    await enter(hook, valid);
    await waitFor(() => expect(armCalls(hook)).toBe(1));
    vi.mocked(hook.guard.leave).mockClear();

    await submit(hook);

    expect(onCreated).toHaveBeenCalledTimes(1);
    expect(vi.mocked(hook.guard.leave).mock.invocationCallOrder[0]).toBeLessThan(
      onCreated.mock.invocationCallOrder[0] as number,
    );
  });

  it.each([
    ['en', '/en/goals'],
    ['uk', '/uk/goals'],
  ] as const)(
    'Cancel in %s leaves the sentinel, then goes to the Goals list (AC-1, AC-4)',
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

  it('does not touch the guard while a submit is in flight (AC-4)', async () => {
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

describe('useCreateGoalForm goal_deadline_before_today (US-04-21-web AC-4)', () => {
  const refused = () =>
    bff(422, {
      code: 'goal_deadline_before_today',
      fieldErrors: { deadline: ['goal_deadline_before_today'] },
    });

  it.each([
    ['en', "The deadline can't be earlier than today."],
    ['uk', 'Дедлайн не може бути раніше за сьогодні.'],
  ] as const)(
    'shows the %s refusal on Deadline only, focuses it, no toast, nothing navigates (AC-4)',
    async (locale, text) => {
      fetchMock.mockResolvedValue(refused());
      const onCreated = vi.fn();
      const hook = renderForm({ locale, onCreated });
      attach(hook, 'name');
      attach(hook, 'projectId');
      const deadline = attach(hook, 'deadline');
      await enter(hook, valid);

      await submit(hook);

      expect(hook.result.current.fieldErrors.deadline).toBe(text);
      expect(hook.result.current.fieldErrors.name).toBeUndefined();
      await waitFor(() => expect(deadline).toHaveFocus());
      expect(showMock).not.toHaveBeenCalled();
      expect(onCreated).not.toHaveBeenCalled();
      expect(replace).not.toHaveBeenCalled();
      expect(hook.result.current.isLoading).toBe(false);
    },
  );
});
