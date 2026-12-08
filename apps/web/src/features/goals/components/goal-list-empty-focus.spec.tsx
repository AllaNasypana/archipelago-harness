import { render } from '@testing-library/react';
import { GoalListEmptyFocus } from './goal-list-empty-focus';

const useNoGoalsYetFocus = vi.hoisted(() => vi.fn());
vi.mock('../hooks/use-no-goals-yet-focus', () => ({ useNoGoalsYetFocus }));

beforeEach(() => useNoGoalsYetFocus.mockClear());

describe('GoalListEmptyFocus', () => {
  it('renders nothing (AC-4)', () => {
    const { container } = render(<GoalListEmptyFocus clearHref="/en/goals" />);

    expect(container).toBeEmptyDOMElement();
  });

  it('calls the hook with its clearHref (AC-4)', () => {
    render(<GoalListEmptyFocus clearHref="/uk/goals" />);

    expect(useNoGoalsYetFocus).toHaveBeenCalledWith('/uk/goals');
  });
});
