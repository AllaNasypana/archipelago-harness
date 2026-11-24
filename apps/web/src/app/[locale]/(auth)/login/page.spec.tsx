import { isValidElement, Suspense, type ReactElement, type ReactNode } from 'react';
import { GoogleSignIn } from '@/features/auth/components/google-sign-in';
import { GoogleSignInAlert } from '@/features/auth/components/google-sign-in-alert';
import { LoginNotice } from '@/features/auth/components/login-notice';
import { SignInForm } from '@/features/auth/components/sign-in-form';
import LoginPage, { generateMetadata } from './page';

vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
}));
vi.mock('@/features/auth/components/sign-in-form', () => ({ SignInForm: () => null }));
vi.mock('@/features/auth/components/login-notice', () => ({ LoginNotice: () => null }));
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
) => ({
  params: Promise.resolve({ locale }),
  searchParams,
});

describe('login page', () => {
  it.each([
    ['en', 'Sign In', 'Welcome back to Archipelago.'],
    ['uk', 'Вхід', 'З поверненням до Archipelago.'],
  ])(
    'renders the h1 and subtitle in %s and the SignInForm (AC-1)',
    async (locale, heading, subtitle) => {
      const elements = collect(await LoginPage(params(locale)));

      expect(text(elements.find((element) => element.type === 'h1'))).toBe(heading);
      expect(elements.some((element) => element.type === 'p' && text(element) === subtitle)).toBe(
        true,
      );
      expect(elements.some((element) => element.type === SignInForm)).toBe(true);
    },
  );

  it.each([
    ['en', 'Sign In · Archipelago'],
    ['uk', 'Вхід · Archipelago'],
  ])('sets the tab title in %s (AC-1)', async (locale, title) => {
    expect(await generateMetadata(params(locale))).toEqual({ title });
  });

  it('calls notFound() for an unknown locale (AC-1)', async () => {
    await expect(LoginPage(params('fr'))).rejects.toThrow('NEXT_NOT_FOUND');
  });

  it('renders SignInForm without a recovery prop (AC-7)', async () => {
    const elements = collect(
      await LoginPage(params('en', Promise.resolve({ returnTo: '/en/goals' }))),
    );

    const form = elements.find((element) => element.type === SignInForm);
    expect(form).toBeDefined();
    expect(form?.props).not.toHaveProperty('recovery');
  });

  it('passes the searchParams promise unawaited to LoginNotice inside Suspense with a null fallback (AC-7)', async () => {
    const query = new Promise<Record<string, string | string[] | undefined>>(() => {});

    const elements = collect(await LoginPage(params('en', query)));

    const suspense = elements.find((element) => element.type === Suspense);
    expect(suspense?.props.fallback).toBeNull();
    const notice = elements.find((element) => element.type === LoginNotice);
    expect(notice?.props.query).toBe(query);
    expect([suspense?.props.children].flat()).toContain(notice);
  });

  it('places the notice after the subtitle block and before SignInForm (AC-7)', async () => {
    const elements = collect(await LoginPage(params('en')));

    const index = (type: unknown) => elements.findIndex((element) => element.type === type);
    const subtitle = elements.findIndex((element) => element.type === 'p');
    expect(index(LoginNotice)).toBeGreaterThan(subtitle);
    expect(index(LoginNotice)).toBeLessThan(index(SignInForm));
  });

  it('wraps SignInForm in the Google sign-in for Login, with no reason or returnTo (US-01-11-web AC-1)', async () => {
    const elements = collect(
      await LoginPage(params('en', Promise.resolve({ returnTo: '/en/goals' }))),
    );

    const google = elements.find((element) => element.type === GoogleSignIn);
    expect(google?.props.from).toBe('login');
    expect(google?.props).not.toHaveProperty('reason');
    expect(google?.props).not.toHaveProperty('returnTo');
    expect(collect(google).some((element) => element.type === SignInForm)).toBe(true);
  });

  it('puts the Google alert in Suspense with the unawaited searchParams, after the notice and before the Google button (US-01-11-web AC-1, AC-4)', async () => {
    const query = new Promise<Record<string, string | string[] | undefined>>(() => {});

    const elements = collect(await LoginPage(params('en', query)));

    const alert = elements.find((element) => element.type === GoogleSignInAlert);
    expect(alert?.props.query).toBe(query);
    const suspense = elements.find(
      (element) =>
        element.type === Suspense &&
        collect(element).some((inner) => inner.type === GoogleSignInAlert),
    );
    expect(suspense?.props.fallback).toBeNull();
    const index = (type: unknown) => elements.findIndex((element) => element.type === type);
    expect(index(LoginNotice)).toBeLessThan(index(GoogleSignInAlert));
    expect(index(GoogleSignInAlert)).toBeLessThan(index(GoogleSignIn));
    expect(index(GoogleSignIn)).toBeLessThan(index(SignInForm));
  });
});
