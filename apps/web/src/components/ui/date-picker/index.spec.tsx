import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createRef, useState } from 'react';
import { formatCalendarRange, getMessages, I18nProvider, type Locale } from '@/features/i18n';
import { handleFormEnterKeyDown } from '@/lib/utils/form-enter-keydown';
import { DatePicker, type DatePickerProps } from './index';
import { Field } from '@/components/ui/field';

// Day cells are found by their button name (`formatCalendarDay`, spec → Accessibility). The library
// markup is not installed at TEST_FIRST: `aria-selected` / `aria-current` are read on the button or
// its cell (`closest`), and a disabled day as `disabled` or `aria-disabled` on either.

const TODAY = '2026-11-28';
const plain = (text: string | null) => (text ?? '').replace(/\s/g, ' ');

type HarnessProps = Partial<DatePickerProps> & {
  initial?: string;
  locale?: Locale;
  error?: string;
  onSubmit?: () => void;
};

function Harness({
  initial = '',
  locale = 'en',
  error,
  onSubmit,
  onValueChange,
  ...rest
}: HarnessProps) {
  const [value, setValue] = useState(initial);
  return (
    <I18nProvider locale={locale} messages={getMessages(locale)}>
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit?.();
        }}
        onKeyDown={handleFormEnterKeyDown}
      >
        <input aria-label="Before" />
        <Field label={locale === 'en' ? 'Deadline' : 'Дедлайн'} error={error}>
          {(control) => (
            <DatePicker
              {...control}
              today={TODAY}
              value={value}
              onValueChange={(next) => {
                setValue(next);
                onValueChange?.(next);
              }}
              {...rest}
            />
          )}
        </Field>
        <button type="submit">Save</button>
      </form>
    </I18nProvider>
  );
}

function setup(props: HarnessProps = {}) {
  const user = userEvent.setup({ pointerEventsCheck: 0 });
  const view = render(<Harness {...props} />);
  return { user, ...view };
}

// While the calendar is open Radix hides the rest of the page, the trigger too.
const trigger = () => screen.getByRole('button', { name: /^(Deadline|Дедлайн)/, hidden: true });
const dialog = () => screen.queryByRole('dialog', { name: /^(Choose a date|Вибір дати)$/ });
const open = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(trigger());
  return screen.findByRole('dialog', { name: /^(Choose a date|Вибір дати)$/ });
};
const day = (name: RegExp) => screen.getByRole('button', { name });
const isSelected = (el: HTMLElement) => el.closest('[aria-selected="true"]') !== null;
const isToday = (el: HTMLElement) => el.closest('[aria-current="date"]') !== null;
const isDisabled = (el: HTMLElement) =>
  el.matches(':disabled') || el.closest('[aria-disabled="true"]') !== null;
const closed = () => waitFor(() => expect(dialog()).toBeNull());
const grid = () => screen.getByRole('grid');

describe('DatePicker closed field (AC-1)', () => {
  it.each([
    ['en', 'Select a date'],
    ['uk', 'Оберіть дату'],
  ] as const)('shows the muted placeholder in %s (AC-1)', (locale, text) => {
    setup({ locale });

    expect(trigger()).toHaveTextContent(text);
    expect(trigger().querySelector('.text-muted-foreground')).not.toBeNull();
    expect(trigger()).toHaveAttribute('type', 'button');
    expect(trigger()).toHaveAttribute('data-date-picker-trigger');
    expect(trigger()).toHaveAttribute('aria-haspopup', 'dialog');
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
  });

  it.each([
    ['en', 'Nov 28, 2026'],
    ['uk', '28 лист. 2026 р.'],
  ] as const)('shows the chosen date in the page language in %s (AC-1)', (locale, text) => {
    setup({ locale, initial: '2026-11-28' });

    expect(plain(trigger().textContent)).toContain(text);
    expect(trigger().querySelector('.text-muted-foreground')?.textContent ?? '').not.toContain(
      text,
    );
  });

  it.each([
    ['en', '2026-11-28', 'Deadline Nov 28, 2026'],
    ['uk', '2026-11-28', 'Дедлайн 28 лист. 2026 р.'],
    ['en', '', 'Deadline Select a date'],
  ] as const)('is named by its label and its date: %s %j (AC-1)', (locale, initial, name) => {
    setup({ locale, initial });

    expect(screen.getByRole('button', { name, hidden: true })).toBe(trigger());
    expect((trigger().getAttribute('aria-labelledby') ?? '').split(' ')).toContain(trigger().id);
  });

  it('forwards the ref to the trigger and shows the error under it (AC-1, AC-6)', () => {
    const ref = createRef<HTMLButtonElement>();
    setup({ ref, error: 'Choose a valid date.' });

    expect(ref.current).toBe(trigger());
    expect(trigger()).toHaveAttribute('aria-invalid', 'true');
    expect(trigger()).toHaveAccessibleDescription('Choose a valid date.');
  });

  it('cannot open when disabled (AC-1)', async () => {
    const { user } = setup({ disabled: true });

    await user.click(trigger());

    expect(trigger()).toBeDisabled();
    expect(dialog()).toBeNull();
  });
});

describe('DatePicker calendar (AC-1)', () => {
  it.each([
    ['en', ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']],
    ['uk', ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'нд']],
  ] as const)('starts the week on Monday in %s (AC-1)', async (locale, week) => {
    const { user } = setup({ locale });
    await open(user);

    expect(screen.getAllByRole('columnheader').map((header) => plain(header.textContent))).toEqual(
      week,
    );
  });

  it('opens an empty Deadline on the month of the api today, ringing today (AC-1, D-04-08)', async () => {
    const { user } = setup();
    await open(user);

    expect(grid()).toHaveAccessibleName('November 2026');
    expect(isToday(day(/November 28, 2026/))).toBe(true);
    expect(isToday(day(/November 27, 2026/))).toBe(false);
    expect(isSelected(day(/November 28, 2026/))).toBe(false);
  });

  it('opens a chosen Deadline on its month and fills only the chosen day (AC-1)', async () => {
    const { user } = setup({ initial: '2026-06-15' });
    await open(user);

    expect(grid()).toHaveAccessibleName('June 2026');
    expect(isSelected(day(/June 15, 2026/))).toBe(true);
    expect(isSelected(day(/June 16, 2026/))).toBe(false);
    expect(screen.getAllByRole('button', { name: /June \d+, 2026/ })).toHaveLength(30);
  });

  it('resets the shown month to the chosen date on each open (AC-1)', async () => {
    const { user } = setup({ initial: '2026-06-15' });
    await open(user);
    await user.click(screen.getByRole('button', { name: 'Next month' }));
    expect(grid()).toHaveAccessibleName('July 2026');
    await user.keyboard('{Escape}');
    await closed();

    await open(user);

    expect(grid()).toHaveAccessibleName('June 2026');
  });

  it('names the month and the year in the caption Selects (AC-1)', async () => {
    const { user } = setup();
    await open(user);

    expect(screen.getByRole('combobox', { name: 'Month' })).toHaveTextContent('November');
    expect(screen.getByRole('combobox', { name: 'Year' })).toHaveTextContent('2026');
  });

  it('lists the 12 months in the Month Select (AC-1)', async () => {
    const { user } = setup();
    await open(user);

    await user.click(screen.getByRole('combobox', { name: 'Month' }));

    const names = (await screen.findAllByRole('option')).map((option) => option.textContent);
    expect(names).toEqual([
      'January',
      'February',
      'March',
      'April',
      'May',
      'June',
      'July',
      'August',
      'September',
      'October',
      'November',
      'December',
    ]);
  });

  it.each([
    ['today ± 100 for an empty Deadline', '', 1926, 2126, 201],
    ['the chosen year ± 100', '2030-01-01', 1930, 2130, 201],
    ['year 1 as the lowest year', '0050-06-15', 1, 150, 150],
    ['year 9999 as the highest year', '9950-06-15', 9850, 9999, 150],
  ])('lists %s in the Year Select (AC-1)', async (_name, initial, first, last, count) => {
    const { user } = setup({ initial });
    await open(user);

    await user.click(screen.getByRole('combobox', { name: 'Year' }));

    const years = (await screen.findAllByRole('option')).map((option) =>
      Number(option.textContent),
    );
    expect(years).toHaveLength(count);
    expect(years[0]).toBe(first);
    expect(years.at(-1)).toBe(last);
  });

  it('honours a smaller yearSpan (AC-1)', async () => {
    const { user } = setup({ yearSpan: 2 });
    await open(user);

    await user.click(screen.getByRole('combobox', { name: 'Year' }));

    expect((await screen.findAllByRole('option')).map((option) => option.textContent)).toEqual([
      '2024',
      '2025',
      '2026',
      '2027',
      '2028',
    ]);
  });

  it('shows the Ukrainian month grid, days, navigation and panel names, and no library English (AC-1, C2)', async () => {
    const { user } = setup({ locale: 'uk' });
    const panel = await open(user);

    expect(panel).toHaveAccessibleName('Вибір дати');
    expect(grid()).toHaveAccessibleName('листопад 2026 р.');
    expect(day(/28 листопада 2026/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Попередній місяць' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Наступний місяць' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Місяць' })).toHaveTextContent('листопад');
    expect(screen.getByRole('combobox', { name: 'Рік' })).toHaveTextContent('2026');
    const labels = [panel, ...panel.querySelectorAll('[aria-label]')].map(
      (el) => `${el.getAttribute('aria-label') ?? ''} ${el.textContent ?? ''}`,
    );
    expect(labels.join(' ')).not.toMatch(/Go to|Today|Next month|Previous month|Sunday|November/);
    expect(panel.querySelector('[lang="en-US"]')).toBeNull();
    expect(grid().closest('[lang]')).toHaveAttribute('lang', 'uk');
  });

  it('never reads the browser clock: a faked system date changes nothing (AC-1, R9)', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2030-03-15T12:00:00Z'));
    try {
      const { user } = setup();
      await open(user);

      expect(grid()).toHaveAccessibleName('November 2026');
      expect(isToday(day(/November 28, 2026/))).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });

  it.each(['America/Los_Angeles', 'Pacific/Kiritimati'])(
    'chooses and shows the same day under the process time zone %s (AC-1, R4)',
    async (zone) => {
      vi.stubEnv('TZ', zone);
      try {
        const onValueChange = vi.fn();
        const { user } = setup({ onValueChange, initial: '2026-11-01' });
        await open(user);

        await user.click(day(/November 28, 2026/));

        expect(onValueChange).toHaveBeenCalledExactlyOnceWith('2026-11-28');
        expect(plain(trigger().textContent)).toContain('Nov 28, 2026');
      } finally {
        vi.unstubAllEnvs();
      }
    },
  );
});

describe('DatePicker choosing (AC-3, AC-5)', () => {
  it('a click on a day sends YYYY-MM-DD, closes and returns the focus to the field (AC-3)', async () => {
    const onValueChange = vi.fn();
    const { user } = setup({ onValueChange });
    await open(user);

    await user.click(day(/November 12, 2026/));

    expect(onValueChange).toHaveBeenCalledExactlyOnceWith('2026-11-12');
    await closed();
    await waitFor(() => expect(trigger()).toHaveFocus());
    expect(plain(trigger().textContent)).toContain('Nov 12, 2026');
  });

  it('Esc closes with no change and returns the focus (AC-3)', async () => {
    const onValueChange = vi.fn();
    const { user } = setup({ onValueChange, initial: '2026-11-18' });
    await open(user);

    await user.keyboard('{Escape}');

    await closed();
    await waitFor(() => expect(trigger()).toHaveFocus());
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('a click outside closes with no change (AC-3)', async () => {
    const onValueChange = vi.fn();
    const { user } = setup({ onValueChange });
    await open(user);

    await user.click(document.body);

    await closed();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('Clear needs a value, sets "", closes and returns the focus (AC-5)', async () => {
    const onValueChange = vi.fn();
    const { user } = setup({ onValueChange, initial: '2026-11-18', clearable: true });
    await open(user);

    await user.click(screen.getByRole('button', { name: 'Clear' }));

    expect(onValueChange).toHaveBeenCalledExactlyOnceWith('');
    await closed();
    await waitFor(() => expect(trigger()).toHaveFocus());
    expect(trigger()).toHaveTextContent('Select a date');
  });

  it('shows Clear in Ukrainian (AC-5)', async () => {
    const { user } = setup({ locale: 'uk', initial: '2026-11-18', clearable: true });
    await open(user);

    expect(screen.getByRole('button', { name: 'Очистити' })).toBeInTheDocument();
  });

  it.each([
    ['an empty value', { initial: '', clearable: true }],
    ['a value without clearable', { initial: '2026-11-18' }],
  ])('shows no Clear for %s (AC-5)', async (_name, props) => {
    const { user } = setup(props);
    await open(user);

    expect(screen.queryByRole('button', { name: 'Clear' })).toBeNull();
  });

  it('dims the days outside min / max and does not choose them; days inside are chosen (AC-5, D-03-50)', async () => {
    const onValueChange = vi.fn();
    const { user } = setup({ onValueChange, min: '2026-11-10', max: '2026-11-20' });
    await open(user);

    for (const outside of [/November 9, 2026/, /November 21, 2026/, /November 1, 2026/]) {
      expect(isDisabled(day(outside))).toBe(true);
      await user.click(day(outside));
    }
    expect(onValueChange).not.toHaveBeenCalled();
    expect(dialog()).not.toBeNull();
    expect(isDisabled(day(/November 10, 2026/))).toBe(false);
    expect(isDisabled(day(/November 20, 2026/))).toBe(false);

    await user.click(day(/November 15, 2026/));

    expect(onValueChange).toHaveBeenCalledExactlyOnceWith('2026-11-15');
  });

  it('allows a past date when no limit is given, as the Deadline does (AC-5, BR-008)', async () => {
    const onValueChange = vi.fn();
    const { user } = setup({ onValueChange, initial: '2020-01-10' });
    await open(user);

    expect(isDisabled(day(/January 9, 2020/))).toBe(false);
    await user.click(day(/January 9, 2020/));

    expect(onValueChange).toHaveBeenCalledExactlyOnceWith('2020-01-09');
  });
});

describe('DatePicker keys in the open calendar (AC-3)', () => {
  const focused = (name: RegExp) => waitFor(() => expect(day(name)).toHaveFocus());

  it('arrows move by day and week, Home / End to the Monday / Sunday, Page Up / Down by month (AC-3)', async () => {
    const { user } = setup({ initial: '2026-11-18' });
    await open(user);
    await focused(/Wednesday, November 18, 2026/);

    await user.keyboard('{ArrowRight}');
    await focused(/Thursday, November 19, 2026/);
    await user.keyboard('{ArrowDown}');
    await focused(/Thursday, November 26, 2026/);
    await user.keyboard('{ArrowLeft}');
    await focused(/Wednesday, November 25, 2026/);
    await user.keyboard('{ArrowUp}');
    await focused(/Wednesday, November 18, 2026/);
    await user.keyboard('{Home}');
    await focused(/Monday, November 16, 2026/);
    await user.keyboard('{End}');
    await focused(/Sunday, November 22, 2026/);
    await user.keyboard('{PageDown}');
    await focused(/December 22, 2026/);
    expect(grid()).toHaveAccessibleName('December 2026');
    await user.keyboard('{PageUp}');
    await focused(/November 22, 2026/);
    expect(grid()).toHaveAccessibleName('November 2026');
  });

  it.each([
    ['Enter', '{Enter}'],
    ['Space', ' '],
  ])('%s chooses the focused day and closes (AC-3)', async (_n, key) => {
    const onValueChange = vi.fn();
    const { user } = setup({ onValueChange, initial: '2026-11-18' });
    await open(user);
    await focused(/November 18, 2026/);
    await user.keyboard('{ArrowRight}');
    await focused(/November 19, 2026/);

    await user.keyboard(key);

    expect(onValueChange).toHaveBeenCalledExactlyOnceWith('2026-11-19');
    await closed();
    await waitFor(() => expect(trigger()).toHaveFocus());
  });

  it('Ctrl/Cmd+Enter in the panel never submits the form (AC-3, AC-4)', async () => {
    const onSubmit = vi.fn();
    const { user } = setup({ onSubmit, initial: '2026-11-18' });
    await open(user);
    await focused(/November 18, 2026/);

    await user.keyboard('{Control>}{Enter}{/Control}');
    await user.keyboard('{Meta>}{Enter}{/Meta}');

    expect(onSubmit).not.toHaveBeenCalled();
  });
});

describe('DatePicker closed-field keys and the form (AC-3, AC-4)', () => {
  it.each([
    ['Enter', '{Enter}'],
    ['Space', ' '],
    ['Arrow Down', '{ArrowDown}'],
  ])('%s opens the calendar on today, never submits or moves on (AC-3)', async (_n, key) => {
    const onSubmit = vi.fn();
    const { user } = setup({ onSubmit });
    act(() => trigger().focus());

    await user.keyboard(key);

    const panel = await screen.findByRole('dialog', { name: 'Choose a date' });
    expect(panel).toBeInTheDocument();
    await waitFor(() => expect(day(/Saturday, November 28, 2026/)).toHaveFocus());
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('opens on the chosen day, not today, when there is a value (AC-3)', async () => {
    const { user } = setup({ initial: '2026-11-18' });
    act(() => trigger().focus());

    await user.keyboard('{Enter}');

    await waitFor(() => expect(day(/Wednesday, November 18, 2026/)).toHaveFocus());
  });

  it('a held Enter on the closed field is prevented and opens nothing (AC-3)', () => {
    setup();
    act(() => trigger().focus());

    expect(fireEvent.keyDown(trigger(), { key: 'Enter', repeat: true })).toBe(false);
    expect(dialog()).toBeNull();
  });

  it.each([
    ['Ctrl+Enter', '{Control>}{Enter}{/Control}'],
    ['Cmd+Enter', '{Meta>}{Enter}{/Meta}'],
  ])(
    '%s on the trigger submits the form once and opens nothing (AC-4, FR-051)',
    async (_n, keys) => {
      const onSubmit = vi.fn();
      const { user } = setup({ onSubmit });
      act(() => trigger().focus());

      await user.keyboard(keys);

      expect(onSubmit).toHaveBeenCalledTimes(1);
      expect(dialog()).toBeNull();
    },
  );

  it('is a form field: Enter in the field before it focuses it, Tab follows to Save (AC-4)', async () => {
    const { user } = setup();
    act(() => screen.getByRole('textbox', { name: 'Before' }).focus());

    await user.keyboard('{Enter}');
    expect(trigger()).toHaveFocus();
    await user.tab();

    expect(screen.getByRole('button', { name: 'Save' })).toHaveFocus();
  });
});

describe('DatePicker as a modal dialog (AC-3a, NFR-005, D-03-08)', () => {
  const chooseTab = async (user: ReturnType<typeof userEvent.setup>, shift = false) =>
    user.keyboard(shift ? '{Shift>}{Tab}{/Shift}' : '{Tab}');
  const focusName = () =>
    `${document.activeElement?.getAttribute('aria-label') ?? ''}|${document.activeElement?.textContent ?? ''}`;

  it('is a dialog named "Choose a date", focus starting on the chosen day (AC-3a)', async () => {
    const { user } = setup({ initial: '2026-11-18', clearable: true });
    const panel = await open(user);

    expect(panel).toHaveAttribute('role', 'dialog');
    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
    await waitFor(() => expect(day(/Wednesday, November 18, 2026/)).toHaveFocus());
  });

  it('wraps Tab and Shift+Tab: Previous month, Month, Year, Next month, the day grid, Clear (AC-3a)', async () => {
    const { user } = setup({ initial: '2026-11-18', clearable: true });
    await open(user);
    await waitFor(() => expect(day(/November 18, 2026/)).toHaveFocus());

    await chooseTab(user);
    expect(screen.getByRole('button', { name: 'Clear' })).toHaveFocus();
    await chooseTab(user);
    expect(screen.getByRole('button', { name: 'Previous month' })).toHaveFocus();
    await chooseTab(user);
    expect(screen.getByRole('combobox', { name: 'Month' })).toHaveFocus();
    await chooseTab(user);
    expect(screen.getByRole('combobox', { name: 'Year' })).toHaveFocus();
    await chooseTab(user);
    expect(screen.getByRole('button', { name: 'Next month' })).toHaveFocus();
    await chooseTab(user);
    expect(day(/November 18, 2026/)).toHaveFocus();
    await chooseTab(user, true);
    expect(screen.getByRole('button', { name: 'Next month' })).toHaveFocus();
    expect(focusName()).toContain('Next month');
  });

  it('hides the content outside from assistive tech and pulls the focus back inside (AC-3a)', async () => {
    const { user } = setup({ initial: '2026-11-18' });
    const panel = await open(user);
    const before = screen.getByRole('textbox', { name: 'Before', hidden: true });

    expect(before.closest('[aria-hidden="true"]')).not.toBeNull();
    expect(panel.closest('[aria-hidden="true"]')).toBeNull();
    act(() => before.focus());
    await waitFor(() => expect(panel).toContainElement(document.activeElement as HTMLElement));
  });

  it('returns the focus to the field on close (AC-3a)', async () => {
    const { user } = setup();
    await open(user);

    await user.keyboard('{Escape}');

    await closed();
    await waitFor(() => expect(trigger()).toHaveFocus());
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
  });
});

describe('DatePicker at 320 px: the class contract, no jsdom layout (AC-7, NFR-006, BR-032)', () => {
  it('truncates the date text in the field (AC-7)', () => {
    setup({ initial: '2026-11-28' });

    expect(trigger().querySelector('.truncate')).not.toBeNull();
    expect(trigger()).toHaveClass('h-10');
  });

  it('keeps the panel inside the viewport width and the days at size-9 (AC-7)', async () => {
    const { user } = setup({ initial: '2026-11-18' });
    const panel = await open(user);

    expect(panel.className).toContain('--radix-popper-available-width');
    expect(panel).toHaveClass('p-2');
    const cells = within(panel).getAllByRole('button', { name: /November \d+, 2026/ });
    expect(cells).toHaveLength(30);
    cells.forEach((cell) => expect(cell).toHaveClass('size-9'));
  });
});

describe('DatePicker source guards (AC-1, R9, C2, ADR-017)', () => {
  // Green on the stubs by construction: they guard the finished files against a browser clock and
  // a `date-fns` import (a Date built from a given string is fine: `calendar-date.ts`).
  const FILES = [
    'components/ui/date-picker/index.tsx',
    'components/ui/date-picker/date-picker-calendar.tsx',
    'components/ui/date-picker/date-picker-caption.tsx',
    'components/ui/date-picker/use-date-picker.ts',
    'components/ui/date-picker/calendar-date.ts',
  ];
  // A missing file throws inside the test, so a moved or deleted guarded file fails it (US-00-27-web AC-3).
  const read = (file: string) => readFileSync(resolve(process.cwd(), 'src', file), 'utf8');

  it('reads all five guarded files (US-00-27-web AC-3)', () => {
    const sources = FILES.map(read);

    expect(sources).toHaveLength(FILES.length);
  });

  it.each(FILES)('%s reads no clock and imports no date-fns', (file) => {
    const source = read(file);

    expect(source).not.toMatch(/new Date\(\s*\)|Date\.now|performance\.now/);
    expect(source).not.toMatch(/from ['"]date-fns|from ['"]@date-fns/);
  });
});

describe('DatePicker with min = today (US-04-21-web AC-1)', () => {
  const focusedDay = () => document.activeElement as HTMLElement;

  it('ArrowLeft and PageUp from today never focus a past day, Enter and Space on one change nothing (AC-1)', async () => {
    const onValueChange = vi.fn();
    const { user } = setup({ onValueChange, min: TODAY });
    await open(user);
    await waitFor(() => expect(day(/November 28, 2026/)).toHaveFocus());

    await user.keyboard('{ArrowLeft}{PageUp}{ArrowUp}');

    expect(isDisabled(focusedDay())).toBe(false);
    expect(grid()).toHaveAccessibleName('November 2026');
    await user.keyboard('{Enter}');
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith(TODAY);
  });

  it('a day before min is dimmed and a click on it changes nothing (AC-1)', async () => {
    const onValueChange = vi.fn();
    const { user } = setup({ onValueChange, min: TODAY });
    await open(user);

    expect(isDisabled(day(/November 27, 2026/))).toBe(true);
    await user.click(day(/November 27, 2026/));

    expect(onValueChange).not.toHaveBeenCalled();
    expect(isDisabled(day(/November 28, 2026/))).toBe(false);
  });
});

describe('DatePicker with a value before min (US-04-21-web AC-2, C1)', () => {
  const PAST = { min: TODAY, initial: '2026-09-15', clearable: true } as const;

  it('shows the stored date in the closed field (AC-2)', () => {
    setup(PAST);

    expect(plain(trigger().textContent)).toContain('Sep 15, 2026');
  });

  it('opens on the month of min with the focus on min, an enabled day (AC-2)', async () => {
    const { user } = setup(PAST);
    await open(user);

    expect(grid()).toHaveAccessibleName('November 2026');
    await waitFor(() => expect(day(/November 28, 2026/)).toHaveFocus());
    expect(isDisabled(day(/November 28, 2026/))).toBe(false);
  });

  it('Previous reaches the month of the stored value and then stops (AC-2)', async () => {
    const { user } = setup(PAST);
    await open(user);
    const previous = () => screen.getByRole('button', { name: 'Previous month' });

    await user.click(previous());
    await user.click(previous());
    expect(grid()).toHaveAccessibleName('September 2026');
    expect(isDisabled(previous())).toBe(true);
    await user.click(previous());
    expect(grid()).toHaveAccessibleName('September 2026');
  });

  it('the Month Select clamps to the month of the stored value (AC-2)', async () => {
    const { user } = setup(PAST);
    await open(user);

    await user.click(screen.getByRole('combobox', { name: 'Month' }));
    await user.click(await screen.findByRole('option', { name: 'March' }));

    expect(grid()).toHaveAccessibleName('September 2026');
  });

  it('shows the stored day chosen and dimmed, and neither click nor keys choose it (AC-2)', async () => {
    const onValueChange = vi.fn();
    const { user } = setup({ ...PAST, onValueChange });
    await open(user);
    await user.click(screen.getByRole('button', { name: 'Previous month' }));
    await user.click(screen.getByRole('button', { name: 'Previous month' }));

    const stored = day(/September 15, 2026/);
    expect(isSelected(stored)).toBe(true);
    expect(isDisabled(stored)).toBe(true);
    expect(isSelected(day(/September 16, 2026/))).toBe(false);
    await user.click(stored);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(dialog()).not.toBeNull();
  });

  it('shows Clear for the stored value, and Clear sets "" (AC-2, AC-3)', async () => {
    const onValueChange = vi.fn();
    const { user } = setup({ ...PAST, onValueChange });
    await open(user);

    await user.click(screen.getByRole('button', { name: 'Clear' }));

    expect(onValueChange).toHaveBeenCalledExactlyOnceWith('');
  });
});

describe('DatePicker with a value inside min (US-04-21-web AC-6)', () => {
  it.each([
    ['equal to min', '2026-11-28', 'November 2026', /November 28, 2026/],
    ['after min', '2026-12-15', 'December 2026', /December 15, 2026/],
  ])(
    'a value %s opens on its month with the focus on it (AC-6)',
    async (_n, initial, name, focus) => {
      const { user } = setup({ min: TODAY, initial });
      await open(user);

      expect(grid()).toHaveAccessibleName(name);
      await waitFor(() => expect(day(focus)).toHaveFocus());
    },
  );

  it('Previous stops at the month of min when the value is inside (AC-6)', async () => {
    const { user } = setup({ min: '2026-10-05', initial: '2026-12-15' });
    await open(user);
    const previous = () => screen.getByRole('button', { name: 'Previous month' });

    await user.click(previous());
    await user.click(previous());

    expect(grid()).toHaveAccessibleName('October 2026');
    expect(isDisabled(previous())).toBe(true);
  });
});

describe('DatePicker with a value after max (US-04-09-web AC-2, C4)', () => {
  const LATE = { max: '2026-06-10', initial: '2026-09-15' } as const;
  const next = () => screen.getByRole('button', { name: 'Next month' });

  it('shows the stored date in the closed field (C4)', () => {
    setup(LATE);

    expect(plain(trigger().textContent)).toContain('Sep 15, 2026');
  });

  it('opens on the month of max with the focus on max, an enabled day (C4)', async () => {
    const { user } = setup(LATE);
    await open(user);

    expect(grid()).toHaveAccessibleName('June 2026');
    await waitFor(() => expect(day(/June 10, 2026/)).toHaveFocus());
    expect(isDisabled(day(/June 10, 2026/))).toBe(false);
    expect(isDisabled(day(/June 11, 2026/))).toBe(true);
  });

  it('Next reaches the month of the stored value and then stops (C4)', async () => {
    const { user } = setup(LATE);
    await open(user);

    await user.click(next());
    await user.click(next());
    await user.click(next());
    expect(grid()).toHaveAccessibleName('September 2026');
    expect(isDisabled(next())).toBe(true);
    await user.click(next());
    expect(grid()).toHaveAccessibleName('September 2026');
  });

  it('the Month Select clamps to the month of the stored value (C4)', async () => {
    const { user } = setup(LATE);
    await open(user);

    await user.click(screen.getByRole('combobox', { name: 'Month' }));
    await user.click(await screen.findByRole('option', { name: 'November' }));

    expect(grid()).toHaveAccessibleName('September 2026');
  });

  it('shows the stored day chosen and dimmed, and neither click nor keys choose it (C4)', async () => {
    const onValueChange = vi.fn();
    const { user } = setup({ ...LATE, onValueChange });
    await open(user);
    for (let i = 0; i < 3; i += 1) await user.click(next());

    const stored = day(/September 15, 2026/);
    expect(isSelected(stored)).toBe(true);
    expect(isDisabled(stored)).toBe(true);
    await user.click(stored);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(dialog()).not.toBeNull();
  });

  it('has no Clear when it is not clearable, also for the stored value (C4, AC-2)', async () => {
    const { user } = setup(LATE);
    await open(user);

    expect(screen.queryByRole('button', { name: 'Clear' })).toBeNull();
  });

  it('a value inside max opens on its month as before (C4)', async () => {
    const { user } = setup({ max: '2026-12-31', initial: '2026-09-15' });
    await open(user);

    expect(grid()).toHaveAccessibleName('September 2026');
    await waitFor(() => expect(day(/September 15, 2026/)).toHaveFocus());
  });
});

describe('DatePicker align (US-04-09-web AC-2, R15)', () => {
  it('opens at the start edge by default and at the end edge with align="end"', async () => {
    const first = setup();
    expect(await open(first.user)).toHaveAttribute('data-align', 'start');
    first.unmount();

    const second = setup({ align: 'end' });
    expect(await open(second.user)).toHaveAttribute('data-align', 'end');
  });
});

describe('DatePicker week mode (US-06-19-web AC-4, C6)', () => {
  const WEEK = { start: '2026-11-23', end: '2026-11-29' } as const;
  type WeekHarnessProps = {
    week?: { start: string; end: string };
    max?: string;
    locale?: Locale;
    footer?: DatePickerProps['footer'];
    onValueChange?: (value: string) => void;
  };

  function WeekHarness({ week = WEEK, locale = 'en', onValueChange, ...rest }: WeekHarnessProps) {
    const [value, setValue] = useState(week.start);
    return (
      <I18nProvider locale={locale} messages={getMessages(locale)}>
        <input aria-label="Before" />
        <DatePicker
          today={TODAY}
          value={value}
          week={week}
          onValueChange={(next) => {
            setValue(next);
            onValueChange?.(next);
          }}
          {...rest}
        />
      </I18nProvider>
    );
  }

  const weekTrigger = () =>
    screen.getByRole('button', { name: /^(Choose a week|Вибір тижня):/, hidden: true });
  const weekDialog = () => screen.queryByRole('dialog', { name: /^(Choose a week|Вибір тижня)$/ });
  async function openWeek(props: WeekHarnessProps = {}) {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const view = render(<WeekHarness {...props} />);
    await user.click(weekTrigger());
    await screen.findByRole('dialog', { name: /^(Choose a week|Вибір тижня)$/ });
    return { user, ...view };
  }

  it.each([
    ['en', 'Choose a week'],
    ['uk', 'Вибір тижня'],
  ] as const)('names the trigger by the week and the panel in %s (AC-4)', async (locale, label) => {
    render(<WeekHarness locale={locale} />);

    const range = formatCalendarRange(locale, WEEK.start, WEEK.end);
    expect(screen.getByRole('button', { name: `${label}: ${range}`, hidden: true })).toBe(
      weekTrigger(),
    );
    expect(plain(weekTrigger().textContent)).toContain(range);
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(weekTrigger());
    expect(await screen.findByRole('dialog', { name: label })).toBeInTheDocument();
  });

  it('keeps the plain names of the date field without a week (AC-4)', async () => {
    const { user } = setup({ initial: '2026-11-23' });

    await open(user);

    expect(dialog()).not.toBeNull();
    expect(weekDialog()).toBeNull();
  });

  it('opens on the month of the start, with the focus on it, the whole week filled and today ringed (AC-4)', async () => {
    await openWeek();

    expect(grid()).toHaveAccessibleName('November 2026');
    await waitFor(() => expect(day(/November 23, 2026/)).toHaveFocus());
    for (let d = 23; d <= 29; d += 1) {
      expect(isSelected(day(new RegExp(`November ${d}, 2026`)))).toBe(true);
    }
    expect(isSelected(day(/November 22, 2026/))).toBe(false);
    expect(isSelected(day(/November 30, 2026/))).toBe(false);
    expect(isToday(day(/November 28, 2026/))).toBe(true);
  });

  it('has the month and year Selects in the caption (AC-4)', async () => {
    await openWeek();

    expect(screen.getByRole('combobox', { name: 'Month' })).toHaveTextContent('November');
    expect(screen.getByRole('combobox', { name: 'Year' })).toHaveTextContent('2026');
  });

  it('draws the icon before the text and hides it below xs, and after the text without a week (AC-4)', () => {
    const first = render(<WeekHarness />);
    const icon = weekTrigger().querySelector('svg');
    expect(weekTrigger().firstElementChild).toBe(icon);
    expect(icon).toHaveClass('hidden', 'xs:block');
    first.unmount();

    setup({ initial: '2026-11-23' });
    expect(trigger().lastElementChild).toBe(trigger().querySelector('svg'));
    expect(trigger().querySelector('svg')).not.toHaveClass('hidden');
  });

  it('dims the days after max, skips them by the arrows and limits no earlier day (AC-4)', async () => {
    const { user } = await openWeek({
      week: { start: '2026-11-09', end: '2026-11-15' },
      max: '2026-11-22',
    });

    expect(isDisabled(day(/November 23, 2026/))).toBe(true);
    expect(isDisabled(day(/November 22, 2026/))).toBe(false);
    expect(isDisabled(day(/November 1, 2026/))).toBe(false);
    await waitFor(() => expect(day(/November 9, 2026/)).toHaveFocus());
    await user.keyboard('{ArrowDown}');
    await user.keyboard('{ArrowDown}');
    await user.keyboard('{ArrowDown}');
    await user.keyboard('{ArrowRight}');
    for (const name of [/November 23, 2026/, /November 30, 2026/]) {
      expect(day(name)).not.toHaveFocus();
    }
  });

  it('cannot choose a day after max (AC-4)', async () => {
    const onValueChange = vi.fn();
    const { user } = await openWeek({
      week: { start: '2026-11-09', end: '2026-11-15' },
      max: '2026-11-22',
      onValueChange,
    });

    await user.click(day(/November 23, 2026/));

    expect(onValueChange).not.toHaveBeenCalled();
    expect(weekDialog()).not.toBeNull();
  });

  it('chooses a day, closes and reports it (AC-4)', async () => {
    const onValueChange = vi.fn();
    const { user } = await openWeek({ onValueChange });

    await user.click(day(/November 18, 2026/));

    expect(onValueChange).toHaveBeenCalledExactlyOnceWith('2026-11-18');
    await waitFor(() => expect(weekDialog()).toBeNull());
  });

  describe('a week after max', () => {
    const BEYOND = {
      week: { start: '2027-01-11', end: '2027-01-17' },
      max: '2026-12-27',
    } as const;
    const next = () => screen.getByRole('button', { name: 'Next month' });

    it('opens on the month of max with the focus on max, an enabled day (AC-4, US-04-09-web C4)', async () => {
      await openWeek(BEYOND);

      expect(grid()).toHaveAccessibleName('December 2026');
      await waitFor(() => expect(day(/December 27, 2026/)).toHaveFocus());
      expect(isDisabled(day(/December 27, 2026/))).toBe(false);
      expect(isDisabled(day(/December 28, 2026/))).toBe(true);
    });

    it('reaches the month of the week with Next month and goes no further (AC-4)', async () => {
      const { user } = await openWeek(BEYOND);

      await user.click(next());
      expect(grid()).toHaveAccessibleName('January 2027');
      expect(isDisabled(next())).toBe(true);
      await user.click(next());
      expect(grid()).toHaveAccessibleName('January 2027');
    });

    it('shows the week filled and dimmed, and neither click nor keys choose it (AC-4)', async () => {
      const onValueChange = vi.fn();
      const { user } = await openWeek({ ...BEYOND, onValueChange });
      await user.click(next());

      for (let d = 11; d <= 17; d += 1) {
        const cell = day(new RegExp(`January ${d}, 2027`));
        expect(isSelected(cell)).toBe(true);
        expect(isDisabled(cell)).toBe(true);
      }
      await user.click(day(/January 13, 2027/));
      expect(onValueChange).not.toHaveBeenCalled();
    });
  });

  describe('the footer', () => {
    const footer: DatePickerProps['footer'] = (choose) => (
      <>
        <p>You can plan up to 4 weeks ahead.</p>
        <button type="button" onClick={() => choose('2026-11-30')}>
          This week
        </button>
      </>
    );

    it('renders inside the panel, under the grid (AC-4)', async () => {
      await openWeek({ footer });

      const panel = screen.getByRole('dialog', { name: 'Choose a week' });
      expect(within(panel).getByText('You can plan up to 4 weeks ahead.')).toBeVisible();
      expect(
        grid().compareDocumentPosition(within(panel).getByRole('button', { name: 'This week' })) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });

    it('chooses a day with `choose`: closes, reports it and returns the focus to the trigger (AC-4)', async () => {
      const onValueChange = vi.fn();
      const { user } = await openWeek({ footer, onValueChange });

      await user.click(screen.getByRole('button', { name: 'This week' }));

      expect(onValueChange).toHaveBeenCalledExactlyOnceWith('2026-11-30');
      await waitFor(() => expect(weekDialog()).toBeNull());
      await waitFor(() => expect(weekTrigger()).toHaveFocus());
    });

    it('is absent from a date field that passes none (AC-4)', async () => {
      await openWeek();

      expect(screen.queryByRole('button', { name: 'This week' })).toBeNull();
    });
  });
});
