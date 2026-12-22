import { screen } from '@testing-library/react';
import { renderWithI18n } from '@/test/render-with-i18n';
import { WizardFormFallback } from './index';

describe('WizardFormFallback (US-06-14-web AC-1, AC-4)', () => {
  it.each([
    ['en', 'Loading…'],
    ['uk', 'Завантаження…'],
  ] as const)('shows a polite %s loading status inside a busy skeleton', (locale, text) => {
    const { container } = renderWithI18n(<WizardFormFallback />, locale);

    expect(screen.getByRole('status')).toHaveTextContent(text);
    expect(screen.getByRole('status')).toHaveClass('sr-only');
    expect(container.querySelector('[aria-busy="true"]')).toBeInTheDocument();
    expect(container.querySelectorAll('.skeleton').length).toBeGreaterThan(0);
  });

  it('shows no heading, no form control and no link while loading', () => {
    renderWithI18n(<WizardFormFallback />);

    expect(screen.queryAllByRole('heading')).toHaveLength(0);
    expect(screen.queryAllByRole('button')).toHaveLength(0);
    expect(screen.queryAllByRole('textbox')).toHaveLength(0);
    expect(screen.queryAllByRole('link')).toHaveLength(0);
  });
});
