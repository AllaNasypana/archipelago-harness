import { Suspense } from 'react';
import { GoogleSignIn, GoogleSignInAlert, LoginNotice, SignInForm } from '@/features/auth';
import { getMessages, resolveLocale } from '@/features/i18n';

type LoginPageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Pick<LoginPageProps, 'params'>) {
  return { title: getMessages(await resolveLocale(params)).auth.signIn.pageTitle };
}

export default async function LoginPage({ params, searchParams }: LoginPageProps) {
  const { auth } = getMessages(await resolveLocale(params));

  return (
    <>
      <div className="text-center">
        <h1 className="page-title">{auth.signIn.heading}</h1>
        <p className="page-subtitle">{auth.signIn.subtitle}</p>
      </div>
      <Suspense fallback={null}>
        <LoginNotice query={searchParams} />
      </Suspense>
      <Suspense fallback={null}>
        <GoogleSignInAlert query={searchParams} />
      </Suspense>
      <GoogleSignIn from="login">
        <SignInForm />
      </GoogleSignIn>
    </>
  );
}
