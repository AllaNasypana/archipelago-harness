import { act, screen, waitFor, within } from '@testing-library/react';
import { formatCalendarDate, formatDuration, type Locale } from '@/features/i18n';
import {
  chooseGoal,
  dateField,
  dialog,
  fails,
  fillValid,
  goalField,
  hoursField,
  inDialog,
  minutesField,
  noteField,
  openDialog,
  postCalls,
  renderAddContribution,
  reply,
  routeBff,
  sentBody,
  submit,
  submitButton,
  TODAY,
  type Harness,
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
  fetchMock.mockReset();
  routeBff(fetchMock);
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
      expect(postCalls(fetchMock)).toHaveLength(0);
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
    expect(postCalls(fetchMock)).toHaveLength(0);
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
    expect(postCalls(fetchMock)).toHaveLength(0);
    expect(noteField()).toHaveFocus();
  });

  it('accepts 24 h 00 min and an empty Hours or Minutes as 0 (AC-2)', async () => {
    const harness = renderAddContribution();
    await openDialog(harness);
    await chooseGoal(harness, 'Run — Health Plan');
    await harness.user.type(hoursField(), '24');

    await submit(harness);

    await waitFor(() => expect(postCalls(fetchMock)).toHaveLength(1));
    expect(sentBody(fetchMock)).toMatchObject({ durationMinutes: 1440 });
  });

  it('removes an error when its field is edited and checks again only on the next submit (AC-2)', async () => {
    const harness = renderAddContribution();
    await openDialog(harness);
    await submit(harness);

    await harness.user.type(hoursField(), '1');
    expect(inDialog().queryByText(TEXTS.en.duration)).toBeNull();
    await chooseGoal(harness, 'Run — Health Plan');
    expect(inDialog().queryByText(TEXTS.en.goalRequired)).toBeNull();
    expect(postCalls(fetchMock)).toHaveLength(0);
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
    expect(postCalls(fetchMock)).toHaveLength(0);
    expect(inDialog().queryByText(TEXTS.en.duration)).toBeNull();
  });

  it('adds a line to the Note on Enter (AC-7)', async () => {
    const harness = renderAddContribution();
    await openDialog(harness);

    await harness.user.type(noteField(), 'one{Enter}two');

    expect(noteField()).toHaveValue('one\ntwo');
    expect(postCalls(fetchMock)).toHaveLength(0);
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
    routeBff(fetchMock, { post: reply(500, { code: 'unexpected' }) });
    const harness = renderAddContribution();
    await openDialog(harness);
    await fillValid(harness, { note: 'x' });
    const fields = [hoursField(), noteField(), goalField(), dateField()];

    for (const [index, field] of fields.entries()) {
      field.focus();
      await harness.user.keyboard(`{${modifier}>}{Enter}{/${modifier}}`);
      await waitFor(() => expect(postCalls(fetchMock)).toHaveLength(index + 1));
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

describe('ContributionForm daily total (US-04-10-web AC-1 to AC-7)', () => {
  const locationReplace = vi.fn();
  const originalLocation = window.location;
  const sentence = (locale: Locale, minutes: number, date = TODAY) =>
    locale === 'en'
      ? `With this entry, ${formatCalendarDate(locale, date)} adds up to ${formatDuration(locale, minutes)} — more than 24 hours. You can still save it.`
      : `Із цим записом за ${formatCalendarDate(locale, date)} набирається ${formatDuration(locale, minutes)} — це більше ніж 24 години. Зберегти його все одно можна.`;
  const totalCalls = () =>
    fetchMock.mock.calls.filter(([url]) => String(url).startsWith('/api/contributions/total'));
  const status = (locale: Locale = 'en') => inDialog(locale).getByRole('status');
  const total = (minutes: number) => reply(200, { totalMinutes: minutes, count: 1 });
  /** The dialog has read the day's total and the page has rendered what follows from it. */
  const settle = async () => {
    await waitFor(() => expect(totalCalls().length).toBeGreaterThan(0));
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve));
    });
  };
  const type = async (harness: Harness, hours: string, minutes: string, locale: Locale = 'en') => {
    if (hours) await harness.user.type(hoursField(locale), hours);
    if (minutes) await harness.user.type(minutesField(locale), minutes);
  };

  beforeEach(() => {
    locationReplace.mockReset();
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: {
        ...originalLocation,
        pathname: '/en/contributions',
        search: '',
        replace: locationReplace,
      },
    });
  });
  afterEach(() => {
    Object.defineProperty(window, 'location', { configurable: true, value: originalLocation });
  });

  it.each(['en', 'uk'] as const)(
    'shows the %s warning in the status above the actions as soon as the Duration makes the day over 24 h, with no submit (AC-1)',
    async (locale) => {
      routeBff(fetchMock, { total: total(1380) });
      const harness = renderAddContribution({ locale });
      await openDialog(harness, locale);

      await type(harness, '1', '1', locale);

      await waitFor(() =>
        expect(plain(status(locale).textContent)).toBe(plain(sentence(locale, 1441))),
      );
      const cancel = inDialog(locale).getByRole('button', {
        name: locale === 'en' ? 'Cancel' : 'Скасувати',
      });
      expect(
        status(locale).compareDocumentPosition(cancel) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
      expect(postCalls(fetchMock)).toHaveLength(0);
    },
  );

  it('follows Hours and Minutes as they are typed and asks for the day of the open dialog only (AC-1)', async () => {
    routeBff(fetchMock, { total: total(1380) });
    const harness = renderAddContribution();
    await openDialog(harness);

    await type(harness, '1', '', 'en');
    await settle();
    expect(status()).toBeEmptyDOMElement();
    await harness.user.type(minutesField(), '1');
    await waitFor(() => expect(status()).toHaveTextContent('24 h 1 min'));

    const url = new URL(String(totalCalls()[0]?.[0]), 'http://localhost');
    expect([...url.searchParams.entries()].sort()).toEqual([
      ['from', TODAY],
      ['to', TODAY],
    ]);
  });

  it('shows nothing at 1440 and the warning at 1441, and removes it when the Duration falls back (AC-2)', async () => {
    routeBff(fetchMock, { total: total(1380) });
    const harness = renderAddContribution();
    await openDialog(harness);

    await type(harness, '1', '', 'en');
    await settle();
    expect(status()).toBeEmptyDOMElement();
    await harness.user.type(minutesField(), '1');
    await waitFor(() => expect(status()).not.toBeEmptyDOMElement());
    await harness.user.clear(minutesField());

    await waitFor(() => expect(status()).toBeEmptyDOMElement());
  });

  it('removes the warning when another Date whose total is lower is chosen (AC-2)', async () => {
    routeBff(fetchMock, { total: [total(1380), total(0)] });
    const harness = renderAddContribution();
    await openDialog(harness);
    await type(harness, '1', '1');
    await waitFor(() => expect(status()).not.toBeEmptyDOMElement());

    await harness.user.click(dateField());
    await harness.user.click(await screen.findByRole('button', { name: /December 9, 2026/ }));

    await waitFor(() => expect(status()).toBeEmptyDOMElement());
  });

  it.each([
    ['an empty Duration', '', ''],
    ['Minutes 60', '1', '60'],
    ['24 h 01 min', '24', '01'],
    ['a non-digit', '1a', ''],
  ])(
    'shows no warning for %s even when the day is at 1440, and no Duration error before submit (AC-3)',
    async (_name, hours, minutes) => {
      routeBff(fetchMock, { total: total(1440) });
      const harness = renderAddContribution();
      await openDialog(harness);

      await type(harness, hours, minutes);
      await settle();

      expect(status()).toBeEmptyDOMElement();
      expect(inDialog().queryByText(TEXTS.en.duration)).toBeNull();
      expect(inDialog().queryByText(TEXTS.en.minutes)).toBeNull();
    },
  );

  it('saves with the warning shown: the same body is posted and the dialog closes (AC-4)', async () => {
    routeBff(fetchMock, { total: total(1380) });
    const harness = renderAddContribution();
    await openDialog(harness);
    await chooseGoal(harness, 'Run — Health Plan');
    await type(harness, '1', '1');
    await waitFor(() => expect(status()).not.toBeEmptyDOMElement());

    await submit(harness);

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(postCalls(fetchMock)).toHaveLength(1);
    expect(sentBody(fetchMock)).toMatchObject({ durationMinutes: 61, date: TODAY });
  });

  it('keeps the Enter and Tab behaviour: Enter in Hours still moves to Minutes (AC-4)', async () => {
    routeBff(fetchMock, { total: total(1380) });
    const harness = renderAddContribution();
    await openDialog(harness);
    await type(harness, '1', '1');
    await waitFor(() => expect(status()).not.toBeEmptyDOMElement());

    hoursField().focus();
    await harness.user.keyboard('{Enter}');

    expect(minutesField()).toHaveFocus();
    expect(postCalls(fetchMock)).toHaveLength(0);
  });

  it.each([
    ['a 500', () => routeBff(fetchMock, { total: reply(500, { code: 'unexpected' }) })],
    ['a network error', () => routeBff(fetchMock, { total: fails(new TypeError('network')) })],
    ['a 400', () => routeBff(fetchMock, { total: reply(400, { code: 'validation_failed' }) })],
    ['a malformed 200', () => routeBff(fetchMock, { total: reply(200, { totalMinutes: 'x' }) })],
    [
      'a 401 session_expired',
      () => routeBff(fetchMock, { total: reply(401, { code: 'session_expired' }) }),
    ],
    [
      'a 401 session_invalid',
      () => routeBff(fetchMock, { total: reply(401, { code: 'session_invalid' }) }),
    ],
    [
      'a 401 session_missing',
      () => routeBff(fetchMock, { total: reply(401, { code: 'session_missing' }) }),
    ],
  ])(
    'shows no warning and no error for an unreadable total (%s), keeps the dialog open and saves (AC-5)',
    async (_name, arrange) => {
      arrange();
      const harness = renderAddContribution();
      await openDialog(harness);
      await chooseGoal(harness, 'Run — Health Plan');

      await type(harness, '24', '');
      await settle();

      expect(status()).toBeEmptyDOMElement();
      expect(inDialog().queryByRole('alert')).toBeNull();
      expect(locationReplace).not.toHaveBeenCalled();
      expect(dialog()).toBeVisible();
      expect(hoursField()).toHaveValue('24');
      await submit(harness);
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      expect(postCalls(fetchMock)).toHaveLength(1);
    },
  );

  it('shows no warning while a newly chosen Date is loading, then the warning of its own total (AC-6)', async () => {
    let finish: (response: Response) => void = () => {};
    routeBff(fetchMock, {
      total: [total(1380), () => new Promise<Response>((resolve) => (finish = resolve))],
    });
    const harness = renderAddContribution();
    await openDialog(harness);
    await type(harness, '1', '1');
    await waitFor(() => expect(status()).not.toBeEmptyDOMElement());

    await harness.user.click(dateField());
    await harness.user.click(await screen.findByRole('button', { name: /December 9, 2026/ }));

    await waitFor(() => expect(totalCalls()).toHaveLength(2));
    expect(status()).toBeEmptyDOMElement();
    await act(async () =>
      finish(new Response(JSON.stringify({ totalMinutes: 1400, count: 1 }), { status: 200 })),
    );
    await waitFor(() =>
      expect(plain(status().textContent)).toBe(plain(sentence('en', 1461, '2026-12-09'))),
    );
  });

  it('shows the warning first and then the save-failed banner, both above the actions (AC-7)', async () => {
    routeBff(fetchMock, { total: total(1380), post: reply(500, { code: 'unexpected' }) });
    const harness = renderAddContribution();
    await openDialog(harness);
    await chooseGoal(harness, 'Run — Health Plan');
    await type(harness, '1', '1');
    await waitFor(() => expect(status()).not.toBeEmptyDOMElement());

    await submit(harness);

    const banner = await inDialog().findByRole('alert');
    expect(banner).toHaveTextContent("Couldn't save the contribution. Try again.");
    expect(status()).not.toBeEmptyDOMElement();
    const follows = (a: Element, b: Element) =>
      Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
    expect(follows(status(), banner)).toBe(true);
    expect(follows(banner, submitButton())).toBe(true);
  });
});
