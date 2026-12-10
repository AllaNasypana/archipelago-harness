import { isValidElement, Suspense, type ReactElement } from 'react';
import { GoalContributions } from '@/features/contributions';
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
      children: ReactElement<{ params: unknown; contributions: ReactElement<{ params: unknown }> }>;
    }>;

    expect(isValidElement(element)).toBe(true);
    expect(element.type).toBe(Suspense);
    expect(element.props.fallback.type).toBe(GoalDetailsFallback);
    expect(element.props.children.type).toBe(GoalDetailsGate);
    expect(element.props.children.props.params).toBe(page.params);
  });

  it('passes the Contributions section into the gate as a slot with the same params (US-04-11-web AC-1, D-04-29)', () => {
    const page = props('en');
    const element = GoalDetailsPage(page as never) as ReactElement<{
      children: ReactElement<{ contributions: ReactElement<{ params: unknown }> }>;
    }>;

    const slot = element.props.children.props.contributions;
    expect(isValidElement(slot)).toBe(true);
    expect(slot.type).toBe(GoalContributions);
    expect(slot.props.params).toBe(page.params);
  });
});
