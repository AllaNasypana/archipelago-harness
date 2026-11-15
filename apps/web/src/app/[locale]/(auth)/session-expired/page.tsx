import { Lock } from 'lucide-react';
import { Suspense } from 'react';
import { SessionRecovery } from '@/features/auth';
import { getMessages, resolveLocale } from '@/features/i18n';

type SessionExpiredPageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Pick<SessionExpiredPageProps, 'params'>) {
  return { title: getMessages(await resolveLocale(params)).auth.sessionExpired.pageTitle };
}

export default async function SessionExpiredPage({
  params,
  searchParams,
}: SessionExpiredPageProps) {
  const { auth } = getMessages(await resolveLocale(params));

  return (
    <>
      <div className="text-center">
        <div className="mx-auto mb-4 flex size-16 items-center justify-center rounded-full bg-primary-soft text-primary">
          <Lock className="size-8" aria-hidden />
        </div>
        <h1 className="page-title">{auth.sessionExpired.heading}</h1>
      </div>
      <Suspense fallback={null}>
        <SessionRecovery query={searchParams} />
      </Suspense>
    </>
  );
}
