import { isValidElement, Suspense, type ReactElement } from 'react';
import { CreateGoalFallback, CreateGoalGate } from '@/features/goals';
import CreateGoalPage, { generateMetadata } from './page';

type PageParams = { locale: string };
const props = (locale: string) => ({
  params: Promise.resolve<PageParams>({ locale }),
  searchParams: Promise.resolve({ projectId: 'p-1' }),
});

describe('create goal page', () => {
  it.each([
    ['en', 'Create Goal · Archipelago'],
    ['uk', 'Створити ціль · Archipelago'],
  ])('sets the %s tab title (AC-6)', async (locale, title) => {
    expect(await generateMetadata(props(locale) as never)).toEqual({ title });
  });

  it('is not async and returns only the gate inside Suspense with the fallback, no header of its own (AC-1, AC-6, pattern 06)', () => {
    const page = props('en');
    const element = CreateGoalPage(page as never) as ReactElement<{
      fallback: ReactElement;
      children: ReactElement<{ params: unknown; searchParams: unknown }>;
    }>;

    expect(isValidElement(element)).toBe(true);
    expect(element.type).toBe(Suspense);
    expect(element.props.fallback.type).toBe(CreateGoalFallback);
    expect(element.props.children.type).toBe(CreateGoalGate);
    expect(element.props.children.props.params).toBe(page.params);
    expect(element.props.children.props.searchParams).toBe(page.searchParams);
  });
});
