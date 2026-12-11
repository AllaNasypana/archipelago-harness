import { render } from '@testing-library/react';
import { GoalListEmptyFocus } from './goal-list-empty-focus';

const usePageTitleFocus = vi.hoisted(() => vi.fn());
vi.mock('@/hooks/use-page-title-focus', () => ({ usePageTitleFocus }));

beforeEach(() => usePageTitleFocus.mockClear());

describe('GoalListEmptyFocus', () => {
  it('renders nothing (AC-4)', () => {
    const { container } = render(<GoalListEmptyFocus clearHref="/en/goals" />);

    expect(container).toBeEmptyDOMElement();
  });

  it('calls the hook with its clearHref (AC-4)', () => {
    render(<GoalListEmptyFocus clearHref="/uk/goals" />);

    expect(usePageTitleFocus).toHaveBeenCalledWith('/uk/goals');
  });
});
