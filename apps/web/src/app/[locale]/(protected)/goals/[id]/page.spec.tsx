import { isValidElement, Suspense, type ReactElement } from 'react';
import { GoalDetailsFallback, GoalDetailsGate } from '@/features/goals';
import GoalDetailsPage, { generateMetadata } from './page';

type PageParams = { locale: string; id: string };
const props = (locale: string) => ({
  params: Promise.resolve<PageParams>({ locale, id: 'g-1' }),
});

describe('goal details page', () => {
  it.each([
    ['en', 'Goal · Archipelago'],
    ['uk', 'Ціль · Archipelago'],
  ])('sets the %s tab title (AC-1, AC-5)', async (locale, title) => {
    expect(await generateMetadata(props(locale) as never)).toEqual({ title });
  });

  it('is not async and returns the gate inside Suspense with the fallback (AC-4, pattern 06)', () => {
    const page = props('en');
    const element = GoalDetailsPage(page as never) as ReactElement<{
      fallback: ReactElement;
      children: ReactElement<{ params: unknown }>;
    }>;

    expect(isValidElement(element)).toBe(true);
    expect(element.type).toBe(Suspense);
    expect(element.props.fallback.type).toBe(GoalDetailsFallback);
    expect(element.props.children.type).toBe(GoalDetailsGate);
    expect(element.props.children.props.params).toBe(page.params);
  });
});
