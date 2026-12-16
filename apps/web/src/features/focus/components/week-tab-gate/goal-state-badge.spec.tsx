import { screen } from '@testing-library/react';
import { renderWithI18n } from '@/test/render-with-i18n';
import { GoalStateBadge } from './goal-state-badge';

describe('GoalStateBadge (US-06-03-web AC-3)', () => {
  it.each([
    ['en', 'project-archived', 'Project archived'],
    ['en', 'archived', 'Archived'],
    ['en', 'completed', 'Completed'],
    ['uk', 'project-archived', 'Проєкт в архіві'],
    ['uk', 'archived', 'Архівна'],
    ['uk', 'completed', 'Виконана'],
  ] as const)('shows the %s badge for %s: %s (AC-3)', (locale, state, text) => {
    renderWithI18n(<GoalStateBadge state={state} />, locale);

    expect(screen.getByText(text)).toBeVisible();
  });
});
