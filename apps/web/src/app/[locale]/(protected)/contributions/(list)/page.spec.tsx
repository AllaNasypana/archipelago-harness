import { Suspense, type ReactElement } from 'react';
import { ContributionFilterFallback, ContributionFilterGate } from '@/features/contributions';
import ContributionsPage, { generateMetadata } from './page';

vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
}));

const input = (locale: string) => ({ params: Promise.resolve({ locale }) });

describe('contributions list page', () => {
  it.each([
    ['en', 'Contributions · Archipelago'],
    ['uk', 'Внески · Archipelago'],
  ])('sets the %s tab title (AC-1)', async (locale, title) => {
    expect((await generateMetadata(input(locale) as never)).title).toBe(title);
  });

  it.each(['en', 'uk'])(
    'renders the filter gate in a Suspense with the bar fallback, reading no searchParams (US-04-09-web AC-1, %s)',
    async (locale) => {
      const element = (await ContributionsPage(input(locale) as never)) as unknown as ReactElement<{
        fallback: ReactElement;
        children: ReactElement<{ locale: string }>;
      }>;

      expect(element.type).toBe(Suspense);
      expect(element.props.fallback.type).toBe(ContributionFilterFallback);
      expect(element.props.children.type).toBe(ContributionFilterGate);
      expect(element.props.children.props).toEqual({ locale });
    },
  );

  it('calls notFound() for an unknown locale (AC-1)', async () => {
    await expect(ContributionsPage(input('fr') as never)).rejects.toThrow('NEXT_NOT_FOUND');
  });
});
