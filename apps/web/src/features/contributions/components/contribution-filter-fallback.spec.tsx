import { render, screen } from '@testing-library/react';
import { ContributionFilterFallback } from './contribution-filter-fallback';

describe('ContributionFilterFallback (AC-1)', () => {
  it('shows one skeleton per control in the bar grid and nothing to operate', () => {
    const { container } = render(<ContributionFilterFallback />);

    expect(container.firstElementChild).toHaveClass('grid', 'grid-cols-2', 'sm:flex');
    expect(container.querySelectorAll('.skeleton')).toHaveLength(4);
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByRole('combobox')).toBeNull();
    expect(screen.queryByRole('link')).toBeNull();
  });
});
