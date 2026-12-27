import { isValidElement, Suspense, type ReactElement, type ReactNode } from 'react';
import { ReflectionFallback, ReflectionView } from '@/features/reflections';
import ReflectionPage, { generateMetadata } from './page';

vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
}));

type Props = { children?: ReactNode; fallback?: ReactElement | null };

function collect(node: ReactNode, found: ReactElement<Props>[] = []): ReactElement<Props>[] {
  if (!isValidElement<Props>(node)) return found;
  found.push(node);
  for (const child of [node.props.children].flat()) collect(child, found);
  return found;
}

const searchParams = Promise.resolve({ week: '2026-11-16' });
const props = (locale: string) => ({ params: Promise.resolve({ locale }), searchParams }) as never;

describe('reflection page (AC-1, AC-5)', () => {
  it.each(['en', 'uk'])(
    'passes searchParams unawaited to the view inside two boundaries in %s (AC-1, AC-5)',
    async (locale) => {
      const elements = collect(await ReflectionPage(props(locale)));

      const [outer, inner] = elements.filter((element) => element.type === Suspense);
      expect(outer?.props.fallback).toBeNull();
      expect(outer?.props.children).toBe(inner);
      expect(inner?.props.fallback?.type).toBe(ReflectionFallback);
      const view = inner?.props.children as ReactElement<{ searchParams: unknown }>;
      expect(view.type).toBe(ReflectionView);
      expect(view.props).toEqual({ locale, searchParams });
      expect(view.props.searchParams).toBe(searchParams);
    },
  );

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
