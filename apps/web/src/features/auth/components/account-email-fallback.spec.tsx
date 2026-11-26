import { render, screen } from '@testing-library/react';
import { ACCOUNT_EMAIL_HEADING_ID } from '../constants';
import { AccountEmailFallback } from './account-email-fallback';

describe('AccountEmailFallback', () => {
  it.each([
    ['en', 'Loading…'],
    ['uk', 'Завантаження…'],
  ] as const)('renders a busy card with the %s loading status (AC-7)', (locale, text) => {
    const { container } = render(<AccountEmailFallback locale={locale} />);

    const card = container.querySelector('section.card');
    expect(card).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByRole('status')).toHaveTextContent(text);
    expect(screen.getByRole('status')).toHaveClass('sr-only');
  });

  it('has no heading, no heading id and nothing focusable (AC-7)', () => {
    const { container } = render(<AccountEmailFallback locale="en" />);

    expect(screen.queryAllByRole('heading')).toHaveLength(0);
    expect(container.querySelector(`#${ACCOUNT_EMAIL_HEADING_ID}`)).toBeNull();
    expect(
      container.querySelectorAll('a[href], button, input, select, textarea, [tabindex]'),
    ).toHaveLength(0);
  });
});
