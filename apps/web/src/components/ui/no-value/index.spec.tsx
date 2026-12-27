import { render, screen } from '@testing-library/react';
import { NoValue } from '.';

describe('NoValue (AC-4)', () => {
  it('shows a dash and tells assistive technology why (AC-4)', () => {
    const { container } = render(<NoValue label="No actual data" />);

    expect(screen.getByText('—')).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelector('.sr-only')?.textContent).toBe('No actual data');
  });
});
