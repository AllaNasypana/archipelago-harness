import { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import { fieldSurface } from '@/components/ui/field-surface';
import { Input } from './index';

describe('Input', () => {
  it('forwards props and ref (AC-3)', () => {
    const ref = createRef<HTMLInputElement>();
    render(<Input ref={ref} aria-label="Email" name="email" placeholder="you@example.com" />);

    const input = screen.getByRole('textbox', { name: 'Email' });
    expect(input).toHaveAttribute('name', 'email');
    expect(input).toHaveAttribute('placeholder', 'you@example.com');
    expect(ref.current).toBe(input);
  });

  it('never sets aria-invalid itself (AC-3)', () => {
    render(<Input aria-label="Email" />);

    expect(screen.getByRole('textbox')).not.toHaveAttribute('aria-invalid');
  });

  it('styles aria-invalid with the destructive border, not orange (AC-3)', () => {
    render(<Input aria-label="Email" />);

    const input = screen.getByRole('textbox');
    expect(input).toHaveClass('aria-invalid:border-destructive');
    expect(input.className).not.toMatch(/primary/);
  });

  it('is fluid: w-full min-w-0 and no fixed pixel width (AC-5)', () => {
    render(<Input aria-label="Email" />);

    const input = screen.getByRole('textbox');
    expect(input).toHaveClass('w-full', 'min-w-0');
    expect(input.className).not.toMatch(/\b(min-)?w-\[\d+px\]/);
  });

  it('shows focus with field-focus and no focus ring (US-00-05-web AC-2)', () => {
    render(<Input aria-label="Email" />);

    const input = screen.getByRole('textbox');
    expect(input).toHaveClass('field-focus', 'border', 'border-input');
    expect(input).not.toHaveClass('focus-ring');
    expect(input.className).not.toMatch(/ring|shadow/);
  });

  it('wears every class of the shared field surface and its own height (AC-1)', () => {
    render(<Input aria-label="Email" />);

    const surface = fieldSurface.split(/\s+/).filter(Boolean);
    expect(surface).toEqual(
      expect.arrayContaining(['field-focus', 'border-input', 'bg-card', 'text-sm']),
    );
    expect(screen.getByRole('textbox')).toHaveClass(...surface, 'h-10');
  });
});
