import { Plus, Target } from 'lucide-react';
import { ButtonLink } from '@/components/ui/button-link';
import { StateBlock } from '@/components/ui/state-block';
import { getMessages, type Locale } from '@/features/i18n';

type GoalListEmptyProps = { locale: Locale };

export function GoalListEmpty({ locale }: GoalListEmptyProps) {
  const { list: text } = getMessages(locale).goals;

  return (
    <StateBlock
      icon={Target}
      tone="bg-primary-soft text-primary"
      title={text.empty.title}
      text={text.empty.text}
      action={
        <ButtonLink href={`/${locale}/goals/create`}>
          <Plus aria-hidden="true" className="size-4" />
          {text.create}
        </ButtonLink>
      }
    />
  );
}
