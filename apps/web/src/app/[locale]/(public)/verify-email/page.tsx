import { Suspense } from 'react';
import { VerifyEmailFallback, VerifyEmailGate } from '@/features/auth';
import { getMessages, resolveLocale } from '@/features/i18n';

type VerifyEmailPageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Pick<VerifyEmailPageProps, 'params'>) {
  return { title: getMessages(await resolveLocale(params)).auth.verifyEmail.pageTitle };
}

export default async function VerifyEmailPage({ params, searchParams }: VerifyEmailPageProps) {
  const locale = await resolveLocale(params);

  return (
    <Suspense fallback={<VerifyEmailFallback locale={locale} />}>
      <VerifyEmailGate query={searchParams} />
    </Suspense>
  );
}
