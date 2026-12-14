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

  it('drops whitespace-nowrap and keeps the icon from shrinking with canWrap (US-05-18-web AC-2)', () => {
    render(<LockBadge canWrap>Goal and project archived</LockBadge>);

    const badge = screen.getByText('Goal and project archived');
    expect(badge).toHaveClass('badge', 'badge-neutral');
    expect(badge).not.toHaveClass('whitespace-nowrap');
    expect(badge.querySelector('svg')).toHaveClass('shrink-0', 'size-3');
  });
});
