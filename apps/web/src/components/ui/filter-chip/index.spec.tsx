import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FilterChip } from '.';

describe('FilterChip (US-08-05-web AC-2)', () => {
  it.each([true, false])('is a toggle button with aria-pressed %s (AC-2)', async (pressed) => {
    const onClick = vi.fn();
    render(
      <FilterChip pressed={pressed} onClick={onClick}>
        Read books
      </FilterChip>,
    );
    const chip = screen.getByRole('button', { name: 'Read books' });

    await userEvent.setup().click(chip);

    expect(chip).toHaveAttribute('type', 'button');
    expect(chip).toHaveAttribute('aria-pressed', String(pressed));
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
