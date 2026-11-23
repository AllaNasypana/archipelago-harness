import { Suspense } from 'react';
import { ResetPassword } from '@/features/auth';
import { getMessages, resolveLocale } from '@/features/i18n';

type ResetPasswordPageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Pick<ResetPasswordPageProps, 'params'>) {
  return { title: getMessages(await resolveLocale(params)).auth.resetPassword.pageTitle };
}

export default async function ResetPasswordPage({ params, searchParams }: ResetPasswordPageProps) {
  const { common } = getMessages(await resolveLocale(params));

  return (
    <Suspense
      fallback={
        <p role="status" className="page-subtitle text-center">
          {common.loading}
        </p>
      }
    >
      <ResetPassword query={searchParams} />
    </Suspense>
  );
}
