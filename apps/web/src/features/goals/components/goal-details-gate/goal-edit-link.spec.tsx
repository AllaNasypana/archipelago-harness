import { screen } from '@testing-library/react';
import { buttonVariants } from '@/components/ui/button-variants';
import { renderWithI18n } from '@/test/render-with-i18n';
import { GoalEditLink } from './goal-edit-link';

describe('GoalEditLink', () => {
  it.each([
    ['en', 'Edit'],
    ['uk', 'Редагувати'],
  ] as const)(
    'is an outline %s link with an icon to the edit page of the Goal, with no origin (AC-1)',
    (locale, name) => {
      renderWithI18n(<GoalEditLink locale={locale} id="g-1" />, locale);

      const link = screen.getByRole('link', { name });
      expect(link).toHaveAttribute('href', `/${locale}/goals/g-1/edit`);
      expect(link).toHaveClass(...buttonVariants({ variant: 'outline' }).split(' '));
      expect(link.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    },
  );
});
