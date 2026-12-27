import { isValidElement, Suspense, type ReactElement, type ReactNode } from 'react';
import { PageHeader } from '@/components/ui/page-header';
import { ReflectionOverview, WeekTableFallback } from '@/features/reflections';
import ReflectionPage, { generateMetadata } from './page';

vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
}));

type Props = {
  children?: ReactNode;
  fallback?: ReactElement;
  title?: string;
  subtitle?: ReactNode;
};

function collect(node: ReactNode, found: ReactElement<Props>[] = []): ReactElement<Props>[] {
  if (!isValidElement<Props>(node)) return found;
  found.push(node);
  for (const child of [node.props.children].flat()) collect(child, found);
  return found;
}

const props = (locale: string) => ({ params: Promise.resolve({ locale }) }) as never;
const ofType = (elements: ReactElement<Props>[], type: unknown) =>
  elements.find((element) => element.type === type);

describe('reflection page (AC-1, AC-5)', () => {
  it.each([
    ['en', 'Weekly Reflection', 'Review a past week, write your reflection and finalize it.'],
    [
      'uk',
      'Тижнева рефлексія',
      'Перегляньте минулий тиждень, запишіть рефлексію та фіналізуйте його.',
    ],
  ])('shows the header above the overview in %s (AC-1)', async (locale, title, subtitle) => {
    const elements = collect(await ReflectionPage(props(locale)));

    const header = ofType(elements, PageHeader);
    expect(header?.props).toMatchObject({ title, subtitle });
    const boundary = ofType(elements, Suspense);
    expect(boundary?.props.fallback?.type).toBe(WeekTableFallback);
    expect(ofType(collect(boundary?.props.children), ReflectionOverview)).toBeDefined();
  });

  it.each([
    ['en', 'Weekly Reflection · Archipelago'],
    ['uk', 'Тижнева рефлексія · Archipelago'],
  ])('sets the tab title in %s (AC-1)', async (locale, title) => {
    expect(await generateMetadata(props(locale))).toEqual({ title });
  });

  it('calls notFound() for an unknown locale (AC-1)', async () => {
    await expect(ReflectionPage(props('fr'))).rejects.toThrow('NEXT_NOT_FOUND');
  });
});
