import { Lock } from 'lucide-react';
import { isValidElement, Suspense, type ReactElement, type ReactNode } from 'react';
import { SessionRecovery } from '@/features/auth/components/session-recovery';
import SessionExpiredPage, { generateMetadata } from './page';

vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
}));
vi.mock('@/features/auth/components/session-recovery', () => ({ SessionRecovery: () => null }));

type Props = {
  children?: ReactNode;
  className?: string;
  fallback?: ReactNode;
  query?: unknown;
  'aria-hidden'?: boolean | 'true';
};

function collect(node: ReactNode, found: ReactElement<Props>[] = []): ReactElement<Props>[] {
  if (!isValidElement<Props>(node)) return found;
  found.push(node);
  for (const child of [node.props.children].flat()) collect(child, found);
  return found;
}

const text = (element?: ReactElement<Props>) => [element?.props.children].flat().join('');
const props = (
  locale: string,
  searchParams: Promise<Record<string, string>> = Promise.resolve({}),
) => ({
  params: Promise.resolve({ locale }),
  searchParams,
});

describe('session expired page', () => {
  it.each([
    ['en', 'Session Expired'],
    ['uk', 'Сесію завершено'],
  ])('renders the h1 in %s (AC-1)', async (locale, heading) => {
    const elements = collect(await SessionExpiredPage(props(locale)));

    expect(text(elements.find((element) => element.type === 'h1'))).toBe(heading);
  });

  it.each([
    ['en', 'Session Expired · Archipelago'],
    ['uk', 'Сесію завершено · Archipelago'],
  ])('sets the tab title in %s (AC-1)', async (locale, title) => {
    expect(await generateMetadata(props(locale))).toEqual({ title });
  });

  it('calls notFound() for an unknown locale (AC-1)', async () => {
    await expect(SessionExpiredPage(props('fr'))).rejects.toThrow('NEXT_NOT_FOUND');
  });

  it('puts a decorative Lock before the h1, both outside Suspense (AC-2)', async () => {
    const elements = collect(await SessionExpiredPage(props('en')));

    const lock = elements.findIndex((element) => element.type === Lock);
    const heading = elements.findIndex((element) => element.type === 'h1');
    const suspense = elements.findIndex((element) => element.type === Suspense);
    expect(lock).toBeGreaterThanOrEqual(0);
    expect(elements[lock]?.props['aria-hidden']).toBeTruthy();
    expect(lock).toBeLessThan(heading);
    expect(heading).toBeLessThan(suspense);
    const inside = collect(elements[suspense]);
    expect(inside.some((element) => element.type === Lock || element.type === 'h1')).toBe(false);
  });

  it('wraps SessionRecovery in Suspense with a null fallback and the unawaited searchParams (AC-2)', async () => {
    const searchParams = Promise.resolve({ reason: 'replaced' });

    const elements = collect(await SessionExpiredPage(props('en', searchParams)));

    const suspense = elements.find((element) => element.type === Suspense);
    expect(suspense?.props.fallback).toBeNull();
    const recovery = collect(suspense).find((element) => element.type === SessionRecovery);
    expect(recovery?.props.query).toBe(searchParams);
  });
});
