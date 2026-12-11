import { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import { fieldSurface } from '@/components/ui/field-surface';
import { Textarea } from './index';

describe('Textarea', () => {
  it('is a labelled textbox that forwards props and ref (AC-1)', () => {
    const ref = createRef<HTMLTextAreaElement>();
    render(
      <Textarea ref={ref} aria-label="Notes" name="description" placeholder="Write" rows={4} />,
    );

    const textarea = screen.getByRole('textbox', { name: 'Notes' });
    expect(textarea.tagName).toBe('TEXTAREA');
    expect(textarea).toHaveAttribute('name', 'description');
    expect(textarea).toHaveAttribute('placeholder', 'Write');
    expect(textarea).toHaveAttribute('rows', '4');
    expect(ref.current).toBe(textarea);
  });

  it('never sets aria-invalid itself and styles it with the destructive border (AC-2)', () => {
    render(<Textarea aria-label="Notes" />);

    const textarea = screen.getByRole('textbox');
    expect(textarea).not.toHaveAttribute('aria-invalid');
    expect(textarea).toHaveClass('aria-invalid:border-destructive');
    expect(textarea.className).not.toMatch(/primary/);
  });

  it('wears every class of the shared field surface (AC-1)', () => {
    render(<Textarea aria-label="Notes" />);

    const surface = fieldSurface.split(/\s+/).filter(Boolean);
    expect(surface).toEqual(
      expect.arrayContaining(['field-focus', 'border-input', 'bg-card', 'text-sm']),
    );
    expect(screen.getByRole('textbox')).toHaveClass(...surface);
  });

  it('is fluid and resizable only vertically (AC-1)', () => {
    render(<Textarea aria-label="Notes" />);

    const textarea = screen.getByRole('textbox');
    expect(textarea).toHaveClass('min-h-24', 'w-full', 'resize-y', 'px-3', 'py-2');
    expect(textarea.className).not.toMatch(/\bw-\[\d+px\]/);
  });

  it('keeps the text still when field-focus thickens the border (AC-2)', () => {
    render(<Textarea aria-label="Notes" />);

    expect(screen.getByRole('textbox')).toHaveClass('focus-visible:pt-[calc(0.5rem-1px)]');
  });

  it('merges a caller className (AC-1)', () => {
    render(<Textarea aria-label="Notes" className="min-h-40" />);

    expect(screen.getByRole('textbox')).toHaveClass('min-h-40');
  });

  it('is disabled with the dimmed look (AC-1)', () => {
    render(<Textarea aria-label="Notes" disabled />);

    const textarea = screen.getByRole('textbox');
    expect(textarea).toBeDisabled();
    expect(textarea).toHaveClass('disabled:cursor-not-allowed', 'disabled:opacity-60');
  });
});
