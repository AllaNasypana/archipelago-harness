import { render, screen } from '@testing-library/react';
import { CreateGoalNoProjects } from './create-goal-no-projects';

const TEXTS = {
  en: {
    title: 'Create a project first',
    text: 'Every goal belongs to an active project, and you have none yet.',
    action: 'Create Project',
  },
  uk: {
    title: 'Спочатку створіть проєкт',
    text: 'Кожна ціль належить до активного проєкту, а у вас поки немає жодного.',
    action: 'Створити проєкт',
  },
} as const;

describe('CreateGoalNoProjects (AC-3, AC-5)', () => {
  it.each(['en', 'uk'] as const)(
    'shows the %s block with one Create Project link and no form control (AC-3, AC-5)',
    async (locale) => {
      render(await CreateGoalNoProjects({ locale }));

      expect(screen.getByRole('heading', { level: 2, name: TEXTS[locale].title })).toBeVisible();
      expect(screen.getByText(TEXTS[locale].text)).toBeVisible();
      expect(screen.getAllByRole('link')).toHaveLength(1);
      expect(screen.getByRole('link', { name: TEXTS[locale].action })).toHaveAttribute(
        'href',
        `/${locale}/projects/create`,
      );
      expect(screen.queryByRole('textbox')).toBeNull();
      expect(screen.queryByRole('combobox')).toBeNull();
      expect(screen.queryByRole('button')).toBeNull();
    },
  );
});
