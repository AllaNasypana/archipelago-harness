import { render, screen } from '@testing-library/react';
import { CreateFirstProjectLink } from './index';

type Query = Record<string, string | string[] | undefined>;

async function renderLink(locale: 'en' | 'uk', query: Query) {
  render(await CreateFirstProjectLink({ locale, searchParams: Promise.resolve(query) }));
  return screen.getByRole('link', { name: /^(Create First Project|Створити перший проєкт)/ });
}

describe.each(['en', 'uk'] as const)(
  'CreateFirstProjectLink in %s (US-06-14-web AC-5)',
  (locale) => {
    it('is the labelled link to step 1 with the project id of the URL (AC-5)', async () => {
      const link = await renderLink(locale, { project: 'p-1' });

      expect(link).toHaveAttribute('href', `/${locale}/onboarding/project?project=p-1`);
      expect(link).toHaveTextContent(
        locale === 'en' ? 'Create First Project' : 'Створити перший проєкт',
      );
      expect(link.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    });

    it.each([
      ['no project', {}],
      ['an empty project', { project: '' }],
      ['a repeated project', { project: ['a', 'b'] }],
    ])('links to the empty form for %s (AC-5)', async (_name, query) => {
      const link = await renderLink(locale, query);

      expect(link).toHaveAttribute('href', `/${locale}/onboarding/project`);
    });

    it('carries the goal of the URL beside the project (US-06-15-web AC-7)', async () => {
      const link = await renderLink(locale, { project: 'p-1', goal: 'g-1' });

      expect(link).toHaveAttribute('href', `/${locale}/onboarding/project?project=p-1&goal=g-1`);
    });

    it.each([
      ['an empty goal', { project: 'p-1', goal: '' }],
      ['a repeated goal', { project: 'p-1', goal: ['a', 'b'] }],
    ])('drops %s (US-06-15-web AC-7)', async (_name, query) => {
      const link = await renderLink(locale, query);

      expect(link).toHaveAttribute('href', `/${locale}/onboarding/project?project=p-1`);
    });

    it('encodes an id that needs it (AC-5)', async () => {
      const link = await renderLink(locale, { project: 'a/b c&d' });

      expect(link).toHaveAttribute('href', `/${locale}/onboarding/project?project=a%2Fb%20c%26d`);
    });
  },
);
