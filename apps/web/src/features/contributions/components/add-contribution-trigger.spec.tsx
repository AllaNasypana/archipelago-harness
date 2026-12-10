import { screen } from '@testing-library/react';
import { FormDialog } from '@/components/ui/form-dialog';
import { renderWithI18n } from '@/test/render-with-i18n';
import { AddContributionTrigger } from './add-contribution-trigger';

const show = (props: Parameters<typeof AddContributionTrigger>[0], locale: 'en' | 'uk' = 'en') =>
  renderWithI18n(
    <FormDialog>
      <AddContributionTrigger {...props} />
    </FormDialog>,
    locale,
  );

describe('AddContributionTrigger (US-04-12-web AC-1)', () => {
  it.each([
    ['en', 'Add Contribution'],
    ['uk', 'Додати внесок'],
  ] as const)('is named for the %s locale (AC-1)', (locale, name) => {
    show({}, locale);

    expect(screen.getByRole('button', { name })).toBeVisible();
  });

  it('stays the filled primary button for the List by default (AC-1)', () => {
    show({});

    expect(screen.getByRole('button', { name: 'Add Contribution' })).toHaveClass('bg-primary');
  });

  it('is an outline button for Goal Details and keeps the class it is given (AC-1)', () => {
    show({ variant: 'outline', className: 'w-full xs:w-auto' });

    const button = screen.getByRole('button', { name: 'Add Contribution' });
    expect(button).toHaveClass('border-input', 'w-full', 'xs:w-auto');
    expect(button).not.toHaveClass('bg-primary');
  });
});
