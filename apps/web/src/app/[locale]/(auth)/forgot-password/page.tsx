import { ForgotPassword } from '@/features/auth';
import { getMessages, resolveLocale } from '@/features/i18n';

type ForgotPasswordPageProps = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: ForgotPasswordPageProps) {
  return { title: getMessages(await resolveLocale(params)).auth.forgotPassword.pageTitle };
}

export default async function ForgotPasswordPage({ params }: ForgotPasswordPageProps) {
  await resolveLocale(params);
  return <ForgotPassword />;
}
