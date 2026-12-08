import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { getMessages, I18nProvider } from '@/features/i18n';
import { DatePicker, type DatePickerProps } from './date-picker';

// The caption (Previous, Month, Year, Next) is proved through the public DatePicker (AC-1).

function Harness(props: Partial<DatePickerProps> & { initial?: string }) {
  const [value, setValue] = useState(props.initial ?? '');
  return (
    <I18nProvider locale="en" messages={getMessages('en')}>
      <DatePicker
        aria-label="Deadline"
        today="2026-11-28"
        {...props}
        value={value}
        onValueChange={setValue}
      />
    </I18nProvider>
  );
}

async function open(props: Parameters<typeof Harness>[0] = {}) {
  const user = userEvent.setup({ pointerEventsCheck: 0 });
  render(<Harness {...props} />);
  await user.click(screen.getByRole('button', { name: 'Deadline', hidden: true }));
  await screen.findByRole('dialog', { name: 'Choose a date' });
  return user;
}

const grid = () => screen.getByRole('grid');
const previous = () => screen.getByRole('button', { name: 'Previous month' });
const next = () => screen.getByRole('button', { name: 'Next month' });
const isDisabled = (el: HTMLElement) =>
  el.matches(':disabled') || el.closest('[aria-disabled="true"]') !== null;
const LIMITS = { min: '2026-10-05', max: '2026-12-20', initial: '2026-11-15' };

describe('DatePicker caption (AC-1)', () => {
  it('steps by month with Previous and Next (AC-1)', async () => {
    const user = await open({ initial: '2026-06-15' });

    await user.click(next());
    expect(grid()).toHaveAccessibleName('July 2026');
    await user.click(previous());
    await user.click(previous());
    expect(grid()).toHaveAccessibleName('May 2026');
  });

  it('stops Previous and Next at the month of min and max (AC-1, AC-5)', async () => {
    const user = await open(LIMITS);

    await user.click(previous());
    expect(grid()).toHaveAccessibleName('October 2026');
    expect(isDisabled(previous())).toBe(true);
    await user.click(previous());
    expect(grid()).toHaveAccessibleName('October 2026');

    await user.click(next());
    await user.click(next());
    expect(grid()).toHaveAccessibleName('December 2026');
    expect(isDisabled(next())).toBe(true);
    await user.click(next());
    expect(grid()).toHaveAccessibleName('December 2026');
  });

  it('the Month Select sets the shown month, the panel staying open (AC-1)', async () => {
    const user = await open({ initial: '2026-11-15' });

    await user.click(screen.getByRole('combobox', { name: 'Month' }));
    await user.click(await screen.findByRole('option', { name: 'March' }));

    expect(grid()).toHaveAccessibleName('March 2026');
    expect(screen.getByRole('dialog', { name: 'Choose a date' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Month' })).toHaveTextContent('March');
  });

  it('the Year Select sets the shown year, keeping the month (AC-1)', async () => {
    const user = await open({ initial: '2026-11-15' });

    await user.click(screen.getByRole('combobox', { name: 'Year' }));
    await user.click(await screen.findByRole('option', { name: '2031' }));

    expect(grid()).toHaveAccessibleName('November 2031');
    expect(screen.getByRole('dialog', { name: 'Choose a date' })).toBeInTheDocument();
  });

  it('clamps a month chosen outside min / max into the limits (AC-1, AC-5)', async () => {
    const user = await open(LIMITS);

    await user.click(screen.getByRole('combobox', { name: 'Month' }));
    await user.click(await screen.findByRole('option', { name: 'March' }));
    expect(grid()).toHaveAccessibleName('October 2026');

    await user.click(screen.getByRole('combobox', { name: 'Month' }));
    await user.click(await screen.findByRole('option', { name: 'December' }));
    expect(grid()).toHaveAccessibleName('December 2026');
  });

  it('clamps a year chosen outside min / max into the limits (AC-1, AC-5)', async () => {
    const user = await open(LIMITS);

    await user.click(screen.getByRole('combobox', { name: 'Year' }));
    await user.click(await screen.findByRole('option', { name: '2030' }));

    expect(grid()).toHaveAccessibleName('December 2026');
  });

  it('Esc closes only the open Select, then the calendar on the next Esc (AC-1, R11)', async () => {
    const user = await open({ initial: '2026-11-15' });
    await user.click(screen.getByRole('combobox', { name: 'Month' }));
    await screen.findByRole('listbox');

    await user.keyboard('{Escape}');

    await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());
    expect(screen.getByRole('dialog', { name: 'Choose a date' })).toBeInTheDocument();

    await user.keyboard('{Escape}');

    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Choose a date' })).toBeNull());
  });
});

describe('DatePicker caption with a value before min (US-04-21-web AC-2, AC-6)', () => {
  const PAST = { min: '2026-11-28', initial: '2026-08-15' };

  it('Previous is enabled down to the month of the stored value and no further (AC-2)', async () => {
    const user = await open(PAST);

    expect(isDisabled(previous())).toBe(false);
    await user.click(previous());
    await user.click(previous());
    await user.click(previous());
    expect(grid()).toHaveAccessibleName('August 2026');
    expect(isDisabled(previous())).toBe(true);
  });

  it('the Year Select clamps a year before the stored value up to its month (AC-2)', async () => {
    const user = await open(PAST);

    await user.click(screen.getByRole('combobox', { name: 'Year' }));
    await user.click(await screen.findByRole('option', { name: '2020' }));

    expect(grid()).toHaveAccessibleName('August 2026');
  });

  it('with the value inside min, Previous stops at the month of min as before (AC-6)', async () => {
    const user = await open({ min: '2026-10-05', initial: '2026-11-15' });

    await user.click(previous());
    expect(grid()).toHaveAccessibleName('October 2026');
    expect(isDisabled(previous())).toBe(true);
  });
});
