import { render, screen } from '@testing-library/react';
import { ButtonLink } from './button-link';

describe('ButtonLink', () => {
  it('renders an anchor with the href and the label (AC-2)', () => {
    render(<ButtonLink href="/en/dashboard">Go</ButtonLink>);

    expect(screen.getByRole('link', { name: 'Go' })).toHaveAttribute('href', '/en/dashboard');
  });

  it('uses the default button style with the focus ring (AC-2, AC-6)', () => {
    render(<ButtonLink href="/x">Go</ButtonLink>);

    expect(screen.getByRole('link')).toHaveClass(
      'focus-ring',
      'inline-flex',
      'h-10',
      'px-4',
      'rounded-md',
      'bg-primary',
      'text-primary-foreground',
    );
  });

  it('uses the outline button style for variant outline (AC-2, AC-6)', () => {
    render(
      <ButtonLink href="/x" variant="outline">
        Go
      </ButtonLink>,
    );

    const link = screen.getByRole('link');
    expect(link).toHaveClass('focus-ring', 'border', 'border-input', 'bg-card', 'text-foreground');
    expect(link).not.toHaveClass('bg-primary');
  });

  it('merges a custom className and forwards props (AC-2)', () => {
    render(
      <ButtonLink href="/x" className="w-full" aria-label="Skip">
        Go
      </ButtonLink>,
    );

    const link = screen.getByRole('link', { name: 'Skip' });
    expect(link).toHaveClass('w-full', 'focus-ring');
  });
});
