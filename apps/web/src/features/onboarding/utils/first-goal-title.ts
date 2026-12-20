import type { Messages } from '@/features/i18n';
import type { WizardQuery } from '../types';
import { wizardGoalParam } from './wizard-project-param';

export function firstGoalTitle(messages: Messages, query: WizardQuery): string {
  const { goal } = messages.onboarding;
  return wizardGoalParam(query).kind === 'id' ? goal.reviewPageTitle : goal.pageTitle;
}
