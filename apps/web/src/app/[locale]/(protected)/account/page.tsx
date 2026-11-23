import { AccountEmail, requireAccount } from '@/features/auth';
import { getMessages, resolveLocale } from '@/features/i18n';

type AccountPageProps = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: AccountPageProps) {
  return { title: getMessages(await resolveLocale(params)).account.pageTitle };
}

export default async function AccountPage({ params }: AccountPageProps) {
  const locale = await resolveLocale(params);
  const account = await requireAccount(locale);
  const { account: text } = getMessages(locale);

  return (
    <>
      <h1 className="page-title" tabIndex={-1}>
        {text.heading}
      </h1>
      <p className="page-subtitle">{text.subtitle}</p>
      <AccountEmail locale={locale} account={account} />
    </>
  );
}
