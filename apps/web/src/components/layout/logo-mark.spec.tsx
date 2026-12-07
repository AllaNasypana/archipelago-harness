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

  it('hides the name below 360 px only when isCompactBelowXs is set, text stays in the DOM (AC-7)', () => {
    render(<LogoMark name="Archipelago" isCompactBelowXs />);

    expect(screen.getByText('Archipelago')).toHaveClass('sr-only', 'xs:not-sr-only');
  });

  it('keeps the name visible at every width without the prop (AC-7)', () => {
    const { container } = render(<LogoMark name="Archipelago" />);

    expect(screen.getByText('Archipelago').className).not.toMatch(/sr-only|xs:/);
    expect(container.innerHTML).not.toContain('sr-only');
  });

  it('keeps the name visible with isCompactBelowXs false (AC-7)', () => {
    render(<LogoMark name="Archipelago" isCompactBelowXs={false} />);

    expect(screen.getByText('Archipelago').className).not.toMatch(/sr-only|xs:/);
  });

  it('keeps the mark decorative when compact (AC-7)', () => {
    const { container } = render(<LogoMark name="Archipelago" isCompactBelowXs />);

    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });
});
