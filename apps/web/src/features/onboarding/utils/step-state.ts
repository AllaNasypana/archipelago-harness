import type { StepState, WizardStep } from '../types';

export function stepState(index: number, step: WizardStep): StepState {
  if (index + 1 < step) return 'done';
  return index + 1 === step ? 'current' : 'coming';
}
