// The fixed-Goal mode of the form hook, observed through the dialog it drives.
import { act, screen, waitFor } from '@testing-library/react';
import {
  dateField,
  hoursField,
  inDialog,
  minutesField,
  noteField,
  routeBff,
} from '@/test/contribution-form-harness';
import {
  fixedGoalBox,
  fixedProjectBox,
  GOAL_FORM,
  renderGoalContribution,
  type GoalHarness,
  openDialog,
} from '@/test/goal-contribution-harness';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn(), replace: vi.fn() }),
}));

const fetchMock = vi.fn<typeof fetch>();

beforeEach(async () => {
  // A dialog left open by the previous test reports its close-autofocus in a timeout after cleanup.
  await new Promise((resolve) => setTimeout(resolve));
  fetchMock.mockReset();
  routeBff(fetchMock);
  vi.stubGlobal('fetch', fetchMock);
  window.history.replaceState({}, '', '/en/goals/g-1');
  vi.spyOn(window.history, 'back').mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const unsaved = () => screen.queryByRole('dialog', { name: 'Unsaved changes' });
const gone = () => waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
const closeControl = () => inDialog().getByRole('button', { name: 'Close' });

describe('useContributionForm in fixed mode (US-04-12-web AC-2)', () => {
  it('counts the fixed Goal and today as the opening values: Esc, an outside click and the close control ask nothing (AC-2)', async () => {
    const harness = renderGoalContribution();
    for (const close of [
      () => harness.user.keyboard('{Escape}'),
      () => harness.user.click(document.body),
      () => harness.user.click(closeControl()),
    ]) {
      await openDialog(harness);
      await close();
      await gone();
      expect(unsaved()).toBeNull();
    }
  });

  it.each([
    ['Hours', (h: GoalHarness) => h.user.type(hoursField(), '1')],
    ['Minutes', (h: GoalHarness) => h.user.type(minutesField(), '5')],
    ['a Note', (h: GoalHarness) => h.user.type(noteField(), 'x')],
    [
      'the Date',
      async (h: GoalHarness) => {
        await h.user.click(dateField());
        await h.user.click(await screen.findByRole('button', { name: /December 9, 2026/ }));
      },
    ],
  ])('asks Stay on Page / Discard Changes when %s changed (AC-2)', async (_name, change) => {
    const harness = renderGoalContribution();
    await openDialog(harness);
    await change(harness);

    await harness.user.keyboard('{Escape}');

    expect(await screen.findByRole('dialog', { name: 'Unsaved changes' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Stay on Page' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Discard Changes' })).toBeVisible();
  });

  it('Cancel never asks, even with changed values (AC-2)', async () => {
    const harness = renderGoalContribution();
    await openDialog(harness);
    await harness.user.type(hoursField(), '1');

    await harness.user.click(inDialog().getByRole('button', { name: 'Cancel' }));

    await gone();
    expect(unsaved()).toBeNull();
  });

  it('keeps the opening Goal and today when a re-read gives no form data (AC-2)', async () => {
    const harness = renderGoalContribution();
    await openDialog(harness);
    await harness.user.type(hoursField(), '2');

    act(() => harness.reread(null));

    expect(fixedGoalBox()).toHaveTextContent('Run');
    expect(fixedGoalBox()).not.toHaveTextContent('Health Plan');
    expect(fixedProjectBox()).toHaveTextContent('Health Plan');
    expect(inDialog().queryByRole('combobox')).toBeNull();
    expect(hoursField()).toHaveValue('2');
    await harness.user.keyboard('{Escape}');
    expect(await screen.findByRole('dialog', { name: 'Unsaved changes' })).toBeVisible();
  });

  it('keeps today as the baseline when a re-read brings a later today (AC-2)', async () => {
    const harness = renderGoalContribution();
    await openDialog(harness);

    act(() => harness.reread({ ...GOAL_FORM, today: '2026-12-11' }));

    await harness.user.keyboard('{Escape}');
    await gone();
    expect(unsaved()).toBeNull();
  });
});
