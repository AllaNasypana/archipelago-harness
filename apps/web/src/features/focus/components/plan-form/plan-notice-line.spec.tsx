import { render, screen } from '@testing-library/react';
import { PlanNoticeLine } from './plan-notice-line';

describe('PlanNoticeLine icon (US-06-28-web AC-1, AC-3)', () => {
  it.each([
    ['warning', ['text-warning']],
    ['success', ['text-success']],
    ['destructive', []],
    ['neutral', []],
  ] as const)(
    'hides the %s icon, with the shared box and only its own tone (AC-1, AC-3)',
    (tone, tones) => {
      render(<PlanNoticeLine tone={tone}>A status line.</PlanNoticeLine>);

      const icon = screen.getByText('A status line.').querySelector('svg');
      expect(icon).toHaveAttribute('aria-hidden', 'true');
      expect(icon).toHaveClass('line-icon');
      const textClasses = [...(icon?.classList ?? [])].filter((name) => name.startsWith('text-'));
      expect(textClasses).toEqual(tones);
    },
  );
});
