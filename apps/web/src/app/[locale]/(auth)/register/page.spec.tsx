import { isValidElement, Suspense, type ReactElement, type ReactNode } from 'react';
import { GoogleSignIn } from '@/features/auth/components/google-sign-in';
import { GoogleSignInAlert } from '@/features/auth/components/google-sign-in-alert';
import { RegisterForm } from '@/features/auth/components/register-form';
import RegisterPage, { generateMetadata } from './page';

vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
}));
vi.mock('@/features/auth/components/register-form', () => ({ RegisterForm: () => null }));
vi.mock('@/features/auth/components/google-sign-in', () => ({ GoogleSignIn: () => null }));
vi.mock('@/features/auth/components/google-sign-in-alert', () => ({
  GoogleSignInAlert: () => null,
}));

type Props = {
  children?: ReactNode;
  className?: string;
  fallback?: ReactNode;
  query?: unknown;
  from?: string;
};

function collect(node: ReactNode, found: ReactElement<Props>[] = []): ReactElement<Props>[] {
  if (!isValidElement<Props>(node)) return found;
  found.push(node);
  for (const child of [node.props.children].flat()) collect(child, found);
  return found;
}

const text = (element?: ReactElement<Props>) => [element?.props.children].flat().join('');
const params = (
  locale: string,
  searchParams: Promise<Record<string, string | string[] | undefined>> = Promise.resolve({}),
) => ({ params: Promise.resolve({ locale }), searchParams });

describe('register page', () => {
  it.each([
    ['en', 'Create your account', 'Start your journey to a focused life'],
    ['uk', 'Створіть обліковий запис', 'Почніть свій шлях до зосередженого життя'],
  ])(
    'renders the h1 and subtitle in %s and the RegisterForm (AC-1)',
    async (locale, heading, subtitle) => {
      const elements = collect(await RegisterPage(params(locale)));

      expect(text(elements.find((element) => element.type === 'h1'))).toBe(heading);
      expect(elements.some((element) => element.type === 'p' && text(element) === subtitle)).toBe(
        true,
      );
      expect(elements.some((element) => element.type === RegisterForm)).toBe(true);
    },
  );

  it('uses the page-title class on the heading, as on Login (AC-1)', async () => {
    const elements = collect(await RegisterPage(params('en')));

    expect(elements.find((element) => element.type === 'h1')?.props.className).toBe('page-title');
  });

  it.each([
    ['en', 'Create Account · Archipelago'],
    ['uk', 'Реєстрація · Archipelago'],
  ])('sets the tab title in %s (AC-1)', async (locale, title) => {
    expect(await generateMetadata(params(locale))).toEqual({ title });
  });

  it('calls notFound() for an unknown locale (AC-1)', async () => {
    await expect(RegisterPage(params('fr'))).rejects.toThrow('NEXT_NOT_FOUND');
  });

  it('wraps the RegisterForm in the Google sign-in for Registration (US-01-11-web AC-1)', async () => {
    const elements = collect(await RegisterPage(params('en')));

    const google = elements.find((element) => element.type === GoogleSignIn);
    expect(google?.props.from).toBe('register');
    expect(collect(google).some((element) => element.type === RegisterForm)).toBe(true);
  });

  it('puts the Google alert in Suspense with the unawaited searchParams, before the Google button (US-01-11-web AC-1, AC-4)', async () => {
    const query = new Promise<Record<string, string | string[] | undefined>>(() => {});

    const elements = collect(await RegisterPage(params('en', query)));

    const alert = elements.find((element) => element.type === GoogleSignInAlert);
    expect(alert?.props.query).toBe(query);
    const suspense = elements.find(
      (element) =>
        element.type === Suspense &&
        collect(element).some((inner) => inner.type === GoogleSignInAlert),
    );
    expect(suspense?.props.fallback).toBeNull();
    const index = (type: unknown) => elements.findIndex((element) => element.type === type);
    expect(index(GoogleSignInAlert)).toBeLessThan(index(GoogleSignIn));
    expect(index(GoogleSignIn)).toBeLessThan(index(RegisterForm));
  });
});
