import { render, screen } from '@testing-library/react';
import { useGoalListEmptyWhen } from '../../hooks/use-goal-list-empty-when';
import { GoalListEmptyWhen } from './goal-list-empty-when';

vi.mock('../../hooks/use-goal-list-empty-when', () => ({ useGoalListEmptyWhen: vi.fn() }));

const empty = vi.mocked(useGoalListEmptyWhen);

describe('GoalListEmptyWhen', () => {
  it('renders its children when the list key is the one the slot was built for and empty (AC-3, AC-6)', () => {
    empty.mockReturnValue(true);

    render(
      <GoalListEmptyWhen filters={{ view: 'all' }}>
        <p>No goals yet</p>
      </GoalListEmptyWhen>,
    );

    expect(screen.getByText('No goals yet')).toBeVisible();
    expect(empty).toHaveBeenCalledWith({ view: 'all' });
  });

  it('renders nothing otherwise (AC-3, AC-6)', () => {
    empty.mockReturnValue(false);

    const { container } = render(
      <GoalListEmptyWhen filters={{ view: 'archived' }}>
        <p>No goals yet</p>
      </GoalListEmptyWhen>,
    );

    expect(screen.queryByText('No goals yet')).toBeNull();
    expect(container).toBeEmptyDOMElement();
  });
});
