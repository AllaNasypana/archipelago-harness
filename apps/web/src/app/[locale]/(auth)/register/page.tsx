import { RegisterForm } from '@/features/auth';
import { getMessages, resolveLocale } from '@/features/i18n';

type RegisterPageProps = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: RegisterPageProps) {
  return { title: getMessages(await resolveLocale(params)).auth.register.pageTitle };
}

export default async function RegisterPage({ params }: RegisterPageProps) {
  const { auth } = getMessages(await resolveLocale(params));

  return (
    <>
      <div className="text-center">
        <h1 className="page-title">{auth.register.heading}</h1>
        <p className="page-subtitle">{auth.register.subtitle}</p>
      </div>
      <RegisterForm />
    </>
  );
}
