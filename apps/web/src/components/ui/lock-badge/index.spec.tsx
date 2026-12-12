import { render, screen } from '@testing-library/react';
import { LockBadge } from './index';

describe('LockBadge (US-05-04-web AC-3)', () => {
  it('shows its children in the neutral badge, which never wraps (AC-3)', () => {
    render(<LockBadge>Archived goal</LockBadge>);

    expect(screen.getByText('Archived goal')).toHaveClass(
      'badge',
      'badge-neutral',
      'whitespace-nowrap',
    );
  });

  it('draws a lock icon that the screen reader skips (AC-3)', () => {
    render(<LockBadge>Archived goal</LockBadge>);

    const icon = screen.getByText('Archived goal').querySelector('svg');
    expect(icon).toHaveAttribute('aria-hidden', 'true');
    expect(icon).toHaveClass('size-3');
  });
});
