import { render, screen } from '@testing-library/react';
import { ProgressBar } from './progress-bar';

describe('ProgressBar', () => {
  it.each([0, 33, 72, 100])(
    'renders a native progress element with value %i out of 100 (AC-1)',
    (value) => {
      const { container } = render(<ProgressBar value={value} />);

      const bar = container.querySelector('progress');
      expect(bar).toHaveAttribute('max', '100');
      expect(bar).toHaveAttribute('value', String(value));
    },
  );

  it('is decorative: hidden from assistive technology and out of the role tree (AC-1)', () => {
    const { container } = render(<ProgressBar value={50} />);

    expect(container.querySelector('progress')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.queryAllByRole('progressbar')).toHaveLength(0);
  });

  it('is styled by the progress-bar class only, with no inline style (AC-1, D-03-18)', () => {
    const { container } = render(<ProgressBar value={50} />);

    const bar = container.querySelector('progress');
    expect(bar).toHaveClass('progress-bar');
    expect(bar).not.toHaveAttribute('style');
  });

  it('adds progress-bar-sm for size sm and not for the default size (AC-3)', () => {
    const { container, rerender } = render(<ProgressBar value={50} />);
    expect(container.querySelector('progress')).not.toHaveClass('progress-bar-sm');

    rerender(<ProgressBar value={50} size="default" />);
    expect(container.querySelector('progress')).not.toHaveClass('progress-bar-sm');

    rerender(<ProgressBar value={50} size="sm" />);
    expect(container.querySelector('progress')).toHaveClass('progress-bar', 'progress-bar-sm');
  });

  it('merges a placement className and keeps progress-bar (AC-3)', () => {
    const { container } = render(<ProgressBar value={50} size="sm" className="hidden lg:block" />);

    const bar = container.querySelector('progress');
    expect(bar).toHaveClass('progress-bar', 'progress-bar-sm', 'hidden', 'lg:block');
    expect(bar).toHaveAttribute('aria-hidden', 'true');
    expect(bar).not.toHaveAttribute('style');
  });
});
