import { screen } from '@testing-library/react';
import { getMessages } from '@/features/i18n';
import { renderWithI18n } from '@/test/render-with-i18n';
import { GoalNotFound } from './goal-not-found';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));

const TEXTS = {
  en: {
    heading: 'Goal',
    title: 'Goal not found',
    text: 'Check the link, or open it from your Goals.',
  },
  uk: {
    heading: 'Ціль',
    title: 'Ціль не знайдено',
    text: 'Перевірте посилання або відкрийте її зі списку цілей.',
  },
} as const;

describe('GoalNotFound', () => {
  it.each(['en', 'uk'] as const)(
    'shows the h1, the h2 title and the text in %s (AC-4, AC-5)',
    (locale) => {
      renderWithI18n(<GoalNotFound />, locale);

      expect(screen.getByRole('heading', { level: 1, name: TEXTS[locale].heading })).toBeVisible();
      expect(screen.getByRole('heading', { level: 2, name: TEXTS[locale].title })).toBeVisible();
      expect(screen.getByText(TEXTS[locale].text)).toBeVisible();
    },
  );

  it.each(['en', 'uk'] as const)(
    'links back to Goals in %s and offers no other action (AC-4)',
    (locale) => {
      renderWithI18n(<GoalNotFound />, locale);

      const back = screen.getByRole('link', { name: getMessages(locale).appShell.nav.goals });
      expect(back).toHaveAttribute('href', `/${locale}/goals`);
      expect(screen.getAllByRole('link')).toHaveLength(1);
      expect(screen.queryAllByRole('button')).toHaveLength(0);
    },
  );
});
