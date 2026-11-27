import { render, screen } from '@testing-library/react';
import { ProjectListEmpty } from './project-list-empty';

const TEXTS = {
  en: {
    title: 'No projects yet',
    text: 'Projects are your main areas of focus. Create the first one to start adding goals.',
    create: 'Create Project',
    archivedTitle: 'No archived projects',
    archivedText: 'Projects you archive appear here.',
  },
  uk: {
    title: 'Проєктів ще немає',
    text: 'Проєкти — це ваші головні сфери фокусу. Створіть перший, щоб почати додавати цілі.',
    create: 'Створити проєкт',
    archivedTitle: 'Архівних проєктів немає',
    archivedText: 'Тут зʼявляються проєкти, які ви архівуєте.',
  },
} as const;

describe('ProjectListEmpty', () => {
  it.each([
    ['en', 'active'],
    ['en', 'all'],
    ['uk', 'active'],
    ['uk', 'all'],
  ] as const)(
    'shows the %s empty block with Create for the %s view (AC-4)',
    async (locale, status) => {
      render(await ProjectListEmpty({ locale, status }));

      expect(screen.getByRole('heading', { level: 2, name: TEXTS[locale].title })).toBeVisible();
      expect(screen.getByText(TEXTS[locale].text)).toBeVisible();
      expect(screen.getByRole('link', { name: TEXTS[locale].create })).toHaveAttribute(
        'href',
        `/${locale}/projects/create`,
      );
    },
  );

  it.each(['en', 'uk'] as const)(
    'shows the %s archived block with no action for the archived view (AC-4)',
    async (locale) => {
      render(await ProjectListEmpty({ locale, status: 'archived' }));

      expect(
        screen.getByRole('heading', { level: 2, name: TEXTS[locale].archivedTitle }),
      ).toBeVisible();
      expect(screen.getByText(TEXTS[locale].archivedText)).toBeVisible();
      expect(screen.queryByRole('link')).toBeNull();
      expect(screen.queryByRole('button')).toBeNull();
    },
  );
});
