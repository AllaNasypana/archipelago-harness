import { screen, waitFor, within } from '@testing-library/react';
import { formatCalendarDate } from '@/features/i18n';
import {
  bff,
  chooseGoal,
  dateField,
  dialog,
  fillValid,
  goalField,
  hoursField,
  inDialog,
  minutesField,
  noteField,
  openDialog,
  renderAddContribution,
  submit,
  submitButton,
  TODAY,
} from '@/test/contribution-form-harness';

const refresh = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh, push: vi.fn(), replace: vi.fn() }),
}));

const fetchMock = vi.fn<typeof fetch>();
const plain = (text: string | null) => (text ?? '').replace(/\s/g, ' ');

beforeEach(async () => {
  // A dialog left open by the previous test reports its close-autofocus in a timeout after cleanup.
  await new Promise((resolve) => setTimeout(resolve));
  fetchMock.mockReset().mockResolvedValue(bff(201, { id: 'c-1' }));
  refresh.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

const TEXTS = {
  en: {
    goal: 'Goal',
    goalRequired: 'Select a goal.',
    duration: 'Enter a duration from 1 minute to 24 hours.',
    minutes: 'Minutes must be from 0 to 59.',
    hint: 'From 1 minute to 24 hours.',
    tooLong: 'This value is too long.',
    placeholder: 'Select a goal',
  },
  uk: {
    goal: 'Ціль',
    goalRequired: 'Оберіть ціль.',
    duration: 'Вкажіть тривалість від 1 хвилини до 24 годин.',
    minutes: 'Хвилини мають бути від 0 до 59.',
    hint: 'Від 1 хвилини до 24 годин.',
    tooLong: 'Це значення задовге.',
    placeholder: 'Оберіть ціль',
  },
} as const;

describe('ContributionForm fields (US-04-04-web AC-1)', () => {
  it.each(['en', 'uk'] as const)(
    'shows the %s title, Goal placeholder, Date = today, empty Hours and Minutes and an empty Note with a 0 / 500 counter (AC-1)',
    async (locale) => {
      const harness = renderAddContribution({ locale });
      await openDialog(harness, locale);

      expect(
        inDialog(locale).getByRole('heading', {
          name: locale === 'en' ? 'Add Contribution' : 'Додати внесок',
        }),
      ).toBeVisible();
      expect(goalField(locale)).toHaveTextContent(TEXTS[locale].placeholder);
      expect(plain(dateField(locale).textContent)).toContain(
        plain(formatCalendarDate(locale, TODAY)),
      );
      expect(hoursField(locale)).toHaveValue('');
      expect(minutesField(locale)).toHaveValue('');
      expect(noteField(locale)).toHaveValue('');
      expect(inDialog(locale).getByText('0 / 500')).toBeVisible();
      expect(inDialog(locale).getByText(TEXTS[locale].hint)).toBeVisible();
    },
  );

  it('lists the Goals as "Goal — Project" in the order it was given, none chosen (AC-1)', async () => {
    const harness = renderAddContribution();
    await openDialog(harness);

    await harness.user.click(goalField());

    const listbox = await screen.findByRole('listbox');
    expect(
      within(listbox)
        .getAllByRole('option')
        .map((o) => o.textContent),
    ).toEqual(['Run — Health Plan', 'Read — Career']);
    expect(within(listbox).queryByRole('option', { selected: true })).toBeNull();
  });

  it('offers numeric keyboards, two digits at most, for Hours and Minutes (AC-1)', async () => {
    const harness = renderAddContribution();
    await openDialog(harness);

    for (const field of [hoursField(), minutesField()]) {
      expect(field).toHaveAttribute('inputmode', 'numeric');
      expect(field).toHaveAttribute('maxlength', '2');
    }
  });

  it('groups Hours and Minutes in a Duration fieldset with a required legend (AC-1, AC-7)', async () => {
    const harness = renderAddContribution();
    await openDialog(harness);

    const group = inDialog().getByRole('group', { name: /^Duration/ });
    expect(within(group).getByRole('textbox', { name: /^Hours/ })).toBe(hoursField());
    expect(within(group).getByRole('textbox', { name: /^Minutes/ })).toBe(minutesField());
  });

  it('counts the Note against 500 as the user types (AC-1)', async () => {
    const harness = renderAddContribution();
    await openDialog(harness);

    await harness.user.type(noteField(), 'abc');

    expect(inDialog().getByText('3 / 500')).toBeVisible();
  });

  it('allows no day after today and offers no Clear in the calendar (AC-1, D-04-05)', async () => {
    const harness = renderAddContribution();
    await openDialog(harness);

    await harness.user.click(dateField());

    await screen.findByRole('dialog', { name: 'Choose a date' });
    const isDisabled = (el: HTMLElement) =>
      el.matches(':disabled') || el.closest('[aria-disabled="true"]') !== null;
    expect(isDisabled(screen.getByRole('button', { name: /December 11, 2026/ }))).toBe(true);
    expect(isDisabled(screen.getByRole('button', { name: /December 10, 2026/ }))).toBe(false);
    expect(isDisabled(screen.getByRole('button', { name: /December 1, 2026/ }))).toBe(false);
    expect(screen.queryByRole('button', { name: 'Clear' })).toBeNull();
  });

  it('puts the initial focus on Goal (AC-7)', async () => {
    const harness = renderAddContribution();
    await openDialog(harness);

    await waitFor(() => expect(goalField()).toHaveFocus());
  });
});

describe('ContributionForm validation (US-04-04-web AC-2)', () => {
  it.each(['en', 'uk'] as const)(
    'shows the %s Goal and Duration errors under their fields, sends nothing and keeps Add enabled (AC-2)',
    async (locale) => {
      const harness = renderAddContribution({ locale });
      await openDialog(harness, locale);

      await submit(harness, locale);

      expect(inDialog(locale).getByText(TEXTS[locale].goalRequired)).toBeVisible();
      expect(inDialog(locale).getAllByText(TEXTS[locale].duration)).toHaveLength(1);
      expect(fetchMock).not.toHaveBeenCalled();
      expect(submitButton(locale)).toBeEnabled();
      expect(submitButton(locale)).not.toHaveAttribute('aria-disabled', 'true');
    },
  );

  it('focuses the first failing field: Goal, then Duration, then Note (AC-2)', async () => {
    const harness = renderAddContribution();
    await openDialog(harness);
    await submit(harness);
    expect(goalField()).toHaveFocus();

    await chooseGoal(harness, 'Run — Health Plan');
    await submit(harness);
    expect(hoursField()).toHaveFocus();
  });

  it('marks both Duration inputs invalid and described by the one error (AC-2)', async () => {
    const harness = renderAddContribution();
    await openDialog(harness);
    await submit(harness);

    const error = inDialog().getByText(TEXTS.en.duration);
    for (const field of [hoursField(), minutesField()]) {
      expect(field).toHaveAttribute('aria-invalid', 'true');
      expect(field.getAttribute('aria-describedby')?.split(' ')).toContain(error.id);
    }
  });

  it.each([
    ['Hours over 24', '25', '0', TEXTS.en.duration],
    ['a total of 0', '0', '', TEXTS.en.duration],
    ['24 h 01 min', '24', '01', TEXTS.en.duration],
    ['Minutes over 59', '1', '60', TEXTS.en.minutes],
    ['a fraction', '2.5', '0', TEXTS.en.duration],
    ['a letter', '1a', '0', TEXTS.en.duration],
  ])('refuses %s under Duration and sends nothing (AC-2)', async (_name, hours, minutes, text) => {
    const harness = renderAddContribution();
    await openDialog(harness);
    await chooseGoal(harness, 'Run — Health Plan');
    if (hours) await harness.user.type(hoursField(), hours);
    if (minutes) await harness.user.type(minutesField(), minutes);

    await submit(harness);

    expect(inDialog().getByText(text)).toBeVisible();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('refuses a Note over 500 under Note, with the counter in the destructive colour (AC-2, D-04-22)', async () => {
    const harness = renderAddContribution();
    await openDialog(harness);
    await fillValid(harness);
    await harness.user.click(noteField());
    await harness.user.paste('a'.repeat(501));

    await submit(harness);

    expect(inDialog().getByText(TEXTS.en.tooLong)).toBeVisible();
    expect(inDialog().getByText('501 / 500')).toHaveClass('text-destructive');
    expect(fetchMock).not.toHaveBeenCalled();
    expect(noteField()).toHaveFocus();
  });

  it('accepts 24 h 00 min and an empty Hours or Minutes as 0 (AC-2)', async () => {
    const harness = renderAddContribution();
    await openDialog(harness);
    await chooseGoal(harness, 'Run — Health Plan');
    await harness.user.type(hoursField(), '24');

    await submit(harness);

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(JSON.parse((fetchMock.mock.calls[0]?.[1] as RequestInit).body as string)).toMatchObject({
      durationMinutes: 1440,
    });
  });

  it('removes an error when its field is edited and checks again only on the next submit (AC-2)', async () => {
    const harness = renderAddContribution();
    await openDialog(harness);
    await submit(harness);

    await harness.user.type(hoursField(), '1');
    expect(inDialog().queryByText(TEXTS.en.duration)).toBeNull();
    await chooseGoal(harness, 'Run — Health Plan');
    expect(inDialog().queryByText(TEXTS.en.goalRequired)).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('ContributionForm keyboard (US-04-04-web AC-7)', () => {
  it('moves from Hours to Minutes and from Minutes to Note on Enter and never submits (AC-7)', async () => {
    const harness = renderAddContribution();
    await openDialog(harness);
    await fillValid(harness);

    hoursField().focus();
    await harness.user.keyboard('{Enter}');
    expect(minutesField()).toHaveFocus();
    await harness.user.keyboard('{Enter}');
    expect(noteField()).toHaveFocus();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(inDialog().queryByText(TEXTS.en.duration)).toBeNull();
  });

  it('adds a line to the Note on Enter (AC-7)', async () => {
    const harness = renderAddContribution();
    await openDialog(harness);

    await harness.user.type(noteField(), 'one{Enter}two');

    expect(noteField()).toHaveValue('one\ntwo');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('opens the Goal list on Enter in Goal and the calendar on Enter in Date (AC-7)', async () => {
    const harness = renderAddContribution();
    await openDialog(harness);

    goalField().focus();
    await harness.user.keyboard('{Enter}');
    expect(await screen.findByRole('listbox')).toBeVisible();
    await harness.user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());

    dateField().focus();
    await harness.user.keyboard('{Enter}');
    expect(await screen.findByRole('dialog', { name: 'Choose a date' })).toBeVisible();
  });

  it.each([
    ['Ctrl', 'Control'],
    ['Cmd', 'Meta'],
  ])('submits on %s+Enter from Hours, Note, Goal and Date (AC-7)', async (_name, modifier) => {
    fetchMock.mockResolvedValue(bff(500, { code: 'unexpected' }));
    const harness = renderAddContribution();
    await openDialog(harness);
    await fillValid(harness, { note: 'x' });
    const fields = [hoursField(), noteField(), goalField(), dateField()];

    for (const [index, field] of fields.entries()) {
      field.focus();
      await harness.user.keyboard(`{${modifier}>}{Enter}{/${modifier}}`);
      await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(index + 1));
    }
  });

  it('tabs Close, Goal, Date, Hours, Minutes, Note, Cancel, Add Contribution (AC-7, NFR-005)', async () => {
    const harness = renderAddContribution();
    await openDialog(harness);
    await waitFor(() => expect(goalField()).toHaveFocus());

    await harness.user.tab({ shift: true });
    expect(inDialog().getByRole('button', { name: 'Close' })).toHaveFocus();
    const order = [goalField(), dateField(), hoursField(), minutesField(), noteField()];
    for (const field of order) {
      await harness.user.tab();
      expect(field).toHaveFocus();
    }
    await harness.user.tab();
    expect(inDialog().getByRole('button', { name: 'Cancel' })).toHaveFocus();
    await harness.user.tab();
    expect(submitButton()).toHaveFocus();
  });

  it('keeps the dialog usable at its labelled name: Close, Cancel in uk (AC-7)', async () => {
    const harness = renderAddContribution({ locale: 'uk' });
    await openDialog(harness, 'uk');

    expect(inDialog('uk').getByRole('button', { name: 'Закрити' })).toBeVisible();
    expect(inDialog('uk').getByRole('button', { name: 'Скасувати' })).toBeVisible();
    expect(dialog('uk')).toBeVisible();
  });
});
