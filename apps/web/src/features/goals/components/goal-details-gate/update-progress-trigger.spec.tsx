import { screen } from '@testing-library/react';
import { FormDialog } from '@/components/ui/form-dialog';
import { buttonVariants } from '@/styles/button-variants';
import { renderWithI18n } from '@/test/render-with-i18n';
import { UpdateProgressTrigger } from './update-progress-trigger';

const LABEL = { en: 'Update Progress', uk: 'Оновити прогрес' } as const;
const classesOf = (variant: 'default' | 'outline') => buttonVariants({ variant }).split(' ');

describe('UpdateProgressTrigger (US-05-02-web AC-1)', () => {
  it.each(['en', 'uk'] as const)(
    'is an outline button, full width below xs, with a hidden icon in %s',
    (locale) => {
      renderWithI18n(
        <FormDialog>
          <UpdateProgressTrigger />
        </FormDialog>,
        locale,
      );

      const button = screen.getByRole('button', { name: LABEL[locale] });
      expect(button).toHaveAttribute('type', 'button');
      expect(button).toHaveClass(...classesOf('outline'), 'w-full', 'xs:w-auto');
      expect(button).not.toHaveAttribute('data-empty-history');
      expect(button.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    },
  );

  it('is the primary button of the empty history and says so in data-empty-history', () => {
    renderWithI18n(
      <FormDialog>
        <UpdateProgressTrigger isEmptyHistory />
      </FormDialog>,
    );

    const button = screen.getByRole('button', { name: 'Update Progress' });
    expect(button).toHaveClass(...classesOf('default'));
    expect(button).not.toHaveClass(...classesOf('outline'));
    expect(button).toHaveAttribute('data-empty-history');
  });
});
