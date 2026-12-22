import { render, screen } from '@testing-library/react';
import { DayTotalWarning } from './day-total-warning';

describe('DayTotalWarning (US-04-10-web AC-1, AC-2, AC-7)', () => {
  it('is an empty polite status without an icon when there is no text, so the live region is already mounted (AC-2)', () => {
    const { container } = render(<DayTotalWarning text={null} />);

    const status = screen.getByRole('status');
    expect(status).toBeEmptyDOMElement();
    expect(container.querySelector('svg')).toBeNull();
  });

  it('holds the sentence in the status and hides its decorative icon from assistive technology (AC-1)', () => {
    const { container } = render(<DayTotalWarning text="Over 24 hours." />);

    expect(screen.getByRole('status')).toHaveTextContent('Over 24 hours.');
    expect(screen.queryByRole('alert')).toBeNull();
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('gives the icon the shared box and the warning tone (US-06-28-web AC-1, AC-3)', () => {
    const { container } = render(<DayTotalWarning text="Over 24 hours." />);

    expect(container.querySelector('svg')).toHaveClass('line-icon', 'text-warning');
  });

  it('keeps the same status element when the text appears and goes (AC-1, AC-2)', () => {
    const { rerender } = render(<DayTotalWarning text={null} />);
    const status = screen.getByRole('status');

    rerender(<DayTotalWarning text="Over 24 hours." />);
    expect(screen.getByRole('status')).toBe(status);
    rerender(<DayTotalWarning text={null} />);
    expect(screen.getByRole('status')).toBe(status);
    expect(status).toBeEmptyDOMElement();
  });
});
