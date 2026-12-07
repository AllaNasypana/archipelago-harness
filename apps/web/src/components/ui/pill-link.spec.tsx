import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PillLink } from './pill-link';

describe('PillLink', () => {
  it('is a link to its href with its children (AC-1)', () => {
    render(
      <PillLink href="/en/goals?view=all" selected={false}>
        All
      </PillLink>,
    );

    expect(screen.getByRole('link', { name: 'All' })).toHaveAttribute('href', '/en/goals?view=all');
  });

  it('sets aria-current="page" only when selected (AC-1)', () => {
    render(
      <>
        <PillLink href="/a" selected>
          A
        </PillLink>
        <PillLink href="/b" selected={false}>
          B
        </PillLink>
      </>,
    );

    expect(screen.getByRole('link', { name: 'A' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'B' })).not.toHaveAttribute('aria-current');
  });

  it('marks the selected pill by fill and weight, not colour alone (AC-1, NFR-005)', () => {
    render(
      <>
        <PillLink href="/a" selected>
          A
        </PillLink>
        <PillLink href="/b" selected={false}>
          B
        </PillLink>
      </>,
    );

    expect(screen.getByRole('link', { name: 'A' })).toHaveClass(
      'bg-primary-soft',
      'font-medium',
      'rounded-full',
    );
    expect(screen.getByRole('link', { name: 'B' })).not.toHaveClass('font-medium');
    expect(screen.getByRole('link', { name: 'B' })).toHaveClass('rounded-full', 'bg-card');
  });

  it('forwards data attributes (AC-1)', () => {
    render(
      <PillLink href="/a" selected data-filter="view">
        A
      </PillLink>,
    );

    expect(screen.getByRole('link', { name: 'A' })).toHaveAttribute('data-filter', 'view');
  });

  it('calls onNavigate when the link is followed (AC-1)', async () => {
    const onNavigate = vi.fn();
    render(
      <PillLink href="/a" selected={false} onNavigate={onNavigate}>
        A
      </PillLink>,
    );

    await userEvent.setup().click(screen.getByRole('link', { name: 'A' }));

    expect(onNavigate).toHaveBeenCalledTimes(1);
  });
});
