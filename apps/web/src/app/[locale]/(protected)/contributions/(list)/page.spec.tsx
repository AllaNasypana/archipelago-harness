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

  it('renders nothing: the slot of the filter bar of a later story (AC-1)', async () => {
    expect(await ContributionsPage(input('en') as never)).toBeNull();
  });

  it('calls notFound() for an unknown locale (AC-1)', async () => {
    await expect(ContributionsPage(input('fr') as never)).rejects.toThrow('NEXT_NOT_FOUND');
  });
});
