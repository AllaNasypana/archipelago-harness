import { isValidElement, Suspense, type ReactElement, type ReactNode } from 'react';
import { VerifyEmailFallback } from '@/features/auth/components/verify-email-fallback';
import { VerifyEmailGate } from '@/features/auth/components/verify-email-gate';
import VerifyEmailPage, { generateMetadata } from './page';

vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
}));
vi.mock('@/features/auth/components/verify-email-gate', () => ({ VerifyEmailGate: () => null }));
vi.mock('@/features/auth/components/verify-email-fallback', () => ({
  VerifyEmailFallback: () => null,
}));

type Props = { children?: ReactNode; fallback?: ReactNode; query?: unknown; locale?: string };

function collect(node: ReactNode, found: ReactElement<Props>[] = []): ReactElement<Props>[] {
  if (!isValidElement<Props>(node)) return found;
  found.push(node);
  for (const child of [node.props.children].flat()) collect(child, found);
  return found;
}

type Query = Promise<Record<string, string | string[] | undefined>>;
const params = (locale: string, searchParams: Query = Promise.resolve({})) => ({
  params: Promise.resolve({ locale }),
  searchParams,
});

describe('verify-email page', () => {
  it.each([
    ['en', 'Verify Email · Archipelago'],
    ['uk', 'Підтвердження адреси · Archipelago'],
  ])('sets the tab title in %s (AC-1)', async (locale, title) => {
    expect(await generateMetadata(params(locale))).toEqual({ title });
  });

  it('calls notFound() for an unknown locale (AC-1)', async () => {
    await expect(VerifyEmailPage(params('fr'))).rejects.toThrow('NEXT_NOT_FOUND');
  });

  it.each(['en', 'uk'])(
    'wraps the gate in Suspense with the %s fallback (AC-1)',
    async (locale) => {
      const elements = collect(await VerifyEmailPage(params(locale)));

      const suspense = elements.find((element) => element.type === Suspense);
      expect(isValidElement<Props>(suspense?.props.fallback)).toBe(true);
      const fallback = suspense?.props.fallback as ReactElement<Props>;
      expect(fallback.type).toBe(VerifyEmailFallback);
      expect(fallback.props.locale).toBe(locale);
      const gate = elements.find((element) => element.type === VerifyEmailGate);
      expect([suspense?.props.children].flat()).toContain(gate);
    },
  );

  it('passes the same unawaited searchParams promise to the gate, and never awaits it (AC-1, AC-2)', async () => {
    const query: Query = new Promise(() => {});

    const elements = collect(await VerifyEmailPage(params('en', query)));

    const gate = elements.find((element) => element.type === VerifyEmailGate);
    expect(gate?.props.query).toBe(query);
  });
});
