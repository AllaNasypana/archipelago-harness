import { render } from '@testing-library/react';
import { ProjectStatusFilterFallback } from './index';

describe('ProjectStatusFilterFallback', () => {
  it('shows three skeleton pills hidden from assistive technology (AC-5a)', () => {
    const { container } = render(<ProjectStatusFilterFallback />);

    expect(container.querySelectorAll('.skeleton')).toHaveLength(3);
    expect(container.querySelectorAll('[aria-hidden="true"]').length).toBeGreaterThan(0);
  });

  it('exposes no link, button or text (AC-5a)', () => {
    const { container } = render(<ProjectStatusFilterFallback />);

    expect(container.querySelectorAll('a, button')).toHaveLength(0);
    expect(container.textContent).toBe('');
  });
});
