// The hook is driven through the form it serves: its return shape is not fixed by the plan, its
// observable behaviour (requests, outcomes, focus, guard) is.
import { act, screen, waitFor } from '@testing-library/react';
import { toast } from 'sonner';
import { showErrorToast } from '@/components/ui/error-toast';
import {
  bff,
  chooseGoal,
  dateField,
  dialog,
  fillValid,
  FORM,
  GOAL_READ,
  GOAL_RUN,
  goalField,
  hoursField,
  inDialog,
  noteField,
  openDialog,
  opener,
  renderAddContribution,
  submit,
  submitButton,
  TODAY,
  type Harness,
} from '@/test/contribution-form-harness';

const refresh = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh, push: vi.fn(), replace: vi.fn() }),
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
  fetchMock.mockReset().mockResolvedValue(bff(201, { id: 'c-1' }));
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
const sentBody = (call = 0) =>
  JSON.parse((fetchMock.mock.calls[call]?.[1] as RequestInit).body as string) as Record<
    string,
    unknown
  >;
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
      fetchMock.mockResolvedValue(bff(status, { id: 'c-1' }));
      const harness = await ready();
      await harness.user.type(noteField(), ' Ran ');

      await submit(harness);

      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      expect(fetchMock).toHaveBeenCalledTimes(1);
      const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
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

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(sentBody()).toMatchObject({ note: null, durationMinutes: 90 });
  });

  it('sends the same requestId on a repeat after an unclear failure and a new one for a new opening (AC-3, ADR-016 §3)', async () => {
    fetchMock
      .mockRejectedValueOnce(new DOMException('slow', 'TimeoutError'))
      .mockResolvedValue(bff(201, { id: 'c-1' }));
    const harness = await ready();

    await submit(harness);
    await screen.findByRole('alert');
    await submit(harness);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(sentBody(1).requestId).toBe(sentBody(0).requestId);
    await openDialog(harness);
    await fillValid(harness);
    await submit(harness);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(3));
    expect(sentBody(2).requestId).toMatch(UUID);
    expect(sentBody(2).requestId).not.toBe(sentBody(0).requestId);
  });

  it('sends nothing twice for a double submit while the first is pending (AC-3)', async () => {
    let finish: (response: Response) => void = () => {};
    fetchMock.mockReturnValue(new Promise<Response>((resolve) => (finish = resolve)));
    const harness = await ready();

    await submit(harness);
    await submit(harness);
    await harness.user.keyboard('{Control>}{Enter}{/Control}');

    expect(fetchMock).toHaveBeenCalledTimes(1);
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
      fetchMock.mockResolvedValue(bff(status, { code, fieldErrors: { date: [code] } }));
      const harness = await ready();

      await submit(harness);

      expect(await inDialog().findByText(text)).toBeVisible();
      expect(dateField()).toHaveAttribute('aria-invalid', 'true');
      await waitFor(() => expect(dateField()).toHaveFocus());
      expect(hoursField()).toHaveValue('1');
      expect(goalField()).toHaveTextContent('Run — Health Plan');
      expect(screen.queryByRole('alert')).toBeNull();
      noToast();
      expect(invalidated(harness)).toBe(true);
      expect(refresh).not.toHaveBeenCalled();
    },
  );

  it('removes the Date message when another Date is chosen (AC-4)', async () => {
    fetchMock.mockResolvedValue(
      bff(409, { code: 'week_finalized', fieldErrors: { date: ['week_finalized'] } }),
    );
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
      fetchMock.mockResolvedValue(bff(status, { code, fieldErrors: { goalId: [code] } }));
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
    fetchMock.mockResolvedValue(
      bff(409, { code: 'goal_archived', fieldErrors: { goalId: ['goal_archived'] } }),
    );
    const harness = await ready();
    await submit(harness);
    await inDialog().findByText(TEXTS.goalUnavailable);

    act(() => harness.reread({ today: TODAY, goals: [FORM.goals[1]!] }));

    await waitFor(() => expect(goalField()).toHaveTextContent('Select a goal'));
    expect(inDialog().getByText(TEXTS.goalUnavailable)).toBeVisible();
    fetchMock.mockClear();
    await submit(harness);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(inDialog().getByText(TEXTS.goalRequired)).toBeVisible();
    await chooseGoal(harness, 'Read — Career');
    expect(inDialog().queryByText(TEXTS.goalUnavailable)).toBeNull();
    await submit(harness);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(sentBody().goalId).toBe(GOAL_READ);
  });

  it('keeps the dialog open with no Goal offered and the Goal error when the re-read leaves no eligible Goal (AC-4, R17)', async () => {
    fetchMock.mockResolvedValue(
      bff(409, { code: 'goal_completed', fieldErrors: { goalId: ['goal_completed'] } }),
    );
    const harness = await ready();
    await submit(harness);
    await inDialog().findByText(TEXTS.goalUnavailable);

    act(() => harness.reread({ today: TODAY, goals: [] }, 0));

    expect(dialog()).toBeVisible();
    expect(inDialog().getByText(TEXTS.goalUnavailable)).toBeVisible();
    expect(hoursField()).toHaveValue('1');
    await harness.user.click(goalField());
    expect(screen.queryByRole('option')).toBeNull();
  });
});

describe('other outcomes (US-04-04-web AC-4)', () => {
  it('shows each 400 field error under its field (AC-4)', async () => {
    fetchMock.mockResolvedValue(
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
    ['a timeout', () => fetchMock.mockRejectedValue(new DOMException('slow', 'TimeoutError'))],
    ['a network error', () => fetchMock.mockRejectedValue(new TypeError('network'))],
    ['a 500', () => fetchMock.mockResolvedValue(bff(500, { code: 'unexpected' }))],
    ['an unknown code', () => fetchMock.mockResolvedValue(bff(422, { code: 'whatever' }))],
    [
      'a requestId error',
      () =>
        fetchMock.mockResolvedValue(
          bff(400, { code: 'validation_failed', fieldErrors: { requestId: ['is_uuid'] } }),
        ),
    ],
    [
      'an unknown goalId code',
      () =>
        fetchMock.mockResolvedValue(
          bff(409, { code: 'other', fieldErrors: { goalId: ['other'] } }),
        ),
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
      expect(goalField()).toHaveTextContent('Run — Health Plan');
      await waitFor(() => expect(submitButton()).toHaveFocus());
      expect(submitButton()).toBeEnabled();
      noToast();
      expect(invalidated(harness)).toBe(true);
      fetchMock.mockResolvedValue(bff(201, { id: 'c-1' }));
      await submit(harness);
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      expect(sentBody(1).requestId).toBe(sentBody(0).requestId);
    },
  );

  it('clears the banner at the next submit (AC-4)', async () => {
    fetchMock.mockResolvedValueOnce(bff(500, { code: 'unexpected' }));
    let finish: (response: Response) => void = () => {};
    fetchMock.mockReturnValueOnce(new Promise<Response>((resolve) => (finish = resolve)));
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
      fetchMock.mockResolvedValue(bff(401, { code }));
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
