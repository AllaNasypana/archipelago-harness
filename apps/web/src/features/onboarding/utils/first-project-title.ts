import type { Messages } from '@/features/i18n';
import type { WizardQuery } from '../types';
import { wizardProjectParam } from './wizard-project-param';

export function firstProjectTitle(messages: Messages, query: WizardQuery): string {
  const { project } = messages.onboarding;
  return wizardProjectParam(query).kind === 'id' ? project.reviewPageTitle : project.pageTitle;
}
