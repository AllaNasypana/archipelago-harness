import { AccountEmail, requireAccount } from '@/features/auth';
import { getMessages, resolveLocale } from '@/features/i18n';

// The page awaits the `requireAccount` verdict before any markup (web-patterns §6), so a navigation
// into it blocks on the session by design; this opts it out of instant-navigation validation.
export const instant = false;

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
