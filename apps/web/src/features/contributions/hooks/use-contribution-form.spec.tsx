// The hook is driven through the form it serves: its return shape is not fixed by the plan, its
// observable behaviour (requests, outcomes, focus, guard) is.
import { act, screen, waitFor } from '@testing-library/react';
import { toast } from 'sonner';
import { showErrorToast } from '@/components/ui/error-toast';
import { getDashboardSaves } from '@/lib/utils/dashboard-save-store';
import { QUERY_DEFAULTS } from '@/providers/query-provider';
import { goOffline, goOnline, flush, resetOnline } from '@/test/offline';
import {
  bff,
  chooseGoal,
  dateField,
  dialog,
  fillValid,
  fails,
  FORM,
  FORM_SHARED,
  GOAL_READ,
  GOAL_RUN,
  goalField,
  hoursField,
  inDialog,
  listedOptions,
  noteField,
  openDialog,
  opener,
  postCalls,
  projectField,
  renderAddContribution,
  routeBff,
  sentBody as sentBodyOf,
  submit,
  submitButton,
  TODAY,
  type Harness,
} from '@/test/contribution-form-harness';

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
/** The save answers with `response`; the day's total keeps its default. */
const postWith = (response: Response) => routeBff(fetchMock, { post: () => response.clone() });
const postFails = (error: unknown) => routeBff(fetchMock, { post: fails(error) });
const locationReplace = vi.fn();
const originalLocation = window.location;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TEXTS = {
  saveFailed: "Couldn't save the contribution. Try again.",
  goalUnavailable: 'This goal can no longer receive contributions. Choose another goal.',
  weekFinalized: 'The week of this date is finalized. Choose a date in an open week.',
  notActive: 'The goal was not active on this date.',
  future: 'Future dates are not allowed.',
  tooLong: 'This value is too long.',
  goalRequired: 'Select a goal.',
};

beforeEach(async () => {
  // A dialog left open by the previous test reports its close-autofocus in a timeout after cleanup.
  await new Promise((resolve) => setTimeout(resolve));
  vi.clearAllMocks();
  fetchMock.mockReset();
  routeBff(fetchMock);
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

const noToast = () => {
  expect(showErrorToast).not.toHaveBeenCalled();
  expect(toast).not.toHaveBeenCalled();
  expect(toast.success).not.toHaveBeenCalled();
  expect(toast.error).not.toHaveBeenCalled();
};
const sentBody = (call = 0) => sentBodyOf(fetchMock, call);
const invalidated = (harness: Harness) =>
  harness.invalidate.mock.calls.some(
    ([filters]) =>
      JSON.stringify((filters as { queryKey?: unknown }).queryKey) === '["contributions"]',
  );
const unsaved = () => screen.queryByRole('dialog', { name: 'Unsaved changes' });

async function ready() {
  const harness = renderAddContribution();
  await openDialog(harness);
  await fillValid(harness);
  return harness;
}

describe('a valid submit (US-04-04-web AC-3)', () => {
  it.each([201, 200])(
    'posts the values once, closes on %d, re-reads the Contributions, shows no notification and returns the focus (AC-3)',
    async (status) => {
      postWith(bff(status, { id: 'c-1' }));
      const harness = await ready();
      await harness.user.type(noteField(), ' Ran ');

      await submit(harness);

      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      expect(postCalls(fetchMock)).toHaveLength(1);
      const [url, init] = postCalls(fetchMock)[0] as [string, RequestInit];
      expect(url).toBe('/api/contributions');
      expect(init.method).toBe('POST');
      expect(sentBody()).toEqual({
        goalId: GOAL_RUN,
        date: TODAY,
        durationMinutes: 90,
        note: 'Ran',
        requestId: expect.stringMatching(UUID),
      });
      expect(invalidated(harness)).toBe(true);
      expect(screen.queryByRole('alert')).toBeNull();
      noToast();
      expect(unsaved()).toBeNull();
      await waitFor(() => expect(opener()).toHaveFocus());
    },
  );

  it('sends a blank Note as null and the typed Hours and Minutes as minutes (AC-3)', async () => {
    const harness = await ready();

    await submit(harness);

    await waitFor(() => expect(postCalls(fetchMock)).not.toHaveLength(0));
    expect(sentBody()).toMatchObject({ note: null, durationMinutes: 90 });
  });

  it('sends the same requestId on a repeat after an unclear failure and a new one for a new opening (AC-3, ADR-016 §3)', async () => {
    routeBff(fetchMock, {
      post: [fails(new DOMException('slow', 'TimeoutError')), () => bff(201, { id: 'c-1' })],
    });
    const harness = await ready();

    await submit(harness);
    await screen.findByRole('alert');
    await submit(harness);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    expect(postCalls(fetchMock)).toHaveLength(2);
    expect(sentBody(1).requestId).toBe(sentBody(0).requestId);
    await openDialog(harness);
    await fillValid(harness);
    await submit(harness);
    await waitFor(() => expect(postCalls(fetchMock)).toHaveLength(3));
    expect(sentBody(2).requestId).toMatch(UUID);
    expect(sentBody(2).requestId).not.toBe(sentBody(0).requestId);
  });

  it('sends nothing twice for a double submit while the first is pending (AC-3)', async () => {
    let finish: (response: Response) => void = () => {};
    routeBff(fetchMock, { post: () => new Promise<Response>((resolve) => (finish = resolve)) });
    const harness = await ready();

    await submit(harness);
    await submit(harness);
    await harness.user.keyboard('{Control>}{Enter}{/Control}');

    expect(postCalls(fetchMock)).toHaveLength(1);
    await act(async () => finish(bff(201, { id: 'c-1' })));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});

describe('a refused Date (US-04-04-web AC-4)', () => {
  it.each([
    [409, 'week_finalized', TEXTS.weekFinalized],
    [422, 'goal_not_active_on_date', TEXTS.notActive],
    [422, 'date_in_future', TEXTS.future],
  ])(
    'shows the %d %s message under Date, focuses Date and keeps the values (AC-4)',
    async (status, code, text) => {
      postWith(bff(status, { code, fieldErrors: { date: [code] } }));
      const harness = await ready();

      await submit(harness);

      expect(await inDialog().findByText(text)).toBeVisible();
      expect(dateField()).toHaveAttribute('aria-invalid', 'true');
      await waitFor(() => expect(dateField()).toHaveFocus());
      expect(hoursField()).toHaveValue('1');
      expect(goalField()).toHaveTextContent('Run');
      expect(screen.queryByRole('alert')).toBeNull();
      noToast();
      expect(invalidated(harness)).toBe(true);
      expect(refresh).not.toHaveBeenCalled();
    },
  );

  it('removes the Date message when another Date is chosen (AC-4)', async () => {
    postWith(bff(409, { code: 'week_finalized', fieldErrors: { date: ['week_finalized'] } }));
    const harness = await ready();
    await submit(harness);
    await inDialog().findByText(TEXTS.weekFinalized);

    await harness.user.click(dateField());
    await harness.user.click(await screen.findByRole('button', { name: /December 9, 2026/ }));

    await waitFor(() => expect(inDialog().queryByText(TEXTS.weekFinalized)).toBeNull());
  });
});

describe('a refused Goal (US-04-04-web AC-4)', () => {
  it.each([
    [409, 'project_archived'],
    [409, 'goal_archived'],
    [409, 'goal_completed'],
    [404, 'goal_not_found'],
    [403, 'forbidden'],
  ])(
    'shows the Goal message for %d %s under Goal, focuses Goal, re-reads the choices and keeps the other values (AC-4)',
    async (status, code) => {
      postWith(bff(status, { code, fieldErrors: { goalId: [code] } }));
      const harness = await ready();

      await submit(harness);

      expect(await inDialog().findByText(TEXTS.goalUnavailable)).toBeVisible();
      await waitFor(() => expect(goalField()).toHaveFocus());
      expect(goalField()).toHaveAttribute('aria-invalid', 'true');
      expect(hoursField()).toHaveValue('1');
      expect(refresh).toHaveBeenCalled();
      expect(invalidated(harness)).toBe(true);
      expect(screen.queryByRole('alert')).toBeNull();
      noToast();
    },
  );

  it('drops the refused Goal when the new choices lack it, keeps the error until Goal changes and never sends the refused id again (AC-4, R17)', async () => {
    postWith(bff(409, { code: 'goal_archived', fieldErrors: { goalId: ['goal_archived'] } }));
    const harness = await ready();
    await submit(harness);
    await inDialog().findByText(TEXTS.goalUnavailable);

    act(() =>
      harness.reread({ today: TODAY, goals: [FORM.goals[1]!], projects: [FORM.projects[0]!] }),
    );

    await waitFor(() => expect(goalField()).toHaveTextContent('Select a goal'));
    expect(projectField()).toHaveTextContent('Select a project');
    expect(inDialog().getByText(TEXTS.goalUnavailable)).toBeVisible();
    fetchMock.mockClear();
    await submit(harness);
    expect(postCalls(fetchMock)).toHaveLength(0);
    expect(inDialog().getByText(TEXTS.goalRequired)).toBeVisible();
    await chooseGoal(harness, 'Read');
    expect(inDialog().queryByText(TEXTS.goalUnavailable)).toBeNull();
    await submit(harness);
    await waitFor(() => expect(postCalls(fetchMock)).toHaveLength(1));
    expect(sentBody().goalId).toBe(GOAL_READ);
  });

  it('keeps the dialog open with no Goal offered and the Goal error when the re-read leaves no eligible Goal (AC-4, R17)', async () => {
    postWith(bff(409, { code: 'goal_completed', fieldErrors: { goalId: ['goal_completed'] } }));
    const harness = await ready();
    await submit(harness);
    await inDialog().findByText(TEXTS.goalUnavailable);

    act(() => harness.reread({ today: TODAY, goals: [], projects: [] }, 0));

    expect(dialog()).toBeVisible();
    expect(inDialog().getByText(TEXTS.goalUnavailable)).toBeVisible();
    expect(hoursField()).toHaveValue('1');
    await harness.user.click(goalField());
    expect(screen.queryByRole('option')).toBeNull();
  });
});

describe('a refused Goal and the Project (US-04-23-web AC-5)', () => {
  const refuse = () =>
    postWith(bff(409, { code: 'goal_archived', fieldErrors: { goalId: ['goal_archived'] } }));

  it('shows no Project and every offered Goal when the re-read no longer offers the chosen Project, the Goal error staying (AC-5)', async () => {
    refuse();
    const harness = await ready();
    await submit(harness);
    await inDialog().findByText(TEXTS.goalUnavailable);
    expect(projectField()).toHaveTextContent('Health Plan');

    act(() =>
      harness.reread({
        today: TODAY,
        goals: [
          { id: 'g-read', label: 'Read', projectId: 'p-career' },
          { id: 'g-walk', label: 'Walk', projectId: 'p-garden' },
        ],
        projects: [
          { id: 'p-career', name: 'Career' },
          { id: 'p-garden', name: 'Garden' },
        ],
      }),
    );

    await waitFor(() => expect(projectField()).toHaveTextContent('Select a project'));
    expect(goalField()).toHaveTextContent('Select a goal');
    expect(inDialog().getByText(TEXTS.goalUnavailable)).toBeVisible();
    expect(await listedOptions(harness, goalField())).toEqual(['Read', 'Walk']);
  });

  it('keeps the chosen Project and offers only its Goals when the re-read still offers it (AC-5)', async () => {
    refuse();
    const harness = await ready();
    await submit(harness);
    await inDialog().findByText(TEXTS.goalUnavailable);

    act(() =>
      harness.reread({
        today: TODAY,
        goals: [FORM_SHARED.goals[1]!, FORM_SHARED.goals[2]!],
        projects: FORM_SHARED.projects,
      }),
    );

    await waitFor(() => expect(goalField()).toHaveTextContent('Select a goal'));
    expect(projectField()).toHaveTextContent('Health Plan');
    expect(inDialog().getByText(TEXTS.goalUnavailable)).toBeVisible();
    expect(await listedOptions(harness, goalField())).toEqual(['Swim']);
  });
});

describe('other outcomes (US-04-04-web AC-4)', () => {
  it('shows each 400 field error under its field (AC-4)', async () => {
    postWith(
      bff(400, {
        code: 'validation_failed',
        fieldErrors: { note: ['max_length'], date: ['calendar_date'] },
      }),
    );
    const harness = await ready();

    await submit(harness);

    expect(await inDialog().findByText(TEXTS.tooLong)).toBeVisible();
    expect(inDialog().getByText('Choose a valid date.')).toBeVisible();
    expect(noteField()).toHaveAttribute('aria-invalid', 'true');
    expect(screen.queryByRole('alert')).toBeNull();
    noToast();
  });

  it.each([
    ['a timeout', () => postFails(new DOMException('slow', 'TimeoutError'))],
    ['a network error', () => postFails(new TypeError('network'))],
    ['a 500', () => postWith(bff(500, { code: 'unexpected' }))],
    ['an unknown code', () => postWith(bff(422, { code: 'whatever' }))],
    [
      'a requestId error',
      () =>
        postWith(bff(400, { code: 'validation_failed', fieldErrors: { requestId: ['is_uuid'] } })),
    ],
    [
      'an unknown goalId code',
      () => postWith(bff(409, { code: 'other', fieldErrors: { goalId: ['other'] } })),
    ],
  ])(
    'shows the banner inside the dialog for %s, no toast, values and requestId kept, focus on Add (AC-4, D-04-27)',
    async (_name, arrange) => {
      arrange();
      const harness = await ready();

      await submit(harness);

      const banner = await inDialog().findByRole('alert');
      expect(banner).toHaveTextContent(TEXTS.saveFailed);
      expect(dialog()).toContainElement(banner);
      expect(
        banner.compareDocumentPosition(submitButton()) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
      expect(hoursField()).toHaveValue('1');
      expect(goalField()).toHaveTextContent('Run');
      await waitFor(() => expect(submitButton()).toHaveFocus());
      expect(submitButton()).toBeEnabled();
      noToast();
      expect(invalidated(harness)).toBe(true);
      postWith(bff(201, { id: 'c-1' }));
      await submit(harness);
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      expect(sentBody(1).requestId).toBe(sentBody(0).requestId);
    },
  );

  it('clears the banner at the next submit (AC-4)', async () => {
    let finish: (response: Response) => void = () => {};
    routeBff(fetchMock, {
      post: [
        () => bff(500, { code: 'unexpected' }),
        () => new Promise<Response>((resolve) => (finish = resolve)),
      ],
    });
    const harness = await ready();
    await submit(harness);
    await screen.findByRole('alert');

    await submit(harness);

    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
    await act(async () => finish(bff(201, { id: 'c-1' })));
  });
});

describe('an ended session (US-04-04-web AC-5)', () => {
  it.each(['session_expired', 'session_invalid', 'session_missing'])(
    'replaces the page after a 401 %s, disarms the guard first, shows no error and does not re-read (AC-5)',
    async (code) => {
      postWith(bff(401, { code }));
      const harness = await ready();

      await submit(harness);

      await waitFor(() => expect(locationReplace).toHaveBeenCalledTimes(1));
      expect(locationReplace.mock.calls[0]?.[0]).toEqual(expect.any(String));
      expect(screen.queryByRole('alert')).toBeNull();
      noToast();
      expect(inDialog().queryByText(TEXTS.saveFailed)).toBeNull();
      const event = new Event('beforeunload', { cancelable: true });
      window.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
      expect(invalidated(harness)).toBe(false);
    },
  );
});

describe('a save while offline (US-00-36-web AC-1, AC-2, AC-3)', () => {
  afterEach(resetOnline);

  async function readyOffline() {
    const harness = renderAddContribution({ defaultOptions: QUERY_DEFAULTS });
    await openDialog(harness);
    await fillValid(harness);
    postFails(new TypeError('Failed to fetch'));
    goOffline();
    return harness;
  }

  it('fails at once inside the dialog, keeps the values and sends nothing when the connection returns (AC-1, AC-2, AC-3)', async () => {
    const harness = await readyOffline();

    await submit(harness);

    const banner = await inDialog().findByRole('alert');
    expect(banner).toHaveTextContent(TEXTS.saveFailed);
    expect(postCalls(fetchMock)).toHaveLength(1);
    expect(hoursField()).toHaveValue('1');
    expect(goalField()).toHaveTextContent('Run');
    await waitFor(() => expect(submitButton()).toHaveFocus());
    expect(submitButton()).toBeEnabled();
    noToast();
    goOnline();
    await act(flush);
    expect(postCalls(fetchMock)).toHaveLength(1);
  });

  it('asks before any exit but Cancel, which leaves without a question (AC-2)', async () => {
    const harness = await readyOffline();
    await submit(harness);
    await inDialog().findByRole('alert');

    await harness.user.keyboard('{Escape}');
    expect(await screen.findByRole('dialog', { name: 'Unsaved changes' })).toBeInTheDocument();
    await harness.user.click(screen.getByRole('button', { name: 'Stay on Page' }));
    await waitFor(() => expect(unsaved()).toBeNull());
    await harness.user.click(inDialog().getByRole('button', { name: 'Cancel' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(unsaved()).toBeNull();
  });

  it('sends a second save when the user submits again (AC-1, AC-3)', async () => {
    const harness = await readyOffline();
    await submit(harness);
    await inDialog().findByRole('alert');

    await submit(harness);

    await waitFor(() => expect(postCalls(fetchMock)).toHaveLength(2));
  });
});

describe('the save signal of the Dashboard (US-07-08-web AC-1, AC-2)', () => {
  it.each([
    ['a created Contribution', 1, () => bff(201, { id: 'c-1' })],
    [
      'a refusal',
      0,
      () => bff(409, { code: 'week_finalized', fieldErrors: { date: ['week_finalized'] } }),
    ],
    ['a failure', 0, () => bff(500, { code: 'unexpected' })],
  ])('raises it for %s %i times', async (_name, raised, answer) => {
    routeBff(fetchMock, { post: answer });
    const harness = await ready();
    const before = getDashboardSaves();

    await submit(harness);

    await waitFor(() => expect(invalidated(harness)).toBe(true));
    expect(getDashboardSaves() - before).toBe(raised);
  });
});
