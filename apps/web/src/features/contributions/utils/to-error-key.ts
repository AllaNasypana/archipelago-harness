import type { FieldPath } from 'react-hook-form';
import { DURATION_ERROR_KEY } from '../constants';
import type { ContributionFormInput } from '../types';

/** The key a field's error is stored under: Hours and Minutes share the Duration's. */
export function toErrorKey(name: keyof ContributionFormInput): FieldPath<ContributionFormInput> {
  return name === 'hours' || name === 'minutes' ? DURATION_ERROR_KEY : name;
}
