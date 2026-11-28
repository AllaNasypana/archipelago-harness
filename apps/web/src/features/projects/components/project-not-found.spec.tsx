import { screen } from '@testing-library/react';
import { getMessages } from '@/features/i18n';
import { renderWithI18n } from '@/test/render-with-i18n';
import { ProjectNotFound } from './project-not-found';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));

const TEXTS = {
  en: {
    heading: 'Project',
    title: 'Project not found',
    text: 'Check the link, or open it from your Projects.',
  },
  uk: {
    heading: 'Проєкт',
    title: 'Проєкт не знайдено',
    text: 'Перевірте посилання або відкрийте його зі списку проєктів.',
  },
} as const;

describe('ProjectNotFound', () => {
  it.each(['en', 'uk'] as const)(
    'shows the h1, the h2 title and the text in %s (AC-3, AC-5)',
    (locale) => {
      renderWithI18n(<ProjectNotFound />, locale);

      expect(screen.getByRole('heading', { level: 1, name: TEXTS[locale].heading })).toBeVisible();
      expect(screen.getByRole('heading', { level: 2, name: TEXTS[locale].title })).toBeVisible();
      expect(screen.getByText(TEXTS[locale].text)).toBeVisible();
    },
  );

  it.each(['en', 'uk'] as const)(
    'links back to Projects in %s and offers no other action (AC-3)',
    (locale) => {
      renderWithI18n(<ProjectNotFound />, locale);

      const back = screen.getByRole('link', { name: getMessages(locale).appShell.nav.projects });
      expect(back).toHaveAttribute('href', `/${locale}/projects`);
      expect(screen.getAllByRole('link')).toHaveLength(1);
      expect(screen.queryAllByRole('button')).toHaveLength(0);
    },
  );
});
