import { isValidElement } from 'react';
import { NotFoundPage } from '@/components/layout/not-found-page';
import UnknownPage, { generateMetadata, instant } from './page';
import UnknownPageNotFound from './not-found';

vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
}));

const input = (locale: string) =>
  ({ params: Promise.resolve({ locale, rest: ['unknown-page'] }) }) as Parameters<
    typeof generateMetadata
  >[0];

describe('[...rest] catch-all page', () => {
  it('calls notFound() without reading params (AC-1)', () => {
    expect(() => (UnknownPage as () => unknown)()).toThrow('NEXT_NOT_FOUND');
  });

  it('opts out of dev instant validation: the page always throws (AC-1)', () => {
    expect(instant).toBe(false);
  });

  it('its not-found.tsx renders the NotFoundPage block (AC-1)', () => {
    const element = UnknownPageNotFound();

    expect(isValidElement(element)).toBe(true);
    expect((element as { type: unknown }).type).toBe(NotFoundPage);
  });

  it.each([
    ['en', 'Page not found · Archipelago'],
    ['uk', 'Сторінку не знайдено · Archipelago'],
  ])('generateMetadata titles the %s page (AC-4)', async (locale, title) => {
    await expect(generateMetadata(input(locale))).resolves.toEqual({ title });
  });

  it('generateMetadata rejects an unknown locale with not-found (AC-4)', async () => {
    await expect(generateMetadata(input('xx'))).rejects.toThrow('NEXT_NOT_FOUND');
  });
});
