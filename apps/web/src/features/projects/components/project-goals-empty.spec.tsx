import { screen } from '@testing-library/react';
import { buttonVariants } from '@/components/ui/button-variants';
import { renderWithI18n } from '@/test/render-with-i18n';
import { ProjectGoalsEmpty } from './project-goals-empty';

const TEXTS = {
  en: {
    title: 'No goals yet',
    active: 'Create the first goal of this project.',
    archived: 'This project has no goals.',
    create: 'Create Goal',
  },
  uk: {
    title: 'Цілей ще немає',
    active: 'Створіть першу ціль цього проєкту.',
    archived: 'У цього проєкту немає цілей.',
    create: 'Створити ціль',
  },
} as const;

function render(locale: 'en' | 'uk', isArchived: boolean) {
  return renderWithI18n(
    <ProjectGoalsEmpty locale={locale} projectId="p-1" isArchived={isArchived} />,
    locale,
  );
}

describe('ProjectGoalsEmpty', () => {
  it.each(['en', 'uk'] as const)(
    'invites an Active Project to create its first goal with a primary %s Create Goal (AC-2, AC-3)',
    (locale) => {
      render(locale, false);

      expect(screen.getByText(TEXTS[locale].title)).toBeVisible();
      expect(screen.getByText(TEXTS[locale].active)).toBeVisible();
      expect(screen.queryByText(TEXTS[locale].archived)).toBeNull();
      const link = screen.getByRole('link', { name: TEXTS[locale].create });
      expect(link).toHaveAttribute('href', `/${locale}/goals/create?projectId=p-1`);
      expect(link).toHaveClass(...buttonVariants({}).split(' '));
      expect(link).not.toHaveClass(...buttonVariants({ variant: 'outline' }).split(' '));
    },
  );

  it.each(['en', 'uk'] as const)(
    'tells the user an archived Project has no goals, with no action in %s (AC-2, AC-3)',
    (locale) => {
      render(locale, true);

      expect(screen.getByText(TEXTS[locale].title)).toBeVisible();
      expect(screen.getByText(TEXTS[locale].archived)).toBeVisible();
      expect(screen.queryByText(TEXTS[locale].active)).toBeNull();
      expect(screen.queryByRole('link')).toBeNull();
      expect(screen.queryByRole('button')).toBeNull();
    },
  );

  it('sits inside the section card: no card surface, no heading of its own (AC-3)', () => {
    const { container } = render('en', false);

    expect(container.querySelector('.card')).toBeNull();
    expect(screen.queryByRole('heading')).toBeNull();
  });
});
