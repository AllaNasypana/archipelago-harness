import { Plus, Target } from 'lucide-react';
import { ButtonLink } from '@/components/ui/button-link';
import { StateBlock } from '@/components/ui/state-block';
import { getMessages, type Locale } from '@/features/i18n';
import { goalListHref } from '../../utils/goal-list-href';
import { GoalListEmptyFocus } from './goal-list-empty-focus';

type GoalListEmptyProps = { locale: Locale };

export function GoalListEmpty({ locale }: GoalListEmptyProps) {
  const { list: text } = getMessages(locale).goals;

  return (
    <>
      <GoalListEmptyFocus clearHref={goalListHref(locale, { view: 'active' })} />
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
    </>
  );
}
