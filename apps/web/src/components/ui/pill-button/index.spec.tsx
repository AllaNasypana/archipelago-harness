import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PillButton } from './index';

describe('PillButton (US-06-11-web AC-2)', () => {
  it('is a button of type button with its children and aria-pressed (AC-2)', () => {
    render(
      <>
        <PillButton pressed onClick={vi.fn()}>
          A
        </PillButton>
        <PillButton pressed={false} onClick={vi.fn()}>
          B
        </PillButton>
      </>,
    );

    const a = screen.getByRole('button', { name: 'A' });
    expect(a).toHaveAttribute('type', 'button');
    expect(a).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'B' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('calls onClick once per click (AC-2)', async () => {
    const onClick = vi.fn();
    render(
      <PillButton pressed={false} onClick={onClick}>
        A
      </PillButton>,
    );

    await userEvent.setup().click(screen.getByRole('button', { name: 'A' }));

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('is natively disabled when asked and a click then calls nothing (US-07-02-web AC-5)', async () => {
    const onClick = vi.fn();
    render(
      <PillButton pressed={false} disabled onClick={onClick}>
        A
      </PillButton>,
    );

    const button = screen.getByRole('button', { name: 'A' });
    await userEvent.setup().click(button);

    expect(button).toBeDisabled();
    expect(onClick).not.toHaveBeenCalled();
  });

  it('marks the pressed pill by fill and weight, not colour alone, as PillLink does (AC-2, NFR-005)', () => {
    render(
      <>
        <PillButton pressed onClick={vi.fn()}>
          A
        </PillButton>
        <PillButton pressed={false} onClick={vi.fn()}>
          B
        </PillButton>
      </>,
    );

    expect(screen.getByRole('button', { name: 'A' })).toHaveClass(
      'bg-primary-soft',
      'font-medium',
      'rounded-full',
    );
    expect(screen.getByRole('button', { name: 'B' })).not.toHaveClass('font-medium');
    expect(screen.getByRole('button', { name: 'B' })).toHaveClass('rounded-full', 'bg-card');
  });
});
