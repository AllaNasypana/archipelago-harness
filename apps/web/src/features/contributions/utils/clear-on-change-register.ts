import type { UseFormReturn, UseFormRegister } from 'react-hook-form';
import type { ContributionFormInput, CreateContributionValues } from '../types';
import { toErrorKey } from './to-error-key';

/** `register` where editing a field removes its error; it is checked again on the next submit only. */
export function clearOnChangeRegister(
  form: UseFormReturn<ContributionFormInput, unknown, CreateContributionValues>,
): UseFormRegister<ContributionFormInput> {
  return (name, options) => {
    const field = form.register(name, options);
    return {
      ...field,
      onChange: (event) => {
        form.clearErrors(toErrorKey(name));
        return field.onChange(event);
      },
    };
  };
}
