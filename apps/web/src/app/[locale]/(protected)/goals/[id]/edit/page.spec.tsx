import { isValidElement, Suspense, type ReactElement } from 'react';
import { EditGoalFallback, EditGoalGate } from '@/features/goals';
import EditGoalPage, { generateMetadata } from './page';

type PageParams = { locale: string; id: string };
const props = (locale: string) => ({
  params: Promise.resolve<PageParams>({ locale, id: 'g-1' }),
  searchParams: Promise.resolve({ from: 'list' }),
});

describe('edit goal page', () => {
  it.each([
    ['en', 'Edit Goal · Archipelago'],
    ['uk', 'Редагувати ціль · Archipelago'],
  ])('sets the %s tab title (AC-6)', async (locale, title) => {
    expect(await generateMetadata(props(locale) as never)).toEqual({ title });
  });

  it('is not async and returns the gate inside Suspense with the fallback (AC-6, pattern 06)', () => {
    const page = props('en');
    const element = EditGoalPage(page as never) as ReactElement<{
      fallback: ReactElement;
      children: ReactElement<{ params: unknown; searchParams: unknown }>;
    }>;

    expect(isValidElement(element)).toBe(true);
    expect(element.type).toBe(Suspense);
    expect(element.props.fallback.type).toBe(EditGoalFallback);
    expect(element.props.children.type).toBe(EditGoalGate);
    expect(element.props.children.props.params).toBe(page.params);
    expect(element.props.children.props.searchParams).toBe(page.searchParams);
  });
});
