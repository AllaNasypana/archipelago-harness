import { render, screen } from '@testing-library/react';
import { CircleAlert } from 'lucide-react';
import { StateBlock } from './state-block';

const props = {
  icon: CircleAlert,
  tone: 'bg-muted text-destructive',
  title: "Couldn't load the project",
  text: 'Check your connection and try again.',
};

describe('StateBlock', () => {
  it('shows an h2 title and the text (AC-3, AC-4)', () => {
    render(<StateBlock {...props} />);

    expect(
      screen.getByRole('heading', { level: 2, name: "Couldn't load the project" }),
    ).toBeVisible();
    expect(screen.getByText('Check your connection and try again.')).toBeVisible();
  });

  it('renders a decorative icon with the tone classes (AC-3, AC-4)', () => {
    const { container } = render(<StateBlock {...props} />);

    const icon = container.querySelector('.status-icon');
    expect(icon).toHaveClass('bg-muted', 'text-destructive');
    expect(icon?.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('renders the action when given and none otherwise (AC-4)', () => {
    const { rerender } = render(<StateBlock {...props} />);
    expect(screen.queryAllByRole('button')).toHaveLength(0);

    rerender(<StateBlock {...props} action={<button type="button">Try again</button>} />);

    expect(screen.getByRole('button', { name: 'Try again' })).toBeVisible();
  });
});
