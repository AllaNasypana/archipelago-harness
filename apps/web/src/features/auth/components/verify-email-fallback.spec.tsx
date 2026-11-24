import { render, screen } from '@testing-library/react';
import { VerifyEmailFallback } from './verify-email-fallback';

describe('VerifyEmailFallback', () => {
  it.each([
    ['en', 'Loading…'],
    ['uk', 'Завантаження…'],
  ] as const)('renders a status with the %s loading text (AC-1)', (locale, text) => {
    render(<VerifyEmailFallback locale={locale} />);

    expect(screen.getByRole('status')).toHaveTextContent(text);
  });
});
