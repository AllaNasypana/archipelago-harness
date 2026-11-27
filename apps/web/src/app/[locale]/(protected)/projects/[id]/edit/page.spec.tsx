import { isValidElement, Suspense, type ReactElement } from 'react';
import { EditProjectFallback, EditProjectGate } from '@/features/projects';
import EditProjectPage, { generateMetadata } from './page';

type PageParams = { locale: string; id: string };
const props = (locale: string) => ({
  params: Promise.resolve<PageParams>({ locale, id: 'p-1' }),
  searchParams: Promise.resolve({ from: 'list' }),
});

describe('edit project page', () => {
  it.each([
    ['en', 'Edit Project · Archipelago'],
    ['uk', 'Редагувати проєкт · Archipelago'],
  ])('sets the %s tab title (AC-1)', async (locale, title) => {
    expect(await generateMetadata(props(locale) as never)).toEqual({ title });
  });

  it('is not async and returns the gate inside Suspense with the fallback (AC-1, pattern 06)', () => {
    const page = props('en');
    const element = EditProjectPage(page as never) as ReactElement<{
      fallback: ReactElement;
      children: ReactElement<{ params: unknown; searchParams: unknown }>;
    }>;

    expect(isValidElement(element)).toBe(true);
    expect(element.type).toBe(Suspense);
    expect(element.props.fallback.type).toBe(EditProjectFallback);
    expect(element.props.children.type).toBe(EditProjectGate);
    expect(element.props.children.props.params).toBe(page.params);
    expect(element.props.children.props.searchParams).toBe(page.searchParams);
  });
});
