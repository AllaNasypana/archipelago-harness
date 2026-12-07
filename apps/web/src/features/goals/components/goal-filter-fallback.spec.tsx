import { render } from '@testing-library/react';
import { GoalFilterFallback } from './goal-filter-fallback';

describe('GoalFilterFallback', () => {
  it('shows skeleton pills and selects hidden from assistive technology (AC-5)', () => {
    const { container } = render(<GoalFilterFallback />);

    expect(container.querySelectorAll('.skeleton').length).toBeGreaterThanOrEqual(4);
    expect(container.querySelectorAll('[aria-hidden="true"]').length).toBeGreaterThan(0);
  });

  it('exposes no link, button, select or text (AC-5)', () => {
    const { container } = render(<GoalFilterFallback />);

    expect(container.querySelectorAll('a, button, select')).toHaveLength(0);
    expect(container.textContent).toBe('');
  });
});
