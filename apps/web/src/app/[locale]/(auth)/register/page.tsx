import { Suspense } from 'react';
import { GoogleSignIn, GoogleSignInAlert, RegisterForm } from '@/features/auth';
import { getMessages, resolveLocale } from '@/features/i18n';

type RegisterPageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Pick<RegisterPageProps, 'params'>) {
  return { title: getMessages(await resolveLocale(params)).auth.register.pageTitle };
}

export default async function RegisterPage({ params, searchParams }: RegisterPageProps) {
  const { auth } = getMessages(await resolveLocale(params));

  return (
    <>
      <div className="text-center">
        <h1 className="page-title">{auth.register.heading}</h1>
        <p className="page-subtitle">{auth.register.subtitle}</p>
      </div>
      <Suspense fallback={null}>
        <GoogleSignInAlert query={searchParams} />
      </Suspense>
      <GoogleSignIn from="register">
        <RegisterForm />
      </GoogleSignIn>
    </>
  );
}
