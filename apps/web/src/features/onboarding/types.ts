export type WizardStep = 1 | 2 | 3;
export type WizardProjectParam =
  { kind: 'none' } | { kind: 'invalid' } | { kind: 'id'; id: string };
export type WizardQuery = Record<string, string | string[] | undefined>;
export type StepState = 'done' | 'current' | 'coming';
