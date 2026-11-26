import { Suspense } from 'react';
import { AccountEmailFallback, AccountEmailGate } from '@/features/auth';
import { getMessages, resolveLocale } from '@/features/i18n';

type AccountPageProps = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: AccountPageProps) {
  return { title: getMessages(await resolveLocale(params)).account.pageTitle };
}

export default async function AccountPage({ params }: AccountPageProps) {
  const locale = await resolveLocale(params);
  const { account: text } = getMessages(locale);

  return (
    <>
      <h1 className="page-title" tabIndex={-1}>
        {text.heading}
      </h1>
      <p className="page-subtitle">{text.subtitle}</p>
      <Suspense fallback={<AccountEmailFallback locale={locale} />}>
        <AccountEmailGate locale={locale} />
      </Suspense>
    </>
  );
}
