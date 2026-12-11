import { screen } from '@testing-library/react';
import { renderWithI18n } from '@/test/render-with-i18n';
import { Logo } from './logo';

describe('Logo', () => {
  it.each(['en', 'uk'] as const)('shows the app name in %s (AC-1)', (locale) => {
    renderWithI18n(<Logo />, locale);

    expect(screen.getByText('Archipelago')).toBeInTheDocument();
  });

  it('is not a link (AC-1)', () => {
    renderWithI18n(<Logo />);

    expect(screen.queryByRole('link')).toBeNull();
  });

  it('has a decorative, non-focusable mark (AC-1)', () => {
    const { container } = renderWithI18n(<Logo />);

    const mark = container.querySelector('svg');
    expect(mark).toHaveAttribute('aria-hidden', 'true');
    expect(mark).toHaveAttribute('focusable', 'false');
  });
});
