import { Target } from 'lucide-react';
import { ButtonLink } from '@/components/ui/button-link';
import { StateBlock } from '@/components/ui/state-block';
import { getMessages, type Locale } from '@/features/i18n';

/** The empty block when no Goal can receive a Contribution (epic §6). */
export function ContributionNoGoal({ locale }: { locale: Locale }) {
  const { noGoal } = getMessages(locale).contributions.list;

  return (
    <StateBlock
      icon={Target}
      tone="bg-primary-soft text-primary"
      title={noGoal.title}
      text={noGoal.text}
      action={
        <ButtonLink href={`/${locale}/goals`} variant="outline">
          {noGoal.action}
        </ButtonLink>
      }
    />
  );
}
