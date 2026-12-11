import { act, screen, waitFor } from '@testing-library/react';
import {
  dialog,
  hoursField,
  inDialog,
  minutesField,
  noteField,
  opener,
  postCalls,
  reply,
  routeBff,
  sentBody,
  submitButton,
} from '@/test/contribution-form-harness';
import {
  fixedGoalBox,
  GOAL,
  GOAL_FORM,
  renderGoalContribution,
  type GoalHarness,
  openDialog,
  submit,
} from '@/test/goal-contribution-harness';

const refresh = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh, push: vi.fn(), replace: vi.fn() }),
}));

const fetchMock = vi.fn<typeof fetch>();
const PATH = '/en/goals/g-1';
const GOAL_REFUSED = 'This goal can no longer receive contributions. Choose another goal.';

beforeEach(async () => {
  // A dialog left open by the previous test reports its close-autofocus in a timeout after cleanup.
  await new Promise((resolve) => setTimeout(resolve));
  fetchMock.mockReset();
  routeBff(fetchMock);
  refresh.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  window.history.replaceState({}, '', PATH);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const gone = () => waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
const fill = async (harness: GoalHarness, hours = '1', minutes = '30') => {
  await harness.user.type(hoursField(), hours);
  if (minutes) await harness.user.type(minutesField(), minutes);
};
const plain = (text: string | null) => (text ?? '').replace(/\s/g, ' ');

describe('GoalContributionDialog save (US-04-12-web AC-3)', () => {
  it.each([
    [201, 'a created entry'],
    [200, 'a repeat of the same save'],
  ])(
    'closes on %d (%s), sends the body with the fixed Goal and invalidates the Contributions (AC-3)',
    async (status) => {
      routeBff(fetchMock, { post: reply(status, { id: 'c-1' }) });
      const harness = renderGoalContribution();
      await openDialog(harness);
      await fill(harness);

      await submit(harness);

      await gone();
      expect(sentBody(fetchMock)).toEqual({
        goalId: GOAL.id,
        date: GOAL_FORM.today,
        durationMinutes: 90,
        note: null,
        requestId: expect.any(String),
      });
      await waitFor(() =>
        expect(harness.invalidate).toHaveBeenCalledWith(
          expect.objectContaining({ queryKey: ['contributions'] }),
        ),
      );
    },
  );

  it('returns the focus to Add Contribution and shows no toast, status line or URL change (AC-3)', async () => {
    const harness = renderGoalContribution();
    await openDialog(harness);
    await fill(harness);

    await submit(harness);

    await gone();
    await waitFor(() => expect(opener()).toHaveFocus());
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(window.location.pathname + window.location.search).toBe(PATH);
    expect(refresh).not.toHaveBeenCalled();
  });

  it('uses a new requestId for the next opening (AC-3)', async () => {
    const harness = renderGoalContribution();
    await openDialog(harness);
    await fill(harness);
    await submit(harness);
    await gone();
    await waitFor(() => expect(opener()).toHaveFocus());

    await openDialog(harness);
    await fill(harness, '2', '');
    await submit(harness);

    await waitFor(() => expect(postCalls(fetchMock)).toHaveLength(2));
    expect(sentBody(fetchMock, 1).requestId).not.toBe(sentBody(fetchMock, 0).requestId);
  });

  it('returns the focus to the page title when the re-read removed the trigger (AC-3, AC-6)', async () => {
    const harness = renderGoalContribution();
    await openDialog(harness);
    act(() => harness.reread(GOAL_FORM, false));

    await harness.user.click(inDialog().getByRole('button', { name: 'Cancel' }));

    await waitFor(() =>
      expect(screen.getByRole('heading', { name: 'Goal Details' })).toHaveFocus(),
    );
  });
});

describe('GoalContributionDialog behaves as on the List (US-04-12-web AC-5)', () => {
  it('shows a refused date under Date and keeps the values (AC-5)', async () => {
    routeBff(fetchMock, {
      post: reply(422, { code: 'date_in_future', fieldErrors: { date: ['date_in_future'] } }),
    });
    const harness = renderGoalContribution();
    await openDialog(harness);
    await fill(harness);

    await submit(harness);

    expect(await inDialog().findByText('Future dates are not allowed.')).toBeVisible();
    expect(hoursField()).toHaveValue('1');
    expect(minutesField()).toHaveValue('30');
    expect(dialog()).toBeVisible();
    expect(refresh).not.toHaveBeenCalled();
  });

  it('shows the failure banner inside the dialog, keeps the values and repeats the same requestId (AC-5)', async () => {
    routeBff(fetchMock, { post: reply(500, { code: 'unexpected' }) });
    const harness = renderGoalContribution();
    await openDialog(harness);
    await fill(harness);

    await submit(harness);

    expect(await inDialog().findByRole('alert')).toHaveTextContent(
      "Couldn't save the contribution. Try again.",
    );
    expect(hoursField()).toHaveValue('1');
    routeBff(fetchMock);
    await submit(harness);
    await gone();
    expect(sentBody(fetchMock, 1).requestId).toBe(sentBody(fetchMock, 0).requestId);
  });

  it('shows the daily-total warning above the actions and still saves (AC-5)', async () => {
    routeBff(fetchMock, { total: reply(200, { totalMinutes: 1380, count: 1 }) });
    const harness = renderGoalContribution();
    await openDialog(harness);

    await fill(harness, '1', '1');

    await waitFor(() =>
      expect(plain(inDialog().getByRole('status').textContent)).toContain('24 h 1 min'),
    );
    await submit(harness);
    await gone();
    expect(postCalls(fetchMock)).toHaveLength(1);
  });

  it('moves from Hours to Minutes to Note on Enter and never submits (AC-5)', async () => {
    const harness = renderGoalContribution();
    await openDialog(harness);
    await fill(harness);

    hoursField().focus();
    await harness.user.keyboard('{Enter}');
    expect(minutesField()).toHaveFocus();
    await harness.user.keyboard('{Enter}');
    expect(noteField()).toHaveFocus();
    expect(postCalls(fetchMock)).toHaveLength(0);
  });

  it('submits on Ctrl+Enter from Hours (AC-5)', async () => {
    const harness = renderGoalContribution();
    await openDialog(harness);
    await fill(harness);

    hoursField().focus();
    await harness.user.keyboard('{Control>}{Enter}{/Control}');

    await gone();
    expect(postCalls(fetchMock)).toHaveLength(1);
  });

  it('asks before leaving the page with changed values: Back shows Unsaved changes (AC-5)', async () => {
    vi.spyOn(window.history, 'back').mockImplementation(() => {});
    const harness = renderGoalContribution();
    await openDialog(harness);
    await harness.user.type(hoursField(), '1');

    act(() => {
      window.history.replaceState({}, '');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });

    expect(await screen.findByRole('dialog', { name: 'Unsaved changes' })).toBeVisible();
  });
});

describe('GoalContributionDialog Goal refusals (US-04-12-web AC-6)', () => {
  const REFUSALS = [
    [409, 'goal_completed'],
    [409, 'goal_archived'],
    [409, 'project_archived'],
    [404, 'goal_not_found'],
    [403, 'forbidden'],
  ] as const;

  it.each(REFUSALS)(
    'shows goalUnavailable under the fixed Goal for %d %s, focuses it, keeps the values and re-reads the page (AC-6)',
    async (status, code) => {
      routeBff(fetchMock, { post: reply(status, { code, fieldErrors: { goalId: [code] } }) });
      const harness = renderGoalContribution();
      await openDialog(harness);
      await fill(harness, '1', '30');
      await harness.user.type(noteField(), 'Morning');

      await submit(harness);

      expect(await inDialog().findByText(GOAL_REFUSED)).toBeVisible();
      expect(fixedGoalBox()).toHaveAccessibleDescription(GOAL_REFUSED);
      await waitFor(() => expect(fixedGoalBox()).toHaveFocus());
      expect(inDialog().queryByRole('alert')).toBeNull();
      expect(hoursField()).toHaveValue('1');
      expect(minutesField()).toHaveValue('30');
      expect(noteField()).toHaveValue('Morning');
      expect(refresh).toHaveBeenCalledTimes(1);
      expect(dialog()).toBeVisible();
      expect(submitButton()).toBeEnabled();
    },
  );

  it.each(REFUSALS)(
    'keeps the Goal fixed after %d %s: a repeat sends the same goalId and gets the same refusal (AC-6)',
    async (status, code) => {
      routeBff(fetchMock, { post: reply(status, { code, fieldErrors: { goalId: [code] } }) });
      const harness = renderGoalContribution();
      await openDialog(harness);
      await fill(harness);
      await submit(harness);
      await inDialog().findByText(GOAL_REFUSED);

      act(() => harness.reread(null));
      await submit(harness);

      await waitFor(() => expect(postCalls(fetchMock)).toHaveLength(2));
      expect(sentBody(fetchMock, 1).goalId).toBe(GOAL.id);
      expect(sentBody(fetchMock, 1).requestId).toBe(sentBody(fetchMock, 0).requestId);
      expect(fixedGoalBox()).toHaveTextContent('Run');
      expect(await inDialog().findByText(GOAL_REFUSED)).toBeVisible();
    },
  );

  it('sends the focus to the page title when the refusal removed Add Contribution and the dialog closes (AC-6)', async () => {
    routeBff(fetchMock, {
      post: reply(409, { code: 'goal_completed', fieldErrors: { goalId: ['goal_completed'] } }),
    });
    const harness = renderGoalContribution();
    await openDialog(harness);
    await fill(harness);
    await submit(harness);
    await inDialog().findByText(GOAL_REFUSED);

    act(() => harness.reread(GOAL_FORM, false));
    await harness.user.click(inDialog().getByRole('button', { name: 'Cancel' }));

    await gone();
    await waitFor(() =>
      expect(screen.getByRole('heading', { name: 'Goal Details' })).toHaveFocus(),
    );
  });

  it('shows the Ukrainian refusal text (AC-6)', async () => {
    routeBff(fetchMock, {
      post: reply(409, { code: 'goal_archived', fieldErrors: { goalId: ['goal_archived'] } }),
    });
    const harness = renderGoalContribution({ locale: 'uk' });
    await openDialog(harness, 'uk');
    await harness.user.type(hoursField('uk'), '1');

    await submit(harness, 'uk');

    expect(
      await inDialog('uk').findByText(
        'До цієї цілі більше не можна додавати внески. Оберіть іншу ціль.',
      ),
    ).toBeVisible();
  });
});
