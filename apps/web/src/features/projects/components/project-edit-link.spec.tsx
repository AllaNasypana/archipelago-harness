import { screen } from '@testing-library/react';
import { buttonVariants } from '@/components/ui/button-variants';
import { renderWithI18n } from '@/test/render-with-i18n';
import { ProjectEditLink } from './project-edit-link';

describe('ProjectEditLink', () => {
  it.each([
    ['en', 'Edit'],
    ['uk', 'Редагувати'],
  ] as const)('is an outline %s link to the edit page of the Project (AC-1)', (locale, name) => {
    renderWithI18n(<ProjectEditLink locale={locale} id="p-1" />, locale);

    const link = screen.getByRole('link', { name });
    expect(link).toHaveAttribute('href', `/${locale}/projects/p-1/edit`);
    expect(link).toHaveClass(...buttonVariants({ variant: 'outline' }).split(' '));
    expect(link.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });
});
