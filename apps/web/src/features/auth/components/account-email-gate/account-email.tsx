import { CircleCheck, Clock } from 'lucide-react';
import { getMessages, type Locale } from '@/features/i18n';
import type { Account } from '@/lib/api/get-account';
import { ACCOUNT_EMAIL_HEADING_ID } from '../../constants';
import { ResendVerification } from './resend-verification';

type AccountEmailProps = { locale: Locale; account: Account | null };

/**
 * The heading renders first in every state, so a refresh keeps its DOM node (focus target after
 * `409`).
 */
export function AccountEmail({ locale, account }: AccountEmailProps) {
  const { email: text } = getMessages(locale).account;
  const StatusIcon = account?.emailVerified ? CircleCheck : Clock;

  return (
    <section className="card" aria-labelledby={ACCOUNT_EMAIL_HEADING_ID}>
      <h2 id={ACCOUNT_EMAIL_HEADING_ID} tabIndex={-1} className="section-title">
        {text.title}
      </h2>
      {account === null ? (
        <p className="mt-2 text-sm text-muted-foreground">{text.loadError}</p>
      ) : (
        <>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="break-all">{account.email}</span>
            <span className="badge border border-border text-foreground">
              <StatusIcon
                aria-hidden="true"
                className={account.emailVerified ? 'size-4 text-success' : 'size-4 text-warning'}
              />
              {account.emailVerified ? text.verified : text.unverified}
            </span>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            {account.emailVerified ? text.verifiedText : text.unverifiedText}
          </p>
          {account.emailVerified ? null : <ResendVerification email={account.email} />}
        </>
      )}
    </section>
  );
}
