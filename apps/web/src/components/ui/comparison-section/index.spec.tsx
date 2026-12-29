import { render, screen, within } from '@testing-library/react';
import { ComparisonSection } from '.';

describe('ComparisonSection (AC-2)', () => {
  it('is named by its title and holds the named group of pills (AC-2)', () => {
    render(
      <ComparisonSection
        title="Attention Comparison"
        pillsLabel="Plan version to compare"
        pills={<button type="button">Current Plan</button>}
      >
        <p>content</p>
      </ComparisonSection>,
    );

    const section = screen.getByRole('region', { name: 'Attention Comparison' });
    const group = within(section).getByRole('group', { name: 'Plan version to compare' });
    expect(within(group).getByRole('button', { name: 'Current Plan' })).toBeInTheDocument();
    expect(within(section).getByText('content')).toBeInTheDocument();
  });
});
