import { render, screen } from '@testing-library/react';
import { GoalOverdueBadge } from './goal-overdue-badge';

describe('GoalOverdueBadge', () => {
  it('renders the label as a warning badge (AC-1)', () => {
    render(<GoalOverdueBadge label="Overdue" />);

    expect(screen.getByText('Overdue')).toHaveClass('badge', 'badge-warning');
  });

  it('hides its clock icon from assistive technology (AC-1)', () => {
    render(<GoalOverdueBadge label="Прострочено" />);

    expect(screen.getByText('Прострочено').querySelector('svg')).toHaveAttribute(
      'aria-hidden',
      'true',
    );
  });

  it('is not interactive: no role, no focus, no title (AC-1)', () => {
    render(<GoalOverdueBadge label="Overdue" />);

    const badge = screen.getByText('Overdue');
    expect(screen.queryAllByRole('button')).toHaveLength(0);
    expect(screen.queryAllByRole('link')).toHaveLength(0);
    expect(badge).not.toHaveAttribute('tabindex');
    expect(badge).not.toHaveAttribute('title');
  });
});
