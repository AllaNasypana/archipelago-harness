import { render, screen } from '@testing-library/react';
import { LogoMark } from './logo-mark';

describe('LogoMark', () => {
  it('renders the name given as a prop without a provider (AC-3)', () => {
    render(<LogoMark name="Archipelago" />);

    expect(screen.getByText('Archipelago')).toBeInTheDocument();
  });

  it('has a decorative mark (AC-3)', () => {
    const { container } = render(<LogoMark name="Archipelago" />);

    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });
});
