import { act, screen, waitFor, within } from '@testing-library/react';
import {
  dateField,
  dialog,
  hoursField,
  inDialog,
  minutesField,
  noteField,
  postCalls,
  routeBff,
  sentBody,
  submitButton,
  TODAY,
} from '@/test/contribution-form-harness';
import {
  fixedGoalBox,
  fixedProjectBox,
  GOAL,
  renderGoalContribution,
  openDialog,
  submit,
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
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('ContributionForm with a fixed Goal (US-04-12-web AC-1)', () => {
  it.each(['en', 'uk'] as const)(
    'opens the %s dialog from the outline Add Contribution (AC-1)',
    async (locale) => {
      const harness = renderGoalContribution({ locale });

      await openDialog(harness, locale);

      expect(dialog(locale)).toBeVisible();
    },
  );

  it.each(['en', 'uk'] as const)(
    'shows the Goal name in its box and the Project in its own %s group, with no combobox (AC-1, AC-2, US-04-24-web AC-2)',
    async (locale) => {
      const harness = renderGoalContribution({ locale });
      await openDialog(harness, locale);

      const box = fixedGoalBox(locale);

      expect(box).toHaveTextContent('Run');
      expect(box).not.toHaveTextContent('Health Plan');
      expect(fixedProjectBox(locale)).toHaveTextContent('Health Plan');
      expect(inDialog(locale).queryByRole('combobox')).toBeNull();
      expect(box.tagName).not.toBe('BUTTON');
      expect(box.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    },
  );

  it('puts the Project group directly above the Goal group (US-04-24-web AC-2)', async () => {
    const harness = renderGoalContribution();
    await openDialog(harness);

    const order = fixedProjectBox().compareDocumentPosition(fixedGoalBox());

    expect(order & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it.each([
    ['en', 'Project'],
    ['uk', 'Проєкт'],
  ] as const)(
    'labels the %s Project group "%s" with a decorative icon, no hint and nothing focusable (US-04-24-web AC-3)',
    async (locale, label) => {
      const harness = renderGoalContribution({ locale });
      await openDialog(harness, locale);

      const box = fixedProjectBox(locale);

      expect(box).toHaveAccessibleName(label);
      expect(box.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
      expect(box).not.toHaveAttribute('tabindex');
      expect(box).not.toHaveAttribute('aria-describedby');
      expect(within(box).queryByRole('combobox')).toBeNull();
      expect(within(box).queryByRole('textbox')).toBeNull();
      expect(within(box).queryByRole('button')).toBeNull();
      expect(box).toHaveTextContent(/^Health Plan$/);
    },
  );

  it('sends exactly the Goal save keys and no Project name (US-04-24-web AC-2)', async () => {
    const harness = renderGoalContribution();
    await openDialog(harness);
    await harness.user.type(hoursField(), '1');

    await submit(harness);

    await waitFor(() => expect(postCalls(fetchMock)).toHaveLength(1));
    expect(Object.keys(sentBody(fetchMock)).sort()).toEqual(
      ['date', 'durationMinutes', 'goalId', 'note', 'requestId'].sort(),
    );
    expect(JSON.stringify(sentBody(fetchMock))).not.toContain('Health Plan');
  });

  it('keeps the Goal box out of the Tab order but able to take the focus (AC-1)', async () => {
    const harness = renderGoalContribution();
    await openDialog(harness);

    expect(fixedGoalBox()).toHaveAttribute('tabindex', '-1');
  });

  it('puts the initial focus on Hours, not on the Goal or Date (AC-1)', async () => {
    const harness = renderGoalContribution();
    await openDialog(harness);

    await waitFor(() => expect(hoursField()).toHaveFocus());
  });

  it('tabs Close, Date, Hours, Minutes, Note, Cancel, Add Contribution, skipping the Goal (AC-1)', async () => {
    const harness = renderGoalContribution();
    await openDialog(harness);
    await waitFor(() => expect(hoursField()).toHaveFocus());

    await harness.user.tab({ shift: true });
    expect(dateField()).toHaveFocus();
    await harness.user.tab({ shift: true });
    expect(inDialog().getByRole('button', { name: 'Close' })).toHaveFocus();
    for (const field of [dateField(), hoursField(), minutesField(), noteField()]) {
      await harness.user.tab();
      expect(field).toHaveFocus();
    }
    await harness.user.tab();
    expect(inDialog().getByRole('button', { name: 'Cancel' })).toHaveFocus();
    await harness.user.tab();
    expect(submitButton()).toHaveFocus();
  });

  it('wraps Tab from the last control to the first and Shift+Tab back (pattern 12)', async () => {
    const harness = renderGoalContribution();
    await openDialog(harness);
    submitButton().focus();

    await harness.user.tab();
    expect(inDialog().getByRole('button', { name: 'Close' })).toHaveFocus();
    await harness.user.tab({ shift: true });
    expect(submitButton()).toHaveFocus();
  });

  it('hides the page behind the modal, not the dialog, and pulls the focus back inside (pattern 12)', async () => {
    const harness = renderGoalContribution();
    await openDialog(harness);

    expect(screen.queryByRole('link', { name: 'Outside link' })).toBeNull();
    const outside = screen.getByRole('link', { name: 'Outside link', hidden: true });
    expect(outside.closest('[aria-hidden="true"]')).not.toBeNull();
    expect(dialog().closest('[aria-hidden="true"]')).toBeNull();
    act(() => outside.focus());
    await waitFor(() => expect(dialog()).toContainElement(document.activeElement as HTMLElement));
  });

  it('is at most max-w-lg wide (AC-5)', async () => {
    const harness = renderGoalContribution();
    await openDialog(harness);

    expect(dialog()).toHaveClass('max-w-lg');
  });

  it('opens with Date at today and sends the fixed Goal and today with the Duration (AC-1)', async () => {
    const harness = renderGoalContribution();
    await openDialog(harness);
    await harness.user.type(hoursField(), '1');
    await harness.user.type(minutesField(), '30');

    await submit(harness);

    await waitFor(() => expect(postCalls(fetchMock)).toHaveLength(1));
    expect(sentBody(fetchMock)).toMatchObject({
      goalId: GOAL.id,
      date: TODAY,
      durationMinutes: 90,
      note: null,
    });
  });

  it('shows the Duration error and sends nothing when only the fixed Goal is set (AC-5)', async () => {
    const harness = renderGoalContribution();
    await openDialog(harness);

    await submit(harness);

    expect(
      await inDialog().findByText('Enter a duration from 1 minute to 24 hours.'),
    ).toBeVisible();
    expect(inDialog().queryByText('Select a goal.')).toBeNull();
    expect(postCalls(fetchMock)).toHaveLength(0);
  });
});
