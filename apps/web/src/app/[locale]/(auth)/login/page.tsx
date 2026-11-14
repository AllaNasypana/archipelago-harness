import { SignInForm } from '@/features/auth';
import { getMessages, resolveLocale } from '@/features/i18n';

type LoginPageProps = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: LoginPageProps) {
  return { title: getMessages(await resolveLocale(params)).auth.signIn.pageTitle };
}

export default async function LoginPage({ params }: LoginPageProps) {
  const { auth } = getMessages(await resolveLocale(params));

  return (
    <>
      <div className="text-center">
        <h1 className="page-title">{auth.signIn.heading}</h1>
        <p className="page-subtitle">{auth.signIn.subtitle}</p>
      </div>
      <SignInForm />
    </>
  );
}
