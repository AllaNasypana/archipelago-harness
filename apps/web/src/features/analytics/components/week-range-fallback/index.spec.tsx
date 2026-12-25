import { render } from '@testing-library/react';
import { WeekRangeFallback } from './index';

describe('WeekRangeFallback (AC-5)', () => {
  it('is a skeleton line hidden from assistive technology (AC-5)', () => {
    const { container } = render(<WeekRangeFallback />);

    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelector('.skeleton')).not.toBeNull();
    expect(container.textContent?.trim()).toBe('');
  });
});
