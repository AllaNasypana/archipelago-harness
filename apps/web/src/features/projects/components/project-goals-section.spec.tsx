import { screen, within } from '@testing-library/react';
import { buttonVariants } from '@/components/ui/button-variants';
import { renderWithI18n } from '@/test/render-with-i18n';
import { ProjectGoalsSection } from './project-goals-section';

const TEXTS = {
  en: { title: 'Goals', create: 'Create Goal' },
  uk: { title: 'Цілі', create: 'Створити ціль' },
} as const;

type Props = Partial<Parameters<typeof ProjectGoalsSection>[0]>;
function render(locale: 'en' | 'uk' = 'en', props: Props = {}) {
  return renderWithI18n(
    <ProjectGoalsSection locale={locale} projectId="p-1" canCreate layout="table" {...props}>
      <p>Body</p>
    </ProjectGoalsSection>,
    locale,
  );
}

describe('ProjectGoalsSection', () => {
  it.each(['en', 'uk'] as const)(
    'is a region named by its %s h2 title, with the children inside (AC-4)',
    (locale) => {
      render(locale);

      const region = screen.getByRole('region', { name: TEXTS[locale].title });
      const heading = within(region).getByRole('heading', { level: 2 });
      expect(heading).toHaveAttribute('id', 'goals-title');
      expect(heading).toHaveTextContent(TEXTS[locale].title);
      expect(within(region).getByText('Body')).toBeVisible();
    },
  );

  it.each(['en', 'uk'] as const)(
    'puts an outline %s Create Goal link to the Project in the header (AC-2)',
    (locale) => {
      render(locale);

      const link = screen.getByRole('link', { name: TEXTS[locale].create });
      expect(link).toHaveAttribute('href', `/${locale}/goals/create?projectId=p-1`);
      expect(link).toHaveClass(...buttonVariants({ variant: 'outline' }).split(' '));
      expect(link.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    },
  );

  it('keeps the header action before the body and wrapping beside the title (AC-2, AC-6)', () => {
    render();

    const header = screen.getByRole('heading', { level: 2 }).parentElement!;
    expect(header).toHaveClass('flex', 'flex-wrap', 'items-center', 'justify-between');
    expect(within(header).getByRole('link', { name: 'Create Goal' })).toBeVisible();
    expect(header).not.toContainElement(screen.getByText('Body'));
  });

  it('shows no Create Goal when the Project is archived (AC-2)', () => {
    render('en', { canCreate: false });

    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.getByRole('heading', { level: 2, name: 'Goals' })).toBeVisible();
  });

  it('puts the table layout on a card, the block layout on a padded card with no header action (AC-2, AC-3)', () => {
    const { rerender } = render();
    const region = screen.getByRole('region');
    expect(region).toHaveClass('card');

    rerender(
      <ProjectGoalsSection locale="en" projectId="p-1" canCreate layout="block">
        <p>Body</p>
      </ProjectGoalsSection>,
    );
    expect(screen.getByRole('region')).toHaveClass('card', 'p-6');
    expect(screen.queryByRole('link', { name: 'Create Goal' })).toBeNull();
    expect(screen.getByText('Body')).toBeVisible();
  });
});
