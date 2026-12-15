import { screen } from '@testing-library/react';
import { renderWithI18n } from '@/test/render-with-i18n';
import { FinalizedBadge } from './index';

describe('FinalizedBadge (US-05-04-web AC-3)', () => {
  it.each([
    ['en', 'Finalized'],
    ['uk', 'Фіналізовано'],
  ] as const)('says the %s badge text inside the lock badge (AC-3)', (locale, text) => {
    renderWithI18n(<FinalizedBadge />, locale);

    const badge = screen.getByText(text);
    expect(badge).toHaveClass('badge', 'badge-neutral', 'whitespace-nowrap');
    expect(badge.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });
});
