import { Calendar } from 'lucide-react';
import { StateBlock } from '@/components/ui/state-block';
import { getMessages, type Locale } from '@/features/i18n';

export function ContributionListEmpty({ locale }: { locale: Locale }) {
  const { empty } = getMessages(locale).contributions.list;

  return (
    <StateBlock
      icon={Calendar}
      tone="bg-primary-soft text-primary"
      title={empty.title}
      text={empty.text}
    />
  );
}
