import { render } from '@testing-library/react';
import { PillLinkSkeletonRow } from './pill-link-skeleton-row';

describe('PillLinkSkeletonRow', () => {
  it('shows three skeleton pills hidden from assistive technology', () => {
    const { container } = render(<PillLinkSkeletonRow />);

    expect(container.querySelectorAll('.skeleton')).toHaveLength(3);
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
    expect(container.textContent).toBe('');
  });
});
