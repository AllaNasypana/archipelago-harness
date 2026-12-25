import { render } from '@testing-library/react';
import { PillLinkSkeletonRow } from './index';

describe('PillLinkSkeletonRow', () => {
  it('shows three skeleton pills hidden from assistive technology', () => {
    const { container } = render(<PillLinkSkeletonRow />);

    expect(container.querySelectorAll('.skeleton')).toHaveLength(3);
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
    expect(container.textContent).toBe('');
  });

  it('shows two skeleton pills on request (AC-5)', () => {
    const { container } = render(<PillLinkSkeletonRow count={2} />);

    expect(container.querySelectorAll('.skeleton')).toHaveLength(2);
  });
});
