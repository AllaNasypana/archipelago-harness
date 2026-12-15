import { screen } from '@testing-library/react';
import { renderWithI18n } from '@/test/render-with-i18n';
import { GoalDetailsFallback } from './index';

describe('GoalDetailsFallback', () => {
  it.each([
    ['en', 'Loading…'],
    ['uk', 'Завантаження…'],
  ] as const)(
    'announces a polite %s loading status inside a busy skeleton (AC-4, AC-5)',
    (locale, text) => {
      const { container } = renderWithI18n(<GoalDetailsFallback />, locale);

      expect(screen.getByRole('status')).toHaveTextContent(text);
      expect(container.querySelector('[aria-busy="true"]')).toBeInTheDocument();
      expect(container.querySelector('.skeleton')).toBeInTheDocument();
    },
  );

  it('shows no real data, heading or control while loading (AC-4)', () => {
    renderWithI18n(<GoalDetailsFallback />);

    expect(screen.queryByRole('heading')).toBeNull();
    expect(screen.queryAllByRole('button')).toHaveLength(0);
    expect(screen.queryAllByRole('link')).toHaveLength(0);
  });

  it('draws four cards: Details, Progress, Progress History and Contributions (US-05-04-web AC-1)', () => {
    const { container } = renderWithI18n(<GoalDetailsFallback />);

    expect(container.querySelectorAll('.card')).toHaveLength(4);
    expect(container.querySelectorAll('.card.section-card')).toHaveLength(4);
  });
});
