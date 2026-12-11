import { screen } from '@testing-library/react';
import { renderWithI18n } from '@/test/render-with-i18n';
import { GoalContributionLocked } from './goal-contribution-locked';

const TEXT = {
  en: 'A completed goal takes no new contributions. Reopen the goal to add one.',
  uk: 'До виконаної цілі не можна додавати нові внески. Відкрийте ціль знову, щоб додати внесок.',
} as const;

describe('GoalContributionLocked (US-04-12-web AC-4)', () => {
  it.each(['en', 'uk'] as const)('says in %s that Reopen unlocks it (AC-4)', (locale) => {
    renderWithI18n(<GoalContributionLocked />, locale);

    const line = screen.getByText(TEXT[locale]);
    expect(line.closest('p')).toHaveClass('hint-line');
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('shows a lock icon that is hidden from assistive technology (AC-4)', () => {
    renderWithI18n(<GoalContributionLocked />);

    const icon = screen.getByText(TEXT.en).closest('p')?.querySelector('svg');
    expect(icon).toHaveAttribute('aria-hidden', 'true');
  });
});
